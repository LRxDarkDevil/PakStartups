"use client";

import { useState } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { X } from "lucide-react";
import { db } from "@/lib/firebase/config";
import { useAuth } from "@/lib/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { cn } from "@/lib/cn";

const SUGGESTED = ["Product", "Software development", "Design", "Marketing", "Sales", "Operations", "Finance", "Legal", "Data and AI", "Hardware"];
const MAX = 8;

function SkillsForm({ uid, initial }: { uid: string; initial: string[] }) {
  const [skills, setSkills] = useState<string[]>(initial);
  const [custom, setCustom] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  const toggle = (s: string) => {
    setStatus("");
    setSkills((list) => (list.includes(s) ? list.filter((x) => x !== s) : list.length >= MAX ? list : [...list, s]));
  };

  const add = () => {
    const v = custom.trim().slice(0, 40);
    if (!v || skills.includes(v) || skills.length >= MAX) return;
    setSkills([...skills, v]);
    setCustom("");
    setStatus("");
  };

  const save = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, "users", uid), { skills, updatedAt: serverTimestamp() }, { merge: true });
      setStatus("Saved.");
    } catch {
      setStatus("That didn't save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-7">
      <h2 className="font-display text-xl font-semibold text-ink">Skills</h2>
      <p className="mt-1 text-sm text-ink-soft">
        What you can help other founders with. Up to {MAX}. ({skills.length} chosen)
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {[...SUGGESTED, ...skills.filter((s) => !SUGGESTED.includes(s))].map((s) => {
          const on = skills.includes(s);
          return (
            <button
              key={s}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(s)}
              disabled={!on && skills.length >= MAX}
              className={cn(
                "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium disabled:opacity-40",
                on ? "border-emerald bg-mint text-emerald-deep" : "border-line-strong text-ink-soft hover:border-ink-soft"
              )}
            >
              {s}
              {on && !SUGGESTED.includes(s) && <X aria-hidden="true" className="h-3.5 w-3.5" />}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex max-w-md gap-2">
        <label htmlFor="custom-skill" className="sr-only">
          Add your own
        </label>
        <Input
          id="custom-skill"
          placeholder="Add your own"
          maxLength={40}
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button variant="secondary" onClick={add} disabled={skills.length >= MAX}>
          Add
        </Button>
      </div>

      <div className="mt-6 flex items-center gap-4 border-t border-line pt-5">
        <Button onClick={save} loading={saving}>
          Save
        </Button>
        <p className="text-sm text-muted" aria-live="polite">
          {status}
        </p>
      </div>
    </section>
  );
}

export default function SkillsPage() {
  const { user, profile } = useAuth();
  if (!user) return null;
  return <SkillsForm key={profile ? "loaded" : "empty"} uid={user.uid} initial={profile?.skills ?? []} />;
}
