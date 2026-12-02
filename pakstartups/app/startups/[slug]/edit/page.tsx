import { redirect } from "next/navigation";
import { getStartupBySlug } from "@/lib/services/startups";

// Listing edits now live in the founder workspace. Keep old links working.
export default async function LegacyEditPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const startup = await getStartupBySlug(decodeURIComponent(slug)).catch(() => null);
  redirect(startup?.id ? `/dashboard/startups/${startup.id}/listing` : "/dashboard");
}
