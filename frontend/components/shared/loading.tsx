export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="glass-card p-4">
          <div className="h-4 bg-surface-hover rounded w-3/4 mb-2" />
          <div className="h-3 bg-surface-hover rounded w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="glass-card p-5 animate-pulse">
      <div className="h-3 bg-surface-hover rounded w-1/3 mb-3" />
      <div className="h-8 bg-surface-hover rounded w-1/2" />
    </div>
  );
}
