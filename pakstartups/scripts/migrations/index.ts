import { migration0001CanonicalRegions } from "./0001_canonical_regions";
import { migration0002BackfillPublicProfiles } from "./0002_backfill_public_profiles";
import { migration0003RevivalStartupWorkspacesAndSlugs } from "./0003_revival_startup_workspaces_and_slugs";
import type { DbMigration } from "./types";

export const MIGRATIONS: DbMigration[] = [
  migration0001CanonicalRegions,
  migration0002BackfillPublicProfiles,
  migration0003RevivalStartupWorkspacesAndSlugs,
];

export function validateRegistry(migrations: DbMigration[] = MIGRATIONS) {
  const seenVersions = new Set<number>();
  const seenIds = new Set<string>();
  let prevVersion = 0;

  for (const m of migrations) {
    if (!Number.isInteger(m.version) || m.version <= 0) {
      throw new Error(`Invalid migration version on ${m.id}: ${m.version}`);
    }
    if (m.version <= prevVersion) {
      throw new Error(`Migrations must be strictly ordered by version (${m.id} has ${m.version} after ${prevVersion})`);
    }
    if (seenVersions.has(m.version)) throw new Error(`Duplicate migration version: ${m.version}`);
    if (seenIds.has(m.id)) throw new Error(`Duplicate migration id: ${m.id}`);
    seenVersions.add(m.version);
    seenIds.add(m.id);
    prevVersion = m.version;
  }
}
