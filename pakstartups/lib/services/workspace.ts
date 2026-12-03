// lib/services/workspace.ts
// Private founder workspaces. Workspace id == startup id (the listing is created
// with the same id when the founder chooses to publish). Owner-only by rules.

import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, writeBatch, runTransaction,
  query, where, limit, serverTimestamp, addDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { createCanonicalLocation, type RegionId } from "@/lib/location";
import { GUIDE_VERSION, TASK_IDS, getTask, type DeclaredStage } from "@/lib/journey/tasks";
import { computeProgress, countsFor, validateTaskState, type TaskMap, type TaskState, type TaskStatus } from "@/lib/journey/progress";
import {
  asTrimmedString,
  buildDraftProfileFromStartup,
  CURRENT_STARTUP_SCHEMA_VERSION,
  CURRENT_WORKSPACE_SCHEMA_VERSION,
  normalizeHelpTags,
  normalizeTeam,
} from "@/lib/migrations/legacyStartup";
import { slugify } from "@/lib/validations/startup";
import type { Startup, TeamMember } from "./startups";

export type DraftProfile = {
  name: string;
  tagline?: string;
  desc?: string;
  declaredStage?: DeclaredStage;
  category?: string;
  city?: string;
  regionId?: RegionId;
  website?: string;
  linkedin?: string;
  team?: TeamMember[];
  helpTags?: string[];
};

export type Workspace = {
  id: string;
  ownerUid: string;
  draftProfile: DraftProfile;
  guideVersion: string;
  lastTaskId?: string | null;
  counts?: { done: number; applicable: number; notApplicable: number; inProgress: number };
  shareProgress?: boolean;
  schemaVersion?: number;
  lastActivityAt?: { toDate?: () => Date } | null;
  createdAt?: unknown;
  updatedAt?: unknown;
};

const WS = "startupWorkspaces";

function clean<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[k] = v;
  return out as T;
}

function cleanDraft(d: DraftProfile): DraftProfile {
  const team = normalizeTeam(d.team);
  const helpTags = normalizeHelpTags(d.helpTags);
  return clean({
    name: asTrimmedString(d.name, 100) || "Untitled startup",
    tagline: asTrimmedString(d.tagline, 140),
    desc: asTrimmedString(d.desc, 2000),
    declaredStage: d.declaredStage,
    category: asTrimmedString(d.category, 80),
    city: asTrimmedString(d.city, 120),
    regionId: d.regionId,
    website: asTrimmedString(d.website, 300),
    linkedin: asTrimmedString(d.linkedin, 300),
    team: d.team ? team : undefined,
    helpTags: d.helpTags ? helpTags : undefined,
  });
}

/** Create a brand new private workspace. Nothing becomes public until the founder publishes. */
export async function createWorkspace(ownerUid: string, draft: DraftProfile): Promise<string> {
  const id = doc(collection(db, "startups")).id;
  await setDoc(doc(db, WS, id), {
    ownerUid,
    draftProfile: cleanDraft(draft),
    guideVersion: GUIDE_VERSION,
    lastTaskId: null,
    counts: { done: 0, applicable: 20, notApplicable: 0, inProgress: 0 },
    shareProgress: false,
    schemaVersion: CURRENT_WORKSPACE_SCHEMA_VERSION,
    lastActivityAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

/** Open (lazily creating) the workspace for a listing the user already owns. */
export async function openWorkspaceForStartup(startup: Startup, ownerUid: string): Promise<string> {
  if (!startup.id) throw new Error("Missing startup id");
  const ref = doc(db, WS, startup.id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) return startup.id;
  } catch (err) {
    // Allow fallback creation if rules disallow reading non-existent docs.
    const code = (err as { code?: string })?.code;
    if (code !== "permission-denied") throw err;
  }
  await setDoc(ref, {
    ownerUid,
    draftProfile: cleanDraft(buildDraftProfileFromStartup(startup as Record<string, unknown>)),
    guideVersion: GUIDE_VERSION,
    lastTaskId: null,
    counts: { done: 0, applicable: 20, notApplicable: 0, inProgress: 0 },
    shareProgress: false,
    schemaVersion: CURRENT_WORKSPACE_SCHEMA_VERSION,
    lastActivityAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return startup.id;
}

export async function listMyWorkspaces(uid: string): Promise<Workspace[]> {
  const snaps = await getDocs(query(collection(db, WS), where("ownerUid", "==", uid), limit(50)));
  const list = snaps.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Workspace, "id">) }));
  return list.sort((a, b) => toMillis(b.lastActivityAt) - toMillis(a.lastActivityAt));
}

export async function getWorkspace(id: string): Promise<Workspace | null> {
  const snap = await getDoc(doc(db, WS, id));
  return snap.exists() ? { id: snap.id, ...(snap.data() as Omit<Workspace, "id">) } : null;
}

