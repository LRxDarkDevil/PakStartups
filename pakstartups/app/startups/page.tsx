import type { Metadata } from "next";
import Link from "next/link";
import { getApprovedStartups, stageLabel, type Startup } from "@/lib/services/startups";
import { REGIONS } from "@/lib/location";
import { DECLARED_STAGES, HELP_TAGS, mapLegacyStage } from "@/lib/journey/tasks";
import { SECTORS } from "@/components/journey/ProfileFields";
import { StartupCard } from "@/components/journey/StartupCard";
import { PageHeader, Container } from "@/components/ui/PageHeader";
import { LinkButton, buttonClasses } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/States";

export const metadata: Metadata = {
  title: "Startups",
  description: "Pakistani startups from the PakStartups community, from idea stage to revenue. Filter by sector, region, stage and the help they're looking for.",
  alternates: { canonical: "/startups" },
};

export const revalidate = 300;

const PAGE_SIZE = 24;

type Search = { q?: string; category?: string; region?: string; stage?: string; help?: string; page?: string };

function matches(s: Startup, f: Search) {
  if (f.category && s.category !== f.category) return false;
  if (f.region && s.regionId !== f.region) return false;
  if (f.stage) {
    const st = mapLegacyStage(s.declaredStage || s.stage) ?? stageLabel(s);
    if (st !== f.stage) return false;
  }
  if (f.help && !(s.helpTags ?? []).includes(f.help)) return false;
  if (f.q) {
    const hay = `${s.name} ${s.tagline ?? ""} ${s.desc} ${s.city ?? ""} ${s.category}`.toLowerCase();
    if (!f.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  return true;
}

function pageHref(f: Search, page: number) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v && k !== "page") p.set(k, v);
  if (page > 1) p.set("page", String(page));
  const qs = p.toString();
  return qs ? `/startups?${qs}` : "/startups";
}

const selectCls =
  "min-h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-sm text-ink focus:border-emerald focus:outline-none";

export default async function StartupsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const raw = await searchParams;
  const f: Search = {
    q: raw.q?.trim().slice(0, 80) || undefined,
    category: raw.category || undefined,
    region: raw.region || undefined,
    stage: raw.stage || undefined,
    help: raw.help || undefined,
  };
  const page = Math.max(1, Number(raw.page) || 1);

  let all: Startup[] = [];
  let failed = false;
  try {
    all = JSON.parse(JSON.stringify(await getApprovedStartups()));
  } catch (err) {
    console.error("[startups] load failed", err);
    failed = true;
  }
  const filtered = all.filter((s) => matches(s, f));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const shown = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const anyFilter = Boolean(f.q || f.category || f.region || f.stage || f.help);

  return (
    <>
      <PageHeader
        title="Startups"
        actions={
          <>
            <LinkButton href="/startups/submit">List your startup</LinkButton>
            <LinkButton href="/startups/nominate" variant="secondary">
              Suggest one
            </LinkButton>
          </>
        }
      >
        <p>Startups from the community, at every stage. Listings are reviewed before they appear; progress shown on a listing is reported by the founder.</p>
      </PageHeader>

      <Container className="py-8">
        <form method="get" action="/startups" role="search" className="grid gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_repeat(4,1fr)_auto]">
          <div className="sm:col-span-2 lg:col-span-1">
            <label htmlFor="q" className="sr-only">
              Search startups
            </label>
            <input id="q" name="q" type="search" defaultValue={f.q} placeholder="Search by name or idea" className={selectCls} />
          </div>
          <div>
            <label htmlFor="category" className="sr-only">
              Sector
            </label>
            <select id="category" name="category" defaultValue={f.category ?? ""} className={selectCls}>
              <option value="">All sectors</option>
              {SECTORS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="region" className="sr-only">
              Region
            </label>
            <select id="region" name="region" defaultValue={f.region ?? ""} className={selectCls}>
              <option value="">All regions</option>
              {REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="stage" className="sr-only">
              Stage
            </label>
            <select id="stage" name="stage" defaultValue={f.stage ?? ""} className={selectCls}>
              <option value="">All stages</option>
              {DECLARED_STAGES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="help" className="sr-only">
              Looking for
            </label>
            <select id="help" name="help" defaultValue={f.help ?? ""} className={selectCls}>
              <option value="">Looking for anything</option>
              {HELP_TAGS.map((t) => (
                <option key={t.id} value={t.id}>
                  Looking for: {t.label}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className={buttonClasses("primary", "md")}>
            Filter
          </button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-muted" aria-live="polite">
          <p>
            {failed ? "" : `${filtered.length} ${filtered.length === 1 ? "startup" : "startups"}${anyFilter ? " match" : ""}`}
          </p>
          {anyFilter && (
            <Link href="/startups" className="font-semibold text-emerald hover:underline">
              Clear filters
            </Link>
          )}
        </div>

        {failed ? (
          <div className="mt-4">
            <ErrorState message="We couldn't load the directory right now. Please refresh in a moment." />
          </div>
        ) : shown.length === 0 ? (
          <EmptyState
            className="mt-4"
            title={anyFilter ? "No startups match those filters" : "No startups listed yet"}
            action={anyFilter ? <LinkButton href="/startups" variant="secondary">Clear filters</LinkButton> : <LinkButton href="/startups/submit">List yours</LinkButton>}
          >
            {anyFilter ? "Try fewer filters or a shorter search." : "Be one of the first."}
          </EmptyState>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((s) => (
              <li key={s.id}>
                <StartupCard startup={s} />
              </li>
            ))}
          </ul>
        )}

        {pages > 1 && (
          <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-3">
            {page > 1 ? (
              <LinkButton href={pageHref(f, page - 1)} variant="secondary" size="sm">
                Previous
              </LinkButton>
            ) : (
              <span />
            )}
            <span className="text-sm text-muted">
              Page {page} of {pages}
            </span>
            {page < pages && (
              <LinkButton href={pageHref(f, page + 1)} variant="secondary" size="sm">
                Next
              </LinkButton>
            )}
          </nav>
        )}
      </Container>
    </>
  );
}
