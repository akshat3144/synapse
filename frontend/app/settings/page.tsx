"use client";
import { useSourceStatus } from "@/lib/hooks";
import { LoadingSkeleton } from "@/components/shared/loading";
import {
  Settings as SettingsIcon,
  Database,
  CheckCircle,
  XCircle,
  HelpCircle,
  Zap,
} from "lucide-react";
import { cn, formatRelativeTime } from "@/lib/utils";

export default function SettingsPage() {
  const { data: sources, loading } = useSourceStatus();

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold text-foreground">Settings</h1>
        <p className="text-xs text-muted mt-0.5">
          System configuration and source monitoring
        </p>
      </div>

      {/* App info */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-accent/10">
            <Zap className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">Synapse</h2>
            <p className="text-xs text-muted">
              Always-On Market Intelligence Agent
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-muted">Backend</span>
            <p className="text-foreground font-mono mt-0.5">FastAPI + Groq</p>
          </div>
          <div>
            <span className="text-muted">Frontend</span>
            <p className="text-foreground font-mono mt-0.5">Next.js 16</p>
          </div>
          <div>
            <span className="text-muted">LLM</span>
            <p className="text-foreground font-mono mt-0.5">Llama 3.3 70B</p>
          </div>
          <div>
            <span className="text-muted">Team</span>
            <p className="text-foreground font-mono mt-0.5">Synapse</p>
          </div>
        </div>
      </div>

      {/* Data Sources */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Database className="w-4 h-4 text-accent" />
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
            Data Sources
          </h2>
        </div>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : (
          <div className="space-y-3">
            {(sources || []).map((src) => {
              const statusIcon =
                src.status === "ok"
                  ? CheckCircle
                  : src.status === "error"
                    ? XCircle
                    : HelpCircle;
              const StatusIcon = statusIcon;
              const statusColor =
                src.status === "ok"
                  ? "text-emerald-400"
                  : src.status === "error"
                    ? "text-red-400"
                    : "text-muted";

              return (
                <div
                  key={src.source}
                  className="flex items-center justify-between p-3 rounded-lg bg-surface border border-border"
                >
                  <div className="flex items-center gap-3">
                    <StatusIcon className={cn("w-4 h-4", statusColor)} />
                    <div>
                      <span className="text-sm font-medium text-foreground capitalize">
                        {src.source.replace("_", " ")}
                      </span>
                      {src.error_message && (
                        <p className="text-xs text-red-400 mt-0.5">
                          {src.error_message}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-xs">
                    <div className="text-muted font-mono">
                      {src.events_collected} events
                    </div>
                    {src.last_poll && (
                      <div className="text-muted">
                        Last: {formatRelativeTime(src.last_poll)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* API Endpoints */}
      <div className="glass-card p-5">
        <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4">
          API Endpoints
        </h2>
        <div className="space-y-2 font-mono text-xs">
          {[
            "GET /api/v1/events",
            "GET /api/v1/events/stats",
            "GET /api/v1/search?q=",
            "GET /api/v1/trends?range=7d",
            "GET /api/v1/alerts",
            "POST /api/v1/alerts/rules",
            "GET /api/v1/entities",
            "POST /api/v1/entities",
            "GET /api/v1/sources/status",
            "WS /ws/feed",
          ].map((ep) => (
            <div
              key={ep}
              className="flex items-center gap-2 p-2 rounded bg-surface"
            >
              <span
                className={cn(
                  "px-1.5 py-0.5 rounded text-[10px] font-bold",
                  ep.startsWith("GET")
                    ? "bg-emerald-500/20 text-emerald-400"
                    : ep.startsWith("POST")
                      ? "bg-blue-500/20 text-blue-400"
                      : ep.startsWith("PATCH")
                        ? "bg-amber-500/20 text-amber-400"
                        : "bg-purple-500/20 text-purple-400",
                )}
              >
                {ep.split(" ")[0]}
              </span>
              <span className="text-muted">
                {ep.split(" ").slice(1).join(" ")}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
