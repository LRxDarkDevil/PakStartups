"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { User } from "firebase/auth";
import { RequireAuth } from "@/components/journey/RequireAuth";
import { useWorkspace, type WorkspaceData } from "@/components/journey/useWorkspace";
import { WorkspaceError, WorkspaceShell } from "@/components/journey/WorkspaceShell";
import { HelpTagPicker, LocationFields, SectorField, StagePicker, TeamEditor } from "@/components/journey/ProfileFields";
import { Container } from "@/components/ui/PageHeader";
import { Button, LinkButton } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { ErrorState, Notice, PageLoading } from "@/components/ui/States";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/lib/context/AuthContext";
import { DECLARED_STAGES, mapLegacyStage, type DeclaredStage } from "@/lib/journey/tasks";
import { validateStartupSubmission } from "@/lib/validations/startup";
import { publishListing, updateDraftProfile, updateListing } from "@/lib/services/workspace";
import type { TeamMember } from "@/lib/services/startups";
import { normalizeTeam } from "@/lib/migrations/legacyStartup";
import { isRegionId, type RegionId } from "@/lib/location";
import { track } from "@/lib/analytics";

type Form = {
  name: string;
  tagline: string;
  desc: string;
  category: string;
  stage: string;
  regionId: string;
  city: string;
  website: string;
  linkedin: string;
  team: TeamMember[];
  helpTags: string[];
};

function initialForm(data: WorkspaceData): Form {
  const d = data.workspace.draftProfile;
  const l = data.listing;
  return {
    name: l?.name ?? d.name ?? "",
    tagline: l?.tagline ?? d.tagline ?? "",
    desc: l?.desc ?? d.desc ?? "",
    category: l?.category ?? d.category ?? "",
    stage: mapLegacyStage(l?.declaredStage || l?.stage) ?? d.declaredStage ?? "",
    regionId: l?.regionId ?? d.regionId ?? "",
    city: l?.city ?? d.city ?? "",
    website: l?.website ?? d.website ?? "",
    linkedin: l?.linkedin ?? d.linkedin ?? "",
    team: normalizeTeam(l?.team?.length ? l.team : d.team, l?.founders),
    helpTags: l?.helpTags ?? d.helpTags ?? [],
  };
}

