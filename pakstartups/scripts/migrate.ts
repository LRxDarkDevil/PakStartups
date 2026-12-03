import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore, type Firestore } from "firebase-admin/firestore";
import dotenv from "dotenv";
import { MIGRATIONS, validateRegistry } from "./migrations";
import type { BatchOperation, DbMigration, MigrationRecord } from "./migrations/types";

dotenv.config({ path: ".env" });
dotenv.config({ path: ".env.local", override: true });

const MIGRATIONS_COLLECTION = "_migrations";
const BATCH_SIZE = 400;

type Command = "status" | "dry-run" | "up" | "help";

function parseArgs(argv: string[]) {
  const positionals = argv.filter((a) => !a.startsWith("-"));
  const cmd = (positionals[0] as Command | undefined) ?? "status";
  const toArg = argv.find((a) => a.startsWith("--to="));
  const onlyArg = argv.find((a) => a.startsWith("--only="));
  const force = argv.includes("--force");
  const toVersion = toArg ? Number(toArg.split("=")[1]) : undefined;
  const onlyId = onlyArg ? onlyArg.split("=")[1] : undefined;

  if (toArg && (!Number.isInteger(toVersion) || (toVersion ?? 0) <= 0)) {
    throw new Error(`Invalid --to value: ${toArg}`);
  }
  return { cmd, toVersion, onlyId, force };
}

function getAdminFirestore(): { db: Firestore; projectId?: string } {
  const projectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID ??
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ??
    process.env.FIREBASE_PROJECT_ID;

  if (getApps().length === 0) {
    const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");
    const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

    if (privateKey && clientEmail) {
      initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), projectId });
    } else if (serviceAccountJson && serviceAccountJson !== "{}") {
      initializeApp({ credential: cert(JSON.parse(serviceAccountJson)), projectId });
    } else {
      initializeApp({ credential: applicationDefault(), projectId });
    }
  }

  return { db: getFirestore(), projectId };
}

async function commitInBatches(db: Firestore, ops: BatchOperation[], writeEnabled: boolean) {
  if (!writeEnabled || ops.length === 0) return;
  for (let i = 0; i < ops.length; i += BATCH_SIZE) {
    const batch = db.batch();
    for (const op of ops.slice(i, i + BATCH_SIZE)) op(batch);
    await batch.commit();
  }
}

function selectMigrations(
  appliedIds: Set<string>,
  opts: { toVersion?: number; onlyId?: string; force: boolean }
): DbMigration[] {
  if (opts.onlyId) {
    const match = MIGRATIONS.find((m) => m.id === opts.onlyId);
    if (!match) throw new Error(`Unknown migration: ${opts.onlyId}`);
    if (!opts.force && appliedIds.has(match.id)) return [];
    return [match];
  }
  return MIGRATIONS.filter((m) => {
    if (opts.toVersion !== undefined && m.version > opts.toVersion) return false;
    return opts.force || !appliedIds.has(m.id);
  });
}

function printHelp() {
  console.log(`PakStartups DB Migration Runner

Usage:
  npm run migrate:status               Show applied vs pending migrations
  npm run migrate:dry-run              Preview pending migrations without writing
  npm run migrate:up                   Apply pending migrations and record in _migrations

Options:
  --to=<version>   Apply/preview up to migration version N
  --only=<id>      Run a single migration by id
  --force          Re-run migrations even if already recorded as completed
`);
}

async function main() {
  validateRegistry();
  const { cmd, toVersion, onlyId, force } = parseArgs(process.argv.slice(2));

  if (cmd === "help") {
    printHelp();
    return;
  }
  if (!["status", "dry-run", "up"].includes(cmd)) {
    printHelp();
    throw new Error(`Unknown command: ${cmd}`);
  }

  const { db, projectId } = getAdminFirestore();
  const ledgerSnap = await db.collection(MIGRATIONS_COLLECTION).get();
  const applied = new Map<string, MigrationRecord>();
  for (const docSnap of ledgerSnap.docs) {
    applied.set(docSnap.id, docSnap.data() as MigrationRecord);
  }

  const completedIds = new Set(
    [...applied.values()].filter((r) => r.status === "completed").map((r) => r.id)
  );

  if (cmd === "status") {
    console.log(`Project: ${projectId ?? "(default)"}`);
    for (const m of MIGRATIONS) {
      const rec = applied.get(m.id);
      const state = rec?.status ?? "pending";
      console.log(`  [${state.toUpperCase()}] v${m.version} ${m.id} — ${m.description}`);
    }
    return;
  }

  const writeEnabled = cmd === "up";
  const pending = selectMigrations(completedIds, { toVersion, onlyId, force });

  if (pending.length === 0) {
    console.log("No pending migrations.");
    return;
  }

  console.log(
    `Running ${pending.length} migration(s) in ${writeEnabled ? "WRITE" : "DRY-RUN"} mode (project=${projectId ?? "default"}).`
  );

  for (const migration of pending) {
    console.log(`\n→ v${migration.version} ${migration.id}: ${migration.description}`);
    try {
      const stats = await migration.up({
        db,
        writeEnabled,
        log: (message, details) => {
          const prefix = writeEnabled ? "  [WRITE]" : "  [DRY-RUN]";
          if (details) console.log(`${prefix} ${message}`, details);
          else console.log(`${prefix} ${message}`);
        },
        commitOps: (ops) => commitInBatches(db, ops, writeEnabled),
      });

      console.log(`  Stats:`, stats);

      if (writeEnabled) {
        await db.collection(MIGRATIONS_COLLECTION).doc(migration.id).set({
          id: migration.id,
          version: migration.version,
          description: migration.description,
          status: "completed",
          stats,
          projectId: projectId ?? null,
          appliedAt: FieldValue.serverTimestamp(),
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (writeEnabled) {
        await db.collection(MIGRATIONS_COLLECTION).doc(migration.id).set({
          id: migration.id,
          version: migration.version,
          description: migration.description,
          status: "failed",
          error: message,
          projectId: projectId ?? null,
          appliedAt: FieldValue.serverTimestamp(),
        });
      }
      throw err;
    }
  }

  console.log(`\nDone (${writeEnabled ? "applied" : "dry-run"}).`);
}

main().catch((err) => {
  console.error("Migration runner failed:", err);
  process.exitCode = 1;
});
