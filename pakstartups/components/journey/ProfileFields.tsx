"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { REGIONS } from "@/lib/location";
import { DECLARED_STAGES, HELP_TAGS } from "@/lib/journey/tasks";
import { DEFAULT_SITE_FILTERS } from "@/lib/services/siteConfig";
import type { TeamMember } from "@/lib/services/startups";
import { Field, Input, Select } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export const SECTORS = [...DEFAULT_SITE_FILTERS.categories, "Other"];

export const STAGE_HELP: Record<string, string> = {
  Idea: "You have a problem in mind and haven't built anything yet.",
  "Building MVP": "You're making the first version.",
  "Early Users": "Real people are using it, even a few.",
  "Generating Revenue": "Someone is paying you.",
};

export function StagePicker({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (v: (typeof DECLARED_STAGES)[number]) => void;
  error?: string;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink">Where are you right now?</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {DECLARED_STAGES.map((s) => (
          <label
            key={s}
            className={cn(
              "flex cursor-pointer gap-3 rounded-2xl border px-4 py-3 transition-colors",
              value === s ? "border-emerald bg-mint-soft" : "border-line-strong bg-surface hover:border-ink-soft"
            )}
          >
            <input
              type="radio"
              name="stage"
              value={s}
              checked={value === s}
              onChange={() => onChange(s)}
              className="mt-1 h-4 w-4 accent-emerald"
            />
            <span>
              <span className="block font-semibold text-ink">{s}</span>
              <span className="block text-sm text-muted">{STAGE_HELP[s]}</span>
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function HelpTagPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink">
        What help are you looking for? <span className="font-normal text-muted">(optional)</span>
      </legend>
      <p className="mt-1 text-sm text-muted">Shown on your public listing so the right people can find you.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {HELP_TAGS.map((t) => {
          const on = value.includes(t.id);
          return (
            <label
              key={t.id}
              className={cn(
                "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium",
                on ? "border-emerald bg-mint text-emerald-deep" : "border-line-strong text-ink-soft hover:border-ink-soft"
              )}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={on}
                onChange={() => onChange(on ? value.filter((v) => v !== t.id) : [...value, t.id])}
              />
              {t.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function LocationFields({
  regionId,
  city,
  onChange,
  error,
}: {
  regionId: string;
  city: string;
  onChange: (v: { regionId?: string; city?: string }) => void;
  error?: string;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Province or region" error={error}>
        {(p) => (
          <Select {...p} value={regionId} onChange={(e) => onChange({ regionId: e.target.value })}>
            <option value="">Choose one</option>
            {REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="City or campus" optional hint="No street addresses, please.">
        {(p) => <Input {...p} value={city} maxLength={120} onChange={(e) => onChange({ city: e.target.value })} />}
      </Field>
    </div>
  );
}

export function SectorField({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <Field label="Sector" error={error}>
      {(p) => (
        <Select {...p} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">Choose one</option>
          {SECTORS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}

/** Team members are only added with a confirmation that they agreed to be named. */
export function TeamEditor({ value, onChange }: { value: TeamMember[]; onChange: (v: TeamMember[]) => void }) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("Business");
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState("");

  const add = () => {
    if (!name.trim()) return setErr("Add a name.");
    if (!consent) return setErr("Confirm they're happy to be named publicly.");
    if (value.length >= 10) return setErr("You can list up to 10 people.");
    onChange([...value, { name: name.trim(), role }]);
    setName("");
    setConsent(false);
    setErr("");
  };

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold text-ink">
        Team <span className="font-normal text-muted">(optional)</span>
      </legend>
      <p className="text-sm text-muted">Only add people who&apos;ve agreed to appear on your public listing.</p>
      {value.length > 0 && (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {value.map((m, i) => (
            <li key={`${m.name}-${i}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <span>
                <span className="font-medium text-ink">{m.name}</span> <span className="text-muted">· {m.role}</span>
              </span>
              <button
                type="button"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                aria-label={`Remove ${m.name}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-danger"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
        <Field label="Name">{(p) => <Input {...p} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="Role">
          {(p) => (
            <Select {...p} value={role} onChange={(e) => setRole(e.target.value)}>
              {["Business", "Tech", "Design", "Operations", "Other"].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <label className="flex items-start gap-2.5 text-sm text-ink-soft">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald" />
        They&apos;ve agreed to be named publicly.
      </label>
      {err && (
        <p role="alert" className="text-sm font-medium text-danger">
          {err}
        </p>
      )}
      <Button variant="secondary" size="sm" onClick={add}>
        <Plus aria-hidden="true" className="h-4 w-4" /> Add person
      </Button>
    </fieldset>
  );
}
