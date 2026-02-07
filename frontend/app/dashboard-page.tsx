"use client";
import { useLiveEvents, useStats, useTrends } from "@/lib/hooks";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { IntelligenceFeed } from "@/components/dashboard/intelligence-feed";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { CategoryBreakdown } from "@/components/dashboard/category-breakdown";
import { SentimentBar } from "@/components/dashboard/sentiment-bar";
import { TopEntities } from "@/components/dashboard/top-entities";
import {
  Activity,
  Bell,
  Radio,
  Users,
} from "lucide-react";

export default function DashboardPage() {
  const { events, loading: eventsLoading } = useLiveEvents();
  const { data: stats, loading: statsLoading } = useStats();
  const { data: trends, loading: trendsLoading } = useTrends("7d");

  return (
    <div className="space-y-6">
      {/* Page title */}
      <div>
        <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
        <p className="text-xs text-muted mt-0.5">Real-time pharma market intelligence</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Events Today"
          value={stats?.events_today ?? "—"}
          subtitle="Captured in last 24h"
          icon={Activity}
          index={0}
        />
        <KpiCard
          title="Active Alerts"
          value={stats?.active_alerts ?? "—"}
          subtitle="Requiring attention"
          icon={Bell}
          index={1}
        />
        <KpiCard
          title="Sources Active"
          value={stats?.sources_monitored ?? "—"}
          subtitle="Data sources monitored"
          icon={Radio}
          index={2}
        />
        <KpiCard
          title="Entity Coverage"
          value={stats?.entity_coverage ?? "—"}
          subtitle="Unique companies & drugs tracked"
          icon={Users}
          index={3}
        />
      </div>

      {/* Main grid: Feed + Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Intelligence Feed - 2 cols */}
        <div className="lg:col-span-2">
          <IntelligenceFeed events={events} loading={eventsLoading} />
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <CategoryBreakdown data={trends} loading={trendsLoading} />
          <SentimentBar data={trends} loading={trendsLoading} />
          <TopEntities data={trends} loading={trendsLoading} />
        </div>
      </div>

      {/* Trend Chart full width */}
      <TrendChart data={trends} loading={trendsLoading} />
    </div>
  );
}
