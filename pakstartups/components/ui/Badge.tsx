import type { ReactNode } from "react";
import { Check, Circle, CircleDashed, Minus } from "lucide-react";
import { cn } from "@/lib/cn";
import { STATUS_LABEL, type TaskStatus } from "@/lib/journey/progress";

type Tone = "neutral" | "emerald" | "amber" | "danger" | "outline";

const tones: Record<Tone, string> = {
  neutral: "bg-sand text-ink-soft",
  emerald: "bg-mint text-emerald-deep",
  amber: "bg-amber-soft text-amber",
  danger: "bg-danger-soft text-danger",
  outline: "border border-line-strong text-ink-soft",
};

export function Badge({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}

const statusTone: Record<TaskStatus, Tone> = {
  not_started: "outline",
  in_progress: "amber",
  done: "emerald",
  not_applicable: "neutral",
};

export function StatusIcon({ status, className }: { status: TaskStatus; className?: string }) {
  const c = cn("h-3 w-3", className);
  if (status === "done") return <Check aria-hidden="true" className={c} strokeWidth={3} />;
  if (status === "in_progress") return <CircleDashed aria-hidden="true" className={c} />;
  if (status === "not_applicable") return <Minus aria-hidden="true" className={c} />;
  return <Circle aria-hidden="true" className={c} />;
}

/** Status is always shown as icon + text, never colour alone. */
export function StatusBadge({ status, className }: { status: TaskStatus; className?: string }) {
  return (
    <Badge tone={statusTone[status]} className={className}>
      <StatusIcon status={status} />
      {STATUS_LABEL[status]}
    </Badge>
  );
}
