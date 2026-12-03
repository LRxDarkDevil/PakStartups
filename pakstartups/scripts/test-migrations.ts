import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildDraftProfileFromStartup,
  CURRENT_STARTUP_SCHEMA_VERSION,
  normalizeStringArray,
  normalizeTeam,
  upgradeStartupRecord,
} from "../lib/migrations/legacyStartup";
import { MIGRATIONS, validateRegistry } from "./migrations";

// 1. Registry integrity: strictly sequential positive versions and unique IDs
validateRegistry(MIGRATIONS);
assert.ok(MIGRATIONS.length >= 3);
assert.equal(CURRENT_STARTUP_SCHEMA_VERSION, 2);

// 2. Legacy string & array normalization
assert.deepEqual(normalizeStringArray("Ali Khan, Sara Ahmed"), ["Ali Khan", "Sara Ahmed"]);
assert.deepEqual(normalizeStringArray([" Ali ", "", "Sara"]), ["Ali", "Sara"]);
assert.deepEqual(normalizeStringArray(null), []);

assert.deepEqual(normalizeTeam(undefined, "Muhammad, Ayesha"), [
  { name: "Muhammad", role: "" },
  { name: "Ayesha", role: "" },
]);
assert.deepEqual(normalizeTeam([{ name: "Muhammad", role: "CEO" }], "Ignored"), [
  { name: "Muhammad", role: "CEO" },
]);

// 3. Pre-revival startup upgrade (e.g. minimal legacy listing like vcarpool)
{
  const legacy = {
    name: "vcarpool",
    desc: "Campus carpooling across Lahore universities.",
    stage: "MVP",
    city: "Lahore",
    category: "Logistics",
    slug: "vcarpool",
    founders: "Muhammad, Bilal",
    status: "approved",
    ownerId: "uid_123",
  };
  const upgraded = upgradeStartupRecord(legacy);
  assert.equal(upgraded.country, "Pakistan");
  assert.equal(upgraded.countryCode, "PK");
  assert.equal(upgraded.regionId, "punjab");
  assert.equal(upgraded.region, "Punjab");
  assert.equal(upgraded.declaredStage, "Building MVP");
  assert.equal(upgraded.views, 0);
  assert.equal(upgraded.logo, "");
  assert.deepEqual(upgraded.founders, ["Muhammad", "Bilal"]);

  const draft = buildDraftProfileFromStartup(legacy);
  assert.equal(draft.name, "vcarpool");
  assert.equal(draft.declaredStage, "Building MVP");
  assert.equal(draft.regionId, "punjab");
  assert.deepEqual(draft.team, [
    { name: "Muhammad", role: "" },
    { name: "Bilal", role: "" },
  ]);
}

// 4. Ambiguous legacy stages & corrupted/unexpected field types never throw
{
  const weirdLegacy = {
    name: "   ",
    tagline: null,
    desc: 42,
    stage: "Growth",
    helpTags: ["feedback", "invalid-tag"],
  };
  const upgraded = upgradeStartupRecord(weirdLegacy);
  assert.equal(upgraded.declaredStage, undefined);
  assert.deepEqual(upgraded.helpTags, ["feedback"]);

  const draft = buildDraftProfileFromStartup(weirdLegacy);
  assert.equal(draft.name, "Untitled startup");
  assert.equal(draft.declaredStage, undefined);
  assert.equal(draft.tagline, undefined);
  assert.equal(draft.desc, undefined);
}

// 5. Firestore rules safety checks for legacy workspaces & migration ledger
{
  const rules = readFileSync(join(process.cwd(), "firestore.rules"), "utf8");
  assert.ok(
    rules.includes("allow get: if isAuth() && (resource == null || resource.data.ownerUid == request.auth.uid || isAdmin());"),
    "startupWorkspaces must allow get when resource == null so lazy workspace creation does not permission-fail"
  );
  assert.ok(
    rules.includes("'schemaVersion'"),
    "firestore.rules must permit schemaVersion on migrated startupWorkspaces"
  );
  assert.ok(
    rules.includes("match /_migrations/{migrationId}") && rules.includes("allow read, write: if false;"),
    "firestore.rules must lock down _migrations to Admin SDK only"
  );
}

console.log("All DB migration & legacy upgrade tests passed.");
