"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

const columns = [
  {
    title: "Build",
    links: [
      { label: "The startup guide", href: "/guide" },
      { label: "Start your startup", href: "/startups/submit" },
      { label: "My workspace", href: "/dashboard" },
      { label: "Suggest a startup", href: "/startups/nominate" },
    ],
  },
  {
    title: "Explore",
    links: [
      { label: "Startups", href: "/startups" },
      { label: "Founder updates", href: "/updates" },
      { label: "Resources", href: "/resources" },
      { label: "Events", href: "/events" },
      { label: "Blog", href: "/blog" },
    ],
  },
  {
    title: "PakStartups",
    links: [
      { label: "About", href: "/about" },
      { label: "FAQ", href: "/faq" },
      { label: "Contact", href: "/contact" },
      { label: "Volunteer", href: "/volunteer" },
    ],
  },
];

const community = [
  { label: "WhatsApp group", href: "/whatsapp" },
  { label: "r/PakStartups", href: "https://reddit.com/r/PakStartups" },
  { label: "Discord", href: "https://discord.gg/v336zDnYrF" },
  { label: "LinkedIn", href: "https://linkedin.com/company/pakstartups" },
];

export default function Footer() {
  const pathname = usePathname() ?? "";
  if (pathname.startsWith("/admin") || pathname.startsWith("/studio")) return null;

  return (
    <footer className="mt-24 border-t border-line bg-sand/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg">
            <Image src="/logo.png" alt="" width={28} height={28} className="h-7 w-7 object-contain" />
            <span className="font-display text-lg font-bold text-ink">PakStartups</span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft">
            A community of Pakistani founders that started on Reddit. Take what helps you. Share what you learn, so the next founder has it easier.
          </p>
          <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {community.map((c) => (
              <li key={c.href}>
                <a
                  href={c.href}
                  target={c.href.startsWith("http") ? "_blank" : undefined}
                  rel={c.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="font-medium text-emerald underline-offset-4 hover:underline"
                >
                  {c.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="font-sans text-sm font-semibold text-ink">{col.title}</h2>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-ink-soft hover:text-emerald">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>
            The guide is general education, not legal, tax or financial advice. Progress on PakStartups is reported by founders and is not verified.
          </p>
          <div className="flex shrink-0 gap-4">
            <Link href="/privacy" className="hover:text-ink">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-ink">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
