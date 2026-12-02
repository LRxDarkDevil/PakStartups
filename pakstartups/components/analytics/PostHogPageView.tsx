"use client";

import { usePathname } from "next/navigation";
import posthog from "posthog-js";
import { useEffect } from "react";
import { hasAnalyticsConsent } from "@/lib/analytics";

/** Page views without query strings (filters and ids in URLs can be identifying). */
export default function PostHogPageView() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || !hasAnalyticsConsent() || !posthog.__loaded) return;
    // Collapse private workspace ids out of the path.
    const safePath = pathname.replace(/^\/dashboard\/startups\/[^/]+/, "/dashboard/startups/:id");
    posthog.capture("$pageview", { $current_url: window.location.origin + safePath });
  }, [pathname]);

  return null;
}
