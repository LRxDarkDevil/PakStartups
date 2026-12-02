"use client";

import { useState } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useAuth } from "@/lib/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";

const FIELDS = [
  { key: "linkedin", label: "LinkedIn" },
  { key: "github", label: "GitHub" },
  { key: "x", label: "X (Twitter)" },
  { key: "website", label: "Personal website" },
] as const;

type Links = Record<(typeof FIELDS)[number]["key"], string>;

function SocialForm({ uid, initial }: { uid: string; initial: Links }) {
  const [form, setForm] = useState<Links>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    for (const f of FIELDS) {
      const v = form[f.key].trim();
      if (v && !/^https:\/\/\S+$/i.test(v)) errs[f.key] = "Paste the full link, starting with https://";
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const socialLinks = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
      await setDoc(doc(db, "users", uid), { socialLinks, updatedAt: serverTimestamp() }, { merge: true });
      setStatus("Saved.");
    } catch {
      setStatus("That didn't save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-7">
      <h2 className="font-display text-xl font-semibold text-ink">Social links</h2>
      <p className="mt-1 text-sm text-ink-soft">Shown on your public profile so people can reach you.</p>
      <div className="mt-5 space-y-5">
        {FIELDS.map((f) => (
          <Field key={f.key} label={f.label} optional error={errors[f.key]}>
            {(p) => (
              <Input
                {...p}
                type="url"
                placeholder="https://"
                value={form[f.key]}
                onChange={(e) => {
                  setStatus("");
                  setForm((x) => ({ ...x, [f.key]: e.target.value }));
                }}
              />
            )}
          </Field>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-4 border-t border-line pt-5">
        <Button type="submit" loading={saving}>
          Save
        </Button>
        <p className="text-sm text-muted" aria-live="polite">
          {status}
        </p>
      </div>
    </form>
  );
}

export default function SocialPage() {
  const { user, profile } = useAuth();
  if (!user) return null;
  const s = profile?.socialLinks ?? {};
  return (
    <SocialForm
      key={profile ? "loaded" : "empty"}
      uid={user.uid}
      initial={{ linkedin: s.linkedin ?? "", github: s.github ?? "", x: s.x ?? s.twitter ?? "", website: s.website ?? "" }}
    />
  );
}
