import { FieldValue } from "firebase-admin/firestore";
import { GUIDE_VERSION } from "../../lib/journey/tasks";
import {
  buildDraftProfileFromStartup,
  CURRENT_STARTUP_SCHEMA_VERSION,
  CURRENT_WORKSPACE_SCHEMA_VERSION,
  upgradeStartupRecord,
} from "../../lib/migrations/legacyStartup";
import { slugify } from "../../lib/validations/startup";
import type { BatchOperation, DbMigration } from "./types";

function cleanObject<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[k] = v;
  return out as T;
}

export const migration0003RevivalStartupWorkspacesAndSlugs: DbMigration = {
  version: 3,
  id: "0003_revival_startup_workspaces_and_slugs",
  description:
    "Upgrade legacy startups to schema v2, reserve missing startupSlugs, and backfill private startupWorkspaces for existing owners.",
  rollbackNotes:
    "Workspaces and slug reservations created for legacy startups can be deleted safely without affecting the original startups/{id} listing.",
  async up(ctx) {
    const [startupsSnap, workspacesSnap, slugsSnap] = await Promise.all([
      ctx.db.collection("startups").get(),
      ctx.db.collection("startupWorkspaces").select().get(),
      ctx.db.collection("startupSlugs").get(),
    ]);

    const existingWorkspaces = new Set(workspacesSnap.docs.map((d) => d.id));
    const claimedSlugs = new Map<string, string>();
    for (const d of slugsSnap.docs) {
      const startupId = d.data().startupId;
      if (typeof startupId === "string") claimedSlugs.set(d.id, startupId);
    }

    let scanned = 0;
    let updated = 0;
    let skipped = 0;
    let warnings = 0;
    const ops: BatchOperation[] = [];

    for (const snap of startupsSnap.docs) {
      scanned += 1;
      const data = snap.data();
      const upgraded = upgradeStartupRecord(data);
      const startupPatch: Record<string, unknown> = {};

      // Normalize legacy fields only when different or schemaVersion is behind.
      if (data.schemaVersion !== CURRENT_STARTUP_SCHEMA_VERSION) {
        startupPatch.schemaVersion = CURRENT_STARTUP_SCHEMA_VERSION;
      }
      if (typeof data.founders === "string" || (data.founders !== undefined && !Array.isArray(data.founders))) {
        startupPatch.founders = upgraded.founders;
      }
      if (typeof data.views !== "number" || !Number.isFinite(data.views)) {
        startupPatch.views = upgraded.views;
      }
      if (typeof data.logo !== "string") {
        startupPatch.logo = upgraded.logo;
      }
      if (data.country !== upgraded.country) startupPatch.country = upgraded.country;
      if (data.countryCode !== upgraded.countryCode) startupPatch.countryCode = upgraded.countryCode;
      if (data.regionId !== upgraded.regionId) startupPatch.regionId = upgraded.regionId;
      if (data.region !== upgraded.region) startupPatch.region = upgraded.region;
      if (!data.declaredStage && upgraded.declaredStage) {
        startupPatch.declaredStage = upgraded.declaredStage;
      }

      // Ensure slug exists and has a startupSlugs/{slug} reservation.
      const ownerId = typeof data.ownerId === "string" ? data.ownerId.trim() : "";
      const isSeedDemo = data.isDemo === true && ownerId === "seed";

      let slug = upgraded.slug;
      if (!slug && upgraded.name) {
        const base = slugify(upgraded.name) || "startup";
        for (let i = 0; i < 20; i++) {
          const candidate = i === 0 ? base : `${base.slice(0, 76)}-${i + 1}`;
          const holder = claimedSlugs.get(candidate);
          if (!holder || holder === snap.id) {
            slug = candidate;
            break;
          }
        }
        if (slug) startupPatch.slug = slug;
      }

      let didChange = false;

      if (slug && ownerId && !isSeedDemo) {
        const holder = claimedSlugs.get(slug);
        if (!holder) {
          claimedSlugs.set(slug, snap.id);
          const slugRef = ctx.db.collection("startupSlugs").doc(slug);
          ctx.log(`startupSlugs/${slug} <- reserve for startups/${snap.id}`);
          ops.push((batch) =>
            batch.set(slugRef, {
              startupId: snap.id,
              ownerUid: ownerId,
              createdAt: FieldValue.serverTimestamp(),
            })
          );
          didChange = true;
        } else if (holder !== snap.id) {
          warnings += 1;
          ctx.log(`WARNING: slug "${slug}" on startups/${snap.id} is already claimed by ${holder}`);
        }
      }

      if (Object.keys(startupPatch).length > 0) {
        startupPatch.updatedAt = FieldValue.serverTimestamp();
        ctx.log(`startups/${snap.id} <- upgrade fields`, { fields: Object.keys(startupPatch) });
        ops.push((batch) => batch.update(snap.ref, startupPatch));
        didChange = true;
      }

      // Backfill missing private workspace for real owner listings.
      if (ownerId && !isSeedDemo && !existingWorkspaces.has(snap.id)) {
        existingWorkspaces.add(snap.id);
        const wsRef = ctx.db.collection("startupWorkspaces").doc(snap.id);
        const draftProfile = cleanObject(buildDraftProfileFromStartup(data));
        ctx.log(`startupWorkspaces/${snap.id} <- create workspace for owner ${ownerId}`);
        ops.push((batch) =>
          batch.set(wsRef, {
            ownerUid: ownerId,
            draftProfile,
            guideVersion: GUIDE_VERSION,
            lastTaskId: null,
            counts: { done: 0, applicable: 20, notApplicable: 0, inProgress: 0 },
            shareProgress: false,
            schemaVersion: CURRENT_WORKSPACE_SCHEMA_VERSION,
            lastActivityAt: data.updatedAt ?? data.createdAt ?? FieldValue.serverTimestamp(),
            createdAt: data.createdAt ?? FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          })
        );
        didChange = true;
      }

      if (didChange) updated += 1;
      else skipped += 1;
    }

    await ctx.commitOps(ops);
    return { scanned, updated, skipped, warnings };
  },
};
