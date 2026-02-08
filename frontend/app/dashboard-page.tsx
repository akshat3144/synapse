"use client";
import { useState } from "react";
import { useLiveEvents, useStats, useTrends } from "@/lib/hooks";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { IntelligenceFeed } from "@/components/dashboard/intelligence-feed";
import { CategoryBreakdown } from "@/components/dashboard/category-breakdown";
import { SentimentBar } from "@/components/dashboard/sentiment-bar";
import { TopEntities } from "@/components/dashboard/top-entities";
import { CardSkeleton } from "@/components/shared/loading";
import { cn } from "@/lib/utils";
import { Activity, Bell, Radio, Users } from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";

const RANGES = [
  { value: "24h", label: "24H" },
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
];

export default function DashboardPage() {
  const [range, setRange] = useState("7d");
  const { events, loading: eventsLoading } = useLiveEvents();
  const { data: stats, loading: statsLoading } = useStats();
  const { data: trends, loading: trendsLoading } = useTrends(range);

  return (
    <div className="space-y-6">
      {/* Page title */}
      <div>
        <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
        <p className="text-xs text-muted mt-0.5">
          Real-time pharma market intelligence
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Events (24h)"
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

      {/* Trends Analytics Section */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 bg-card rounded-lg p-1 border border-border">
          {RANGES.map((r) => (
            <button
              key={r.value}
              onClick={() => setRange(r.value)}
              className={cn(
                "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                range === r.value
                  ? "bg-accent/20 text-accent"
                  : "text-muted hover:text-foreground",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {trendsLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Event Volume */}
          <div className="glass-card p-5">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4">
              Event Volume
            </h2>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends?.event_volume || []}>
                  <defs>
                    <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ff2d9b" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ff2d9b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: "#71717a" }}
                    axisLine={{ stroke: "#1a1a1a" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#71717a" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "#0a0a0a",
                      border: "1px solid #1a1a1a",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#e4e4e7",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#ff2d9b"
                    strokeWidth={2}
                    fill="url(#trendGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sentiment Trend */}
          <div className="glass-card p-5">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4">
              Sentiment Over Time
            </h2>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends?.sentiment_trend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: "#71717a" }}
                    axisLine={{ stroke: "#1a1a1a" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#71717a" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "#0a0a0a",
                      border: "1px solid #1a1a1a",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#e4e4e7",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Area
                    type="monotone"
                    dataKey="positive"
                    stroke="#10b981"
                    fill="#10b981"
                    fillOpacity={0.1}
                    stackId="1"
                  />
                  <Area
                    type="monotone"
                    dataKey="neutral"
                    stroke="#71717a"
                    fill="#71717a"
                    fillOpacity={0.1}
                    stackId="1"
                  />
                  <Area
                    type="monotone"
                    dataKey="negative"
                    stroke="#ef4444"
                    fill="#ef4444"
                    fillOpacity={0.1}
                    stackId="1"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
