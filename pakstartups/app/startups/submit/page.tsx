"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { User } from "firebase/auth";
import { Check } from "lucide-react";
import { RequireAuth } from "@/components/journey/RequireAuth";
import { Container } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { ErrorState, PageLoading } from "@/components/ui/States";
import {
  HelpTagPicker,
  LocationFields,
  SectorField,
  StagePicker,
  TeamEditor,
} from "@/components/journey/ProfileFields";
import { TASK_IDS, type DeclaredStage } from "@/lib/journey/tasks";
import { createWorkspace, updateDraftProfile, type DraftProfile } from "@/lib/services/workspace";
import { isRegionId } from "@/lib/location";
import { track } from "@/lib/analytics";

function Onboarding({ user }: { user: User }) {
  const router = useRouter();
  const params = useSearchParams();
  const taskParam = params.get("task");
  const task = taskParam && TASK_IDS.includes(taskParam) ? taskParam : null;

  const [step, setStep] = useState<1 | 2>(1);
  const [wsId, setWsId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftProfile>({ name: "", tagline: "", helpTags: [], team: [] });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [fatal, setFatal] = useState("");
  const firstField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstField.current?.focus();
  }, []);

  const set = (patch: Partial<DraftProfile>) => setDraft((d) => ({ ...d, ...patch }));

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (draft.name.trim().length < 2) errs.name = "Give it a name, even a working title.";
    if (!draft.tagline?.trim()) errs.tagline = "One line is enough.";
    if (!draft.declaredStage) errs.stage = "Pick the closest one.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    setFatal("");
    try {
      const id = await createWorkspace(user.uid, draft);
      setWsId(id);
      track("startup_workspace_created", { stage: draft.declaredStage });
      setStep(2);
    } catch (err) {
      console.error(err);
      setFatal("We couldn't create your workspace. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  // Step 2 autosaves shortly after each change.
  useEffect(() => {
    if (step !== 2 || !wsId) return;
    const t = setTimeout(() => {
      setSaveState("saving");
      updateDraftProfile(wsId, {
        ...draft,
        regionId: isRegionId(draft.regionId) ? draft.regionId : undefined,
      })
        .then(() => setSaveState("saved"))
        .catch(() => setSaveState("error"));
    }, 700);
    return () => clearTimeout(t);
  }, [draft, step, wsId]);

  const finish = () => {
    if (!wsId) return;
    track("onboarding_completed", { stage: draft.declaredStage });
    router.push(task ? `/dashboard/startups/${wsId}/tasks/${task}` : `/dashboard/startups/${wsId}`);
  };

  return (
    <Container size="md" className="py-10 sm:py-14">
      <ol className="mb-8 flex items-center gap-3 text-sm" aria-label="Progress">
        {["The basics", "A bit more (optional)"].map((label, i) => {
          const n = (i + 1) as 1 | 2;
          const done = step > n;
          return (
            <li key={label} className="flex items-center gap-2" aria-current={step === n ? "step" : undefined}>
              <span
                className={
                  done || step === n
                    ? "flex h-7 w-7 items-center justify-center rounded-full bg-emerald text-xs font-bold text-white"
                    : "flex h-7 w-7 items-center justify-center rounded-full border border-line-strong text-xs font-bold text-muted"
                }
              >
                {done ? <Check aria-hidden="true" className="h-4 w-4" /> : n}
              </span>
              <span className={step === n ? "font-semibold text-ink" : "text-muted"}>{label}</span>
              {i === 0 && <span aria-hidden="true" className="mx-1 h-px w-8 bg-line-strong" />}
            </li>
          );
        })}
      </ol>

      {step === 1 ? (
        <form onSubmit={create} noValidate className="space-y-7">
          <div>
            <h1 className="font-display text-3xl font-bold text-ink">Start your startup</h1>
            <p className="mt-2 leading-relaxed text-ink-soft">
              Three quick answers and you&apos;ll have a private workspace. Nothing here is public, and you can change it later.
            </p>
          </div>
          {fatal && <ErrorState message={fatal} />}
          <Field label="Startup name" hint="A working title is fine." error={errors.name}>
            {(p) => (
              <Input {...p} ref={firstField} value={draft.name} maxLength={100} onChange={(e) => set({ name: e.target.value })} />
            )}
          </Field>
          <Field label="What is it, in one line?" hint="For example: “Shared rides to campus for students in Lahore.”" error={errors.tagline}>
            {(p) => <Input {...p} value={draft.tagline} maxLength={140} onChange={(e) => set({ tagline: e.target.value })} />}
          </Field>
          <StagePicker value={draft.declaredStage ?? ""} onChange={(s: DeclaredStage) => set({ declaredStage: s })} error={errors.stage} />
          <div className="flex flex-wrap items-center gap-4 border-t border-line pt-6">
            <Button type="submit" size="lg" loading={saving}>
              Create my workspace
            </Button>
            <p className="text-sm text-muted">
              Already listed on PakStartups?{" "}
              <Link href="/startups" className="font-semibold text-emerald hover:underline">
                Find it and claim it
              </Link>
            </p>
          </div>
        </form>
      ) : (
        <div className="space-y-7">
          <div>
            <h1 className="font-display text-3xl font-bold text-ink">Your workspace is ready</h1>
            <p className="mt-2 leading-relaxed text-ink-soft">
              If you like, add a few details now. They&apos;re saved as you type and stay private until you publish a listing. You can also skip this.
            </p>
          </div>
          <SectorField value={draft.category ?? ""} onChange={(v) => set({ category: v })} />
          <LocationFields
            regionId={draft.regionId ?? ""}
            city={draft.city ?? ""}
            onChange={(v) => set({ ...(v.regionId !== undefined ? { regionId: v.regionId as DraftProfile["regionId"] } : {}), ...(v.city !== undefined ? { city: v.city } : {}) })}
          />
          <HelpTagPicker value={draft.helpTags ?? []} onChange={(v) => set({ helpTags: v })} />
          <TeamEditor value={draft.team ?? []} onChange={(v) => set({ team: v })} />
          <div className="flex flex-wrap items-center gap-4 border-t border-line pt-6">
            <Button size="lg" onClick={finish}>
              {task ? `Go to step ${task}` : "Go to my workspace"}
            </Button>
            <p className="text-sm text-muted" aria-live="polite">
              {saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved" : saveState === "error" ? "Couldn't save. Your changes will retry on the next edit." : ""}
            </p>
          </div>
        </div>
      )}
    </Container>
  );
}

export default function SubmitPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RequireAuth signup>{(user) => <Onboarding user={user} />}</RequireAuth>
    </Suspense>
  );
}
