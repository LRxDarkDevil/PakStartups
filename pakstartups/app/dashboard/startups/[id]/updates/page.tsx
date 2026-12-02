"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { User } from "firebase/auth";
import { RequireAuth } from "@/components/journey/RequireAuth";
import { useWorkspace, type WorkspaceData } from "@/components/journey/useWorkspace";
import { WorkspaceError, WorkspaceShell } from "@/components/journey/WorkspaceShell";
import { formatDate } from "@/components/journey/UpdateCard";
import { Container } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Field, Textarea } from "@/components/ui/Field";
import { EmptyState, ErrorState, Notice, PageLoading } from "@/components/ui/States";
import { Modal } from "@/components/ui/Modal";
import { getTask } from "@/lib/journey/tasks";
import {
  UPDATE_TYPES,
  deleteDraft,
  getMilestonesForStartup,
  listDrafts,
  saveDraft,
  submitDraft,
  updateTypeLabel,
  withdrawMilestone,
  withdrawUpdate,
  type PublicMilestone,
  type UpdateDraft,
  type UpdateType,
} from "@/lib/services/updates";
import { withdrawRequest, type PublicationRequest } from "@/lib/services/workspace";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/cn";

function stateOf(draft: UpdateDraft, requests: PublicationRequest[]) {
  if (draft.state === "withdrawn") return { label: "Withdrawn", tone: "neutral" as const };
  if (draft.state === "draft") return { label: "Draft", tone: "outline" as const };
  const req = requests.find((r) => r.id === draft.requestId);
  if (!req || req.status === "pending") return { label: "Waiting for review", tone: "amber" as const, req };
  if (req.status === "approved") return { label: "Published", tone: "emerald" as const, req };
  if (req.status === "rejected") return { label: "Changes requested", tone: "danger" as const, req };
  return { label: "Withdrawn", tone: "neutral" as const, req };
}

