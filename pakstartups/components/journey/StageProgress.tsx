import { cn } from "@/lib/cn";
import type { Progress } from "@/lib/journey/progress";

/** Progress bar with the counts spelled out, so it never relies on the bar alone. */
export function StageProgress({ progress, label, className }: { progress: Progress; label?: string; className?: string }) {
  const pct = progress.percent ?? 0;
  const text =
    progress.percent === null
      ? "Not assessed: every step is marked not applicable"
      : `${progress.done} of ${progress.applicable} done${progress.notApplicable ? ` (${progress.notApplicable} not applicable)` : ""}`;
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-semibold text-ink">{label}</span>
          <span className="tabular-nums text-muted">{progress.percent === null ? "Not assessed" : `${pct}%`}</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent ?? undefined}
        aria-valuetext={text}
        aria-label={label}
        className="h-2 overflow-hidden rounded-full bg-sand"
      >
        <div className="h-full rounded-full bg-emerald transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-muted">{text}</p>
    </div>
  );
}

export function StageNumber({ n, className }: { n: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-mint font-display text-xl font-bold text-emerald-deep",
        className
      )}
    >
      {n}
    </span>
  );
}
