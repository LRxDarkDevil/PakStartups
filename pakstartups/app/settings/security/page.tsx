"use client";

import { ExternalLink } from "lucide-react";
import { useAuth } from "@/lib/context/AuthContext";

export default function SecurityPage() {
  const { user } = useAuth();
  return (
    <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-7">
      <h2 className="font-display text-xl font-semibold text-ink">Sign-in and security</h2>
      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-muted">Email</dt>
          <dd className="mt-0.5 font-medium text-ink">{user?.email ?? "Not available"}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Sign-in method</dt>
          <dd className="mt-0.5 font-medium text-ink">Google</dd>
        </div>
      </dl>
      <p className="mt-6 leading-relaxed text-ink-soft">
        PakStartups has no password of its own. Your account is as safe as your Google account, so turn on 2-Step Verification there and sign out on shared computers.
      </p>
      <a
        href="https://myaccount.google.com/security"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex min-h-10 items-center gap-1.5 font-semibold text-emerald hover:underline"
      >
        Google account security <ExternalLink aria-hidden="true" className="h-4 w-4" />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    </section>
  );
}
