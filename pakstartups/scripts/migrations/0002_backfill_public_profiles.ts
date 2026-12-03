import { FieldValue } from "firebase-admin/firestore";
import type { BatchOperation, DbMigration } from "./types";

export const migration0002BackfillPublicProfiles: DbMigration = {
  version: 2,
  id: "0002_backfill_public_profiles",
  description: "Create publicProfiles/{uid} projections for existing non-private user documents that lack one.",
  rollbackNotes: "Delete created documents in publicProfiles/ if reverting to pre-R0 rules.",
  async up(ctx) {
    const [usersSnap, existingPublicSnap] = await Promise.all([
      ctx.db.collection("users").get(),
      ctx.db.collection("publicProfiles").select().get(),
    ]);
    const existingIds = new Set(existingPublicSnap.docs.map((d) => d.id));

    let scanned = 0;
    let updated = 0;
    let skipped = 0;
    const ops: BatchOperation[] = [];

    for (const snap of usersSnap.docs) {
      scanned += 1;
      const u = snap.data();
      const vis = u.privacyPrefs?.profileVisibility;
      if ((vis && vis !== "Public") || existingIds.has(snap.id)) {
        skipped += 1;
        continue;
      }

      const links: Record<string, string> = {};
      for (const [k, v] of Object.entries(u.socialLinks ?? {})) {
        if (typeof v === "string" && /^https?:\/\//i.test(v)) links[k] = v.slice(0, 300);
      }

      const payload = {
        uid: snap.id,
        displayName: String(u.fullName ?? "").slice(0, 100),
        photoURL: typeof u.photoURL === "string" && /^https?:\/\//i.test(u.photoURL) ? u.photoURL.slice(0, 1000) : null,
        bio: String(u.bio ?? "").slice(0, 1000),
        city: String(u.city ?? "").slice(0, 120),
        region: String(u.region ?? "").slice(0, 80),
        skills: Array.isArray(u.skills) ? u.skills.slice(0, 30) : [],
        socialLinks: links,
        updatedAt: FieldValue.serverTimestamp(),
      };

      ctx.log(`publicProfiles/${snap.id} <- create from users/${snap.id}`);
      updated += 1;
      const ref = ctx.db.collection("publicProfiles").doc(snap.id);
      ops.push((batch) => batch.set(ref, payload));
    }

    await ctx.commitOps(ops);
    return { scanned, updated, skipped };
  },
};
