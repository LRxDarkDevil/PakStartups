import Link from "next/link";

export default function NotificationSettingsPage() {
  return (
    <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-7">
      <h2 className="font-display text-xl font-semibold text-ink">Notifications</h2>
      <p className="mt-2 leading-relaxed text-ink-soft">
        We only notify you on the site, under the bell in the header: when a moderator approves or asks for changes to something you sent, or decides on a claim. We don&apos;t send email at the moment.
      </p>
      <Link href="/notifications" className="mt-4 inline-block font-semibold text-emerald hover:underline">
        See your notifications
      </Link>
    </section>
  );
}