export async function getTasks(wsId: string): Promise<TaskMap> {
  const snaps = await getDocs(collection(db, WS, wsId, "tasks"));
  const map: TaskMap = {};
  for (const d of snaps.docs) map[d.id] = d.data() as TaskState;
  return map;
}

export async function updateDraftProfile(wsId: string, draft: DraftProfile) {
  await updateDoc(doc(db, WS, wsId), { draftProfile: cleanDraft(draft), updatedAt: serverTimestamp() });
}

export class ConflictError extends Error {
  constructor() {
    super("This step was changed in another tab. Reload to see the latest version.");
  }
}

/**
 * Save one task. Uses a transaction so a stale tab can't silently overwrite newer
 * work (rev check), updates the workspace counters and logs status changes.
 */
export async function saveTask(
  wsId: string,
  taskId: string,
  state: TaskState,
  allTasks: TaskMap,
  expectedRev: number
): Promise<{ task: TaskState; tasks: TaskMap }> {
  const task = getTask(taskId);
  if (!task) throw new Error("Unknown task.");
  const check = validateTaskState(taskId, state);
  if (!check.ok) throw new Error(check.error);

  const taskRef = doc(db, WS, wsId, "tasks", taskId);
  const wsRef = doc(db, WS, wsId);

  return runTransaction(db, async (tx) => {
    const current = await tx.get(taskRef);
    const currentRev = current.exists() ? ((current.data().rev as number) ?? 0) : 0;
    if (currentRev !== expectedRev) throw new ConflictError();
    const prevStatus: TaskStatus = current.exists() ? (current.data().status as TaskStatus) : "not_started";

    const next: TaskState & Record<string, unknown> = clean({
      status: state.status,
      note: state.note?.slice(0, 4000) ?? "",
      links: task.neverPublic ? [] : (state.links ?? []).slice(0, 5),
      count: task.evidence === "count" ? state.count ?? null : null,
      naReason: state.status === "not_applicable" ? state.naReason?.trim().slice(0, 500) : "",
      confirmed: Boolean(state.confirmed),
      publicSummary: task.neverPublic ? "" : (state.publicSummary ?? "").slice(0, 600),
      rev: currentRev + 1,
    });

    tx.set(taskRef, {
      ...next,
      guideVersion: GUIDE_VERSION,
      updatedAt: serverTimestamp(),
      ...(state.status === "done" && prevStatus !== "done" ? { completedAt: serverTimestamp() } : {}),
    });

    const tasks: TaskMap = { ...allTasks, [taskId]: next };
    const p = computeProgress(tasks);
    tx.update(wsRef, {
      lastTaskId: taskId,
      counts: { done: p.done, applicable: p.applicable, notApplicable: p.notApplicable, inProgress: p.inProgress },
      lastActivityAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (prevStatus !== state.status) {
      tx.set(doc(collection(db, WS, wsId, "activity")), {
        taskId,
        from: prevStatus,
        to: state.status,
        at: serverTimestamp(),
      });
    }
    return { task: next, tasks };
  });
}

export type ActivityEntry = { id: string; taskId: string; from: TaskStatus; to: TaskStatus; at?: { toDate?: () => Date } };

export async function getRecentActivity(wsId: string, count = 8): Promise<ActivityEntry[]> {
  const snaps = await getDocs(query(collection(db, WS, wsId, "activity"), limit(200)));
  return snaps.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityEntry, "id">) }))
    .sort((a, b) => toMillis(b.at) - toMillis(a.at))
    .slice(0, count);
}

/**
 * Opt in/out of showing a coarse "founder-reported" progress number on the public
 * listing. Turning it off removes the snapshot immediately.
 */
