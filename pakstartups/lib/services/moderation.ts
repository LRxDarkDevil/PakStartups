// lib/services/moderation.ts
// Admin-only: review the moderation queue. Rules enforce isAdmin() on every write here.

import {
  addDoc, collection, doc, getDoc, getDocs, limit, query, serverTimestamp,
  updateDoc, where, writeBatch,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { getTask } from "@/lib/journey/tasks";
import { toMillis, type PublicationRequest } from "./workspace";

export async function listPendingRequests(): Promise<PublicationRequest[]> {
  const snaps = await getDocs(query(collection(db, "publicationRequests"), where("status", "==", "pending"), limit(200)));
  return snaps.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<PublicationRequest, "id">) }))
    .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
}

async function notify(adminUid: string, toUid: string, title: string, message: string, link: string) {
  if (adminUid === toUid) return; // rules disallow self-notifications
  await addDoc(collection(db, "notifications"), {
    fromUid: adminUid,
    toUid,
    type: "moderation",
    text: `${title}. ${message}`,
    link,
    read: false,
    createdAt: serverTimestamp(),
  });
}

export async function approveRequest(req: PublicationRequest, adminUid: string) {
  const startupSnap = await getDoc(doc(db, "startups", req.startupId));
  const startup = startupSnap.exists() ? startupSnap.data() : null;

  if ((req.kind === "milestone" || req.kind === "update") && (!startup || startup.status !== "approved")) {
    throw new Error("Approve the startup's listing first. Milestones and updates only appear on approved listings.");
  }

  const batch = writeBatch(db);
  let publicId: string | undefined;

  if (req.kind === "milestone") {
    const ref = doc(collection(db, "startupMilestones"));
    publicId = ref.id;
    batch.set(ref, {
      startupId: req.startupId,
      ownerUid: req.ownerUid,
      taskId: req.payload.taskId,
      taskTitle: getTask(req.payload.taskId)?.title ?? req.payload.taskTitle ?? "",
      summary: req.payload.summary,
      publishedAt: serverTimestamp(),
    });
    batch.update(doc(db, "startups", req.startupId), { lastPublicActivityAt: serverTimestamp() });
  } else if (req.kind === "update") {
    const ref = doc(collection(db, "startupUpdates"));
    publicId = ref.id;
    batch.set(ref, {
      startupId: req.startupId,
      ownerUid: req.ownerUid,
      startupName: startup?.name ?? req.payload.startupName ?? "",
      startupSlug: startup?.slug ?? "",
      stage: startup?.declaredStage || startup?.stage || "",
      city: startup?.city ?? "",
      regionId: startup?.regionId ?? "",
      type: req.payload.type,
      body: req.payload.body,
      tags: [],
      publishedAt: serverTimestamp(),
    });
    batch.update(doc(db, "startups", req.startupId), { lastPublicActivityAt: serverTimestamp() });
  } else if (req.kind === "claim") {
    if (!startup) throw new Error("That listing no longer exists.");
    batch.update(doc(db, "startups", req.startupId), {
      ownerId: req.ownerUid,
      ownerName: req.payload.claimantName ?? startup.ownerName ?? "",
      updatedAt: serverTimestamp(),
    });
  }

  batch.update(doc(db, "publicationRequests", req.id), {
    status: "approved",
    ...(publicId ? { publicId } : {}),
    decidedAt: serverTimestamp(),
    decidedBy: adminUid,
    updatedAt: serverTimestamp(),
  });
  await batch.commit();

  const name = startup?.name ?? req.payload.startupName ?? "your startup";
  const what = req.kind === "claim" ? "claim" : req.kind;
  await notify(adminUid, req.ownerUid, `Your ${what} was approved`, `${name}: it's now live.`, `/dashboard/startups/${req.startupId}`).catch(() => undefined);
}

export async function rejectRequest(req: PublicationRequest, adminUid: string, reason: string) {
  const text = reason.trim();
  if (text.length < 3) throw new Error("Give the founder a short reason so they can fix it.");
  await updateDoc(doc(db, "publicationRequests", req.id), {
    status: "rejected",
    reason: text.slice(0, 500),
    decidedAt: serverTimestamp(),
    decidedBy: adminUid,
    updatedAt: serverTimestamp(),
  });
  const what = req.kind === "claim" ? "claim" : req.kind;
  await notify(adminUid, req.ownerUid, `Changes requested on your ${what}`, text.slice(0, 200), `/dashboard/startups/${req.startupId}`).catch(() => undefined);
}

export type ContentReport = {
  id: string;
  reporterUid: string;
  targetType: "update" | "milestone" | "startup";
  targetId: string;
  reason: string;
  status: "open" | "resolved";
  createdAt?: { toDate?: () => Date };
};

export async function listOpenReports(): Promise<ContentReport[]> {
  const snaps = await getDocs(query(collection(db, "contentReports"), where("status", "==", "open"), limit(200)));
  return snaps.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContentReport, "id">) }));
}

export async function resolveReport(report: ContentReport, removeContent: boolean) {
  const batch = writeBatch(db);
  if (removeContent) {
    if (report.targetType === "update") batch.delete(doc(db, "startupUpdates", report.targetId));
    if (report.targetType === "milestone") batch.delete(doc(db, "startupMilestones", report.targetId));
    if (report.targetType === "startup") batch.update(doc(db, "startups", report.targetId), { status: "rejected" });
  }
  batch.update(doc(db, "contentReports", report.id), { status: "resolved", resolvedAt: serverTimestamp() });
  await batch.commit();
}

export type Nomination = {
  id: string;
  startupName: string;
  website?: string;
  category?: string;
  city?: string;
  description?: string;
  nominatorName?: string;
  relationship?: string;
  status: string;
};

export async function listPendingNominations(): Promise<Nomination[]> {
  const snaps = await getDocs(query(collection(db, "startup_nominations"), where("status", "==", "pending_review"), limit(100)));
  return snaps.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Nomination, "id">) }));
}

export async function closeNomination(id: string, status: "approved" | "rejected") {
  await updateDoc(doc(db, "startup_nominations", id), { status, reviewedAt: serverTimestamp() });
}
