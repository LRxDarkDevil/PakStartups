// lib/services/publicProfiles.ts
// Public projection of a user. users/{uid} is private (email, preferences);
// only the fields below are ever publicly readable.

import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import type { UserProfile } from "@/lib/context/AuthContext";

export type PublicProfile = {
  uid: string;
  displayName: string;
  photoURL: string | null;
  bio: string;
  city: string;
  region: string;
  skills: string[];
  socialLinks: Record<string, string>;
};

export function toPublicProfile(profile: UserProfile): PublicProfile {
  const links: Record<string, string> = {};
  for (const [k, v] of Object.entries(profile.socialLinks ?? {})) {
    if (typeof v === "string" && /^https?:\/\//i.test(v)) links[k] = v.slice(0, 300);
  }
  return {
    uid: profile.uid,
    displayName: (profile.fullName ?? "").slice(0, 100),
    photoURL: profile.photoURL && /^https?:\/\//i.test(profile.photoURL) ? profile.photoURL.slice(0, 1000) : null,
    bio: (profile.bio ?? "").slice(0, 1000),
    city: (profile.city ?? "").slice(0, 120),
    region: (profile.region ?? "").slice(0, 80),
    skills: (profile.skills ?? []).slice(0, 30),
    socialLinks: links,
  };
}

/** Write (or remove, if the user chose a private profile) the public projection. */
export async function syncPublicProfile(profile: UserProfile): Promise<void> {
  const ref = doc(db, "publicProfiles", profile.uid);
  const vis = profile.privacyPrefs?.profileVisibility;
  if (vis && vis !== "Public") {
    await deleteDoc(ref).catch(() => undefined);
    return;
  }
  await setDoc(ref, { ...toPublicProfile(profile), updatedAt: serverTimestamp() });
}

export async function getPublicProfile(uid: string): Promise<PublicProfile | null> {
  const snap = await getDoc(doc(db, "publicProfiles", uid));
  return snap.exists() ? (snap.data() as PublicProfile) : null;
}
