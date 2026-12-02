"use client";

import { Icon } from "@/components/ui/Icon";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/context/AuthContext";
import { arrayRemove, arrayUnion, doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { formatLocation, REGIONS, type RegionId } from "@/lib/location";
import { getEcosystemOrgs, type EcosystemOrg } from "@/lib/services/ecosystem";

const CATEGORY_TABS = [
  { label: "ALL", type: null },
  { label: "INCUBATORS", type: "Incubator" },
  { label: "ACCELERATORS", type: "Accelerator" },
  { label: "CO-WORKING SPACES", type: "Co-Working" },
  { label: "VENTURE CAPITAL", type: "Venture Capital" },
  { label: "INNOVATION HUBS", type: "Innovation Hub" },
  { label: "GOVERNMENT", type: "Government" },
];

type RegionFilter = "all" | RegionId;

const typeColors: Record<string, string> = {
  Incubator: "bg-emerald text-white",
  Accelerator: "bg-emerald-hover text-white",
  "Co-Working": "bg-emerald text-white",
  "Venture Capital": "bg-emerald-deep text-white",
  Government: "bg-emerald-hover text-white",
  "Innovation Hub": "bg-emerald text-white",
};

export default function EcosystemDirectoryClient() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [orgs, setOrgs] = useState<EcosystemOrg[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [activeType, setActiveType] = useState<string | null>(null);
  const [activeRegion, setActiveRegion] = useState<RegionFilter>("all");
  const savedOrgIds = profile?.savedOrganizationIds ?? [];

  useEffect(() => {
    getEcosystemOrgs()
      .then(setOrgs)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const toggleBookmark = async (orgId: string) => {
    if (!user) {
      router.push("/auth/signup");
      return;
    }

    const ref = doc(db, "users", user.uid);
    const alreadySaved = savedOrgIds.includes(orgId);
    setSaving((prev) => new Set([...prev, orgId]));

    try {
      await updateDoc(ref, {
        savedOrganizationIds: alreadySaved ? arrayRemove(orgId) : arrayUnion(orgId),
      });
    } finally {
      setSaving((prev) => {
        const next = new Set(prev);
        next.delete(orgId);
        return next;
      });
    }
  };

  const filteredOrgs = orgs.filter((org) => {
    const typeMatch = !activeType || org.type === activeType;
    const regionMatch = activeRegion === "all" || org.regionId === activeRegion;
    return typeMatch && regionMatch;
  });

  const clearFilters = () => {
    setActiveType(null);
    setActiveRegion("all");
  };

  return (
    <>
      {/* Category tabs */}
      <div className="bg-mint border-b border-line-strong/30">
        <div className="max-w-7xl mx-auto px-8">
          <div className="flex gap-6 overflow-x-auto py-2 no-scrollbar" aria-label="Organization category filters">
            {CATEGORY_TABS.map((tab) => {
              const isActive = activeType === tab.type;
              return (
                <button
                  type="button"
                  key={tab.label}
                  onClick={() => setActiveType(tab.type)}
                  aria-pressed={isActive}
                  className={`py-3 text-xs font-black uppercase tracking-widest whitespace-nowrap transition-colors ${
                    isActive
                      ? "text-emerald border-b-2 border-emerald"
                      : "text-ink-soft hover:text-emerald"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Region filter + count */}
      <div className="max-w-7xl mx-auto px-8 py-8 flex flex-wrap items-center justify-between gap-4">
        <fieldset className="flex items-center gap-3 flex-wrap">
          <legend className="sr-only">Filter organizations by region</legend>
          <span aria-hidden="true" className="text-sm font-bold text-ink uppercase tracking-wider">
            Region:
          </span>
          <button
            type="button"
            onClick={() => setActiveRegion("all")}
            aria-pressed={activeRegion === "all"}
            className={`px-4 py-1.5 rounded-full text-sm font-bold transition-colors ${
              activeRegion === "all"
                ? "bg-emerald text-white"
                : "border border-line-strong text-ink-soft hover:border-emerald hover:text-emerald"
            }`}
          >
            All
          </button>
          {REGIONS.map((region) => (
            <button
              type="button"
              key={region.id}
              onClick={() => setActiveRegion(region.id)}
              aria-pressed={activeRegion === region.id}
              className={`px-4 py-1.5 rounded-full text-sm font-bold transition-colors ${
                activeRegion === region.id
                  ? "bg-emerald text-white"
                  : "border border-line-strong text-ink-soft hover:border-emerald hover:text-emerald"
              }`}
            >
              {region.label}
            </button>
          ))}
        </fieldset>
        {!loading && (
          <span className="text-sm text-ink-soft" aria-live="polite">
            Showing <b>{filteredOrgs.length}</b> of <b>{orgs.length}</b> organizations
          </span>
        )}
      </div>

      {/* Org grid */}
      <div className="max-w-7xl mx-auto px-8 pb-20">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, index) => (
              <div key={index} className="animate-pulse bg-white rounded-xl p-8 border border-line">
                <div className="w-12 h-12 bg-line rounded-xl mb-4" />
                <div className="h-5 bg-line rounded w-3/4 mb-2" />
                <div className="h-4 bg-line rounded w-1/2 mb-4" />
                <div className="h-4 bg-line rounded mb-2" />
                <div className="h-4 bg-line rounded w-5/6" />
              </div>
            ))}
          </div>
        ) : filteredOrgs.length === 0 ? (
          <div className="text-center py-20 bg-paper rounded-2xl border border-line">
            <Icon name="domain_disabled" className="text-5xl text-line-strong mb-3" />
            <p className="font-bold text-ink">No organizations found</p>
            <p className="text-sm text-ink-soft mt-1">Try a different category or region.</p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 px-6 py-2 border border-emerald text-emerald rounded-lg font-bold text-sm hover:bg-emerald hover:text-white transition-all"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredOrgs.map((org) => (
              <div key={org.id ?? org.name} className="bg-white rounded-xl p-8 shadow-[0_4px_24px_rgba(15,82,56,0.06)] hover:shadow-[0_12px_40px_rgba(15,82,56,0.1)] transition-all group">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 bg-mint rounded-xl flex items-center justify-center">
                    <Icon name={org.icon} className="text-emerald text-2xl" />
                  </div>
                  <span className={`px-3 py-1 text-[10px] font-bold rounded-full uppercase ${typeColors[org.type] ?? "bg-gray-200 text-gray-700"}`}>
                    {org.type}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-ink mb-1">{org.name}</h3>
                <p className="text-ink-soft text-sm flex items-center gap-1 mb-3">
                  <Icon name="location_on" className="text-sm" />
                  {formatLocation(org)}
                </p>
                <p className="text-ink-soft text-sm mb-4 line-clamp-2">{org.desc}</p>
                <div className="flex flex-wrap gap-2 mb-6">
                  {org.tags.map((tag) => (
                    <span key={tag} className="px-2 py-0.5 bg-mint text-emerald text-[10px] font-bold rounded uppercase">{tag}</span>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-line">
                  {org.website ? (
                    <a href={org.website} target="_blank" rel="noopener noreferrer" className="text-emerald font-bold text-sm flex items-center gap-1 group-hover:gap-2 transition-all">
                      Visit Website <Icon name="open_in_new" className="text-sm" />
                    </a>
                  ) : (
                    <a href={`mailto:hello@pakstartups.org?subject=Inquiry%20about%20${encodeURIComponent(org.name)}`} className="text-emerald font-bold text-sm flex items-center gap-1 group-hover:gap-2 transition-all">
                      Apply / Contact <Icon name="arrow_forward" className="text-sm" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => void toggleBookmark(org.id ?? org.name)}
                    className="text-muted hover:text-emerald transition-colors disabled:opacity-60"
                    aria-label={`Bookmark ${org.name}`}
                    disabled={saving.has(org.id ?? org.name)}
                  >
                    <Icon name={savedOrgIds.includes(org.id ?? org.name) ? "bookmark" : "bookmark_border"} className="" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-16 bg-ink rounded-2xl p-10 flex flex-col md:flex-row items-center gap-8">
          <div className="flex-1 text-white">
            <h2 className="text-3xl font-black mb-3">Missing an organization?</h2>
            <p className="text-mint max-w-lg">
              Help us build the most comprehensive directory of Pakistani startups and support organizations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push(user ? "/ecosystem/add" : "/auth/signup")}
            className="border-2 border-white text-white px-8 py-3 rounded-lg font-bold hover:bg-white hover:text-emerald transition-all whitespace-nowrap uppercase tracking-wider text-sm"
          >
            Add Organization
          </button>
        </div>
      </div>
    </>
  );
}