export async function setShareProgress(ws: Workspace, share: boolean, tasks: TaskMap, listingExists: boolean) {
  const batch = writeBatch(db);
  batch.update(doc(db, WS, ws.id), { shareProgress: share, updatedAt: serverTimestamp() });
  if (listingExists) {
    const { overall } = countsFor(tasks);
    batch.update(doc(db, "startups", ws.id), {
      progressSnapshot: share
        ? { done: overall.done, applicable: overall.applicable, guideVersion: GUIDE_VERSION }
        : null,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

/** Refresh the public snapshot after progress changes, only if the founder opted in. */
export async function refreshSnapshotIfShared(ws: Workspace, tasks: TaskMap, listingExists: boolean) {
  if (!ws.shareProgress || !listingExists) return;
  const { overall } = countsFor(tasks);
  await updateDoc(doc(db, "startups", ws.id), {
    progressSnapshot: { done: overall.done, applicable: overall.applicable, guideVersion: GUIDE_VERSION },
    updatedAt: serverTimestamp(),
  });
}

async function reserveSlug(base: string, startupId: string): Promise<{ slug: string; isNew: boolean }> {
  const root = base || "startup";
  for (let i = 0; i < 20; i++) {
    const candidate = i === 0 ? root : `${root.slice(0, 76)}-${i + 1}`;
    const snap = await getDoc(doc(db, "startupSlugs", candidate));
    if (!snap.exists()) return { slug: candidate, isNew: true };
    if (snap.data().startupId === startupId) return { slug: candidate, isNew: false };
  }
  throw new Error("Couldn't find a free web address for this name. Try a slightly different name.");
}

export type ListingInput = {
  name: string;
  tagline: string;
  desc: string;
  category: string;
  stage: DeclaredStage;
  regionId: RegionId;
  city: string;
  website: string;
  linkedin: string;
  team: TeamMember[];
  helpTags: string[];
  ownerName: string;
};

/** Submit the public listing for review. Creates startups/{wsId} as pending. */
export async function publishListing(ws: Workspace, uid: string, input: ListingInput, shareSnapshot: TaskMap | null) {
  const { slug, isNew } = await reserveSlug(slugify(input.name), ws.id);
  const batch = writeBatch(db);
  if (isNew) {
    batch.set(doc(db, "startupSlugs", slug), { startupId: ws.id, ownerUid: uid, createdAt: serverTimestamp() });
  }
  const p = shareSnapshot ? computeProgress(shareSnapshot) : null;
  batch.set(doc(db, "startups", ws.id), clean({
    name: input.name,
    tagline: input.tagline,
    desc: input.desc,
    stage: input.stage,
    declaredStage: input.stage,
    category: input.category,
    slug,
    logo: "",
    website: input.website || "",
    linkedin: input.linkedin || "",
    ...createCanonicalLocation({ regionId: input.regionId, city: input.city }),
    city: input.city || "",
    ownerId: uid,
    ownerName: input.ownerName.slice(0, 100),
    status: "pending",
    recordType: "community-submitted",
    views: 0,
    team: input.team,
    founders: input.team.map((m) => m.name),
    teamSize: String(Math.max(1, input.team.length)),
    helpTags: input.helpTags,
    progressSnapshot: p ? { done: p.done, applicable: p.applicable, guideVersion: GUIDE_VERSION } : null,
    schemaVersion: CURRENT_STARTUP_SCHEMA_VERSION,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }));
  await batch.commit();
  return slug;
}

/** Owner edits to an existing listing. Status, slug and owner are untouched. */
export async function updateListing(startupId: string, input: Omit<ListingInput, "ownerName">) {
  await updateDoc(doc(db, "startups", startupId), clean({
    name: input.name,
    tagline: input.tagline,
    desc: input.desc,
    stage: input.stage,
    declaredStage: input.stage,
    category: input.category,
    website: input.website || "",
    linkedin: input.linkedin || "",
    ...createCanonicalLocation({ regionId: input.regionId, city: input.city }),
    city: input.city || "",
    team: input.team,
    founders: input.team.map((m) => m.name),
    teamSize: String(Math.max(1, input.team.length)),
    helpTags: input.helpTags,
    updatedAt: serverTimestamp(),
  }));
}

// ─── Publication requests (milestones and claims) ────────────────────────────

export type PublicationRequest = {
  id: string;
  kind: "milestone" | "update" | "claim";
  startupId: string;
  ownerUid: string;
  payload: Record<string, string>;
  status: "pending" | "approved" | "rejected" | "withdrawn";
  reason?: string;
  publicId?: string;
  createdAt?: { toDate?: () => Date };
  decidedAt?: { toDate?: () => Date };
};

export async function listMyRequests(uid: string): Promise<PublicationRequest[]> {
  const snaps = await getDocs(query(collection(db, "publicationRequests"), where("ownerUid", "==", uid), limit(200)));
  return snaps.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<PublicationRequest, "id">) }))
    .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
}

export async function requestMilestone(ws: Workspace, uid: string, taskId: string, summary: string) {
  const task = getTask(taskId);
  if (!task || task.neverPublic) throw new Error("This step can't be published.");
  const text = summary.trim();
  if (!text) throw new Error("Write the summary you'd like to publish.");
  await addDoc(collection(db, "publicationRequests"), {
    kind: "milestone",
    startupId: ws.id,
    ownerUid: uid,
    payload: { taskId, summary: text.slice(0, 600), taskTitle: task.title, startupName: ws.draftProfile.name },
    status: "pending",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function requestClaim(startupId: string, uid: string, reason: string, startupName: string, claimantName: string) {
  await addDoc(collection(db, "publicationRequests"), {
    kind: "claim",
    startupId,
    ownerUid: uid,
    payload: { reason: reason.trim().slice(0, 1000), startupName, claimantName: claimantName.slice(0, 100) },
    status: "pending",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function withdrawRequest(id: string) {
  await updateDoc(doc(db, "publicationRequests", id), { status: "withdrawn", updatedAt: serverTimestamp() });
}

export function toMillis(value: unknown): number {
  if (value && typeof value === "object" && "toDate" in value && typeof (value as { toDate: unknown }).toDate === "function") {
    return (value as { toDate: () => Date }).toDate().getTime();
  }
  if (value instanceof Date) return value.getTime();
  return 0;
}

export { TASK_IDS };
