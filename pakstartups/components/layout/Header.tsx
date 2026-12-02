"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/lib/context/AuthContext";
import { logout } from "@/lib/firebase/auth";
import { cn } from "@/lib/cn";
import { LinkButton } from "@/components/ui/Button";
import EventAnnouncementBar from "./EventAnnouncementBar";
import NotificationMenu from "./NotificationMenu";

const navLinks = [
  { label: "Guide", href: "/guide" },
  { label: "Startups", href: "/startups" },
  { label: "Updates", href: "/updates" },
  { label: "Resources", href: "/resources" },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export default function Header() {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [brokenImg, setBrokenImg] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // Close menus when the route changes (adjusting state during render, per React docs).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMobileOpen(false);
    setMenuOpen(false);
  }

  const avatarUrl = profile?.photoURL || user?.photoURL;
  const imgError = Boolean(avatarUrl) && brokenImg === avatarUrl;

  // Hooks above run on every render; admin and studio have their own chrome.
  if (pathname.startsWith("/admin") || pathname.startsWith("/studio")) return null;

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const displayName = profile?.fullName || user?.displayName || "Account";
  const initials =
    displayName
      .split(" ")
      .map((w) => w[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?";

  const accountLinks = [
    ...(profile?.role === "admin" ? [{ label: "Admin", href: "/admin" }] : []),
    { label: "My workspace", href: "/dashboard" },
    { label: "Public profile", href: user ? `/profile/${user.uid}` : "/settings" },
    { label: "Notifications", href: "/notifications" },
    { label: "Settings", href: "/settings" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-line bg-paper/95 supports-[backdrop-filter]:bg-paper/90">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-emerald focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <EventAnnouncementBar />
      <nav aria-label="Main" className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 rounded-lg" aria-label="PakStartups home">
          <Image src="/logo.png" alt="" width={32} height={32} className="h-8 w-8 object-contain" priority />
          <span className="font-display text-lg font-bold tracking-tight text-ink">PakStartups</span>
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={isActive(pathname, link.href) ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-2 text-[0.95rem] font-medium transition-colors",
                  isActive(pathname, link.href)
                    ? "bg-mint text-emerald-deep"
                    : "text-ink-soft hover:bg-sand hover:text-ink"
                )}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-2 md:flex">
          {loading ? (
            <div className="h-9 w-40 animate-pulse rounded-full bg-sand" aria-hidden="true" />
          ) : user ? (
            <>
              <LinkButton href="/dashboard" size="sm">
                My workspace
              </LinkButton>
              <NotificationMenu />
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label="Account menu"
                  className="flex min-h-10 items-center gap-1 rounded-full py-1 pl-1 pr-2 hover:bg-sand"
                >
                  {avatarUrl && !imgError ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenImg(avatarUrl ?? null)}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald text-xs font-bold text-white">
                      {initials}
                    </span>
                  )}
                  <ChevronDown aria-hidden="true" className="h-4 w-4 text-muted" />
                </button>
                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-12 w-60 overflow-hidden rounded-2xl border border-line bg-surface py-1.5 shadow-[0_12px_32px_-12px_rgba(20,32,26,0.25)]"
                  >
                    <p className="truncate px-4 pb-2 pt-1.5 text-sm font-semibold text-ink">{displayName}</p>
                    {accountLinks.map((item) => (
                      <Link
                        key={item.href}
                        role="menuitem"
                        href={item.href}
                        className="block px-4 py-2.5 text-sm text-ink-soft hover:bg-paper hover:text-ink"
                      >
                        {item.label}
                      </Link>
                    ))}
                    <div className="my-1 border-t border-line" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-ink-soft hover:bg-paper hover:text-danger"
                    >
                      <LogOut aria-hidden="true" className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="rounded-full px-3.5 py-2 text-[0.95rem] font-medium text-ink-soft hover:bg-sand hover:text-ink"
              >
                Log in
              </Link>
              <LinkButton href="/startups/submit" size="sm">
                Start your startup
              </LinkButton>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-sand md:hidden"
          onClick={() => setMobileOpen((o) => !o)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
        >
          {mobileOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
        </button>
      </nav>

      <div id="mobile-nav" hidden={!mobileOpen} className="border-t border-line bg-paper px-5 pb-6 pt-3 md:hidden">
        <ul className="space-y-1">
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={isActive(pathname, link.href) ? "page" : undefined}
                className="block rounded-xl px-3 py-3 text-base font-medium text-ink hover:bg-sand aria-[current=page]:bg-mint aria-[current=page]:text-emerald-deep"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
          {user ? (
            <>
              <LinkButton href="/dashboard">My workspace</LinkButton>
              {accountLinks
                .filter((l) => l.href !== "/dashboard")
                .map((l) => (
                  <Link key={l.href} href={l.href} className="rounded-xl px-3 py-3 text-ink-soft hover:bg-sand">
                    {l.label}
                  </Link>
                ))}
              <button type="button" onClick={handleLogout} className="rounded-xl px-3 py-3 text-left text-ink-soft hover:bg-sand">
                Sign out
              </button>
            </>
          ) : (
            <>
              <LinkButton href="/startups/submit">Start your startup</LinkButton>
              <LinkButton href="/auth/login" variant="secondary">
                Log in
              </LinkButton>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
