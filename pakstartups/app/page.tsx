import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { STAGES, tasksForStage } from "@/lib/journey/tasks";
import { getRecentStartups, type Startup } from "@/lib/services/startups";
import { getRecentUpdates, type PublicUpdate } from "@/lib/services/updates";
import { Container } from "@/components/ui/PageHeader";
import { LinkButton } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/States";
import { StageNumber } from "@/components/journey/StageProgress";
import { StartupCard } from "@/components/journey/StartupCard";
import { UpdateCard } from "@/components/journey/UpdateCard";
import { HeroActions } from "@/components/home/HeroActions";
import { SITE_TAGLINE } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `PakStartups: ${SITE_TAGLINE}` },
  description:
    "A free, practical guide for first-time founders in Pakistan, a private workspace to track your progress, and a community directory of startups building in the open.",
  alternates: { canonical: "/" },
};

export const revalidate = 300;

async function loadHomeData(): Promise<{ startups: Startup[]; updates: PublicUpdate[] }> {
  const [startups, updates] = await Promise.all([
    getRecentStartups(6).catch(() => [] as Startup[]),
    getRecentUpdates(3).catch(() => [] as PublicUpdate[]),
  ]);
  // Plain objects only: strip Firestore classes before rendering.
  return { startups: JSON.parse(JSON.stringify(startups)), updates: updates.map(serializeUpdate) };
}

function serializeUpdate(u: PublicUpdate): PublicUpdate {
  const d = u.publishedAt?.toDate?.();
  const iso = d ? d.toISOString() : null;
  return { ...u, publishedAt: iso ? { toDate: () => new Date(iso) } : undefined };
}

const faqs = [
  {
    q: "Is it free?",
    a: "Yes. The guide, the workspace and the directory are free. There's nothing to unlock.",
  },
  {
    q: "Who can see my workspace?",
    a: "Only you. Notes, numbers and evidence stay private. A step becomes public only if you write a short summary for it, choose to publish it, and a moderator approves it. Legal, tax and money steps can never be published.",
  },
  {
    q: "I only have an idea. Is this for me?",
    a: "It's mostly for you. Stage 1 is about checking whether the idea is worth building, before you spend money on it. You don't need a registered company to start.",
  },
  {
    q: "My startup is already running. Do I have to do the checklist?",
    a: "No. You can list your startup in the directory and post updates without touching the checklist. Use the steps that are useful and mark the rest as not applicable.",
  },
];

