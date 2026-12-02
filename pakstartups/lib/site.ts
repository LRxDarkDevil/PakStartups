// lib/site.ts
// Single source for the canonical site URL.

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://pakstartups.org").replace(/\/$/, "");
export const SITE_NAME = "PakStartups";
export const SITE_TAGLINE = "From idea to launch, one step at a time.";
export const SITE_DESCRIPTION =
  "A free, Pakistan-specific guide for first-time founders, with a private workspace to track your progress and a community directory of startups.";
