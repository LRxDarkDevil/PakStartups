// Idempotent: writes publicProfiles/{uid} for every user whose profile is not private.
// Usage: npx tsx scripts/backfill-public-profiles.ts [--dry-run]
import { db, FieldValue } from "./lib/admin";

const dryRun = process.argv.includes("--dry-run");

async function main() {
  const users = await db.collection("users").get();
  let written = 0;
  let skipped = 0;
  for (const snap of users.docs) {
    const u = snap.data();
    const vis = u.privacyPrefs?.profileVisibility;
    if (vis && vis !== "Public") { skipped++; continue; }
    const links: Record<string, string> = {};
    for (const [k, v] of Object.entries(u.socialLinks ?? {})) {
      if (typeof v === "string" && /^https?:\/\//i.test(v)) links[k] = v.slice(0, 300);
    }
    const data = {
      uid: snap.id,
      displayName: String(u.fullName ?? "").slice(0, 100),
      photoURL: typeof u.photoURL === "string" && /^https?:\/\//i.test(u.photoURL) ? u.photoURL : null,
      bio: String(u.bio ?? "").slice(0, 1000),
      city: String(u.city ?? "").slice(0, 120),
      region: String(u.region ?? "").slice(0, 80),
      skills: Array.isArray(u.skills) ? u.skills.slice(0, 30) : [],
      socialLinks: links,
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (!dryRun) await db.collection("publicProfiles").doc(snap.id).set(data);
    written++;
  }
  console.log(`${dryRun ? "[dry run] " : ""}public profiles written: ${written}, private skipped: ${skipped}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
