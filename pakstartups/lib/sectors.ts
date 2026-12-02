import { DEFAULT_SITE_FILTERS } from "@/lib/services/siteConfig";

/** Sector options for listings and directory filters. Shared by server and client code. */
export const SECTORS = [...DEFAULT_SITE_FILTERS.categories, "Other"];
