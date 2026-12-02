"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Flag } from "lucide-react";
import { useAuth } from "@/lib/context/AuthContext";
import { incrementStartupViews } from "@/lib/services/startups";
import { requestClaim } from "@/lib/services/workspace";
import { reportContent } from "@/lib/services/updates";
import { track } from "@/lib/analytics";
import { Button, LinkButton } from "@/components/ui/Button";
import { Field, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { ErrorState } from "@/components/ui/States";

export function ViewCounter({ id }: { id: string }) {
  useEffect(() => {
    const key = `viewed:${id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* storage unavailable: still count once per mount */
    }
    incrementStartupViews(id).catch(() => undefined);
    track("startup_profile_view", { startup_id: id });
  }, [id]);
  return null;
}

export function StartupViewerActions({ startupId, ownerId, startupName }: { startupId: string; ownerId: string; startupName: string }) {
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");

  if (user && user.uid === ownerId) {
    return (
      <div className="flex flex-wrap gap-2">
        <LinkButton href={`/dashboard/startups/${startupId}`} size="sm">
          Open workspace
        </LinkButton>
        <LinkButton href={`/dashboard/startups/${startupId}/listing`} variant="secondary" size="sm">
          Edit listing
        </LinkButton>
      </div>
    );
  }

  const submit = async () => {
    if (!user) return;
    if (reason.trim().length < 10) {
      setState("error");
      return;
    }
    setState("busy");
    try {
      await requestClaim(startupId, user.uid, reason, startupName, profile?.fullName || user.displayName || "");
      setState("sent");
    } catch {
      setState("error");
    }
  };

  return (
    <>
      {user ? (
        <Button variant="quiet" size="sm" onClick={() => setOpen(true)}>
          Is this your startup?
        </Button>
      ) : (
        <Link href={`/auth/login?next=${encodeURIComponent(`/startups`)}`} className="text-sm font-medium text-muted hover:text-emerald">
          Is this your startup? Log in to claim it.
        </Link>
      )}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Claim this listing"
        footer={
          state === "sent" ? (
            <Button onClick={() => setOpen(false)}>Close</Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={submit} loading={state === "busy"}>
                Send claim
              </Button>
            </>
          )
        }
      >
        {state === "sent" ? (
          <p className="text-ink-soft">Thanks. A moderator will check and get back to you through your notifications.</p>
        ) : (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-ink-soft">
              Tell us how you&apos;re connected to {startupName}. A moderator checks every claim; we may ask you to confirm from the startup&apos;s website domain or social account.
            </p>
            <Field label="Your role and how we can verify it" error={state === "error" && reason.trim().length < 10 ? "Write at least a sentence." : undefined}>
              {(p) => <Textarea {...p} rows={4} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />}
            </Field>
            {state === "error" && reason.trim().length >= 10 && <ErrorState message="That didn't send. Try again." />}
          </div>
        )}
      </Modal>
    </>
  );
}

export function ReportButton({ targetType, targetId }: { targetType: "update" | "milestone" | "startup"; targetId: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  if (!user) return null;

  const submit = async () => {
    if (reason.trim().length < 3) return setState("error");
    setState("busy");
    try {
      await reportContent({ reporterUid: user.uid, targetType, targetId, reason });
      setState("sent");
    } catch {
      setState("error");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-1 inline-flex min-h-8 items-center gap-1 text-xs text-muted hover:text-danger"
      >
        <Flag aria-hidden="true" className="h-3 w-3" /> Report
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Report this"
        footer={
          state === "sent" ? (
            <Button onClick={() => setOpen(false)}>Close</Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={submit} loading={state === "busy"}>
                Send report
              </Button>
            </>
          )
        }
      >
        {state === "sent" ? (
          <p className="text-ink-soft">Thanks. A moderator will take a look.</p>
        ) : (
          <Field label="What's wrong with it?" error={state === "error" ? "Add a short reason." : undefined}>
            {(p) => <Textarea {...p} rows={3} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />}
          </Field>
        )}
      </Modal>
    </>
  );
}
