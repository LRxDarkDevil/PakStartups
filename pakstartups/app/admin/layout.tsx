"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  Inbox,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Newspaper,
  Settings,
  HandHeart,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/lib/context/AuthContext";
import AdminGuard from "@/components/admin/AdminGuard";
import { logout } from "@/lib/firebase/auth";
import { cn } from "@/lib/cn";

const sideNav: { label: string; icon: LucideIcon; href: string }[] = [
  { label: "Listings queue", icon: LayoutDashboard, href: "/admin" },
  { label: "Moderation", icon: Inbox, href: "/admin/requests" },
  { label: "Users", icon: Users, href: "/admin/users" },
  { label: "Blog", icon: Newspaper, href: "/admin/blog" },
  { label: "Events", icon: CalendarDays, href: "/admin/events" },
  { label: "Event banner", icon: Megaphone, href: "/admin/events/announcement" },
  { label: "Volunteers", icon: HandHeart, href: "/admin/volunteers" },
  { label: "Analytics", icon: BarChart3, href: "/admin/reports" },
  { label: "Site config", icon: Settings, href: "/admin/settings" },
];

function isNavItemActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  if (href === "/admin/events") return pathname === "/admin/events";
  return pathname.startsWith(href);
}

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, profile } = useAuth();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const displayName = profile?.fullName || user?.displayName || "Admin";

  useEffect(() => {
    if (!mobileNavOpen) return;
    const prev = document.body.style.overflow;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileNavOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileNavOpen]);

  const handleLogout = async () => {
    await logout();
    router.push("/auth/login");
  };

  const navLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1" aria-label="Admin">
      {sideNav.map((item) => {
        const active = isNavItemActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold",
              active ? "bg-mint text-emerald-deep" : "text-ink-soft hover:bg-sand hover:text-ink"
            )}
          >
            <Icon aria-hidden="true" className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="space-y-2 border-t border-line pt-4">
      <p className="px-3 text-sm font-semibold text-ink truncate">{displayName}</p>
      <Link href="/" className="flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm text-ink-soft hover:bg-sand">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Public site
      </Link>
      <button type="button" onClick={handleLogout} className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-sm text-danger hover:bg-danger-soft">
        <LogOut aria-hidden="true" className="h-4 w-4" /> Log out
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-line bg-paper px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink hover:bg-sand"
          aria-label="Open admin menu"
          aria-controls="admin-mobile-sidebar"
          aria-expanded={mobileNavOpen}
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
        </button>
        <span className="font-display font-bold text-ink">PakStartups admin</span>
      </header>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button type="button" aria-label="Close admin menu" className="absolute inset-0 bg-ink/40" onClick={() => setMobileNavOpen(false)} />
          <aside id="admin-mobile-sidebar" className="relative flex h-full w-[min(20rem,88vw)] flex-col bg-surface p-4">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display font-bold text-ink">Admin</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl hover:bg-sand"
                aria-label="Close admin menu"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">{navLinks(() => setMobileNavOpen(false))}</div>
            {footer}
          </aside>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-[1440px] flex-1">
        <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-surface px-3 py-6 lg:flex">
          <Link href="/admin" className="mb-6 px-3 font-display text-lg font-bold text-ink">
            PakStartups admin
          </Link>
          {navLinks()}
          {footer}
        </aside>
        <main id="admin-main" className="min-w-0 flex-1 bg-paper">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminGuard>
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </AdminGuard>
  );
}
