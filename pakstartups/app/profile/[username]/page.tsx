import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink, MapPin } from "lucide-react";
import { getPublicProfile } from "@/lib/services/publicProfiles";
import { getApprovedStartupsByOwner, type Startup } from "@/lib/services/startups";
import { isSafeUrl } from "@/lib/journey/progress";
import { Container } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { StartupCard } from "@/components/journey/StartupCard";
import { OwnProfileActions } from "./OwnProfileActions";

export const revalidate = 300;

type Params = { params: Promise<{ username: string }> };

async function load(uid: string) {
  const profile = await getPublicProfile(uid).catch(() => null);
  if (!profile) return null;
  const startups = await getApprovedStartupsByOwner(uid).catch(() => [] as Startup[]);
  return { profile, startups: JSON.parse(JSON.stringify(startups)) as Startup[] };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { username } = await params;
  const data = await load(username);
  if (!data) return { title: "Profile not found", robots: { index: false } };
  return { title: data.profile.displayName || "Founder", robots: { index: false } };
}

export default async function ProfilePage({ params }: Params) {
  const { username } = await params;
  const data = await load(username);
  if (!data) notFound();
  const { profile, startups } = data;
  const links = Object.entries(profile.socialLinks ?? {}).filter(([, v]) => isSafeUrl(v));
  const name = profile.displayName || "PakStartups member";

  return (
    <Container size="md" className="py-12">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          {profile.photoURL ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.photoURL} alt="" referrerPolicy="no-referrer" className="h-20 w-20 rounded-full object-cover" />
          ) : (
            <span aria-hidden="true" className="flex h-20 w-20 items-center justify-center rounded-full bg-mint font-display text-2xl font-bold text-emerald-deep">
              {name[0]?.toUpperCase()}
            </span>
          )}
          <div>
            <h1 className="font-display text-3xl font-bold text-ink">{name}</h1>
            {(profile.city || profile.region) && (
              <p className="mt-1 flex items-center gap-1 text-sm text-muted">
                <MapPin aria-hidden="true" className="h-4 w-4" />
                {[profile.city, profile.region].filter(Boolean).join(", ")}
              </p>
            )}
          </div>
        </div>
        <OwnProfileActions uid={profile.uid} />
      </div>

      {profile.bio && <p className="mt-6 whitespace-pre-line leading-relaxed text-ink-soft">{profile.bio}</p>}

      {profile.skills?.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2">
          {profile.skills.map((s) => (
            <li key={s}>
              <Badge tone="outline">{s}</Badge>
            </li>
          ))}
        </ul>
      )}

      {links.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
          {links.map(([k, v]) => (
            <li key={k}>
              <a href={v} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold capitalize text-emerald hover:underline">
                {k} <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
              </a>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="startups-heading" className="mt-12 border-t border-line pt-8">
        <h2 id="startups-heading" className="font-display text-xl font-semibold text-ink">
          Startups
        </h2>
        {startups.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No public listings.</p>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {startups.map((s) => (
              <li key={s.id}>
                <StartupCard startup={s} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </Container>
  );
}
