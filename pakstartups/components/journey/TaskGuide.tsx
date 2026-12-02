import { ExternalLink, Lock } from "lucide-react";
import type { JourneyTask } from "@/lib/journey/tasks";

export function taskAnchor(id: string) {
  return `task-${id.replace(".", "-")}`;
}

/** The written guidance for one task. Server-safe; used on the public guide and in the workspace. */
export function TaskGuide({ task, compact = false }: { task: JourneyTask; compact?: boolean }) {
  return (
    <div className="space-y-6 text-[0.98rem] leading-relaxed text-ink-soft">
      <section>
        <h3 className="font-sans text-sm font-semibold text-ink">What to do</h3>
        <ul className="mt-2 space-y-2">
          {task.what.map((w) => (
            <li key={w} className="flex gap-3">
              <span aria-hidden="true" className="mt-[0.6rem] h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" />
              <span>{w}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className={compact ? "space-y-5" : "grid gap-5 sm:grid-cols-2"}>
        <section>
          <h3 className="font-sans text-sm font-semibold text-ink">Why it matters</h3>
          <p className="mt-1.5">{task.why}</p>
        </section>
        <section>
          <h3 className="font-sans text-sm font-semibold text-ink">In Pakistan</h3>
          <p className="mt-1.5">{task.pakistan}</p>
        </section>
      </div>

      {task.example && (
        <section className="rounded-2xl bg-sand/70 px-4 py-3.5">
          <h3 className="font-sans text-sm font-semibold text-ink">Example (illustrative)</h3>
          <p className="mt-1.5 italic">{task.example}</p>
        </section>
      )}

      <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <div>
          <dt className="inline font-semibold text-ink">You&apos;ll end up with: </dt>
          <dd className="inline">{task.output}</dd>
        </div>
        <div>
          <dt className="inline font-semibold text-ink">Time: </dt>
          <dd className="inline">{task.effort}</dd>
        </div>
      </dl>

      {task.neverPublic && (
        <p className="flex items-start gap-2 text-sm text-muted">
          <Lock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          This step always stays private. PakStartups never publishes your notes on it, and you shouldn&apos;t upload or type in personal documents, tax numbers or bank details.
        </p>
      )}

      {task.links && task.links.length > 0 && (
        <section>
          <h3 className="font-sans text-sm font-semibold text-ink">Useful links</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {task.links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line-strong px-3 text-sm font-medium text-emerald hover:border-emerald hover:bg-mint-soft"
                >
                  {l.label}
                  {l.official && <span className="text-xs font-normal text-muted">official</span>}
                  <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
