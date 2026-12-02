"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/context/AuthContext";
import {
  approveRequest,
  closeNomination,
  listOpenReports,
  listPendingNominations,
  listPendingRequests,
  rejectRequest,
  resolveReport,
  type ContentReport,
  type Nomination,
} from "@/lib/services/moderation";
import { toMillis, type PublicationRequest } from "@/lib/services/workspace";
import { getTask } from "@/lib/journey/tasks";
import { updateTypeLabel, type UpdateType } from "@/lib/services/updates";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Field, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { cn } from "@/lib/cn";

type Tab = "requests" | "reports" | "nominations";

function when(v: unknown) {
  const ms = toMillis(v);
  return ms ? new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
}

function RequestBody({ r }: { r: PublicationRequest }) {
  if (r.kind === "milestone") {
    const t = getTask(r.payload.taskId);
    return (
      <>
        <p className="text-sm font-semibold text-ink">
          Milestone: {r.payload.taskId} {t?.title}
        </p>
        <p className="mt-1 whitespace-pre-line text-sm text-ink-soft">{r.payload.summary}</p>
      </>
    );
  }
  if (r.kind === "update") {
    return (
      <>
        <p className="text-sm font-semibold text-ink">Update: {updateTypeLabel(r.payload.type as UpdateType)}</p>
        <p className="mt-1 whitespace-pre-line text-sm text-ink-soft">{r.payload.body}</p>
      </>
    );
  }
  return (
    <>
      <p className="text-sm font-semibold text-ink">
        Claim by {r.payload.claimantName || "a member"} for {r.payload.startupName}
      </p>
      <p className="mt-1 whitespace-pre-line text-sm text-ink-soft">{r.payload.reason}</p>
      <p className="mt-2 text-xs text-muted">Approving transfers ownership of the listing to this member. Verify through the startup&apos;s own domain or social account first.</p>
    </>
  );
}

export default function AdminRequestsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("requests");
  const [requests, setRequests] = useState<PublicationRequest[] | null>(null);
  const [reports, setReports] = useState<ContentReport[] | null>(null);
  const [noms, setNoms] = useState<Nomination[] | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<PublicationRequest | null>(null);
  const [reason, setReason] = useState("");

  const load = useCallback(() =>
    Promise.all([listPendingRequests(), listOpenReports(), listPendingNominations()]).then(([a, b, c]) => {
      setError("");
      const byDate = <T,>(xs: T[]) => xs.sort((x, y) => toMillis((x as { createdAt?: unknown }).createdAt) - toMillis((y as { createdAt?: unknown }).createdAt));
      setRequests(byDate(a));
      setReports(byDate(b));
      setNoms(c);
    }, (err) => {
      console.error(err);
      setError("Couldn't load the queues. Check that the latest Firestore rules are deployed.");
      setRequests([]);
      setReports([]);
      setNoms([]);
    }), []);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusyId(id);
    setError("");
    try {
      await fn();
      await load();
    } catch (err) {
      console.error(err);
      setError("That action failed. Nothing was changed; try again.");
    } finally {
      setBusyId(null);
    }
  };

  const tabs: { id: Tab; label: string; count: number | undefined }[] = [
    { id: "requests", label: "Publication requests", count: requests?.length },
    { id: "reports", label: "Reports", count: reports?.length },
    { id: "nominations", label: "Nominations", count: noms?.length },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8">
      <h1 className="font-display text-3xl font-bold text-ink">Moderation</h1>
      <p className="mt-2 text-ink-soft">
        Only the text shown here becomes public. Founders&apos; private notes are never included. Rejections need a reason, which is sent to the founder.
      </p>

      <div role="tablist" aria-label="Queues" className="mt-6 flex flex-wrap gap-2 border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "-mb-px min-h-11 border-b-2 px-3 text-sm font-semibold",
              tab === t.id ? "border-emerald text-emerald-deep" : "border-transparent text-muted hover:text-ink"
            )}
          >
            {t.label}
            {t.count !== undefined && <span className="ml-1.5 tabular-nums text-muted">({t.count})</span>}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-4">
          <ErrorState message={error} onRetry={load} />
        </div>
      )}

      <div className="mt-6" role="tabpanel">
        {tab === "requests" &&
          (requests === null ? (
            <Skeleton className="h-32" />
          ) : requests.length === 0 ? (
            <EmptyState title="Nothing waiting" />
          ) : (
            <ul className="space-y-4">
              {requests.map((r) => (
                <li key={r.id} className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
                  <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <Badge tone="amber">{r.kind}</Badge>
                    <span className="font-medium text-ink-soft">{r.payload.startupName || r.startupId}</span>
                    <span>{when(r.createdAt)}</span>
                  </div>
                  <RequestBody r={r} />
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button size="sm" loading={busyId === r.id} onClick={() => act(r.id, () => approveRequest(r, user!.uid))}>
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setReason("");
                        setRejecting(r);
                      }}
                    >
                      Request changes
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ))}

        {tab === "reports" &&
          (reports === null ? (
            <Skeleton className="h-32" />
          ) : reports.length === 0 ? (
            <EmptyState title="No open reports" />
          ) : (
            <ul className="space-y-4">
              {reports.map((r) => (
                <li key={r.id} className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <Badge tone="danger">{r.targetType}</Badge>
                    <code className="text-xs">{r.targetId}</code>
                    <span>{when(r.createdAt)}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm text-ink-soft">{r.reason}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button size="sm" variant="danger" loading={busyId === r.id} onClick={() => act(r.id, () => resolveReport(r, true))}>
                      Remove content
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => act(r.id, () => resolveReport(r, false))}>
                      Dismiss report
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ))}

        {tab === "nominations" &&
          (noms === null ? (
            <Skeleton className="h-32" />
          ) : noms.length === 0 ? (
            <EmptyState title="No pending nominations" />
          ) : (
            <ul className="space-y-4">
              {noms.map((n) => (
                <li key={n.id} className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
                  <p className="font-semibold text-ink">{n.startupName}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {[n.category, n.city].filter(Boolean).join(" · ")}
                    {n.nominatorName ? ` · suggested by ${n.nominatorName}${n.relationship ? ` (${n.relationship})` : ""}` : ""}
                  </p>
                  {n.description && <p className="mt-2 text-sm text-ink-soft">{n.description}</p>}
                  {n.website && /^https?:\/\//i.test(n.website) && (
                    <a href={n.website} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-block text-sm font-semibold text-emerald hover:underline">
                      {n.website}
                    </a>
                  )}
                  <p className="mt-3 text-xs text-muted">Marking contacted means someone has invited the founder to list it themselves.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" loading={busyId === n.id} onClick={() => act(n.id, () => closeNomination(n.id, "approved"))}>
                      Mark contacted
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => act(n.id, () => closeNomination(n.id, "rejected"))}>
                      Decline
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ))}
      </div>

      <Modal
        open={rejecting !== null}
        onClose={() => setRejecting(null)}
        title="Request changes"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejecting(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={reason.trim().length < 5}
              loading={busyId === rejecting?.id}
              onClick={async () => {
                const r = rejecting!;
                await act(r.id, () => rejectRequest(r, user!.uid, reason.trim()));
                setRejecting(null);
              }}
            >
              Send to founder
            </Button>
          </>
        }
      >
        <Field label="What needs to change?" hint="Be kind and specific. The founder sees this.">
          {(p) => <Textarea {...p} rows={4} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />}
        </Field>
      </Modal>
    </div>
  );
}