function Composer({ data, editing, onSaved, onCancel }: { data: WorkspaceData; editing: UpdateDraft | null; onSaved: () => void; onCancel: () => void }) {
  const [type, setType] = useState<UpdateType>(editing?.type ?? "progress");
  const [body, setBody] = useState(editing?.body ?? "");
  const [busy, setBusy] = useState<"save" | "submit" | null>(null);
  const [error, setError] = useState("");
  const prompts = UPDATE_TYPES.find((u) => u.id === type)!.prompts;
  const listingLive = data.listing?.status === "approved";

  const run = async (submit: boolean) => {
    if (!body.trim()) return setError("Write something first.");
    setBusy(submit ? "submit" : "save");
    setError("");
    try {
      const id = await saveDraft(data.workspace.id, { id: editing?.id, type, body });
      if (submit) {
        await submitDraft(data.workspace, data.workspace.ownerUid, {
          id,
          type,
          body: body.trim(),
          state: "draft",
        });
        track("update_submitted", { type });
      }
      setBody("");
      onSaved();
    } catch (err) {
      console.error(err);
      setError("That didn't save. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-labelledby="composer-heading" className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-7">
      <h2 id="composer-heading" className="font-display text-xl font-semibold text-ink">
        {editing ? "Edit draft" : "Write an update"}
      </h2>
      <fieldset className="mt-4">
        <legend className="text-sm font-semibold text-ink">Type</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {UPDATE_TYPES.map((u) => (
            <label
              key={u.id}
              className={cn(
                "inline-flex min-h-10 cursor-pointer items-center rounded-full border px-4 text-sm font-medium",
                type === u.id ? "border-emerald bg-mint text-emerald-deep" : "border-line-strong text-ink-soft hover:border-ink-soft"
              )}
            >
              <input type="radio" name="update-type" className="sr-only" checked={type === u.id} onChange={() => setType(u.id)} />
              {u.label}
            </label>
          ))}
        </div>
      </fieldset>
      <ul className="mt-4 space-y-1 text-sm text-muted">
        {prompts.map((p) => (
          <li key={p}>· {p}</li>
        ))}
      </ul>
      <Field label="Update" className="mt-3" hint="Plain text, up to 2,000 characters. Don't include other people's contact details.">
        {(p) => <Textarea {...p} rows={7} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />}
      </Field>
      {error && (
        <div className="mt-3">
          <ErrorState message={error} />
        </div>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button onClick={() => run(true)} loading={busy === "submit"} disabled={busy !== null || !listingLive}>
          Send for review
        </Button>
        <Button variant="secondary" onClick={() => run(false)} loading={busy === "save"} disabled={busy !== null}>
          Save draft
        </Button>
        {editing && (
          <Button variant="quiet" onClick={onCancel}>
            Cancel
          </Button>
        )}
        {!listingLive && <p className="text-sm text-muted">You can save drafts now. Updates can be published once your listing is live.</p>}
      </div>
    </section>
  );
}

function UpdatesPage({ user }: { user: User }) {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading, reload } = useWorkspace(id, user.uid);
  const [drafts, setDrafts] = useState<UpdateDraft[] | null>(null);
  const [milestones, setMilestones] = useState<PublicMilestone[]>([]);
  const [listError, setListError] = useState("");
  const [editing, setEditing] = useState<UpdateDraft | null>(null);
  const [confirm, setConfirm] = useState<{ kind: "update"; draft: UpdateDraft; req?: PublicationRequest } | { kind: "milestone"; m: PublicMilestone } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadLists = useCallback(
    () =>
      Promise.all([listDrafts(id), getMilestonesForStartup(id)]).then(
        ([d, m]) => {
          setListError("");
          setDrafts(d);
          setMilestones(m);
        },
        () => {
          setListError("We couldn't load your updates.");
          setDrafts([]);
        }
      ),
    [id]
  );

  useEffect(() => {
    void loadLists();
  }, [loadLists]);

  if (loading && !data) return <PageLoading label="Loading updates" />;
  if (error || !data) return <WorkspaceError error={error ?? "load_failed"} onRetry={reload} />;

  const refresh = () => {
    setEditing(null);
    void loadLists();
    void reload();
  };

  const doWithdraw = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm.kind === "milestone") {
        await withdrawMilestone(confirm.m.id);
      } else {
        await withdrawUpdate(id, confirm.draft, confirm.req?.status === "approved" ? confirm.req.publicId : null, confirm.req?.status === "pending");
      }
      setConfirm(null);
      refresh();
    } catch {
      setListError("Withdrawing didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const pendingMilestones = data.requests.filter((r) => r.kind === "milestone" && r.status === "pending");

  return (
    <WorkspaceShell data={data}>
      <Container className="grid gap-8 py-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <Composer key={editing ? `${editing.id || "resubmit"}:${editing.body.length}` : "new"} data={data} editing={editing} onSaved={refresh} onCancel={() => setEditing(null)} />

          <section aria-labelledby="history-heading">
            <h2 id="history-heading" className="font-display text-xl font-semibold text-ink">
              Your updates
            </h2>
            {listError && (
              <div className="mt-3">
                <ErrorState message={listError} onRetry={loadLists} />
              </div>
            )}
            {drafts === null ? (
              <p className="mt-3 text-sm text-muted">Loading…</p>
            ) : drafts.length === 0 ? (
              <EmptyState className="mt-3" title="No updates yet">
                A weekly note is plenty: what you did, what you learned, what&apos;s next.
              </EmptyState>
            ) : (
              <ul className="mt-3 space-y-3">
                {drafts.map((d) => {
                  const st = stateOf(d, data.requests);
                  return (
                    <li key={d.id} className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={st.tone}>{st.label}</Badge>
                        <span className="text-sm font-medium text-ink-soft">{updateTypeLabel(d.type)}</span>
                        <span className="text-xs text-muted">{formatDate(d.updatedAt)}</span>
                      </div>
                      <p className="mt-2 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{d.body}</p>
                      {st.req?.status === "rejected" && st.req.reason && (
                        <p className="mt-2 text-sm text-danger">Moderator: &ldquo;{st.req.reason}&rdquo;</p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {(d.state === "draft" || st.req?.status === "rejected") && (
                          <Button size="sm" variant="secondary" onClick={() => setEditing({ ...d, id: d.state === "draft" ? d.id : "" } as UpdateDraft)}>
                            {d.state === "draft" ? "Edit" : "Edit and resubmit"}
                          </Button>
                        )}
                        {d.state === "draft" && (
                          <Button
                            size="sm"
                            variant="quiet"
                            onClick={async () => {
                              await deleteDraft(id, d.id).catch(() => undefined);
                              void loadLists();
                            }}
                          >
                            Delete
                          </Button>
                        )}
                        {d.state === "submitted" && (st.req?.status === "pending" || st.req?.status === "approved") && (
                          <Button size="sm" variant="danger" onClick={() => setConfirm({ kind: "update", draft: d, req: st.req })}>
                            Withdraw
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Published milestones</h2>
            <p className="mt-1 text-sm text-ink-soft">
              Share a milestone from any finished step: open the step and use &ldquo;Share it as a milestone&rdquo;.
            </p>
            {pendingMilestones.length > 0 && (
              <ul className="mt-3 space-y-2">
                {pendingMilestones.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-ink-soft">
                      {r.payload.taskId} {getTask(r.payload.taskId)?.title}
                    </span>
                    <Button
                      size="sm"
                      variant="quiet"
                      onClick={async () => {
                        await withdrawRequest(r.id).catch(() => undefined);
                        refresh();
                      }}
                    >
                      Cancel review
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            {milestones.length === 0 ? (
              <p className="mt-3 text-sm text-muted">None published yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {milestones.map((m) => (
                  <li key={m.id} className="py-3">
                    <p className="text-sm font-semibold text-ink">
                      {m.taskId} {m.taskTitle}
                    </p>
                    <p className="mt-1 text-sm text-ink-soft">{m.summary}</p>
                    <Button size="sm" variant="quiet" className="mt-1 -ml-3" onClick={() => setConfirm({ kind: "milestone", m })}>
                      Unpublish
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <Notice>Everything you publish is reviewed by a volunteer moderator first, usually within two working days.</Notice>
        </aside>
      </Container>

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm?.kind === "milestone" ? "Unpublish this milestone?" : "Withdraw this update?"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Keep it
            </Button>
            <Button variant="danger" onClick={doWithdraw} loading={busy}>
              {confirm?.kind === "milestone" ? "Unpublish" : "Withdraw"}
            </Button>
          </>
        }
      >
        <p className="text-ink-soft">It will be removed from your public page straight away. Your private notes aren&apos;t affected.</p>
      </Modal>
    </WorkspaceShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RequireAuth>{(user) => <UpdatesPage user={user} />}</RequireAuth>
    </Suspense>
  );
}
