"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { User } from "firebase/auth";
import { ArrowRight, Clock } from "lucide-react";
import { RequireAuth } from "@/components/journey/RequireAuth";
import { Container } from "@/components/ui/PageHeader";
import { Button, LinkButton } from "@/components/ui/Button";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { EmptyState, ErrorState, PageLoading } from "@/components/ui/States";
import { StageNumber, StageProgress } from "@/components/journey/StageProgress";
import { useAuth } from "@/lib/context/AuthContext";
import { STAGES, TASK_IDS, getTask, stageOfTask } from "@/lib/journey/tasks";
import { computeProgress, nextAction, stageProgress, type TaskMap } from "@/lib/journey/progress";
import { getStartupsByOwner, type Startup } from "@/lib/services/startups";
import {
  getRecentActivity,
  getTasks,
  listMyRequests,
  listMyWorkspaces,
  openWorkspaceForStartup,
  toMillis,
  type ActivityEntry,
  type PublicationRequest,
  type Workspace,
} from "@/lib/services/workspace";

const WEEK = 7 * 24 * 60 * 60 * 1000;

function Dashboard({ user }: { user: User }) {
  const router = useRouter();
  const params = useSearchParams();
  const { profile } = useAuth();
  const wantedTask = params.get("task");
  const wantedWs = params.get("ws");

  const [workspaces, setWorkspaces] = useState<Workspace[] | null>(null);
  const [unlinked, setUnlinked] = useState<Startup[]>([]);
  const [listings, setListings] = useState<Record<string, Startup>>({});
  const [requests, setRequests] = useState<PublicationRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);

  const load = useCallback(
    () =>
      Promise.all([listMyWorkspaces(user.uid), getStartupsByOwner(user.uid), listMyRequests(user.uid)]).then(
        ([ws, owned, reqs]) => {
          setError(null);
          const wsIds = new Set(ws.map((w) => w.id));
          setWorkspaces(ws);
          setUnlinked(owned.filter((s) => s.id && !wsIds.has(s.id)));
          setListings(Object.fromEntries(owned.filter((s) => s.id).map((s) => [s.id as string, s])));
          setRequests(reqs);
        },
        (err) => {
          console.error(err);
          setError("We couldn't load your workspace.");
        }
      ),
    [user.uid]
  );

  useEffect(() => {
    void load();
  }, [load]);

  // Deep link from the public guide: /dashboard?task=1.3
  useEffect(() => {
    if (!wantedTask || workspaces === null || !TASK_IDS.includes(wantedTask)) return;
    if (workspaces.length > 0) router.replace(`/dashboard/startups/${workspaces[0].id}/tasks/${wantedTask}`);
    else if (unlinked.length === 0) router.replace(`/startups/submit?task=${wantedTask}`);
  }, [wantedTask, workspaces, unlinked.length, router]);

  const current = useMemo(() => {
    if (!workspaces?.length) return null;
    return workspaces.find((w) => w.id === wantedWs) ?? workspaces[0];
  }, [workspaces, wantedWs]);

  const openLegacy = async (s: Startup) => {
    setOpening(s.id ?? null);
    try {
      const id = await openWorkspaceForStartup(s, user.uid);
      router.push(`/dashboard/startups/${id}`);
    } catch (err) {
      console.error("Failed to open workspace for listing:", err);
      const code = (err as { code?: string })?.code;
      setError(
        code === "permission-denied"
          ? "We couldn't open a workspace for that listing because database permissions need to be updated."
          : "We couldn't open a workspace for that listing. Try again in a moment."
      );
      setOpening(null);
    }
  };

  if (error && workspaces === null) {
    return (
      <Container className="py-12">
        <ErrorState message={error} onRetry={load} />
      </Container>
    );
  }
  if (workspaces === null) return <PageLoading label="Loading your workspace" />;

  const firstName = (profile?.fullName || user.displayName || "").split(" ")[0];

  return (
    <>
      <header className="border-b border-line">
        <Container className="flex flex-col gap-4 py-8 sm:flex-row sm:items-end sm:justify-between sm:py-10">
          <div>
            <p className="text-sm font-semibold text-emerald">My workspace</p>
            <h1 className="mt-1 font-display text-3xl font-bold text-ink">{firstName ? `Hi ${firstName}` : "Your startups"}</h1>
          </div>
          <LinkButton href="/startups/submit" variant="secondary">
            Add another startup
          </LinkButton>
        </Container>
      </header>

      <Container className="space-y-8 py-8 sm:py-10">
        {error && <ErrorState message={error} onRetry={load} />}

        {unlinked.length > 0 && (
          <section aria-labelledby="unlinked-heading" className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
            <h2 id="unlinked-heading" className="font-display text-lg font-semibold text-ink">
              Your listings without a workspace
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              These were listed before the guide existed. Open a workspace to track progress; your listing stays as it is.
            </p>
            <ul className="mt-4 divide-y divide-line">
              {unlinked.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span className="font-medium text-ink">
                    {s.name} <span className="ml-1 text-sm font-normal text-muted">({s.status})</span>
                  </span>
                  <Button size="sm" variant="secondary" loading={opening === s.id} onClick={() => openLegacy(s)}>
                    Open workspace
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!current ? (
          unlinked.length === 0 && (
            <EmptyState
              title="You haven't added a startup yet"
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <LinkButton href={`/startups/submit${wantedTask ? `?task=${wantedTask}` : ""}`}>Start your startup</LinkButton>
                  <LinkButton href="/guide" variant="secondary">
                    Read the guide first
                  </LinkButton>
                </div>
              }
            >
              It takes a minute: a name, one line about it, and where you are. Everything stays private until you choose to publish.
            </EmptyState>
          )
        ) : (
          <>
            {workspaces.length > 1 && (
              <nav aria-label="Your startups" className="flex flex-wrap gap-2">
                {workspaces.map((w) => (
                  <Link
                    key={w.id}
                    href={`/dashboard?ws=${w.id}`}
                    aria-current={w.id === current.id ? "page" : undefined}
                    className="inline-flex min-h-10 items-center rounded-full border border-line-strong px-4 text-sm font-medium text-ink-soft hover:border-emerald aria-[current=page]:border-emerald aria-[current=page]:bg-mint aria-[current=page]:text-emerald-deep"
                  >
                    {w.draftProfile.name}
                  </Link>
                ))}
              </nav>
            )}
            <WorkspaceSummary
              key={current.id}
              workspace={current}
              listing={listings[current.id] ?? null}
              requests={requests.filter((r) => r.startupId === current.id)}
            />
          </>
        )}
      </Container>
    </>
  );
}

