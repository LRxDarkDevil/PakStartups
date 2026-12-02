// lib/services/startups.ts
// Public directory listings. Public reads always filter status == "approved"
// (firestore.rules only lets owners and admins read pending/rejected listings).
import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc,
  query, where, orderBy, limit, startAfter, serverTimestamp, increment,
  type QueryDocumentSnapshot, type DocumentData, type QueryConstraint, type QuerySnapshot,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import {
  createCanonicalLocation,
  type CanonicalLocation,
  type RegionId,
} from "@/lib/location";

export const STARTUP_RECORD_TYPES = [
  "verified",
  "community-submitted",
  "nominated",
  "testimonial-demo",
  "partner-sponsored",
] as const;

export type StartupRecordType = (typeof STARTUP_RECORD_TYPES)[number];

export type ProgressSnapshot = {
  done: number;
  applicable: number;
  guideVersion: string;
};

export type TeamMember = { name: string; role: string };

export type Startup = {
  id?: string;
  name: string;
  tagline?: string;
  desc: string;
  /** Self-declared stage. Legacy listings may hold MVP / Growth / Scaling. */
  stage: string;
  declaredStage?: string;
  city: string;
  country?: CanonicalLocation["country"];
  countryCode?: CanonicalLocation["countryCode"];
  regionId?: RegionId;
  region?: string;
  category: string;
  slug: string;
  logo: string;
  website?: string;
  linkedin?: string;
  links?: string[];
  ownerId: string;
  ownerName: string;
  status: "pending" | "approved" | "rejected";
  recordType?: StartupRecordType;
  isDemo?: boolean;
  views: number;
  teamSize?: string;
  founders?: string[];
  /** Named team members, only those who agreed to be listed. */
  team?: TeamMember[];
  helpTags?: string[];
  progressSnapshot?: ProgressSnapshot | null;
  lastPublicActivityAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
};

const COL = "startups";
const PAGE_SIZE = 100;
const MAX_PAGES = 30; // hard ceiling: 3,000 listings per request

const PUBLIC_RECORD_TYPES = new Set<StartupRecordType>([
  "verified",
  "community-submitted",
  "nominated",
  "partner-sponsored",
]);

type StartupDocument = Omit<Startup, "id">;

export function hydrateStartup(id: string, data: StartupDocument): Startup {
  const canonical = createCanonicalLocation({ regionId: data.regionId, city: data.city });
  return {
    id,
    ...data,
    country: data.country ?? canonical.country,
    countryCode: data.countryCode ?? canonical.countryCode,
    regionId: data.regionId ?? canonical.regionId,
    region: data.region ?? canonical.region,
  };
}

function isPublicDirectoryRecord(startup: Startup): boolean {
  if (startup.isDemo || startup.recordType === "testimonial-demo") return false;
  // Historical records predate origin metadata; keep them visible until audited.
  return startup.recordType === undefined || PUBLIC_RECORD_TYPES.has(startup.recordType);
}

/** Every approved, public listing, newest first. Pages through the whole collection. */
export async function getApprovedStartups(): Promise<Startup[]> {
  const out: Startup[] = [];
  let cursor: QueryDocumentSnapshot<DocumentData> | null = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const constraints: QueryConstraint[] = [
      where("status", "==", "approved"),
      orderBy("createdAt", "desc"),
      ...(cursor ? [startAfter(cursor)] : []),
      limit(PAGE_SIZE),
    ];
    const snaps: QuerySnapshot<DocumentData> = await getDocs(query(collection(db, COL), ...constraints));
    for (const d of snaps.docs) out.push(hydrateStartup(d.id, d.data() as StartupDocument));
    if (snaps.docs.length < PAGE_SIZE) break;
    cursor = snaps.docs[snaps.docs.length - 1];
  }
  return out.filter(isPublicDirectoryRecord);
}

/** A few recent approved listings, for the home page. */
export async function getRecentStartups(count = 6): Promise<Startup[]> {
  const snaps = await getDocs(
    query(collection(db, COL), where("status", "==", "approved"), orderBy("createdAt", "desc"), limit(count * 2))
  );
  return snaps.docs
    .map((d) => hydrateStartup(d.id, d.data() as StartupDocument))
    .filter(isPublicDirectoryRecord)
    .slice(0, count);
}

/** Public profile lookup. Only approved listings resolve. */
export async function getStartupBySlug(slug: string): Promise<Startup | null> {
  const snaps = await getDocs(
    query(collection(db, COL), where("slug", "==", slug), where("status", "==", "approved"), limit(1))
  );
  if (snaps.empty) return null;
  const d = snaps.docs[0];
  const startup = hydrateStartup(d.id, d.data() as StartupDocument);
  return isPublicDirectoryRecord(startup) ? startup : null;
}

/** Owner/admin lookup by id (includes pending listings the caller may read). */
export async function getStartupById(id: string): Promise<Startup | null> {
  try {
    const snap = await getDoc(doc(db, COL, id));
    return snap.exists() ? hydrateStartup(snap.id, snap.data() as StartupDocument) : null;
  } catch {
    return null;
  }
}

/** Listings owned by a user, any status. */
export async function getStartupsByOwner(uid: string): Promise<Startup[]> {
  const snaps = await getDocs(query(collection(db, COL), where("ownerId", "==", uid), limit(50)));
  return snaps.docs.map((d) => hydrateStartup(d.id, d.data() as StartupDocument));
}

/** Approved listings owned by a user, for their public profile. */
export async function getApprovedStartupsByOwner(uid: string): Promise<Startup[]> {
  const snaps = await getDocs(
    query(collection(db, COL), where("ownerId", "==", uid), where("status", "==", "approved"), limit(20))
  );
  return snaps.docs.map((d) => hydrateStartup(d.id, d.data() as StartupDocument)).filter(isPublicDirectoryRecord);
}

export async function incrementStartupViews(id: string) {
  await updateDoc(doc(db, COL, id), { views: increment(1) });
}

export function stageLabel(startup: Pick<Startup, "stage" | "declaredStage">): string {
  return startup.declaredStage || startup.stage || "";
}

export type StartupNomination = {
  id?: string;
  startupName: string;
  website: string;
  category: string;
  city: string;
  description: string;
  nominatorName: string;
  nominatorEmail: string;
  relationship: "Customer" | "Investor" | "Community Member" | "Employee" | "Other";
  evidenceUrl?: string;
  status: "pending_review" | "approved" | "rejected";
  createdAt?: unknown;
};

export async function nominateStartup(data: Omit<StartupNomination, "id" | "status" | "createdAt">) {
  return addDoc(collection(db, "startup_nominations"), {
    ...data,
    status: "pending_review",
    createdAt: serverTimestamp(),
  });
}
