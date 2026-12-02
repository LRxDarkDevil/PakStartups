import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Monitor } from "lucide-react";
import { getPastEvents, getUpcomingEvents, getWeeklyMeetups, type EventItem } from "@/lib/services/events";
import { PageHeader, Container } from "@/components/ui/PageHeader";
import { LinkButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Events",
  description: "Meetups, workshops and pitch nights for Pakistani founders, shared by the community and reviewed before they're listed.",
  alternates: { canonical: "/events" },
};

export const revalidate = 300;

const VIEWS = [
  { id: "upcoming", label: "Upcoming" },
  { id: "weekly", label: "Weekly meetups" },
  { id: "past", label: "Past" },
] as const;
type View = (typeof VIEWS)[number]["id"];

const TYPE_LABEL: Record<string, string> = {
  WORKSHOP: "Workshop",
  MEETUP: "Meetup",
  DEMO: "Demo day",
  PITCHING: "Pitching",
  CONFERENCE: "Conference",
  TALK: "Talk",
};

function eventDate(e: EventItem): Date | null {
  const ts = e.dateTs as unknown as { toDate?: () => Date } | null;
  return ts?.toDate ? ts.toDate() : null;
}

function EventRow({ e }: { e: EventItem }) {
  const d = eventDate(e);
  const place = e.isOnline ? "Online" : [e.city, e.region].filter(Boolean).join(", ") || e.location;
  const cancelled = e.updateState === "cancelled";
  return (
    <li>
      <Link
        href={`/events/${encodeURIComponent(e.id!)}`}
        className="flex gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-4 hover:border-emerald sm:p-5"
      >
        <span className="flex w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-mint py-2 text-emerald-deep">
          {d ? (
            <>
              <span className="text-xs font-semibold">{d.toLocaleString("en-GB", { month: "short", timeZone: e.timezone || "Asia/Karachi" })}</span>
              <span className="font-display text-xl font-bold leading-none">{d.toLocaleString("en-GB", { day: "numeric", timeZone: e.timezone || "Asia/Karachi" })}</span>
            </>
          ) : (
            <span className="text-xs font-semibold">TBC</span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className={cn("font-semibold text-ink", cancelled && "line-through")}>{e.title}</span>
            {e.isFeatured && <Badge tone="emerald">Featured</Badge>}
            {cancelled && <Badge tone="danger">Cancelled</Badge>}
            {e.updateState === "postponed" && <Badge tone="amber">Postponed</Badge>}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
            <span>{TYPE_LABEL[e.type] ?? e.type}</span>
            {e.dateLabel && <span>{e.dateLabel}</span>}
            <span className="inline-flex items-center gap-1">
              {e.isOnline ? <Monitor aria-hidden="true" className="h-3.5 w-3.5" /> : <MapPin aria-hidden="true" className="h-3.5 w-3.5" />}
              {place}
            </span>
          </span>
          {e.organizerName && <span className="mt-1 block text-xs text-muted">By {e.organizerName}</span>}
        </span>
      </Link>
    </li>
  );
}

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view: raw } = await searchParams;
  const view: View = VIEWS.some((v) => v.id === raw) ? (raw as View) : "upcoming";

  let events: EventItem[] = [];
  let failed = false;
  try {
    events = view === "past" ? await getPastEvents() : view === "weekly" ? await getWeeklyMeetups() : await getUpcomingEvents();
    if (view === "upcoming") events = [...events].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  } catch (err) {
    console.error("[events] load failed", err);
    failed = true;
  }

  return (
    <>
      <PageHeader
        title="Events"
        actions={
          <LinkButton href="/events/propose" variant="secondary">
            Share an event
          </LinkButton>
        }
      >
        <p>Meetups, workshops and pitch nights for founders. Anyone can share one; a volunteer checks it before it&apos;s listed. Times are Pakistan time unless the event says otherwise.</p>
      </PageHeader>

      <Container size="md" className="py-8">
        <nav aria-label="Event lists" className="flex flex-wrap gap-2">
          {VIEWS.map((v) => (
            <Link
              key={v.id}
              href={v.id === "upcoming" ? "/events" : `/events?view=${v.id}`}
              aria-current={view === v.id ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium",
                view === v.id ? "border-emerald bg-mint text-emerald-deep" : "border-line-strong text-ink-soft hover:border-ink-soft"
              )}
            >
              {v.label}
            </Link>
          ))}
        </nav>

        <div className="mt-6">
          {failed ? (
            <ErrorState message="We couldn't load events right now. Please refresh in a moment." />
          ) : events.length === 0 ? (
            <EmptyState
              title={view === "past" ? "No past events yet" : "Nothing scheduled right now"}
              action={
                <LinkButton href="/events/propose" variant="secondary">
                  Share an event
                </LinkButton>
              }
            >
              Running something founders would find useful? Tell us about it.
            </EmptyState>
          ) : (
            <ul className="space-y-3">
              {events.map((e) => (e.id ? <EventRow key={e.id} e={e} /> : null))}
            </ul>
          )}
        </div>
      </Container>
    </>
  );
}