function WorkspaceSummary({
  workspace,
  listing,
  requests,
}: {
  workspace: Workspace;
  listing: Startup | null;
  requests: PublicationRequest[];
}) {
  const [now] = useState(() => Date.now());
  const [tasks, setTasks] = useState<TaskMap | null>(null);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getTasks(workspace.id), getRecentActivity(workspace.id, 5)])
      .then(([t, a]) => {
        if (!active) return;
        setTasks(t);
        setActivity(a);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [workspace.id]);

  if (failed) return <ErrorState message="We couldn't load this startup's progress." />;
  if (!tasks) return <PageLoading label="Loading progress" />;

  const base = `/dashboard/startups/${workspace.id}`;
  const nextId = nextAction(tasks, workspace.lastTaskId);
  const next = nextId ? getTask(nextId) : null;
  const nextStage = nextId ? stageOfTask(nextId) : null;
  const overall = computeProgress(tasks);
  const pending = requests.filter((r) => r.status === "pending");
  const decided = requests.filter((r) => r.status === "rejected").slice(0, 3);
  const quiet = now - toMillis(workspace.lastActivityAt) > WEEK;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-6">
        <section aria-labelledby="next-heading" className="rounded-[var(--radius-card)] border border-emerald/25 bg-mint-soft p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="next-heading" className="text-sm font-semibold text-emerald-deep">
              {workspace.draftProfile.name}: next step
            </h2>
            <Link href={base} className="text-sm font-semibold text-emerald hover:underline">
              See all steps
            </Link>
          </div>
          {next && nextStage ? (
            <>
              <p className="mt-3 font-display text-2xl font-bold text-ink">
                <span className="mr-2 text-muted tabular-nums">{next.id}</span>
                {next.title}
              </p>
              <p className="mt-2 leading-relaxed text-ink-soft">{next.short} {next.why}</p>
              <p className="mt-3 flex items-center gap-1.5 text-sm text-muted">
                <Clock aria-hidden="true" className="h-4 w-4" /> About {next.effort.toLowerCase()} · Stage {nextStage.number}: {nextStage.title}
              </p>
              <LinkButton href={`${base}/tasks/${next.id}`} className="mt-5">
                Open this step <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </LinkButton>
            </>
          ) : (
            <>
              <p className="mt-3 font-display text-2xl font-bold text-ink">Every step is done or set aside.</p>
              <p className="mt-2 text-ink-soft">
                Keep going with weekly updates, and revisit anything you marked not applicable as things change.
              </p>
              <LinkButton href={`${base}/updates`} className="mt-5">
                Write an update
              </LinkButton>
            </>
          )}
        </section>

        {quiet && (
          <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
            <p className="font-semibold text-ink">It&apos;s been a week. What happened?</p>
            <p className="mt-1 text-sm text-ink-soft">
              A two-line update is enough: what you did, what you learned, what&apos;s next. It helps you as much as anyone reading it.
            </p>
            <LinkButton href={`${base}/updates`} variant="secondary" size="sm" className="mt-3">
              Write this week&apos;s update
            </LinkButton>
          </section>
        )}

        <section aria-labelledby="progress-heading" className="rounded-[var(--radius-card)] border border-line bg-surface p-6">
          <div className="flex items-baseline justify-between">
            <h2 id="progress-heading" className="font-display text-lg font-semibold text-ink">
              Progress
            </h2>
            <span className="text-sm text-muted">Private to you</span>
          </div>
          <StageProgress progress={overall} className="mt-3" />
          <ul className="mt-6 space-y-4">
            {STAGES.map((s) => (
              <li key={s.slug} className="flex items-center gap-4">
                <StageNumber n={s.number} className="h-9 w-9 rounded-xl text-base" />
                <StageProgress progress={stageProgress(tasks, s.slug)} label={s.title} className="flex-1" />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <aside className="space-y-6">
        <section aria-labelledby="listing-heading" className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <h2 id="listing-heading" className="font-display text-lg font-semibold text-ink">
            Public listing
          </h2>
          {!listing ? (
            <>
              <p className="mt-1 text-sm text-ink-soft">Not published. Your startup is private for now.</p>
              <LinkButton href={`${base}/listing`} variant="secondary" size="sm" className="mt-3">
                Publish a listing
              </LinkButton>
            </>
          ) : (
            <>
              <p className="mt-2">
                {listing.status === "approved" ? (
                  <Badge tone="emerald">Live in the directory</Badge>
                ) : listing.status === "pending" ? (
                  <Badge tone="amber">Waiting for review</Badge>
                ) : (
                  <Badge tone="danger">Not approved</Badge>
                )}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {listing.status === "approved" && (
                  <LinkButton href={`/startups/${listing.slug}`} variant="secondary" size="sm">
                    View public page
                  </LinkButton>
                )}
                <LinkButton href={`${base}/listing`} variant="quiet" size="sm">
                  Edit listing
                </LinkButton>
              </div>
            </>
          )}
        </section>

        <section aria-labelledby="pending-heading" className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <h2 id="pending-heading" className="font-display text-lg font-semibold text-ink">
            Waiting for review
          </h2>
          {pending.length === 0 && decided.length === 0 ? (
            <p className="mt-1 text-sm text-muted">Nothing pending. Milestones and updates you submit show up here.</p>
          ) : (
            <ul className="mt-3 space-y-3 text-sm">
              {pending.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-3">
                  <span className="text-ink-soft">
                    {r.kind === "milestone" ? `Milestone ${r.payload.taskId}` : r.kind === "update" ? "Update" : "Ownership claim"}
                  </span>
                  <Badge tone="amber">Pending</Badge>
                </li>
              ))}
              {decided.map((r) => (
                <li key={r.id} className="space-y-1">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-ink-soft">{r.kind === "milestone" ? `Milestone ${r.payload.taskId}` : "Update"}</span>
                    <Badge tone="danger">Changes requested</Badge>
                  </div>
                  {r.reason && <p className="text-xs text-muted">&ldquo;{r.reason}&rdquo;</p>}
                </li>
              ))}
            </ul>
          )}
          <Link href={`${base}/updates`} className="mt-4 inline-flex min-h-9 items-center text-sm font-semibold text-emerald hover:underline">
            Updates and milestones
          </Link>
        </section>

        <section aria-labelledby="recent-heading" className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <h2 id="recent-heading" className="font-display text-lg font-semibold text-ink">
            Recent work
          </h2>
          {activity.length === 0 ? (
            <p className="mt-1 text-sm text-muted">Nothing yet. Your first saved step will appear here.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {activity.map((a) => {
                const t = getTask(a.taskId);
                return (
                  <li key={a.id} className="flex items-center justify-between gap-3 text-sm">
                    <Link href={`${base}/tasks/${a.taskId}`} className="truncate text-ink-soft hover:text-emerald">
                      {a.taskId} {t?.title}
                    </Link>
                    <StatusBadge status={a.to} className="shrink-0" />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RequireAuth>{(user) => <Dashboard user={user} />}</RequireAuth>
    </Suspense>
  );
}
