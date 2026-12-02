"use client";

import { useState } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useAuth } from "@/lib/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

const OPTIONS = [
  { value: "Public", title: "Public", desc: "Anyone can see your name, photo, bio, city, skills and social links on your profile page." },
  { value: "Private", title: "Private", desc: "Your profile page is hidden. Your startup listings still show, without a link to you." },
] as const;

export default function PrivacySettingsPage() {
  const { user, profile } = useAuth();
  // Older accounts may have "Platform Members Only"; treat anything but Public as Private.
  const current = profile?.privacyPrefs?.profileVisibility === "Public" || !profile?.privacyPrefs?.profileVisibility ? "Public" : "Private";
  const [choice, setChoice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const value = choice ?? current;

  const save = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await setDoc(doc(db, "users", user.uid), { privacyPrefs: { profileVisibility: value }, updatedAt: serverTimestamp() }, { merge: true });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-7">
      <h2 className="font-display text-xl font-semibold text-ink">Profile visibility</h2>
      <p className="mt-1 text-sm text-ink-soft">Your email address is never shown to other members. Your workspace is always private.</p>
      <fieldset className="mt-5 space-y-3">
        <legend className="sr-only">Who can see your profile</legend>
        {OPTIONS.map((o) => (
          <label
            key={o.value}
            className={cn("flex cursor-pointer gap-3 rounded-2xl border p-4", value === o.value ? "border-emerald bg-mint-soft" : "border-line hover:border-line-strong")}
          >
            <input
              type="radio"
              name="visibility"
              value={o.value}
              checked={value === o.value}
              onChange={() => {
                setChoice(o.value);
                setSaved(false);
              }}
              className="mt-1 h-4 w-4 accent-emerald"
            />
            <span>
              <span className="block font-semibold text-ink">{o.title}</span>
              <span className="mt-0.5 block text-sm text-ink-soft">{o.desc}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="mt-5 flex items-center gap-4">
        <Button onClick={save} loading={saving}>
          Save
        </Button>
        <p className="text-sm text-muted" aria-live="polite">
          {saved ? "Saved." : ""}
        </p>
      </div>
    </section>
  );
}