function ListingForm({ data, onDone }: { data: WorkspaceData; onDone: () => void }) {
  const { profile, user } = useAuth();
  const [form, setForm] = useState<Form>(() => initialForm(data));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [fatal, setFatal] = useState("");
  const [saved, setSaved] = useState(false);
  const listing = data.listing;
  const legacyStage = listing && !mapLegacyStage(listing.declaredStage || listing.stage) ? listing.stage : null;

  const set = (patch: Partial<Form>) => {
    setSaved(false);
    setForm((f) => ({ ...f, ...patch }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateStartupSubmission({ ...form, founders: "" });
    const errs = { ...result.errors };
    if (!(DECLARED_STAGES as readonly string[]).includes(form.stage)) errs.stage = "Choose one of the four stages.";
    setErrors(errs);
    if (Object.keys(errs).length || !result.normalizedData) return;
    const n = result.normalizedData;

    const input = {
      name: n.name,
      tagline: n.tagline,
      desc: n.desc,
      category: n.category,
      stage: form.stage as DeclaredStage,
      regionId: n.regionId as RegionId,
      city: n.city,
      website: n.website,
      linkedin: n.linkedin,
      team: form.team,
      helpTags: n.helpTags,
    };

    setSaving(true);
    setFatal("");
    try {
      await updateDraftProfile(data.workspace.id, {
        ...data.workspace.draftProfile,
        name: n.name,
        tagline: n.tagline,
        desc: n.desc,
        category: n.category,
        declaredStage: input.stage,
        regionId: isRegionId(n.regionId) ? n.regionId : undefined,
        city: n.city,
        website: n.website,
        linkedin: n.linkedin,
        team: form.team,
        helpTags: n.helpTags,
      });
      if (listing) {
        await updateListing(data.workspace.id, input);
      } else {
        await publishListing(
          data.workspace,
          data.workspace.ownerUid,
          { ...input, ownerName: profile?.fullName || user?.displayName || "" },
          data.workspace.shareProgress ? data.tasks : null
        );
        track("listing_submitted", { stage: input.stage });
      }
      setSaved(true);
      onDone();
    } catch (err) {
      console.error(err);
      setFatal(err instanceof Error && /web address/.test(err.message) ? err.message : "That didn't save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-7">
      {fatal && <ErrorState message={fatal} />}
      <Field label="Startup name" error={errors.name}>
        {(p) => <Input {...p} value={form.name} maxLength={100} onChange={(e) => set({ name: e.target.value })} />}
      </Field>
      {listing && <p className="-mt-5 text-xs text-muted">Your page address stays /startups/{listing.slug} even if you rename.</p>}
      <Field label="One-line description" error={errors.tagline}>
        {(p) => <Input {...p} value={form.tagline} maxLength={140} onChange={(e) => set({ tagline: e.target.value })} />}
      </Field>
      <Field
        label="About"
        hint="What you're building, for whom, and where you are. At least 20 characters."
        error={errors.desc}
      >
        {(p) => <Textarea {...p} rows={6} maxLength={2000} value={form.desc} onChange={(e) => set({ desc: e.target.value })} />}
      </Field>
      <SectorField value={form.category} onChange={(v) => set({ category: v })} error={errors.category} />
      {legacyStage && (
        <Notice tone="warn">
          Your listing says &ldquo;{legacyStage}&rdquo;. We&apos;ve switched to four simpler stages; pick the one that fits so visitors know where you are.
        </Notice>
      )}
      <StagePicker value={form.stage} onChange={(s) => set({ stage: s })} error={errors.stage} />
      <LocationFields
        regionId={form.regionId}
        city={form.city}
        error={errors.regionId}
        onChange={(v) => set({ ...(v.regionId !== undefined ? { regionId: v.regionId } : {}), ...(v.city !== undefined ? { city: v.city } : {}) })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Website or demo" optional error={errors.website}>
          {(p) => <Input {...p} type="url" placeholder="https://" value={form.website} onChange={(e) => set({ website: e.target.value })} />}
        </Field>
        <Field label="LinkedIn page" optional error={errors.linkedin}>
          {(p) => <Input {...p} type="url" placeholder="https://" value={form.linkedin} onChange={(e) => set({ linkedin: e.target.value })} />}
        </Field>
      </div>
      <HelpTagPicker value={form.helpTags} onChange={(v) => set({ helpTags: v })} />
      <TeamEditor value={form.team} onChange={(v) => set({ team: v })} />

      <div className="flex flex-wrap items-center gap-4 border-t border-line pt-6">
        <Button type="submit" size="lg" loading={saving}>
          {listing ? "Save changes" : "Submit for review"}
        </Button>
        <p className="text-sm text-muted" aria-live="polite">
          {saved ? (listing ? "Saved." : "Submitted. We'll let you know when it's reviewed.") : ""}
        </p>
      </div>
    </form>
  );
}

function ListingPage({ user }: { user: User }) {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading, reload } = useWorkspace(id, user.uid);

  if (loading && !data) return <PageLoading label="Loading listing" />;
  if (error || !data) return <WorkspaceError error={error ?? "load_failed"} onRetry={reload} />;
  const listing = data.listing;

  return (
    <WorkspaceShell data={data}>
      <Container size="md" className="py-8">
        <div className="mb-8 space-y-3">
          <h2 className="font-display text-2xl font-bold text-ink">{listing ? "Your public listing" : "Publish a listing"}</h2>
          {listing ? (
            <div className="flex flex-wrap items-center gap-3">
              {listing.status === "approved" ? (
                <Badge tone="emerald">Live</Badge>
              ) : listing.status === "pending" ? (
                <Badge tone="amber">Waiting for review</Badge>
              ) : (
                <Badge tone="danger">Not approved</Badge>
              )}
              {listing.status === "approved" && (
                <LinkButton href={`/startups/${listing.slug}`} variant="secondary" size="sm">
                  View public page
                </LinkButton>
              )}
            </div>
          ) : (
            <p className="leading-relaxed text-ink-soft">
              This is what appears in the{" "}
              <Link href="/startups" className="font-semibold text-emerald hover:underline">
                startup directory
              </Link>
              . Everything below will be public once a moderator approves it. Your workspace notes and step progress stay private.
            </p>
          )}
          {listing?.status === "rejected" && (
            <Notice tone="warn">This listing wasn&apos;t approved. Check your notifications for the reason, edit it, and contact us if you think it&apos;s a mistake.</Notice>
          )}
        </div>
        <ListingForm data={data} onDone={reload} />
      </Container>
    </WorkspaceShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RequireAuth>{(user) => <ListingPage user={user} />}</RequireAuth>
    </Suspense>
  );
}
