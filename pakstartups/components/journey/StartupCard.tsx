import Link from "next/link";
import { MapPin } from "lucide-react";
import { HELP_TAGS } from "@/lib/journey/tasks";
import { stageLabel, type Startup } from "@/lib/services/startups";
import { Badge } from "@/components/ui/Badge";

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function StartupLogo({ startup, size = "md" }: { startup: Pick<Startup, "name" | "logo">; size?: "md" | "lg" }) {
  const cls = size === "lg" ? "h-16 w-16 rounded-2xl text-xl" : "h-11 w-11 rounded-xl text-sm";
  if (startup.logo && /^https:\/\//.test(startup.logo)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={startup.logo} alt="" className={`${cls} shrink-0 border border-line bg-surface object-contain`} />;
  }
  return (
    <span aria-hidden="true" className={`${cls} flex shrink-0 items-center justify-center bg-mint font-display font-bold text-emerald-deep`}>
      {initials(startup.name) || "?"}
    </span>
  );
}

export function helpLabel(id: string) {
  return HELP_TAGS.find((t) => t.id === id)?.label ?? id;
}

export function StartupCard({ startup }: { startup: Startup }) {
  const stage = stageLabel(startup);
  const place = startup.city || startup.region;
  return (
    <Link
      href={`/startups/${startup.slug}`}
      className="group flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-surface p-5 transition-colors hover:border-emerald/40"
    >
      <div className="flex items-start gap-3.5">
        <StartupLogo startup={startup} />
        <div className="min-w-0">
          <h3 className="truncate font-display text-lg font-semibold text-ink group-hover:text-emerald">{startup.name}</h3>
          <p className="text-sm text-muted">{[startup.category, stage].filter(Boolean).join(" · ")}</p>
        </div>
      </div>
      <p className="mt-3 line-clamp-2 flex-1 text-sm leading-relaxed text-ink-soft">{startup.tagline || startup.desc}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {place && (
          <span className="inline-flex items-center gap-1 text-xs text-muted">
            <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
            {place}
          </span>
        )}
        {(startup.helpTags ?? []).slice(0, 2).map((t) => (
          <Badge key={t} tone="emerald">
            Looking for: {helpLabel(t)}
          </Badge>
        ))}
      </div>
    </Link>
  );
}
