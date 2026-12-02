import { collection, deleteDoc, doc, getDocs, limit, query, where } from "firebase/firestore";
import { GoogleAuthProvider, deleteUser, reauthenticateWithPopup, type User } from "firebase/auth";
import { db } from "@/lib/firebase/config";
import { listMyWorkspaces, getTasks } from "@/lib/services/workspace";
import { getStartupsByOwner } from "@/lib/services/startups";

async function deleteAll(path: string[], constraints: ReturnType<typeof where>[] = []) {
  // Loop in pages so large subcollections are fully removed.
  for (let i = 0; i < 50; i++) {
    const snaps = await getDocs(query(collection(db, path[0], ...path.slice(1)), ...constraints, limit(200)));
    if (snaps.empty) return;
    await Promise.all(snaps.docs.map((d) => deleteDoc(d.ref)));
    if (snaps.size < 200) return;
  }
}

/** Everything a member can download about themselves. */
export async function exportMyData(user: User, profile: unknown) {
  const workspaces = await listMyWorkspaces(user.uid);
  const withTasks = await Promise.all(workspaces.map(async (w) => ({ ...w, tasks: await getTasks(w.id) })));
  const listings = await getStartupsByOwner(user.uid);
  return {
    exportedAt: new Date().toISOString(),
    account: { uid: user.uid, email: user.email, displayName: user.displayName },
    profile,
    workspaces: withTasks,
    listings,
  };
}

/**
 * Deletes the member's workspaces, listings, published posts, profile and sign-in account.
 * Re-authenticates first because Firebase requires a recent sign-in to delete an account.
 */
export async function deleteMyAccount(user: User) {
  await reauthenticateWithPopup(user, new GoogleAuthProvider());
  const uid = user.uid;

  // Public posts reference ownerUid, so they go first.
  await deleteAll(["startupMilestones"], [where("ownerUid", "==", uid)]);
  await deleteAll(["startupUpdates"], [where("ownerUid", "==", uid)]);

  for (const ws of await listMyWorkspaces(uid)) {
    for (const sub of ["tasks", "activity", "updates"]) await deleteAll(["startupWorkspaces", ws.id, sub]);
    await deleteDoc(doc(db, "startupWorkspaces", ws.id));
  }
  for (const s of await getStartupsByOwner(uid)) {
    if (s.id) await deleteDoc(doc(db, "startups", s.id));
  }

  await deleteDoc(doc(db, "publicProfiles", uid)).catch(() => undefined);
  await deleteDoc(doc(db, "users", uid));
  await deleteUser(user);
}
