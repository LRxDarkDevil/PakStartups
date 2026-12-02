"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CONSENT_EVENT, CONSENT_KEY } from "@/lib/analytics";
import { Button } from "@/components/ui/Button";

export default function CookieConsent() {
  const [dismissed, setDismissed] = useState(false);
  const undecided = useSyncExternalStore(
    (cb) => {
      window.addEventListener(CONSENT_EVENT, cb);
      return () => window.removeEventListener(CONSENT_EVENT, cb);
    },
    () => !localStorage.getItem(CONSENT_KEY),
    () => false
  );
  const show = undecided && !dismissed;

  const decide = (value: "accepted" | "declined") => {
    localStorage.setItem(CONSENT_KEY, value);
    window.dispatchEvent(new Event(CONSENT_EVENT));
    setDismissed(true);
  };

  if (!show) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[100] p-3 sm:p-5" role="region" aria-label="Cookie choice">
      <div className="mx-auto flex max-w-3xl flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-[0_16px_40px_-16px_rgba(20,32,26,0.3)] sm:flex-row sm:items-center">
        <p className="flex-1 text-sm leading-relaxed text-ink-soft">
          We&apos;d like to count page visits and which guide steps people use, so we know what to improve. We never record what you write in your workspace.{" "}
          <Link href="/privacy" className="font-semibold text-emerald underline underline-offset-4">
            Privacy policy
          </Link>
        </p>
        <div className="flex shrink-0 gap-2">
          <Button variant="secondary" size="sm" onClick={() => decide("declined")}>
            No thanks
          </Button>
          <Button size="sm" onClick={() => decide("accepted")}>
            Allow analytics
          </Button>
        </div>
      </div>
    </div>
  );
}
