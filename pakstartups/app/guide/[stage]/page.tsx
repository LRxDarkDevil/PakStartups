import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { STAGES, getStage, tasksForStage } from "@/lib/journey/tasks";
import { Container } from "@/components/ui/PageHeader";
import { LinkButton } from "@/components/ui/Button";
import { StageNumber } from "@/components/journey/StageProgress";
import { TaskGuide, taskAnchor } from "@/components/journey/TaskGuide";
import { GuideViewTracker } from "@/components/journey/GuideViewTracker";

export function generateStaticParams() {
  return STAGES.map((s) => ({ stage: s.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ stage: string }> }): Promise<Metadata> {
  const { stage: slug } = await params;
  const stage = getStage(slug);
  if (!stage) return {};
  return {
    title: `Stage ${stage.number}: ${stage.title}`,
    description: stage.summary,
    alternates: { canonical: `/guide/${stage.slug}` },
  };
}

export default async function StagePage({ params }: { params: Promise<{ stage: string }> }) {
  const { stage: slug } = await params;
  const stage = getStage(slug);
  if (!stage) notFound();
  const tasks = tasksForStage(stage.slug);
  const prev = STAGES.find((s) => s.number === stage.number - 1);
  const next = STAGES.find((s) => s.number === stage.number + 1);

  return (
    <>
      <GuideViewTracker stage={stage.slug} />
      <header className="border-b border-line">
        <Container className="py-10 sm:py-14">
          <Link href="/guide" className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-muted hover:text-emerald">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            All stages
          </Link>
          <div className="mt-4 flex items-start gap-4">
            <StageNumber n={stage.number} className="mt-1" />
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-emerald">Stage {stage.number} of 4</p>
              <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-[2.6rem]">{stage.title}</h1>
              <p className="mt-3 text-lg leading-relaxed text-ink-soft">{stage.summary}</p>
              {stage.note && (
                <p className="mt-4 rounded-2xl bg-mint-soft px-4 py-3 text-sm leading-relaxed text-emerald-deep">{stage.note}</p>
              )}
            </div>
          </div>
        </Container>
      </header>

      <Container className="grid gap-10 py-12 lg:grid-cols-[13rem_1fr] lg:gap-14">
        <nav aria-label="Steps in this stage" className="lg:sticky lg:top-24 lg:self-start">
          <ol className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0">
            {tasks.map((t) => (
              <li key={t.id} className="shrink-0">
                <a
                  href={`#${taskAnchor(t.id)}`}
                  className="flex min-h-10 items-center gap-2.5 rounded-full border border-line px-3.5 text-sm text-ink-soft hover:border-emerald hover:text-emerald lg:rounded-xl lg:border-0 lg:px-3"
                >
                  <span className="font-semibold tabular-nums text-muted">{t.id}</span>
                  <span className="lg:truncate">{t.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="space-y-6">
          {tasks.map((task) => (
            <article
              key={task.id}
              id={taskAnchor(task.id)}
              className="scroll-mt-24 rounded-[var(--radius-card)] border border-line bg-surface p-6 sm:p-8"
            >
              <header className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-semibold tabular-nums text-muted">Step {task.id}</p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-ink">{task.title}</h2>
                </div>
                <LinkButton href={`/dashboard?task=${task.id}`} variant="secondary" size="sm" className="self-start">
                  Do this in my workspace
                </LinkButton>
              </header>
              <div className="pt-5">
                <TaskGuide task={task} />
              </div>
            </article>
          ))}

          <p className="text-sm leading-relaxed text-muted">
            General education, not legal, tax or financial advice. Check the official source and ask a qualified professional before you act on anything you&apos;re unsure about.
          </p>

          <nav aria-label="Other stages" className="flex flex-col gap-3 border-t border-line pt-8 sm:flex-row sm:justify-between">
            {prev ? (
              <Link href={`/guide/${prev.slug}`} className="group rounded-2xl px-1 py-2">
                <span className="flex items-center gap-1.5 text-sm text-muted">
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Stage {prev.number}
                </span>
                <span className="font-display text-lg font-semibold text-ink group-hover:text-emerald">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={`/guide/${next.slug}`} className="group rounded-2xl px-1 py-2 sm:text-right">
                <span className="flex items-center gap-1.5 text-sm text-muted sm:justify-end">
                  Stage {next.number} <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </span>
                <span className="font-display text-lg font-semibold text-ink group-hover:text-emerald">{next.title}</span>
              </Link>
            )}
          </nav>
        </div>
      </Container>
    </>
  );
}
