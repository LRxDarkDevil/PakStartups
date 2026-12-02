"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/context/AuthContext";
import { deleteMyAccount, exportMyData } from "@/lib/services/account";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { ErrorState } from "@/components/ui/States";

export default function DangerZonePage() {
  const { user, profile } = useAuth();
  const router = useRouter();
  const [exporting, setExporting] = useState(false);
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const doExport = async () => {
    if (!user) return;
    setExporting(true);
    setError("");
    try {
      const data = await exportMyData(user, profile);
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "pakstartups-my-data.json";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("The export didn't work. Try again.");
    } finally {
      setExporting(false);
    }
  };

  const doDelete = async () => {
    if (!user) return;
    setDeleting(true);
    setError("");
    try {
      await deleteMyAccount(user);
      router.push("/");
    } catch (err) {
      const code = (err as { code?: string })?.code ?? "";
      setError(
        code.includes("popup")
          ? "You need to confirm with Google to delete your account. Try again and complete the sign-in window."
          : "Something went wrong part-way through. Try again, or contact us and we'll finish it for you."
      );
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-7">
        <h2 className="font-display text-xl font-semibold text-ink">Download your data</h2>
        <p className="mt-1 text-sm text-ink-soft">Your profile, workspaces with every step and note, and your listings, as a JSON file.</p>
        <Button variant="secondary" className="mt-4" onClick={doExport} loading={exporting}>
          Download
        </Button>
      </section>

      <section className="rounded-[var(--radius-card)] border border-danger/30 bg-surface p-5 sm:p-7">
        <h2 className="font-display text-xl font-semibold text-danger">Delete your account</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">
          Permanently deletes your profile, workspaces and notes, your startup listings, and any milestones or updates you&apos;ve published. You&apos;ll be asked to confirm with Google. This can&apos;t be undone.
        </p>
        <Button variant="danger" className="mt-4" onClick={() => setOpen(true)}>
          Delete my account
        </Button>
      </section>

      {error && <ErrorState message={error} />}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Delete your account?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={doDelete} loading={deleting} disabled={confirmText.trim().toLowerCase() !== "delete"}>
              Delete everything
            </Button>
          </>
        }
      >
        <Field label='Type "delete" to confirm'>
          {(p) => <Input {...p} autoComplete="off" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />}
        </Field>
      </Modal>
    </div>
  );
}
