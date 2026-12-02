"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Container } from "@/components/ui/PageHeader";
import { RequireAuth } from "@/components/journey/RequireAuth";
import { cn } from "@/lib/cn";

const ITEMS = [
  { label: "Profile", path: "/settings" },
  { label: "Skills", path: "/settings/skills" },
  { label: "Social links", path: "/settings/social" },
  { label: "Privacy", path: "/settings/privacy" },
  { label: "Notifications", path: "/settings/notifications" },
  { label: "Sign-in", path: "/settings/security" },
  { label: "Delete account", path: "/settings/danger", danger: true },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <Container className="py-10">
      <h1 className="font-display text-3xl font-bold text-ink">Settings</h1>
      <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-start">
        <nav aria-label="Settings" className="md:w-52 md:shrink-0">
          <ul className="flex gap-1 overflow-x-auto pb-2 md:flex-col md:pb-0">
            {ITEMS.map((item) => {
              const active = pathname === item.path;
              return (
                <li key={item.path} className="shrink-0">
                  <Link
                    href={item.path}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center whitespace-nowrap rounded-xl px-3 text-sm font-medium",
                      active ? "bg-mint font-semibold text-emerald-deep" : item.danger ? "text-danger hover:bg-danger-soft" : "text-ink-soft hover:bg-sand"
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="min-w-0 flex-1">
          <Suspense fallback={null}>
            <RequireAuth>{() => <>{children}</>}</RequireAuth>
          </Suspense>
        </div>
      </div>
    </Container>
  );
}
