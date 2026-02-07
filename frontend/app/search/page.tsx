"use client";
import { useSearch } from "@/lib/hooks";
import { useSearchParams } from "next/navigation";
import { useEffect, Suspense } from "react";
import { EventCard } from "@/components/shared/event-card";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingSkeleton } from "@/components/shared/loading";
import { Search as SearchIcon } from "lucide-react";

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const { query, search, results, loading } = useSearch();

  useEffect(() => {
    if (initialQ) search(initialQ);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Search</h1>
        <p className="text-xs text-muted mt-0.5">
          Semantic search across all intelligence
        </p>
      </div>

      {/* Search input */}
      <div className="relative max-w-2xl">
        <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" />
        <input
          type="text"
          placeholder="Search for drugs, companies, events…"
          defaultValue={initialQ}
          onChange={(e) => search(e.target.value)}
          className="w-full pl-12 pr-4 py-3 rounded-xl bg-card border border-border text-foreground placeholder:text-muted focus:outline-none focus:border-accent/50 transition-colors text-sm"
          autoFocus
        />
      </div>

      {/* Results */}
      {query && (
        <div className="text-xs text-muted mb-2">
          {loading ? "Searching…" : `${results.length} results for "${query}"`}
        </div>
      )}

      <div className="space-y-2 max-w-4xl">
        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : results.length > 0 ? (
          results.map((event, i) => (
            <EventCard key={event.id} event={event} index={i} />
          ))
        ) : query ? (
          <EmptyState message={`No results for "${query}"`} icon={SearchIcon} />
        ) : (
          <EmptyState
            message="Enter a search query to find events"
            icon={SearchIcon}
          />
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<LoadingSkeleton rows={5} />}>
      <SearchContent />
    </Suspense>
  );
}