export default async function HomePage() {
  const { startups, updates } = await loadHomeData();
  const stage1 = tasksForStage("validate");

  return (
    <>
      {/* Hero: the promise on the left, the actual first stage on the right. */}
      <section className="border-b border-line">
        <Container className="grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            <p className="text-sm font-semibold text-emerald">For first-time founders in Pakistan</p>
            <h1 className="mt-3 font-display text-[2.6rem] font-bold leading-[1.05] text-ink sm:text-6xl">
              From idea to launch, one step at a time.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">
              Twenty practical steps, from talking to your first users to registering with SECP. Read them free. Track your own progress in a private workspace. Share milestones when you&apos;re ready.
            </p>
            <HeroActions />
          </div>

          <div className="rounded-[1.75rem] border border-line bg-surface p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
              <div className="flex items-center gap-3">
                <StageNumber n={1} />
                <div>
                  <p className="text-xs font-semibold text-muted">Stage 1 of 4</p>
                  <p className="font-display text-lg font-semibold text-ink">Validate the idea</p>
                </div>
              </div>
              <span className="text-xs text-muted">5 steps</span>
            </div>
            <ol className="mt-2">
              {stage1.map((t) => (
                <li key={t.id} className="flex items-start gap-3 border-b border-dashed border-line py-3.5 last:border-0">
                  <span aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 rounded-md border-2 border-line-strong" />
                  <div>
                    <p className="font-medium text-ink">{t.title}</p>
                    <p className="text-sm text-muted">{t.short}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link href="/guide/validate" className="mt-3 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-emerald hover:underline">
              Read stage 1 <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </Container>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-heading" className="bg-sand/50">
        <Container className="py-14 sm:py-16">
          <h2 id="how-heading" className="font-display text-2xl font-bold text-ink sm:text-3xl">
            How it works
          </h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
            <li>
              <p className="font-display text-sm font-semibold text-emerald">Read</p>
              <p className="mt-2 leading-relaxed text-ink-soft">
                Each step says what to do, why it matters, and how it works in Pakistan, with links to the official sources.
              </p>
            </li>
            <li>
              <p className="font-display text-sm font-semibold text-emerald">Do it, and write down what you found</p>
              <p className="mt-2 leading-relaxed text-ink-soft">
                Your workspace keeps your notes and shows what&apos;s next. Nobody else sees it.
              </p>
            </li>
            <li>
              <p className="font-display text-sm font-semibold text-emerald">Share when you&apos;re ready</p>
              <p className="mt-2 leading-relaxed text-ink-soft">
                Publish a milestone or a weekly update to your startup&apos;s page, and ask for the help you need.
              </p>
            </li>
          </ol>
        </Container>
      </section>

      {/* The four stages */}
      <section aria-labelledby="stages-heading">
        <Container className="py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="stages-heading" className="font-display text-2xl font-bold text-ink sm:text-3xl">
              The four stages
            </h2>
            <Link href="/guide" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-emerald hover:underline">
              See all 20 steps <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <ol className="mt-8 grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line sm:grid-cols-2">
            {STAGES.map((s) => (
              <li key={s.slug} className="bg-surface">
                <Link href={`/guide/${s.slug}`} className="group flex h-full gap-4 p-6 hover:bg-paper sm:p-7">
                  <StageNumber n={s.number} />
                  <div>
                    <h3 className="font-display text-xl font-semibold text-ink group-hover:text-emerald">{s.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{s.summary}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Real startups */}
      <section aria-labelledby="startups-heading" className="border-t border-line">
        <Container className="py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="startups-heading" className="font-display text-2xl font-bold text-ink sm:text-3xl">
                Recently listed
              </h2>
              <p className="mt-2 text-ink-soft">Startups from the community, newest first.</p>
            </div>
            <Link href="/startups" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-emerald hover:underline">
              Browse the directory <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          {startups.length > 0 ? (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {startups.map((s) => (
                <StartupCard key={s.id} startup={s} />
              ))}
            </div>
          ) : (
            <EmptyState
              className="mt-8"
              title="No listings to show right now"
              action={<LinkButton href="/startups/submit">List your startup</LinkButton>}
            >
              Be one of the first. Listings appear here after a quick review.
            </EmptyState>
          )}
        </Container>
      </section>

      {/* Updates */}
      <section aria-labelledby="updates-heading" className="border-t border-line">
        <Container className="grid gap-10 py-16 sm:py-20 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 id="updates-heading" className="font-display text-2xl font-bold text-ink sm:text-3xl">
              Founders building in the open
            </h2>
            <p className="mt-3 leading-relaxed text-ink-soft">
              Short updates from founders: what they shipped, what they learned, and what help they need. Every update is reviewed before it goes up.
            </p>
            <Link href="/updates" className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-emerald hover:underline">
              Read all updates <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <div className="space-y-4">
            {updates.length > 0 ? (
              updates.map((u) => <UpdateCard key={u.id} update={u} />)
            ) : (
              <EmptyState title="No public updates yet">
                The first ones will show up here once founders start publishing from their workspaces.
              </EmptyState>
            )}
          </div>
        </Container>
      </section>

      {/* Community ethos */}
      <section aria-labelledby="community-heading" className="bg-emerald-deep text-white">
        <Container className="grid gap-8 py-14 sm:py-16 md:grid-cols-[1.3fr_1fr] md:items-center">
          <div>
            <h2 id="community-heading" className="font-display text-2xl font-bold sm:text-3xl">
              Give a little more than you take.
            </h2>
            <p className="mt-3 max-w-xl leading-relaxed text-white/85">
              PakStartups started as a subreddit of founders helping each other. It only works if people share back: answer a question, post what you learned, introduce someone. That&apos;s the whole deal.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <a
              href="/whatsapp"
              className="inline-flex min-h-11 items-center rounded-full bg-mint px-5 font-semibold text-emerald-deep hover:bg-surface"
            >
              Join the WhatsApp group
            </a>
            <a
              href="https://reddit.com/r/PakStartups"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center rounded-full border border-white/40 px-5 font-semibold text-white hover:bg-white/10"
            >
              r/PakStartups
            </a>
          </div>
        </Container>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-heading">
        <Container size="md" className="py-16 sm:py-20">
          <h2 id="faq-heading" className="font-display text-2xl font-bold text-ink sm:text-3xl">
            Questions people ask
          </h2>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <details key={f.q} className="group py-1">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
                  {f.q}
                  <span aria-hidden="true" className="text-xl font-normal text-muted transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="pb-5 leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-sm text-muted">
            More in the <Link href="/faq" className="font-semibold text-emerald hover:underline">full FAQ</Link>.
          </p>
        </Container>
      </section>
    </>
  );
}
