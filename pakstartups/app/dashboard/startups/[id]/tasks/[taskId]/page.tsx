"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { User } from "firebase/auth";
import { ArrowLeft, ArrowRight, Eye, Lock, Plus, X } from "lucide-react";
import { RequireAuth } from "@/components/journey/RequireAuth";
import { useWorkspace, type WorkspaceData } from "@/components/journey/useWorkspace";
import { WorkspaceError, WorkspaceShell } from "@/components/journey/WorkspaceShell";
import { TaskGuide } from "@/components/journey/TaskGuide";
import { Container } from "@/components/ui/PageHeader";
import { Badge, StatusBadge, StatusIcon } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { EmptyState, ErrorState, Notice, PageLoading } from "@/components/ui/States";
import { LinkButton } from "@/components/ui/Button";
import { STAGES, TASKS, getTask, stageOfTask, type JourneyTask } from "@/lib/journey/tasks";
import { STATUS_LABEL, validateTaskState, type TaskState, type TaskStatus } from "@/lib/journey/progress";
import {
  ConflictError,
  refreshSnapshotIfShared,
  requestMilestone,
  saveTask,
} from "@/lib/services/workspace";
import { track } from "@/lib/analytics";
import { GUIDE_VERSION } from "@/lib/journey/tasks";
import { cn } from "@/lib/cn";

const EMPTY: TaskState = { status: "not_started", note: "", links: [], count: null, naReason: "", confirmed: false, publicSummary: "" };

function sameState(a: TaskState, b: TaskState) {
  return JSON.stringify({ ...EMPTY, ...a, rev: 0 }) === JSON.stringify({ ...EMPTY, ...b, rev: 0 });
}

