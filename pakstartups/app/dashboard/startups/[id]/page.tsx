"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { User } from "firebase/auth";
import { ArrowRight } from "lucide-react";
import { RequireAuth } from "@/components/journey/RequireAuth";
import { useWorkspace } from "@/components/journey/useWorkspace";
import { WorkspaceError, WorkspaceShell } from "@/components/journey/WorkspaceShell";
import { StageNumber, StageProgress } from "@/components/journey/StageProgress";
import { Container } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { ErrorState, PageLoading } from "@/components/ui/States";
import { STAGES, getTask, tasksForStage } from "@/lib/journey/tasks";
import { computeProgress, formatPercent, nextAction, stageProgress } from "@/lib/journey/progress";
import { setShareProgress } from "@/lib/services/workspace";

function Overview({ user }: { user: User }) {
  const { id } = useParams<{ id: string }>();
  const { data, setData, error, loading, reload } = useWorkspace(id, user.uid);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareError, setShareError] = useState("");

  if (loading && !data) return <PageLoading label="Loading workspace" />;
  if (error || !data) return <WorkspaceError error={error ?? "load_failed"} onRetry={reload} />;

  const { workspace, tasks, listing } = data;
  const base = `/dashboard/startups/${workspace.id}`;
  const overall = computeProgress(tasks);
  const nextId = nextAction(tasks, workspace.lastTaskId);
  const next = nextId ? getTask(nextId) : null;

  const toggleShare = async () => {
    setShareBusy(true);
    setShareError("");
    const share = !workspace.shareProgress;
    try {
      await setShareProgress(workspace, share, tasks, Boolean(listing));
      setData({ ...data, workspace: { ...workspace, shareProgress: share } });
    } catch {
      setShareError("That didn't save. Try again.");
    } finally {
      setShareBusy(false);
    }
  };

  return (
    <WorkspaceShell data={data}>
      <Container className="grid gap-8 py-8 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-5">
          {next && (
            <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-emerald/25 bg-mint-soft p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-emerald-deep">Suggested next</p>
                <p className="font-display text-lg font-semibold text-ink">
                  {next.id} {next.title}
                </p>
              </div>
              <LinkButton href={`${base}/tasks/${next.id}`} size="sm">
                Open <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </LinkButton>
            </div>
          )}

          {STAGES.map((stage) => {
            const p = stageProgress(tasks, stage.slug);
            const containsNext = next?.stage === stage.slug;
            return (
              <details
                key={stage.slug}
                open={containsNext || stage.number === 1 || undefined}
                className="group rounded-[var(--radius-card)] border border-line bg-surface"
              >
                <summary className="flex cursor-pointer list-none items-center gap-4 p-5">
                  <StageNumber n={stage.number} />
                  <div className="flex-1">
                    <h2 className="font-display text-lg font-semibold text-ink">{stage.title}</h2>
                    <p className="text-sm text-muted">
                      {p.percent === null ? "Not assessed" : `${p.done} of ${p.applicable} done`}
                      {p.notApplicable > 0 && ` · ${p.notApplicable} not applicable`}
                    </p>
                  </div>
                  <span aria-hidden="true" className="text-xl text-muted transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                {stage.note && <p className="mx-5 -mt-1 mb-3 text-sm text-muted">{stage.note}</p>}
                <ul className="border-t border-line">
                  {tasksForStage(stage.slug).map((t) => {
                    const status = tasks[t.id]?.status ?? "not_started";
                    return (
                      <li key={t.id} className="border-b border-line last:border-0">
                        <Link
                          href={`${base}/tasks/${t.id}`}
                          className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5 hover:bg-paper"
                        >
                          <span className="w-8 font-display text-sm font-semibold tabular-nums text-muted">{t.id}</span>
                          <span className="min-w-0 flex-1 font-medium text-ink">{t.title}</span>
                          <StatusBadge status={status} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </details>
            );
          })}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Overall</h2>
            <p className="mt-1 font-display text-4xl font-bold tabular-nums text-ink">{formatPercent(overall)}</p>
            <StageProgress progress={overall} className="mt-3" />
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Counts only steps marked done. Steps marked not applicable are left out of the total. This is your own record, not a certification.
            </p>
          </section>

          <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Show progress publicly</h2>
            {listing ? (
              <>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                  Adds a line like &ldquo;Founder-reported basics: {overall.done} of {overall.applicable} steps&rdquo; to your listing. No notes, statuses or private steps are shown, but the total includes private steps, so people could guess roughly how far along those are.
                </p>
                <label className="mt-4 flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    role="switch"
                    checked={Boolean(workspace.shareProgress)}
                    onChange={toggleShare}
                    disabled={shareBusy}
                    className="h-5 w-5 accent-emerald"
                  />
                  <span className="text-sm font-semibold text-ink">{workspace.shareProgress ? "Shown on my listing" : "Hidden"}</span>
                </label>
                {shareError && (
                  <div className="mt-3">
                    <ErrorState message={shareError} />
                  </div>
                )}
              </>
            ) : (
              <p className="mt-1 text-sm text-ink-soft">
                You need a public listing first.{" "}
                <Link href={`${base}/listing`} className="font-semibold text-emerald hover:underline">
                  Publish one
                </Link>
                .
              </p>
            )}
          </section>
        </aside>
      </Container>
    </WorkspaceShell>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RequireAuth>{(user) => <Overview user={user} />}</RequireAuth>
    </Suspense>
  );
}
