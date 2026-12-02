"use client";

import posthog from "posthog-js";
import { PostHogProvider } from "posthog-js/react";
import { useEffect, useState } from "react";
import { CONSENT_EVENT, hasAnalyticsConsent } from "@/lib/analytics";
import { useAuth } from "./AuthContext";

function initPostHog() {
  if (typeof window === "undefined" || !process.env.NEXT_PUBLIC_POSTHOG_KEY || posthog.__loaded) return;
  posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com",
    person_profiles: "identified_only",
    capture_pageview: false,
    capture_pageleave: true,
    // No autocapture or session replay: they can pick up founders' private text.
    autocapture: false,
    disable_session_recording: true,
  });
}

function PostHogIdentity({ enabled }: { enabled: boolean }) {
  const { user, profile } = useAuth();

  useEffect(() => {
    if (!enabled || !posthog.__loaded) return;
    if (user) {
      // Pseudonymous: uid only, plus coarse non-identifying properties.
      posthog.identify(user.uid, {
        role: profile?.role ?? "user",
        region_id: profile?.regionId,
      });
    } else {
      posthog.reset();
    }
  }, [user, profile, enabled]);

  return null;
}

export function PHProvider({ children }: { children: React.ReactNode }) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const sync = () => {
      if (hasAnalyticsConsent()) {
        initPostHog();
        posthog.opt_in_capturing?.();
        setEnabled(true);
      } else {
        if (posthog.__loaded) posthog.opt_out_capturing();
        setEnabled(false);
      }
    };
    sync();
    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, []);

  return (
    <PostHogProvider client={posthog}>
      <PostHogIdentity enabled={enabled} />
      {children}
    </PostHogProvider>
  );
}
