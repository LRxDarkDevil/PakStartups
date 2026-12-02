import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, MapPin } from "lucide-react";
import { getStartupBySlug, stageLabel, type Startup } from "@/lib/services/startups";
import { getMilestonesForStartup, getUpdatesForStartup, type PublicMilestone, type PublicUpdate } from "@/lib/services/updates";
import { GUIDE_VERSION } from "@/lib/journey/tasks";
import { isSafeUrl } from "@/lib/journey/progress";
import { Container } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/States";
import { StartupLogo, helpLabel } from "@/components/journey/StartupCard";
import { UpdateCard, formatDate } from "@/components/journey/UpdateCard";
import { StartupViewerActions, ReportButton, ViewCounter } from "./StartupClient";
import { SITE_URL } from "@/lib/site";

export const revalidate = 120;

type Params = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  const startup = await getStartupBySlug(decodeURIComponent(slug)).catch(() => null);
  if (!startup?.id) return null;
  const [milestones, updates] = await Promise.all([
    getMilestonesForStartup(startup.id).catch(() => [] as PublicMilestone[]),
    getUpdatesForStartup(startup.id).catch(() => [] as PublicUpdate[]),
  ]);
  const ser = <T extends { publishedAt?: { toDate?: () => Date } }>(x: T): T => {
    const iso = x.publishedAt?.toDate?.()?.toISOString();
    return { ...x, publishedAt: iso ? { toDate: () => new Date(iso) } : undefined };
  };
  return {
    startup: JSON.parse(JSON.stringify(startup)) as Startup,
    milestones: milestones.map(ser),
    updates: updates.map(ser),
  };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) return { title: "Startup not found", robots: { index: false } };
  const s = data.startup;
  return {
    title: s.name,
    description: (s.tagline || s.desc).slice(0, 160),
    alternates: { canonical: `/startups/${s.slug}` },
    openGraph: { title: s.name, description: (s.tagline || s.desc).slice(0, 200), url: `${SITE_URL}/startups/${s.slug}` },
  };
}

export default async function StartupPage({ params }: Params) {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) notFound();
  const { startup: s, milestones, updates } = data;

  const stage = stageLabel(s);
  const place = [s.city, s.region].filter(Boolean).join(", ");
  const team = s.team?.length ? s.team : (s.founders ?? []).map((name) => ({ name, role: "" }));
  const links = [
    s.website && isSafeUrl(s.website) ? { label: "Website", href: s.website } : null,
    s.linkedin && isSafeUrl(s.linkedin) ? { label: "LinkedIn", href: s.linkedin } : null,
  ].filter(Boolean) as { label: string; href: string }[];
  const snapshot = s.progressSnapshot;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: s.name,
    description: s.tagline || s.desc,
    url: `${SITE_URL}/startups/${s.slug}`,
    ...(s.website && isSafeUrl(s.website) ? { sameAs: [s.website] } : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ViewCounter id={s.id!} />
      <header className="border-b border-line">
        <Container className="py-8 sm:py-12">
          <Link href="/startups" className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-muted hover:text-emerald">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All startups
          </Link>
          <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <StartupLogo startup={s} size="lg" />
              <div>
                <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">{s.name}</h1>
                {s.tagline && <p className="mt-1.5 text-lg text-ink-soft">{s.tagline}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  {stage && <Badge>{stage}</Badge>}
                  {s.category && <Badge tone="outline">{s.category}</Badge>}
                  {place && (
                    <span className="inline-flex items-center gap-1 text-muted">
                      <MapPin aria-hidden="true" className="h-4 w-4" /> {place}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <StartupViewerActions startupId={s.id!} ownerId={s.ownerId} startupName={s.name} />
          </div>
        </Container>
      </header>

      <Container className="grid gap-10 py-10 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-10">
          <section aria-labelledby="about-heading">
            <h2 id="about-heading" className="font-display text-xl font-semibold text-ink">
              About
            </h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-ink-soft">{s.desc}</p>
          </section>

          <section aria-labelledby="milestones-heading">
            <h2 id="milestones-heading" className="font-display text-xl font-semibold text-ink">
              Milestones
            </h2>
            {milestones.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No public milestones yet.</p>
            ) : (
              <ol className="mt-4 space-y-4 border-l-2 border-mint pl-5">
                {milestones.map((m) => (
                  <li key={m.id} className="relative">
                    <span aria-hidden="true" className="absolute -left-[1.6rem] top-1.5 h-3 w-3 rounded-full border-2 border-paper bg-emerald" />
                    <p className="text-sm font-semibold text-ink">
                      {m.taskTitle} <span className="font-normal text-muted">· {formatDate(m.publishedAt)}</span>
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{m.summary}</p>
                    <ReportButton targetType="milestone" targetId={m.id} />
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section aria-labelledby="updates-heading">
            <h2 id="updates-heading" className="font-display text-xl font-semibold text-ink">
              Updates
            </h2>
            {updates.length === 0 ? (
              <EmptyState className="mt-3" title="No public updates yet" />
            ) : (
              <div className="mt-4 space-y-4">
                {updates.map((u) => (
                  <UpdateCard key={u.id} update={u} showStartup={false} actions={<ReportButton targetType="update" targetId={u.id} />} />
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          {(s.helpTags ?? []).length > 0 && (
            <section className="rounded-[var(--radius-card)] border border-emerald/25 bg-mint-soft p-5">
              <h2 className="font-display text-lg font-semibold text-ink">Looking for</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {(s.helpTags ?? []).map((t) => (
                  <li key={t}>
                    <Badge tone="emerald">{helpLabel(t)}</Badge>
                  </li>
                ))}
              </ul>
              {links.length > 0 && <p className="mt-3 text-sm text-ink-soft">Reach out through their links below.</p>}
            </section>
          )}

          {team.length > 0 && (
            <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <h2 className="font-display text-lg font-semibold text-ink">Team</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {team.map((m, i) => (
                  <li key={`${m.name}-${i}`}>
                    <span className="font-medium text-ink">{m.name}</span>
                    {m.role && <span className="text-muted"> · {m.role}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {links.length > 0 && (
            <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <h2 className="font-display text-lg font-semibold text-ink">Links</h2>
              <ul className="mt-3 space-y-2">
                {links.map((l) => (
                  <li key={l.href}>
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer nofollow ugc"
                      className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-emerald hover:underline"
                    >
                      {l.label} <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {snapshot && snapshot.applicable > 0 && (
            <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <h2 className="font-display text-lg font-semibold text-ink">Founder-reported basics</h2>
              <p className="mt-1 text-sm text-ink-soft">
                {snapshot.done} of {snapshot.applicable} applicable steps in the{" "}
                <Link href="/guide" className="font-semibold text-emerald hover:underline">
                  PakStartups guide
                </Link>
                {snapshot.done === snapshot.applicable ? " (basic setup completed, self-reported)" : ""}.
              </p>
              <p className="mt-2 text-xs text-muted">
                Reported by the founder, not verified by PakStartups. Guide {snapshot.guideVersion || GUIDE_VERSION}.
              </p>
            </section>
          )}
        </aside>
      </Container>
    </>
  );
}
