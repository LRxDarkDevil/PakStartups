import type { Firestore, WriteBatch } from "firebase-admin/firestore";

export type MigrationStats = {
  scanned: number;
  updated: number;
  skipped: number;
  warnings?: number;
};

export type BatchOperation = (batch: WriteBatch) => void;

export type MigrationContext = {
  db: Firestore;
  writeEnabled: boolean;
  log: (message: string, details?: Record<string, unknown>) => void;
  commitOps: (ops: BatchOperation[]) => Promise<void>;
};

export type DbMigration = {
  version: number;
  id: string;
  description: string;
  rollbackNotes: string;
  up: (ctx: MigrationContext) => Promise<MigrationStats>;
};

export type MigrationRecord = {
  id: string;
  version: number;
  description: string;
  status: "completed" | "failed";
  stats?: MigrationStats;
  error?: string;
  projectId?: string;
  appliedAt?: unknown;
};
