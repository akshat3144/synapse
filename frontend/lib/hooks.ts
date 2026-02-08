"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { wsManager } from "@/lib/websocket";
import type {
  Event,
  Stats,
  Alert,
  TrackedEntity,
  TrendData,
  SourceStatus,
  MarketingBrief,
  SignalCluster,
} from "@/lib/types";
import * as api from "@/lib/api";

// Generic data fetcher with optional polling interval (ms)
export function useApiData<T>(
  fetcher: () => Promise<T>,
  deps: unknown[] = [],
  pollInterval?: number,
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    refetch();
  }, [refetch]);

  // Auto-refresh polling
  useEffect(() => {
    if (!pollInterval) return;
    const id = setInterval(() => {
      refetch();
    }, pollInterval);
    return () => clearInterval(id);
  }, [refetch, pollInterval]);

  return { data, loading, error, refetch, setData };
}

// Live events with WebSocket + auto-refresh every 30s
export function useLiveEvents(initialLimit = 50) {
  const {
    data: events,
    loading,
    error,
    refetch,
    setData,
  } = useApiData<Event[]>(
    () => api.getEvents({ limit: initialLimit }),
    [initialLimit],
    30_000,
  );

  useEffect(() => {
    wsManager.connect();
    const unsub = wsManager.subscribe((newEvent) => {
      setData((prev) =>
        prev ? [newEvent, ...prev].slice(0, 200) : [newEvent],
      );
    });
    return () => {
      unsub();
    };
  }, [setData]);

  return { events: events || [], loading, error, refetch };
}

// Stats — auto-refresh every 30s
export function useStats() {
  return useApiData<Stats>(() => api.getStats(), [], 30_000);
}

// Alerts — auto-refresh every 30s
export function useAlerts() {
  const result = useApiData<Alert[]>(() => api.getAlerts(), [], 30_000);
  const dismiss = useCallback(
    async (id: string) => {
      await api.dismissAlert(id);
      result.refetch();
    },
    [result],
  );
  return { ...result, dismiss };
}

// Entities — auto-refresh every 30s
export function useEntities(type?: string) {
  return useApiData<TrackedEntity[]>(
    () => api.getEntities(type),
    [type],
    30_000,
  );
}

// Trends — auto-refresh every 60s
export function useTrends(range = "7d") {
  return useApiData<TrendData>(() => api.getTrends(range), [range], 60_000);
}

// Sources — auto-refresh every 30s
export function useSourceStatus() {
  return useApiData<SourceStatus[]>(() => api.getSourceStatus(), [], 30_000);
}

// Search
export function useSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Event[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const search = useCallback((q: string) => {
    setQuery(q);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!q.trim()) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api.searchEvents(q);
        setResults(data);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
  }, []);

  return { query, search, results, loading };
}

// WebSocket connection status — event-driven with HTTP health fallback
export function useConnectionStatus() {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    // Immediately sync current state
    setConnected(wsManager.isConnected);

    // Listen for WS status changes (instant updates, no polling lag)
    const unsub = wsManager.onStatusChange((status) => {
      setConnected(status);
    });

    // HTTP health check fallback: if WS says disconnected, check if backend
    // is actually reachable via HTTP — prevents false "offline" during
    // WS reconnect cycles
    const healthCheck = setInterval(async () => {
      if (!wsManager.isConnected) {
        try {
          const resp = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/health`,
            { method: "GET", signal: AbortSignal.timeout(3000) },
          );
          if (resp.ok) {
            setConnected(true);
            // Also trigger WS reconnect if it's not already trying
            wsManager.connect();
          }
        } catch {
          setConnected(false);
        }
      }
    }, 5000);

    return () => {
      unsub();
      clearInterval(healthCheck);
    };
  }, []);

  return connected;
}

// Briefs — auto-refresh every 30s
export function useBriefs() {
  return useApiData<MarketingBrief[]>(() => api.getBriefs(), [], 30_000);
}

// Clusters — auto-refresh every 60s
export function useClusters() {
  return useApiData<SignalCluster[]>(() => api.getClusters(), [], 60_000);
}
