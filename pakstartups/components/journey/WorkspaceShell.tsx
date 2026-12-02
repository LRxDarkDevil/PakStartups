"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Container } from "@/components/ui/PageHeader";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { LinkButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import type { WorkspaceData } from "./useWorkspace";

export function WorkspaceError({ error, onRetry }: { error: string; onRetry: () => void }) {
  if (error === "not_found") {
    return (
      <Container className="py-14">
        <EmptyState title="We can't find that workspace" action={<LinkButton href="/dashboard">Back to my workspace</LinkButton>}>
          It may have been deleted, or it belongs to a different account.
        </EmptyState>
      </Container>
    );
  }
  return (
    <Container className="py-14">
      <ErrorState message="We couldn't load this workspace. Check your connection." onRetry={onRetry} />
    </Container>
  );
}

/** Header + section tabs shared by every page inside a workspace. */
export function WorkspaceShell({ data, children }: { data: WorkspaceData; children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const { workspace, listing } = data;
  const base = `/dashboard/startups/${workspace.id}`;
  const tabs = [
    { label: "Steps", href: base, active: pathname === base || pathname.startsWith(`${base}/tasks`) },
    { label: "Updates", href: `${base}/updates`, active: pathname.startsWith(`${base}/updates`) },
    { label: "Listing", href: `${base}/listing`, active: pathname.startsWith(`${base}/listing`) },
  ];

  return (
    <>
      <header className="border-b border-line">
        <Container className="pt-6">
          <Link href="/dashboard" className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-muted hover:text-emerald">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" /> My workspace
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{workspace.draftProfile.name}</h1>
            {workspace.draftProfile.declaredStage && <Badge>{workspace.draftProfile.declaredStage}</Badge>}
            {listing?.status === "approved" ? (
              <Badge tone="emerald">Listed</Badge>
            ) : listing?.status === "pending" ? (
              <Badge tone="amber">Listing in review</Badge>
            ) : (
              <Badge tone="outline">Private</Badge>
            )}
          </div>
          {workspace.draftProfile.tagline && <p className="mt-1 text-ink-soft">{workspace.draftProfile.tagline}</p>}
          <nav aria-label="Workspace sections" className="mt-5 flex gap-1">
            {tabs.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                aria-current={t.active ? "page" : undefined}
                className={cn(
                  "-mb-px inline-flex min-h-11 items-center border-b-2 px-3 text-sm font-semibold",
                  t.active ? "border-emerald text-emerald-deep" : "border-transparent text-muted hover:text-ink"
                )}
              >
                {t.label}
              </Link>
            ))}
          </nav>
        </Container>
      </header>
      {children}
    </>
  );
}
