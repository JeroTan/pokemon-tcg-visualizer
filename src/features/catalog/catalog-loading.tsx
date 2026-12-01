export function CatalogSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Cards" className="space-y-6">
      <p role="status">Loading the Catalog…</p>
      <div
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6"
        aria-hidden="true"
      >
        {Array.from({ length: 12 }, (_, i) => (
          <div
            key={i}
            className="aspect-[63/100] rounded-panel border-2 border-dashed border-ink bg-bg-subtle"
          />
        ))}
      </div>
    </div>
  );
}
