import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TASKS, STAGES, TASK_IDS, NEVER_PUBLIC, mapLegacyStage } from "../lib/journey/tasks";
import { computeProgress, nextAction, validateTaskState, stageProgress, formatPercent, type TaskMap } from "../lib/journey/progress";

// 20 stable IDs, 5 per stage, all unique
assert.equal(TASKS.length, 20);
assert.equal(new Set(TASK_IDS).size, 20);
for (const s of STAGES) assert.equal(TASKS.filter((t) => t.stage === s.slug).length, 5, `stage ${s.slug} has 5 tasks`);
const expected = ["1.1","1.2","1.3","1.4","1.5","2.1","2.2","2.3","2.4","2.5","3.1","3.2","3.3","3.4","3.5","4.1","4.2","4.3","4.4","4.5"];
assert.deepEqual(TASK_IDS, expected);
assert.deepEqual([...NEVER_PUBLIC].sort(), ["2.5","3.1","3.2","3.3","3.4","3.5","4.2"]);

// firestore.rules must mirror the task id lists
const rules = readFileSync(join(process.cwd(), "firestore.rules"), "utf8");
for (const id of expected) assert.ok(rules.includes(`'${id}'`), `rules list task ${id}`);
assert.ok(rules.includes("['2.5', '3.1', '3.2', '3.3', '3.4', '3.5', '4.2']"), "rules neverPublic list matches");

// Progress: empty
const empty = computeProgress({});
assert.equal(empty.percent, 0);
assert.equal(empty.applicable, 20);

// 12 done, 2 N/A → 12/18 = 66
const t: TaskMap = {};
expected.slice(0, 12).forEach((id) => (t[id] = { status: "done" }));
t["3.2"] = { status: "not_applicable", naReason: "Not needed yet" };
t["3.3"] = { status: "not_applicable", naReason: "Not needed yet" };
// 3.2 was among the first 12 (now N/A); add one more done
t["4.1"] = { status: "done" };

const p = computeProgress(t);
assert.equal(p.done, 12);
assert.equal(p.notApplicable, 2);
assert.equal(p.applicable, 18);
assert.equal(p.percent, 66);

// Stage example: 3 done, 1 in progress, 1 N/A → 75%
const s: TaskMap = {
  "3.1": { status: "done" }, "3.2": { status: "done" }, "3.3": { status: "done" },
  "3.4": { status: "in_progress" }, "3.5": { status: "not_applicable", naReason: "n/a sector" },
};
assert.equal(stageProgress(s, "basics").percent, 75);

// All N/A → Not assessed
const allNa: TaskMap = {};
expected.forEach((id) => (allNa[id] = { status: "not_applicable", naReason: "xxx" }));
assert.equal(computeProgress(allNa).percent, null);
assert.equal(formatPercent(computeProgress(allNa)), "Not assessed");

// Next action
assert.equal(nextAction({}), "1.1");
assert.equal(nextAction({ "1.1": { status: "done" } }), "1.2");
assert.equal(nextAction({ "2.2": { status: "in_progress" } }, "2.2"), "2.2");
const stage12done: TaskMap = {};
["1.1","1.2","1.3","1.4","1.5","2.1","2.2","2.3","2.4","2.5"].forEach((id) => (stage12done[id] = { status: "done" }));
assert.equal(nextAction(stage12done), "3.1");
const allDone: TaskMap = {};
expected.forEach((id) => (allDone[id] = { status: "done" }));
assert.equal(nextAction(allDone), null);

// Validation rules
assert.equal(validateTaskState("1.1", { status: "not_applicable", naReason: "nope" }).ok, false, "1.1 cannot be N/A");
assert.equal(validateTaskState("3.2", { status: "not_applicable" }).ok, false, "N/A needs reason");
assert.equal(validateTaskState("3.2", { status: "not_applicable", naReason: "Not needed yet" }).ok, true);
assert.equal(validateTaskState("1.1", { status: "done" }).ok, false, "done needs text");
assert.equal(validateTaskState("1.1", { status: "done", note: "Students lack rides" }).ok, true);
assert.equal(validateTaskState("1.3", { status: "done", note: "x", count: 0 }).ok, false);
assert.equal(validateTaskState("1.3", { status: "done", note: "x", count: 12 }).ok, true);
assert.equal(validateTaskState("3.1", { status: "done" }).ok, false, "self-check needs confirmation");
assert.equal(validateTaskState("3.1", { status: "done", confirmed: true }).ok, true);
assert.equal(validateTaskState("3.3", { status: "in_progress", publicSummary: "my NTN" }).ok, false, "never-public rejects summary");
assert.equal(validateTaskState("2.2", { status: "done", links: ["javascript:alert(1)"] }).ok, false);
assert.equal(validateTaskState("2.2", { status: "done", links: ["https://example.com"] }).ok, true);

// Legacy stage mapping
assert.equal(mapLegacyStage("MVP"), "Building MVP");
assert.equal(mapLegacyStage("Idea"), "Idea");
assert.equal(mapLegacyStage("Growth"), null);

console.log("journey tests passed");
