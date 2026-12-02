import type { MetadataRoute } from "next";
import { getPublicEventsForSitemap } from "@/lib/services/events";
import { getSanityPostSlugs } from "@/sanity/lib/queries";
import { getApprovedStartups } from "@/lib/services/startups";
import { STAGES } from "@/lib/journey/tasks";
import { SITE_URL } from "@/lib/site";

const site = SITE_URL;

function asDate(value: unknown, fallback: Date) {
  if (value && typeof value === "object" && "toDate" in value && typeof (value as { toDate?: unknown }).toDate === "function") {
    return (value as { toDate: () => Date }).toDate();
  }
  if (value instanceof Date) return value;
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return fallback;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const generatedAt = new Date();
  const staticRoutes = [
    "",
    "/guide",
    ...STAGES.map((st) => `/guide/${st.slug}`),
    "/startups",
    "/updates",
    "/resources",
    "/events",
    "/ecosystem",
    "/blog",
    "/about",
    "/faq",
    "/contact",
    "/volunteer",
    "/privacy",
    "/terms",
  ].map((path) => ({
    url: `${site}${path}`,
    lastModified: generatedAt,
    changeFrequency: "weekly" as const,
    priority: path === "" || path === "/guide" ? 1 : 0.7,
  }));

  const [blogPosts, events, startups] = await Promise.all([
    getSanityPostSlugs().catch(() => []),
    getPublicEventsForSitemap().catch(() => []),
    getApprovedStartups().catch(() => []),
  ]);

  const startupRoutes = startups.flatMap((s) => s.slug ? [{
    url: `${site}/startups/${encodeURIComponent(s.slug)}`,
    lastModified: asDate(s.lastPublicActivityAt, asDate(s.updatedAt, asDate(s.createdAt, generatedAt))),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }] : []);

  const blogRoutes = blogPosts.map((post) => ({
    url: `${site}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const eventRoutes = events.flatMap((event) => event.id ? [{
    url: `${site}/events/${encodeURIComponent(event.id)}`,
    lastModified: asDate(event.updatedAt, asDate(event.createdAt, generatedAt)),
    changeFrequency: "daily" as const,
    priority: event.isFeatured ? 0.9 : 0.8,
  }] : []);

  return [...staticRoutes, ...startupRoutes, ...blogRoutes, ...eventRoutes];
}
