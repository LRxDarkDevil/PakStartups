import { createCanonicalLocation, isRegionId, type RegionId } from "../location";
import { HELP_TAGS, mapLegacyStage, type DeclaredStage } from "../journey/tasks";

export const CURRENT_STARTUP_SCHEMA_VERSION = 2;
export const CURRENT_WORKSPACE_SCHEMA_VERSION = 1;

export type LegacyTeamMember = { name: string; role: string };

const VALID_HELP_TAGS = new Set<string>(HELP_TAGS.map((t) => t.id));

export function asTrimmedString(value: unknown, maxLen?: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return maxLen !== undefined ? trimmed.slice(0, maxLen) : trimmed;
}

/** Normalize legacy string or string[] values (e.g. `founders`) into a clean string[]. */
export function normalizeStringArray(value: unknown, maxItems = 10, maxItemLen = 80): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim().slice(0, maxItemLen))
      .filter(Boolean)
      .slice(0, maxItems);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim().slice(0, maxItemLen))
      .filter(Boolean)
      .slice(0, maxItems);
  }
  return [];
}

/** Normalize `team` or fall back to legacy `founders` so old listings preserve member names. */
export function normalizeTeam(team: unknown, founders?: unknown): LegacyTeamMember[] {
  if (Array.isArray(team)) {
    const cleaned = team
      .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === "object"))
      .map((m) => ({
        name: asTrimmedString(m.name, 80) ?? "",
        role: asTrimmedString(m.role, 60) ?? "",
      }))
      .filter((m) => m.name.length > 0)
      .slice(0, 10);
    if (cleaned.length > 0) return cleaned;
  }
  return normalizeStringArray(founders, 10, 80).map((name) => ({ name, role: "" }));
}

export function normalizeHelpTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((tag): tag is string => typeof tag === "string" && VALID_HELP_TAGS.has(tag))
    .slice(0, 5);
}

/**
 * Pure read-time upgrader for `startups/{id}` documents.
 * Ensures pre-revival documents never crash readers even before a batch migration runs.
 */
export function upgradeStartupRecord(data: Record<string, unknown>) {
  const city = asTrimmedString(data.city, 120) ?? "";
  const regionIdInput = isRegionId(data.regionId) ? data.regionId : undefined;
  const canonical = createCanonicalLocation({ regionId: regionIdInput, city });

  const stage = asTrimmedString(data.stage, 60) ?? "";
  const declaredStageRaw = asTrimmedString(data.declaredStage, 60);
  const mappedStage = mapLegacyStage(declaredStageRaw || stage);

  return {
    name: asTrimmedString(data.name, 100) ?? "",
    tagline: asTrimmedString(data.tagline, 140),
    desc: typeof data.desc === "string" ? data.desc : "",
    stage,
    declaredStage: declaredStageRaw ?? mappedStage ?? undefined,
    category: asTrimmedString(data.category, 80) ?? "",
    slug: asTrimmedString(data.slug, 80) ?? "",
    logo: typeof data.logo === "string" ? data.logo : "",
    website: asTrimmedString(data.website, 300),
    linkedin: asTrimmedString(data.linkedin, 300),
    city,
    country: (typeof data.country === "string" ? data.country : canonical.country) as "Pakistan",
    countryCode: (typeof data.countryCode === "string" ? data.countryCode : canonical.countryCode) as "PK",
    regionId: (regionIdInput ?? canonical.regionId) as RegionId,
    region: typeof data.region === "string" && data.region.trim() ? data.region : canonical.region,
    views: typeof data.views === "number" && Number.isFinite(data.views) ? data.views : 0,
    founders: normalizeStringArray(data.founders, 10, 80),
    team: Array.isArray(data.team) ? normalizeTeam(data.team) : undefined,
    helpTags: normalizeHelpTags(data.helpTags),
  };
}

export type DraftProfileInput = {
  name: string;
  tagline?: string;
  desc?: string;
  declaredStage?: DeclaredStage;
  category?: string;
  city?: string;
  regionId?: RegionId;
  website?: string;
  linkedin?: string;
  team?: LegacyTeamMember[];
  helpTags?: string[];
};

/** Build a valid workspace `draftProfile` from an existing (possibly legacy) startup document. */
export function buildDraftProfileFromStartup(startup: Record<string, unknown>): DraftProfileInput {
  const normalized = upgradeStartupRecord(startup);
  const declaredStage = mapLegacyStage(
    asTrimmedString(startup.declaredStage) || asTrimmedString(startup.stage)
  ) ?? undefined;
  const team = normalizeTeam(startup.team, startup.founders);

  return {
    name: normalized.name || "Untitled startup",
    ...(normalized.tagline ? { tagline: normalized.tagline } : {}),
    ...(normalized.desc.trim() ? { desc: normalized.desc.trim().slice(0, 2000) } : {}),
    ...(declaredStage ? { declaredStage } : {}),
    ...(normalized.category ? { category: normalized.category } : {}),
    ...(normalized.city ? { city: normalized.city } : {}),
    ...(normalized.regionId ? { regionId: normalized.regionId } : {}),
    ...(normalized.website ? { website: normalized.website } : {}),
    ...(normalized.linkedin ? { linkedin: normalized.linkedin } : {}),
    ...(team.length > 0 ? { team } : {}),
    ...(normalized.helpTags.length > 0 ? { helpTags: normalized.helpTags } : {}),
  };
}
