// lib/analytics.ts
// Product analytics. Only consented, PII-free events: never send names, emails,
// task notes, evidence or update text. IDs and enum values only.

import posthog from "posthog-js";

export const CONSENT_KEY = "cookie-consent";
export const CONSENT_EVENT = "pakstartups:consent";

export type AnalyticsEvent =
  | "guide_view"
  | "startup_workspace_created"
  | "onboarding_completed"
  | "task_started"
  | "task_completed"
  | "task_reopened"
  | "milestone_publication_requested"
  | "update_submitted"
  | "listing_submitted"
  | "directory_search"
  | "startup_profile_view"
  | "event_announcement_clicked"
  | "event_announcement_dismissed";

type Props = Record<string, string | number | boolean | null | undefined>;

export function hasAnalyticsConsent(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(CONSENT_KEY) === "accepted";
}

export function track(event: AnalyticsEvent, props: Props = {}) {
  if (!hasAnalyticsConsent() || !posthog.__loaded) return;
  posthog.capture(event, props);
}