function JourneySidebar({ data, currentId }: { data: WorkspaceData; currentId: string }) {
  const base = `/dashboard/startups/${data.workspace.id}`;
  return (
    <nav aria-label="All steps" className="hidden lg:block lg:sticky lg:top-24 lg:self-start">
      {STAGES.map((s) => (
        <div key={s.slug} className="mb-4">
          <p className="mb-1 px-3 text-xs font-semibold text-muted">
            {s.number}. {s.title}
          </p>
          <ul>
            {TASKS.filter((t) => t.stage === s.slug).map((t) => {
              const status = data.tasks[t.id]?.status ?? "not_started";
              const current = t.id === currentId;
              return (
                <li key={t.id}>
                  <Link
                    href={`${base}/tasks/${t.id}`}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "flex min-h-9 items-center gap-2.5 rounded-xl px-3 text-sm",
                      current ? "bg-mint font-semibold text-emerald-deep" : "text-ink-soft hover:bg-sand"
                    )}
                  >
                    <StatusIcon status={status} className={status === "done" ? "text-emerald" : "text-muted"} />
                    <span className="sr-only">{STATUS_LABEL[status]}:</span>
                    <span className="truncate">
                      {t.id} {t.title}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function TaskEditor({ data, task, onSaved }: { data: WorkspaceData; task: JourneyTask; onSaved: (d: WorkspaceData) => void }) {
  const saved = data.tasks[task.id];
  const initial: TaskState = useMemo(() => ({ ...EMPTY, ...saved }), [saved]);
  const [form, setForm] = useState<TaskState>(initial);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<"idle" | "saved" | "error" | "conflict">("idle");
  const [error, setError] = useState("");
  const [linkDraft, setLinkDraft] = useState("");
  const [publishState, setPublishState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const [publishError, setPublishError] = useState("");

  const dirty = !sameState(form, initial);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch: Partial<TaskState>) => {
    setForm((f) => ({ ...f, ...patch }));
    setStatus("idle");
    setError("");
  };

  const addLink = () => {
    const v = linkDraft.trim();
    if (!v) return;
    if (!/^https?:\/\//i.test(v)) return setError("Links start with http:// or https://.");
    if ((form.links ?? []).length >= 5) return setError("You can add up to 5 links.");
    set({ links: [...(form.links ?? []), v] });
    setLinkDraft("");
  };

  const save = async () => {
    const check = validateTaskState(task.id, form);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const prev = saved?.status ?? "not_started";
      const result = await saveTask(data.workspace.id, task.id, form, data.tasks, saved?.rev ?? 0);
      const nextData: WorkspaceData = {
        ...data,
        tasks: result.tasks,
        workspace: { ...data.workspace, lastTaskId: task.id },
      };
      onSaved(nextData);
      setStatus("saved");
      if (prev !== form.status) {
        const props = { task_id: task.id, stage: task.stage, status: form.status, guide_version: GUIDE_VERSION };
        if (form.status === "done") track("task_completed", props);
        else if (prev === "done") track("task_reopened", props);
        else if (prev === "not_started") track("task_started", props);
      }
      refreshSnapshotIfShared(data.workspace, result.tasks, Boolean(data.listing)).catch(() => undefined);
    } catch (err) {
      if (err instanceof ConflictError) {
        setStatus("conflict");
        setError(err.message);
      } else {
        setStatus("error");
        setError(err instanceof Error && err.message && !/permission|network|firestore/i.test(err.message) ? err.message : "Your changes didn't save. Check your connection and try again; nothing you typed has been lost.");
      }
    } finally {
      setSaving(false);
    }
  };

  const pendingMilestone = data.requests.find((r) => r.kind === "milestone" && r.payload.taskId === task.id && r.status === "pending");
  const listingLive = data.listing?.status === "approved";
  const canRequestPublish =
    !task.neverPublic && saved?.status === "done" && Boolean(saved?.publicSummary?.trim()) && !dirty && !pendingMilestone;

  const requestPublish = async () => {
    if (!saved?.publicSummary) return;
    setPublishState("busy");
    setPublishError("");
    try {
      await requestMilestone(data.workspace, data.workspace.ownerUid, task.id, saved.publicSummary);
      track("milestone_publication_requested", { task_id: task.id, stage: task.stage });
      setPublishState("sent");
    } catch (err) {
      setPublishState("error");
      setPublishError(err instanceof Error ? err.message : "That didn't go through. Try again.");
    }
  };

  const statuses: TaskStatus[] = ["not_started", "in_progress", "done", ...(task.naAllowed ? (["not_applicable"] as TaskStatus[]) : [])];

  return (
    <div className="space-y-6">
      <section aria-labelledby="work-heading" className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-7">
        <h2 id="work-heading" className="font-display text-xl font-semibold text-ink">
          Your work
        </h2>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <Lock aria-hidden="true" className="h-3.5 w-3.5" /> Private. Only you can see this.
        </p>

        <fieldset className="mt-5">
          <legend className="text-sm font-semibold text-ink">Status</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {statuses.map((s) => (
              <label
                key={s}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium",
                  form.status === s ? "border-emerald bg-mint text-emerald-deep" : "border-line-strong text-ink-soft hover:border-ink-soft"
                )}
              >
                <input type="radio" name="status" value={s} checked={form.status === s} onChange={() => set({ status: s })} className="sr-only" />
                <StatusIcon status={s} />
                {s === "not_applicable" && task.naHint ? task.naHint : STATUS_LABEL[s]}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-6 space-y-5">
          {form.status === "not_applicable" && (
            <Field label="Why doesn't this apply yet?" hint="You can come back to it when things change.">
              {(p) => <Input {...p} value={form.naReason ?? ""} maxLength={500} onChange={(e) => set({ naReason: e.target.value })} />}
            </Field>
          )}

          {task.evidence === "count" && (
            <Field label={task.countLabel ?? "How many"}>
              {(p) => (
                <Input
                  {...p}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  className="max-w-[10rem]"
                  value={form.count ?? ""}
                  onChange={(e) => set({ count: e.target.value === "" ? null : Math.max(0, Math.floor(Number(e.target.value))) })}
                />
              )}
            </Field>
          )}

          <Field label={task.prompt} optional={task.evidence === "self_check" || task.evidence === "link"}>
            {(p) => <Textarea {...p} rows={6} maxLength={4000} value={form.note ?? ""} onChange={(e) => set({ note: e.target.value })} />}
          </Field>

          {task.evidence === "link" && !task.neverPublic && (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-ink">Links</p>
              {(form.links ?? []).length > 0 && (
                <ul className="space-y-1.5">
                  {(form.links ?? []).map((l, i) => (
                    <li key={`${l}-${i}`} className="flex items-center gap-2 text-sm">
                      <span className="min-w-0 flex-1 truncate rounded-xl bg-sand px-3 py-2 text-ink-soft">{l}</span>
                      <button
                        type="button"
                        onClick={() => set({ links: (form.links ?? []).filter((_, j) => j !== i) })}
                        aria-label={`Remove link ${l}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-danger"
                      >
                        <X aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex gap-2">
                <label htmlFor="link-input" className="sr-only">
                  Add a link
                </label>
                <Input
                  id="link-input"
                  type="url"
                  placeholder="https://"
                  value={linkDraft}
                  onChange={(e) => setLinkDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addLink();
                    }
                  }}
                />
                <Button variant="secondary" onClick={addLink}>
                  <Plus aria-hidden="true" className="h-4 w-4" /> Add
                </Button>
              </div>
              <p className="text-xs text-muted">Don&apos;t link to anything with personal data about your users or interviewees.</p>
            </div>
          )}

          {task.evidence === "self_check" && (
            <label className="flex items-start gap-3 rounded-2xl border border-line px-4 py-3">
              <input
                type="checkbox"
                checked={Boolean(form.confirmed)}
                onChange={(e) => set({ confirmed: e.target.checked })}
                className="mt-0.5 h-5 w-5 accent-emerald"
              />
              <span className="text-sm text-ink-soft">
                <span className="font-semibold text-ink">I&apos;ve looked into this and know where I stand.</span> Tick this to mark the step done. No documents needed.
              </span>
            </label>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-line pt-5">
          <Button onClick={save} loading={saving} disabled={!dirty && status !== "error"}>
            Save
          </Button>
          <p className="text-sm text-muted" aria-live="polite">
            {saving ? "Saving…" : status === "saved" && !dirty ? "Saved" : dirty ? "Unsaved changes" : ""}
          </p>
        </div>
        {error && (
          <div className="mt-4">
            <ErrorState message={error} onRetry={status === "conflict" ? () => window.location.reload() : status === "error" ? save : undefined} />
          </div>
        )}
      </section>

      {task.neverPublic ? (
        <Notice>
          <span className="font-semibold">This step stays private.</span> Legal, tax and money steps are never published, and the share-progress number only ever shows a total.
        </Notice>
      ) : (
        <section aria-labelledby="share-heading" className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-7">
          <h2 id="share-heading" className="font-display text-xl font-semibold text-ink">
            Share it as a milestone <span className="text-base font-normal text-muted">(optional)</span>
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            Write a short version you&apos;d be happy for anyone to read. Your notes above are never shown. A moderator checks it before it appears on your listing.
          </p>
          <Field label="Public summary" className="mt-4" hint="No names, phone numbers or private details about other people.">
            {(p) => (
              <Textarea {...p} rows={3} maxLength={600} value={form.publicSummary ?? ""} onChange={(e) => set({ publicSummary: e.target.value })} />
            )}
          </Field>

          <div className="mt-4 rounded-2xl border border-dashed border-line-strong bg-paper p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">
              <Eye aria-hidden="true" className="h-3.5 w-3.5" /> What visitors would see
            </p>
            {form.publicSummary?.trim() ? (
              <div className="mt-2">
                <p className="text-sm font-semibold text-ink">
                  {data.workspace.draftProfile.name} · {task.title}
                </p>
                <p className="mt-1 whitespace-pre-line text-sm text-ink-soft">{form.publicSummary}</p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted">Nothing. Write a summary to preview it.</p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={requestPublish} loading={publishState === "busy"} disabled={!canRequestPublish || publishState === "sent"}>
              Send for review
            </Button>
            <p className="text-sm text-muted" aria-live="polite">
              {publishState === "sent" || pendingMilestone
                ? "Sent. We'll let you know when it's reviewed."
                : saved?.status !== "done"
                  ? "Mark the step done and save before sharing it."
                  : dirty
                    ? "Save your changes first."
                    : !saved?.publicSummary?.trim()
                      ? "Write and save a public summary first."
                      : !listingLive
                        ? "It'll appear once your listing is approved."
                        : ""}
            </p>
          </div>
          {publishError && (
            <div className="mt-3">
              <ErrorState message={publishError} />
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function TaskPageInner({ user }: { user: User }) {
  const { id, taskId } = useParams<{ id: string; taskId: string }>();
  const { data, setData, error, loading, reload } = useWorkspace(id, user.uid);
  const task = getTask(taskId);

  if (!task) {
    return (
      <Container className="py-14">
        <EmptyState title="That step doesn't exist" action={<LinkButton href={`/dashboard/startups/${id}`}>See all steps</LinkButton>} />
      </Container>
    );
  }
  if (loading && !data) return <PageLoading label="Loading step" />;
  if (error || !data) return <WorkspaceError error={error ?? "load_failed"} onRetry={reload} />;

  const stage = stageOfTask(task.id)!;
  const idx = TASKS.findIndex((t) => t.id === task.id);
  const prev = TASKS[idx - 1];
  const next = TASKS[idx + 1];
  const base = `/dashboard/startups/${data.workspace.id}`;
  const status = data.tasks[task.id]?.status ?? "not_started";

  return (
    <WorkspaceShell data={data}>
      <Container className="grid gap-8 py-8 lg:grid-cols-[15rem_1fr]">
        <JourneySidebar data={data} currentId={task.id} />
        <div className="min-w-0 space-y-6">
          <div>
            <p className="text-sm font-semibold text-emerald">
              Stage {stage.number}: {stage.title}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                <span className="mr-2 text-muted tabular-nums">{task.id}</span>
                {task.title}
              </h2>
              <StatusBadge status={status} />
              {task.neverPublic && (
                <Badge tone="outline">
                  <Lock aria-hidden="true" className="h-3 w-3" /> Always private
                </Badge>
              )}
            </div>
          </div>

          <details open={status === "not_started" || undefined} className="group rounded-[var(--radius-card)] border border-line bg-surface">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 font-semibold text-ink sm:px-7">
              How to do this step
              <span aria-hidden="true" className="text-xl font-normal text-muted transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <div className="border-t border-line px-5 py-5 sm:px-7">
              <TaskGuide task={task} compact />
            </div>
          </details>

          <TaskEditor key={task.id} data={data} task={task} onSaved={setData} />

          <nav aria-label="Previous and next step" className="flex justify-between gap-3 border-t border-line pt-6">
            {prev ? (
              <LinkButton href={`${base}/tasks/${prev.id}`} variant="quiet">
                <ArrowLeft aria-hidden="true" className="h-4 w-4" /> {prev.id} {prev.title}
              </LinkButton>
            ) : (
              <span />
            )}
            {next && (
              <LinkButton href={`${base}/tasks/${next.id}`} variant="quiet">
                {next.id} {next.title} <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </LinkButton>
            )}
          </nav>
        </div>
      </Container>
    </WorkspaceShell>
  );
}

export default function TaskPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RequireAuth>{(user) => <TaskPageInner user={user} />}</RequireAuth>
    </Suspense>
  );
}
