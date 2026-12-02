// lib/server/verifyToken.ts
// Server-only: verify a Firebase ID token from an Authorization header.
// Token verification needs only the project ID (Google's public keys are fetched
// by firebase-admin), so no service-account secret is required on the host.

import "server-only";
import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

function adminApp() {
  const existing = getApps().find((a) => a.name === "verifier");
  if (existing) return existing;
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error("Firebase project ID is not configured.");
  return initializeApp({ projectId }, "verifier");
}

export type VerifiedUser = { uid: string };

export async function verifyRequest(req: Request): Promise<VerifiedUser | null> {
  const header = req.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  try {
    const decoded = await getAuth(adminApp()).verifyIdToken(match[1]);
    return { uid: decoded.uid };
  } catch {
    return null;
  }
}
