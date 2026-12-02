// lib/validations/startup.ts
import { isRegionId, RegionId, createCanonicalLocation, CanonicalLocation } from "@/lib/location";
import { DECLARED_STAGES, HELP_TAGS } from "@/lib/journey/tasks";

export const STARTUP_NAME_MIN_LENGTH = 2;
export const STARTUP_NAME_MAX_LENGTH = 100;
export const STARTUP_TAGLINE_MAX_LENGTH = 140;
export const STARTUP_DESC_MIN_LENGTH = 20;
export const STARTUP_DESC_MAX_LENGTH = 2000;

/** Current stage vocabulary plus legacy values kept for existing listings. */
export const ACCEPTED_STAGES = [...DECLARED_STAGES, "MVP", "Growth", "Scaling"] as const;

export type StartupSubmissionInput = {
  name: string;
  tagline: string;
  desc: string;
  category: string;
  regionId: string;
  city?: string;
  website?: string;
  stage: string;
  teamSize?: string;
  founders?: string;
  linkedin?: string;
  helpTags?: string[];
};

export type NormalizedStartupSubmission = {
  name: string;
  tagline: string;
  desc: string;
  category: string;
  stage: string;
  teamSize: string;
  founders: string[];
  linkedin: string;
  website: string;
  city: string;
  regionId: RegionId;
  slug: string;
  helpTags: string[];
  location: CanonicalLocation;
};

export type StartupSubmissionValidationResult = {
  valid: boolean;
  errors: Record<string, string>;
  normalizedData?: NormalizedStartupSubmission;
};

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

function isHttpUrl(value: string) {
  return /^https?:\/\//i.test(value);
}

export function validateStartupSubmission(input: StartupSubmissionInput): StartupSubmissionValidationResult {
  const errors: Record<string, string> = {};

  const name = input.name ? input.name.trim() : "";
  const tagline = input.tagline ? input.tagline.trim() : "";
  const desc = input.desc ? input.desc.trim() : "";
  const category = input.category ? input.category.trim() : "";
  const regionIdInput = input.regionId ? input.regionId.trim() : "";
  const city = input.city ? input.city.trim() : "";
  const website = input.website ? input.website.trim() : "";
  const stage = input.stage ? input.stage.trim() : "";
  const teamSize = input.teamSize ? input.teamSize.trim() : "1 (Solo Founder)";
  const linkedin = input.linkedin ? input.linkedin.trim() : "";
  const foundersRaw = input.founders ? input.founders : "";
  const validHelp = new Set<string>(HELP_TAGS.map((t) => t.id));
  const helpTags = (input.helpTags ?? []).filter((t) => validHelp.has(t));

  if (!name) {
    errors.name = "Add your startup's name.";
  } else if (name.length < STARTUP_NAME_MIN_LENGTH) {
    errors.name = `The name needs at least ${STARTUP_NAME_MIN_LENGTH} characters.`;
  } else if (name.length > STARTUP_NAME_MAX_LENGTH) {
    errors.name = `Keep the name under ${STARTUP_NAME_MAX_LENGTH} characters.`;
  } else if (!slugify(name)) {
    errors.name = "Use at least one letter or number in the name.";
  }

  if (!tagline) {
    errors.tagline = "Add a one-line description.";
  } else if (tagline.length > STARTUP_TAGLINE_MAX_LENGTH) {
    errors.tagline = `Keep it under ${STARTUP_TAGLINE_MAX_LENGTH} characters.`;
  }

  if (!desc) {
    errors.desc = "Describe what you're building.";
  } else if (desc.length < STARTUP_DESC_MIN_LENGTH) {
    errors.desc = `Write at least ${STARTUP_DESC_MIN_LENGTH} characters.`;
  } else if (desc.length > STARTUP_DESC_MAX_LENGTH) {
    errors.desc = `Keep it under ${STARTUP_DESC_MAX_LENGTH} characters.`;
  }

  if (!category) errors.category = "Choose a sector.";

  if (!regionIdInput || !isRegionId(regionIdInput)) errors.regionId = "Choose a region.";

  if (!stage) {
    errors.stage = "Choose your current stage.";
  } else if (!(ACCEPTED_STAGES as readonly string[]).includes(stage)) {
    errors.stage = "Choose one of the listed stages.";
  }

  if (city && city.length > 120) errors.city = "Keep the city under 120 characters.";

  if (website) {
    if (website.length > 300) errors.website = "Keep the link under 300 characters.";
    else if (!isHttpUrl(website)) errors.website = "Links start with http:// or https://.";
  }
  if (linkedin && !isHttpUrl(linkedin)) errors.linkedin = "Links start with http:// or https://.";

  if (Object.keys(errors).length > 0) return { valid: false, errors };

  const regionId = regionIdInput as RegionId;
  const location = createCanonicalLocation({ regionId, city });
  const founders = foundersRaw
    .split(",")
    .map((f) => f.trim())
    .filter(Boolean)
    .slice(0, 10);

  return {
    valid: true,
    errors: {},
    normalizedData: {
      name,
      tagline,
      desc,
      category,
      stage,
      teamSize,
      founders,
      linkedin,
      website,
      city,
      regionId,
      slug: slugify(name),
      helpTags,
      location,
    },
  };
}
