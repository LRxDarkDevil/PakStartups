export default function EventDetailLoading() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-16" aria-busy="true" aria-label="Loading event details">
      <div className="h-6 w-36 animate-pulse rounded bg-line motion-reduce:animate-none" />
      <div className="mt-6 overflow-hidden rounded-3xl border border-mint-soft bg-surface">
        <div className="bg-paper p-6 sm:p-10 lg:p-12">
          <div className="h-6 w-28 animate-pulse rounded-full bg-mint motion-reduce:animate-none" />
          <div className="mt-5 h-12 max-w-3xl animate-pulse rounded bg-mint-soft motion-reduce:animate-none" />
          <div className="mt-4 h-6 max-w-2xl animate-pulse rounded bg-mint-soft motion-reduce:animate-none" />
        </div>
        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_320px] lg:p-12">
          <div className="space-y-4">
            {[1, 2, 3, 4].map((item) => <div key={item} className="h-20 animate-pulse rounded-xl bg-sand motion-reduce:animate-none" />)}
          </div>
          <div className="h-52 animate-pulse rounded-2xl bg-sand motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}
