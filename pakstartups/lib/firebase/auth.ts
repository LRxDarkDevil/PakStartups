// lib/firebase/auth.ts
// Auth helper functions used across client components

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { createCanonicalLocation } from "@/lib/location";
import { auth, db } from "./config";

const googleProvider = new GoogleAuthProvider();

// ─── Email / Password ─────────────────────────────────────────────────────────

export async function registerWithEmail(email: string, password: string, fullName: string) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await ensureUserProfile(cred.user, { fullName });
  return cred.user;
}

export async function loginWithEmail(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

// ─── Google OAuth ─────────────────────────────────────────────────────────────

export async function loginWithGoogle() {
  const cred = await signInWithPopup(auth, googleProvider);
  // ensureUserProfile only creates the document when it doesn't exist yet.
  await ensureUserProfile(cred.user, { fullName: cred.user.displayName ?? "" });
  return cred.user;
}

// ─── Sign Out ─────────────────────────────────────────────────────────────────

export async function logout() {
  await signOut(auth);
}

export function onAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

// ─── User Profile ─────────────────────────────────────────────────────────────

async function ensureUserProfile(user: User, extra: { fullName: string }) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return;
  await setDoc(ref, {
    uid: user.uid,
    email: user.email,
    fullName: extra.fullName,
    photoURL: user.photoURL ?? null,
    role: "founder",
    ...createCanonicalLocation({ regionId: "other-unknown" }),
    bio: "",
    skills: [],
    socialLinks: {},
    savedStartupIds: [],
    savedOrganizationIds: [],
    savedEventIds: [],
    notificationPrefs: {
      email: true,
      events: true,
      updates: true,
    },
    privacyPrefs: {
      profileVisibility: "Public",
      emailVisibility: "Hidden",
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}
