"use client";

import { useEffect } from "react";
import { GUIDE_VERSION } from "@/lib/journey/tasks";
import { track } from "@/lib/analytics";

export function GuideViewTracker({ stage }: { stage: string }) {
  useEffect(() => {
    track("guide_view", { stage, guide_version: GUIDE_VERSION });
  }, [stage]);
  return null;
}
