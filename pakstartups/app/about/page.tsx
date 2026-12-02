import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Container } from "@/components/ui/PageHeader";
import { LinkButton } from "@/components/ui/Button";
import { StageNumber } from "@/components/journey/StageProgress";

export const metadata: Metadata = {
  title: "About",
  description: "PakStartups is a volunteer-run community of Pakistani founders that started on Reddit. Here's what we do and how we work.",
  alternates: { canonical: "/about" },
};

// Keep this list to people who have agreed to be named here.
const TEAM = [
  { name: "Muhammad Taha", role: "Technical lead" },
  { name: "Javad", role: "Growth and ecosystem" },
];

const PRINCIPLES = [
  {
    title: "Give a little more than you take",
    body: "Ask for help freely. Then answer one question, review one landing page, or share one thing you learned. That's what keeps a community alive.",
  },
  {
    title: "Free, and in plain language",
    body: "The guide, the workspace and the directory are free. We write for a first-time founder in Lahore or Quetta, not for investors.",
  },
  {
    title: "Honest by default",
    body: "No made-up numbers. Founder progress is labelled as self-reported, and every public update is checked by a volunteer before it goes live.",
  },
  {
    title: "Your notes stay yours",
    body: "Everything in your workspace is private. Only what you choose to publish is ever shown, and legal or money steps never are.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader title="About PakStartups">
        <p>
          A volunteer-run community of Pakistani founders. We started as a subreddit, grew into a WhatsApp group, and noticed it had turned into a place people only visit when they need something. This site is our attempt to fix that.
        </p>
      </PageHeader>

      <Container size="md" className="space-y-14 py-12">
        <section aria-labelledby="what">
          <h2 id="what" className="font-display text-2xl font-bold text-ink">
            What we do
          </h2>
          <ol className="mt-5 space-y-5">
            {[
              ["A step-by-step guide", "Twenty practical steps from validating an idea to your first customers, with the Pakistani paperwork explained.", "/guide"],
              ["A private workspace", "Track each step, keep notes, and see what to do next. Nobody else can see it.", "/dashboard"],
              ["A public record of progress", "When you're ready, share milestones and weekly updates so others can follow along and help.", "/updates"],
            ].map(([title, body, href], i) => (
              <li key={title} className="flex gap-4">
                <StageNumber n={i + 1} />
                <div>
                  <Link href={href} className="font-semibold text-ink hover:text-emerald">
                    {title}
                  </Link>
                  <p className="mt-1 leading-relaxed text-ink-soft">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="principles">
          <h2 id="principles" className="font-display text-2xl font-bold text-ink">
            How we work
          </h2>
          <dl className="mt-5 grid gap-6 sm:grid-cols-2">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="border-l-2 border-mint pl-4">
                <dt className="font-semibold text-ink">{p.title}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-ink-soft">{p.body}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="team">
          <h2 id="team" className="font-display text-2xl font-bold text-ink">
            Who runs it
          </h2>
          <p className="mt-2 text-ink-soft">Volunteers, in their spare time. Moderators rotate.</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {TEAM.map((m) => (
              <li key={m.name} className="flex items-center gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-4">
                <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full bg-mint font-display font-bold text-emerald-deep">
                  {m.name[0]}
                </span>
                <span>
                  <span className="block font-semibold text-ink">{m.name}</span>
                  <span className="block text-sm text-muted">{m.role}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-[var(--radius-card)] bg-emerald-deep p-6 text-paper sm:p-8">
          <h2 className="font-display text-2xl font-bold">Help out</h2>
          <p className="mt-2 max-w-xl leading-relaxed text-mint-soft">
            Moderate updates, review the guide, or give an hour a month to answer founders&apos; questions.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <LinkButton href="/volunteer" variant="secondary">
              Volunteer
            </LinkButton>
            <LinkButton href="/contact" variant="quiet" className="text-paper hover:bg-emerald">
              Contact us
            </LinkButton>
          </div>
        </section>
      </Container>
    </>
  );
}
