// lib/journey/progress.ts
// Pure progress calculations. No Firebase imports, so this is unit-testable.

import { STAGES, TASKS, getTask, type StageSlug } from "./tasks";

export type TaskStatus = "not_started" | "in_progress" | "done" | "not_applicable";

export const STATUS_LABEL: Record<TaskStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  done: "Done",
  not_applicable: "Not applicable",
};

export type TaskState = {
  status: TaskStatus;
  note?: string;
  links?: string[];
  count?: number | null;
  naReason?: string;
  confirmed?: boolean;
  publicSummary?: string;
  rev?: number;
};

export type TaskMap = Record<string, TaskState | undefined>;

export type Progress = {
  done: number;
  inProgress: number;
  notApplicable: number;
  applicable: number;
  total: number;
  /** null means "Not assessed" (every item marked N/A). */
  percent: number | null;
};

function statusOf(tasks: TaskMap, id: string): TaskStatus {
  return tasks[id]?.status ?? "not_started";
}

export function computeProgress(tasks: TaskMap, ids: string[] = TASKS.map((t) => t.id)): Progress {
  let done = 0;
  let inProgress = 0;
  let notApplicable = 0;
  for (const id of ids) {
    const s = statusOf(tasks, id);
    if (s === "done") done++;
    else if (s === "in_progress") inProgress++;
    else if (s === "not_applicable") notApplicable++;
  }
  const applicable = ids.length - notApplicable;
  return {
    done,
    inProgress,
    notApplicable,
    applicable,
    total: ids.length,
    percent: applicable === 0 ? null : Math.floor((100 * done) / applicable),
  };
}

export function stageProgress(tasks: TaskMap, stage: StageSlug): Progress {
  return computeProgress(
    tasks,
    TASKS.filter((t) => t.stage === stage).map((t) => t.id)
  );
}

export function formatPercent(p: Progress): string {
  return p.percent === null ? "Not assessed" : `${p.percent}%`;
}

/**
 * The next thing to work on: the last task the founder touched if it's still open,
 * otherwise the first unfinished task in journey order. Stage 3 items are skipped
 * while earlier stages are open, because they shouldn't block testing the idea.
 */
export function nextAction(tasks: TaskMap, lastTaskId?: string | null): string | null {
  if (lastTaskId) {
    const s = statusOf(tasks, lastTaskId);
    if (s === "in_progress") return lastTaskId;
  }
  const open = TASKS.filter((t) => {
    const s = statusOf(tasks, t.id);
    return s === "not_started" || s === "in_progress";
  });
  if (open.length === 0) return null;
  const nonBasics = open.find((t) => t.stage !== "basics");
  const earlyStagesOpen = open.some((t) => t.stage === "validate" || t.stage === "build");
  if (earlyStagesOpen && nonBasics) return nonBasics.id;
  return open[0].id;
}

export type ValidationResult = { ok: true } | { ok: false; error: string };

/** Rules for saving a task, shared by the editor and tests. */
export function validateTaskState(taskId: string, state: TaskState): ValidationResult {
  const task = getTask(taskId);
  if (!task) return { ok: false, error: "Unknown task." };

  if (state.status === "not_applicable") {
    if (!task.naAllowed) return { ok: false, error: "This step can't be marked not applicable." };
    if (!state.naReason || state.naReason.trim().length < 3) {
      return { ok: false, error: "Add a short reason for marking this not applicable." };
    }
  }

  if (task.neverPublic && (state.publicSummary?.trim() || (state.links && state.links.length > 0))) {
    return { ok: false, error: "This step is private and can't include public text or links." };
  }

  if (state.links) {
    for (const link of state.links) {
      if (!isSafeUrl(link)) return { ok: false, error: "Links must start with http:// or https://." };
    }
  }

  if (state.status === "done") {
    const hasNote = Boolean(state.note && state.note.trim().length > 0);
    switch (task.evidence) {
      case "self_check":
        if (!state.confirmed) return { ok: false, error: "Tick the confirmation box to mark this done." };
        break;
      case "count":
        if (state.count == null || state.count < 1) return { ok: false, error: "Enter how many people took part." };
        if (!hasNote) return { ok: false, error: "Write down what you learned." };
        break;
      case "link":
        if (!hasNote && !(state.links && state.links.length > 0)) {
          return { ok: false, error: "Add a link or a short description." };
        }
        break;
      case "summary":
        if (!hasNote) return { ok: false, error: "Write your answer before marking this done." };
        break;
    }
  }
  return { ok: true };
}

export function isSafeUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function countsFor(tasks: TaskMap) {
  const overall = computeProgress(tasks);
  const stages = Object.fromEntries(STAGES.map((s) => [s.slug, stageProgress(tasks, s.slug)]));
  return { overall, stages };
}
