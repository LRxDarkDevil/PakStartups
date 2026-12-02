import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { STAGES, tasksForStage } from "@/lib/journey/tasks";
import { Container, PageHeader } from "@/components/ui/PageHeader";
import { LinkButton } from "@/components/ui/Button";
import { StageNumber } from "@/components/journey/StageProgress";
import { taskAnchor } from "@/components/journey/TaskGuide";
import { GuideViewTracker } from "@/components/journey/GuideViewTracker";

export const metadata: Metadata = {
  title: "The startup guide",
  description:
    "Twenty practical steps from idea to launch, written for first-time founders in Pakistan. Free to read, no sign-up needed.",
  alternates: { canonical: "/guide" },
};

export default function GuidePage() {
  return (
    <>
      <GuideViewTracker stage="overview" />
      <PageHeader
        eyebrow="Free · no sign-up needed to read"
        title="The startup guide"
        actions={
          <LinkButton href="/startups/submit" size="lg">
            Track it in a workspace
          </LinkButton>
        }
      >
        <p>
          Twenty steps from &ldquo;I have an idea&rdquo; to a business that runs. They&apos;re grouped into four stages, but you don&apos;t have to go in order. Skip what doesn&apos;t apply to you yet.
        </p>
      </PageHeader>

      <Container className="py-12 sm:py-16">
        <ol className="space-y-12">
          {STAGES.map((stage) => (
            <li key={stage.slug} className="grid gap-6 md:grid-cols-[minmax(0,20rem)_1fr] md:gap-12">
              <div>
                <div className="flex items-center gap-4">
                  <StageNumber n={stage.number} />
                  <h2 className="font-display text-2xl font-bold text-ink">
                    <Link href={`/guide/${stage.slug}`} className="hover:text-emerald">
                      {stage.title}
                    </Link>
                  </h2>
                </div>
                <p className="mt-3 leading-relaxed text-ink-soft">{stage.summary}</p>
                {stage.note && <p className="mt-3 text-sm leading-relaxed text-muted">{stage.note}</p>}
              </div>
              <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
                {tasksForStage(stage.slug).map((task) => (
                  <li key={task.id}>
                    <Link
                      href={`/guide/${stage.slug}#${taskAnchor(task.id)}`}
                      className="group flex items-center gap-4 px-5 py-4 hover:bg-paper"
                    >
                      <span className="w-8 shrink-0 font-display text-sm font-semibold tabular-nums text-muted">{task.id}</span>
                      <span className="flex-1">
                        <span className="block font-semibold text-ink group-hover:text-emerald">{task.title}</span>
                        <span className="block text-sm text-muted">{task.short}</span>
                      </span>
                      <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-emerald" />
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        <div className="mt-16 rounded-[var(--radius-card)] bg-sand/70 p-6 text-sm leading-relaxed text-ink-soft sm:p-8">
          <h2 className="font-display text-lg font-semibold text-ink">A note on what this guide is</h2>
          <p className="mt-2">
            It&apos;s general education put together by the PakStartups community, not legal, tax or financial advice. Rules, fees and programme deadlines change; always check the official source linked in each step, and talk to a qualified professional before registering, filing or signing anything you&apos;re unsure about.
          </p>
        </div>
      </Container>
    </>
  );
}
