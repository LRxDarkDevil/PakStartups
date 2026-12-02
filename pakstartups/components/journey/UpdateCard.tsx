import Link from "next/link";
import type { ReactNode } from "react";
import { updateTypeLabel, type PublicUpdate } from "@/lib/services/updates";
import { Badge } from "@/components/ui/Badge";

export function formatDate(value: { toDate?: () => Date } | undefined | null) {
  const d = value?.toDate?.();
  if (!d) return "";
  return new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric" }).format(d);
}

export function UpdateCard({
  update,
  showStartup = true,
  actions,
}: {
  update: PublicUpdate;
  showStartup?: boolean;
  actions?: ReactNode;
}) {
  const tone = update.type === "need_help" ? "amber" : update.type === "looking_for" ? "emerald" : "neutral";
  return (
    <article className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {showStartup &&
          (update.startupSlug ? (
            <Link href={`/startups/${update.startupSlug}`} className="font-display text-base font-semibold text-ink hover:text-emerald">
              {update.startupName}
            </Link>
          ) : (
            <span className="font-display text-base font-semibold text-ink">{update.startupName}</span>
          ))}
        <Badge tone={tone}>{updateTypeLabel(update.type)}</Badge>
        <time className="text-xs text-muted">{formatDate(update.publishedAt)}</time>
      </header>
      <p className="mt-3 whitespace-pre-line text-[0.97rem] leading-relaxed text-ink-soft">{update.body}</p>
      {(update.stage || update.city || actions) && (
        <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
          <span>{[update.stage, update.city].filter(Boolean).join(" · ")}</span>
          {actions}
        </footer>
      )}
    </article>
  );
}
