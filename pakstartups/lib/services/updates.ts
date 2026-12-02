// lib/services/updates.ts
// R3: founder updates (private drafts → review → public feed) and public milestones.

import {
  addDoc, collection, deleteDoc, doc, getDocs, limit, orderBy, query,
  serverTimestamp, startAfter, updateDoc, where, writeBatch,
  type DocumentData, type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { toMillis, type Workspace } from "./workspace";

export type UpdateType = "progress" | "need_help" | "looking_for";

export const UPDATE_TYPES: { id: UpdateType; label: string; prompts: string[] }[] = [
  {
    id: "progress",
    label: "Progress update",
    prompts: ["What did we get done this week?", "What did we learn?", "What's next?"],
  },
  {
    id: "need_help",
    label: "Need help",
    prompts: ["What's blocking us?", "What kind of help would make a difference?"],
  },
  {
    id: "looking_for",
    label: "Looking for",
    prompts: ["Who are we looking for (co-founder, beta testers, early customers, a mentor, feedback)?", "How should they get in touch?"],
  },
];

export function updateTypeLabel(t: UpdateType) {
  return UPDATE_TYPES.find((u) => u.id === t)?.label ?? t;
}

export type UpdateDraft = {
  id: string;
  type: UpdateType;
  body: string;
  tags?: string[];
  milestoneTaskId?: string | null;
  state: "draft" | "submitted" | "withdrawn";
  requestId?: string | null;
  publicId?: string | null;
  createdAt?: { toDate?: () => Date };
  updatedAt?: { toDate?: () => Date };
};

export type PublicUpdate = {
  id: string;
  startupId: string;
  ownerUid: string;
  startupName: string;
  startupSlug?: string;
  stage?: string;
  city?: string;
  regionId?: string;
  type: UpdateType;
  body: string;
  tags?: string[];
  publishedAt?: { toDate?: () => Date };
};

export type PublicMilestone = {
  id: string;
  startupId: string;
  ownerUid: string;
  taskId: string;
  taskTitle: string;
  summary: string;
  publishedAt?: { toDate?: () => Date };
};

const draftsCol = (wsId: string) => collection(db, "startupWorkspaces", wsId, "updates");

export async function listDrafts(wsId: string): Promise<UpdateDraft[]> {
  const snaps = await getDocs(draftsCol(wsId));
  return snaps.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<UpdateDraft, "id">) }))
    .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
}

export async function saveDraft(wsId: string, draft: { id?: string; type: UpdateType; body: string; tags?: string[] }) {
  const body = draft.body.trim().slice(0, 2000);
  if (!body) throw new Error("Write something before saving.");
  if (draft.id) {
    await updateDoc(doc(draftsCol(wsId), draft.id), {
      type: draft.type,
      body,
      tags: draft.tags ?? [],
      updatedAt: serverTimestamp(),
    });
    return draft.id;
  }
  const ref = await addDoc(draftsCol(wsId), {
    type: draft.type,
    body,
    tags: draft.tags ?? [],
    state: "draft",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteDraft(wsId: string, id: string) {
  await deleteDoc(doc(draftsCol(wsId), id));
}

/** Send a draft for review. The exact text submitted is what an admin approves. */
export async function submitDraft(ws: Workspace, uid: string, draft: UpdateDraft) {
  const reqRef = doc(collection(db, "publicationRequests"));
  const batch = writeBatch(db);
  batch.set(reqRef, {
    kind: "update",
    startupId: ws.id,
    ownerUid: uid,
    payload: {
      type: draft.type,
      body: draft.body,
      draftId: draft.id,
      startupName: ws.draftProfile.name,
    },
    status: "pending",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(draftsCol(ws.id), draft.id), {
    state: "submitted",
    requestId: reqRef.id,
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

/** Withdraw: cancels a pending request or removes the published copy. */
export async function withdrawUpdate(wsId: string, draft: UpdateDraft, publicId?: string | null, requestPending?: boolean) {
  if (requestPending && draft.requestId) {
    await updateDoc(doc(db, "publicationRequests", draft.requestId), { status: "withdrawn", updatedAt: serverTimestamp() });
  }
  if (publicId) {
    await deleteDoc(doc(db, "startupUpdates", publicId));
  }
  await updateDoc(doc(draftsCol(wsId), draft.id), { state: "withdrawn", updatedAt: serverTimestamp() });
}

// ─── Public reads ────────────────────────────────────────────────────────────

export type FeedPage = { items: PublicUpdate[]; cursor: QueryDocumentSnapshot<DocumentData> | null };

export async function getFeedPage(cursor: QueryDocumentSnapshot<DocumentData> | null, pageSize = 20): Promise<FeedPage> {
  const snaps = await getDocs(
    query(
      collection(db, "startupUpdates"),
      orderBy("publishedAt", "desc"),
      ...(cursor ? [startAfter(cursor)] : []),
      limit(pageSize)
    )
  );
  return {
    items: snaps.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PublicUpdate, "id">) })),
    cursor: snaps.docs.length === pageSize ? snaps.docs[snaps.docs.length - 1] : null,
  };
}

export async function getRecentUpdates(count = 4): Promise<PublicUpdate[]> {
  const page = await getFeedPage(null, count);
  return page.items;
}

export async function getUpdatesForStartup(startupId: string): Promise<PublicUpdate[]> {
  const snaps = await getDocs(query(collection(db, "startupUpdates"), where("startupId", "==", startupId), limit(100)));
  return snaps.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<PublicUpdate, "id">) }))
    .sort((a, b) => toMillis(b.publishedAt) - toMillis(a.publishedAt));
}

export async function getMilestonesForStartup(startupId: string): Promise<PublicMilestone[]> {
  const snaps = await getDocs(query(collection(db, "startupMilestones"), where("startupId", "==", startupId), limit(50)));
  return snaps.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<PublicMilestone, "id">) }))
    .sort((a, b) => a.taskId.localeCompare(b.taskId, undefined, { numeric: true }));
}

export async function withdrawMilestone(id: string) {
  await deleteDoc(doc(db, "startupMilestones", id));
}

export async function reportContent(input: {
  reporterUid: string;
  targetType: "update" | "milestone" | "startup";
  targetId: string;
  reason: string;
}) {
  await addDoc(collection(db, "contentReports"), {
    ...input,
    reason: input.reason.trim().slice(0, 1000),
    status: "open",
    createdAt: serverTimestamp(),
  });
}
