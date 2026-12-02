import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { TASKS, STAGES, type ResourceLink } from "@/lib/journey/tasks";
import { getAllKnowledgeResources, type KnowledgeResource } from "@/lib/services/knowledge";
import { isSafeUrl } from "@/lib/journey/progress";
import { PageHeader, Container } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { StageNumber } from "@/components/journey/StageProgress";

export const metadata: Metadata = {
  title: "Resources",
  description: "Official Pakistani portals for registration and tax, plus programs, grants and community resources for early-stage founders.",
  alternates: { canonical: "/resources" },
};

export const revalidate = 3600;

function officialLinks(): (ResourceLink & { taskId: string; taskTitle: string })[] {
  const seen = new Set<string>();
  const out: (ResourceLink & { taskId: string; taskTitle: string })[] = [];
  for (const t of TASKS) {
    for (const l of t.links ?? []) {
      if (!l.official || seen.has(l.href)) continue;
      seen.add(l.href);
      out.push({ ...l, taskId: t.id, taskTitle: t.title });
    }
  }
  return out;
}

const SITE_SECTIONS = [
  { href: "/guide", title: "The startup guide", desc: "Twenty steps from idea to launch, written for Pakistan." },
  { href: "/events", title: "Events", desc: "Meetups, workshops and demo days the community has shared." },
  { href: "/ecosystem", title: "Ecosystem directory", desc: "Incubators, investors and support organisations." },
  { href: "/blog", title: "Blog", desc: "Notes and lessons from founders in the community." },
];

export default async function ResourcesPage() {
  const official = officialLinks();
  let community: KnowledgeResource[] = [];
  try {
    community = (await getAllKnowledgeResources()).filter((r) => {
      const href = r.link || r.href;
      return href && isSafeUrl(href);
    });
  } catch (err) {
    console.error("[resources] load failed", err);
  }
  const byCategory = new Map<string, KnowledgeResource[]>();
  for (const r of community) {
    const key = r.category || "Other";
    byCategory.set(key, [...(byCategory.get(key) ?? []), r]);
  }

  return (
    <>
      <PageHeader title="Resources">
        <p>
          The official portals you&apos;ll actually need, and the programs worth knowing about. We link out rather than copy, so you always get the current rules from the source.
        </p>
      </PageHeader>

      <Container className="space-y-14 py-10">
        <section aria-labelledby="on-site">
          <h2 id="on-site" className="font-display text-2xl font-bold text-ink">
            On PakStartups
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2">
            {SITE_SECTIONS.map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className="group flex h-full items-start justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5 hover:border-emerald"
                >
                  <span>
                    <span className="block font-semibold text-ink">{s.title}</span>
                    <span className="mt-1 block text-sm text-ink-soft">{s.desc}</span>
                  </span>
                  <ArrowRight aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-muted group-hover:text-emerald" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="official">
          <h2 id="official" className="font-display text-2xl font-bold text-ink">
            Official portals
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Government and regulator sites referenced in the guide. Requirements change; always check the portal itself. Nothing here is legal or tax advice.
          </p>
          <ul className="mt-5 divide-y divide-line rounded-[var(--radius-card)] border border-line bg-surface">
            {official.map((l) => (
              <li key={l.href} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1.5 font-semibold text-emerald hover:underline"
                >
                  {l.label} <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
                <span className="text-sm text-muted">
                  Used in step {l.taskId}: {l.taskTitle}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="by-stage">
          <h2 id="by-stage" className="font-display text-2xl font-bold text-ink">
            Guides by stage
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STAGES.map((s) => (
              <li key={s.slug}>
                <Link href={`/guide/${s.slug}`} className="flex h-full flex-col gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-5 hover:border-emerald">
                  <StageNumber n={s.number} />
                  <span className="font-semibold text-ink">{s.title}</span>
                  <span className="text-sm text-ink-soft">{s.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {byCategory.size > 0 && (
          <section aria-labelledby="community">
            <h2 id="community" className="font-display text-2xl font-bold text-ink">
              Programs and organisations
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-ink-soft">Collected by community volunteers. Spotted something out of date? Let us know through the contact page.</p>
            <div className="mt-5 space-y-8">
              {[...byCategory.entries()].map(([cat, items]) => (
                <div key={cat}>
                  <h3 className="text-sm font-semibold text-muted">{cat}</h3>
                  <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                    {items.map((r) => (
                      <li key={r.id} className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
                        <a
                          href={(r.link || r.href)!}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="inline-flex items-center gap-1.5 font-semibold text-ink hover:text-emerald"
                        >
                          {r.title} <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                          <span className="sr-only">(opens in a new tab)</span>
                        </a>
                        {r.org && <p className="mt-0.5 text-xs text-muted">{r.org}</p>}
                        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{r.desc}</p>
                        {r.resourceType !== "directory" && (
                          <Badge tone="outline" className="mt-3">
                            {r.resourceType}
                          </Badge>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}
      </Container>
    </>
  );
}
