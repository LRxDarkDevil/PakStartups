import { FieldValue, type DocumentData } from "firebase-admin/firestore";
import { createCanonicalLocation, isRegionId, type RegionId } from "../../lib/location";
import type { BatchOperation, DbMigration } from "./types";

const COLLECTIONS = ["startups", "matchProfiles", "events", "ecosystemOrgs"] as const;
type CollectionName = (typeof COLLECTIONS)[number];

function getLocationSource(collectionName: CollectionName, data: DocumentData): string | undefined {
  if (typeof data.city === "string" && data.city.trim()) return data.city.trim();
  if (collectionName === "events" && typeof data.location === "string" && data.location.trim()) {
    return data.location.trim();
  }
  return undefined;
}

function getRegionId(collectionName: CollectionName, data: DocumentData): RegionId | undefined {
  if (isRegionId(data.regionId)) return data.regionId;
  if (collectionName === "events" && data.isOnline === true) return "remote-online";
  return undefined;
}

function buildLocationPatch(collectionName: CollectionName, data: DocumentData): Record<string, unknown> | null {
  const canonical = createCanonicalLocation({
    regionId: getRegionId(collectionName, data),
    city: getLocationSource(collectionName, data),
  });

  const desired: Record<string, unknown> = {
    country: canonical.country,
    countryCode: canonical.countryCode,
    regionId: canonical.regionId,
    region: canonical.region,
  };

  const changed = Object.entries(desired).some(([key, value]) => data[key] !== value);
  if (!changed) return null;

  return {
    ...desired,
    locationMigratedAt: FieldValue.serverTimestamp(),
    locationMigrationVersion: 1,
  };
}

export const migration0001CanonicalRegions: DbMigration = {
  version: 1,
  id: "0001_canonical_regions",
  description: "Backfill canonical Pakistan location fields (country, countryCode, regionId, region) across collections.",
  rollbackNotes: "Additive fields only; safe to leave in place. Restore from pre-migration backup if exact prior region values are needed.",
  async up(ctx) {
    let scanned = 0;
    let updated = 0;
    let skipped = 0;
    let warnings = 0;
    const ops: BatchOperation[] = [];

    for (const collectionName of COLLECTIONS) {
      const snapshot = await ctx.db.collection(collectionName).get();
      for (const document of snapshot.docs) {
        scanned += 1;
        const patch = buildLocationPatch(collectionName, document.data());
        if (!patch) {
          skipped += 1;
          continue;
        }
        updated += 1;
        if (patch.regionId === "other-unknown") warnings += 1;
        ctx.log(`${collectionName}/${document.id} -> regionId=${String(patch.regionId)}`);
        ops.push((batch) => batch.update(document.ref, patch));
      }
    }

    await ctx.commitOps(ops);
    return { scanned, updated, skipped, warnings };
  },
};
