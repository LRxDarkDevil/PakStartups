"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { DocumentData, QueryDocumentSnapshot } from "firebase/firestore";
import { getFeedPage, UPDATE_TYPES, type PublicUpdate, type UpdateType } from "@/lib/services/updates";
import { DECLARED_STAGES } from "@/lib/journey/tasks";
import { UpdateCard } from "@/components/journey/UpdateCard";
import { ReportButton } from "@/app/startups/[slug]/StartupClient";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { cn } from "@/lib/cn";

export function UpdatesFeed() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const type = (params.get("type") as UpdateType | null) ?? null;
  const stage = params.get("stage") ?? "";

  const [items, setItems] = useState<PublicUpdate[]>([]);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadMore = useCallback((from: QueryDocumentSnapshot<DocumentData> | null) => {
    if (from) setLoading(true);
    return getFeedPage(from, 20).then(
      (page) => {
        setError(false);
        setItems((prev) => (from ? [...prev, ...page.items] : page.items));
        setCursor(page.cursor);
        setDone(!page.cursor);
        setLoading(false);
      },
      () => {
        setError(true);
        setLoading(false);
      }
    );
  }, []);

  useEffect(() => {
    void getFeedPage(null, 20).then(
      (page) => {
        setItems(page.items);
        setCursor(page.cursor);
        setDone(!page.cursor);
        setLoading(false);
      },
      () => {
        setError(true);
        setLoading(false);
      }
    );
  }, []);

  const shown = useMemo(
    () => items.filter((u) => (!type || u.type === type) && (!stage || u.stage === stage)),
    [items, type, stage]
  );

  const setFilter = (key: "type" | "stage", value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Update type" className="flex flex-wrap gap-2">
          {[{ id: null, label: "All" }, ...UPDATE_TYPES.map((u) => ({ id: u.id, label: u.label }))].map((t) => (
            <button
              key={t.label}
              type="button"
              aria-pressed={type === t.id}
              onClick={() => setFilter("type", t.id)}
              className={cn(
                "inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium",
                type === t.id ? "border-emerald bg-mint text-emerald-deep" : "border-line-strong text-ink-soft hover:border-ink-soft"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div>
          <label htmlFor="stage-filter" className="sr-only">
            Stage
          </label>
          <select
            id="stage-filter"
            value={stage}
            onChange={(e) => setFilter("stage", e.target.value || null)}
            className="min-h-10 rounded-xl border border-line-strong bg-surface px-3 text-sm"
          >
            <option value="">All stages</option>
            {DECLARED_STAGES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-6 space-y-4" aria-live="polite">
        {error && <ErrorState message="We couldn't load updates." onRetry={() => loadMore(cursor)} />}
        {loading && items.length === 0 ? (
          <>
            <Skeleton className="h-40" />
            <Skeleton className="h-40" />
          </>
        ) : shown.length === 0 && !error ? (
          <EmptyState title={items.length ? "No updates match those filters" : "No public updates yet"}>
            {items.length
              ? done
                ? "Try a different filter."
                : "Load more to search older updates."
              : "Founders publish updates from their workspace. The first ones will appear here once they're reviewed."}
          </EmptyState>
        ) : (
          shown.map((u) => <UpdateCard key={u.id} update={u} actions={<ReportButton targetType="update" targetId={u.id} />} />)
        )}
      </div>

      {!done && items.length > 0 && (
        <div className="mt-8 flex justify-center">
          <Button variant="secondary" onClick={() => loadMore(cursor)} loading={loading}>
            Load older updates
          </Button>
        </div>
      )}
    </div>
  );
}
