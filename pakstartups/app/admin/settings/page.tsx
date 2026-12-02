"use client";

import { useEffect, useState } from "react";
import { DEFAULT_SITE_FILTERS, getSiteFilters, saveSiteFilters } from "@/lib/services/siteConfig";
import { TagInput } from "@/components/ui/TagInput";
import { RotateCcw, Check, Save } from "lucide-react";

export default function AdminSiteConfigPage() {
  const [regions, setRegions] = useState<string[]>(DEFAULT_SITE_FILTERS.regions);
  const [categories, setCategories] = useState<string[]>(DEFAULT_SITE_FILTERS.categories);
  const [pinnedQuickSearch, setPinnedQuickSearch] = useState<string[]>(
    DEFAULT_SITE_FILTERS.pinnedQuickSearch
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    getSiteFilters()
      .then((filters) => {
        setRegions(filters.regions);
        setCategories(filters.categories);
        setPinnedQuickSearch(filters.pinnedQuickSearch);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSavedSuccess(false);
    try {
      await saveSiteFilters({
        regions,
        categories,
        pinnedQuickSearch,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    if (confirm("Are you sure you want to reset regions, categories, and pinned quick search tags to default values?")) {
      setRegions(DEFAULT_SITE_FILTERS.regions);
      setCategories(DEFAULT_SITE_FILTERS.categories);
      setPinnedQuickSearch(DEFAULT_SITE_FILTERS.pinnedQuickSearch);
    }
  };

  return (
    <div className="p-8 space-y-8 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-extrabold text-ink tracking-tight">Site Config</h2>
          <p className="text-ink-soft font-medium mt-1">
            Edit directory regions, categories, and pinned Homepage Quick Search tags without touching app code.
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-muted hover:text-ink bg-surface border border-line hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Defaults</span>
        </button>
      </div>

      {loading ? (
        <div className="py-12 flex items-center justify-center text-muted font-medium">
          Loading configuration…
        </div>
      ) : (
        <div className="space-y-6">
          {/* Main Config Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface rounded-xl border border-line-strong/20 p-6 flex flex-col justify-between space-y-4 shadow-xs">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-ink text-lg flex items-center gap-2">
                    <span>Regions</span>
                  </h3>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald/10 text-emerald">
                    {regions.length} {regions.length === 1 ? "region" : "regions"}
                  </span>
                </div>
                <p className="text-sm text-muted mb-4">
                  Use the approved province and region labels shared across discovery features.
                </p>
                <TagInput
                  tags={regions}
                  onChange={setRegions}
                  placeholder="Add region and press Enter..."
                  ariaLabel="Directory regions"
                />
              </div>
              <p className="text-xs text-muted">
                Press <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded text-[10px]">Enter</kbd> or <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded text-[10px]">,</kbd> to add tag.
              </p>
            </div>

            <div className="bg-surface rounded-xl border border-line-strong/20 p-6 flex flex-col justify-between space-y-4 shadow-xs">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-ink text-lg flex items-center gap-2">
                    <span>Categories</span>
                  </h3>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald/10 text-emerald">
                    {categories.length} {categories.length === 1 ? "category" : "categories"}
                  </span>
                </div>
                <p className="text-sm text-muted mb-4">
                  Directory category pills shown on search, filter, and startup forms.
                </p>
                <TagInput
                  tags={categories}
                  onChange={setCategories}
                  placeholder="Add category and press Enter..."
                  ariaLabel="Directory categories"
                />
              </div>
              <p className="text-xs text-muted">
                Press <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded text-[10px]">Enter</kbd> or <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded text-[10px]">,</kbd> to add tag.
              </p>
            </div>
          </div>

        </div>
      )}

      <div className="flex items-center gap-4 pt-2">
        <button
          onClick={() => void handleSave()}
          disabled={saving || loading}
          className="inline-flex items-center gap-2 px-6 py-3 bg-emerald text-white rounded-lg font-bold hover:bg-emerald-hover transition-all disabled:opacity-60 shadow-md cursor-pointer"
        >
          {savedSuccess ? (
            <>
              <Check className="w-5 h-5" />
              <span>Saved Successfully!</span>
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              <span>{saving ? "Saving…" : "Save Config"}</span>
            </>
          )}
        </button>

        {savedSuccess && (
          <span className="text-sm font-semibold text-emerald animate-fadeIn">
            Saved.
          </span>
        )}
      </div>
    </div>
  );
}

