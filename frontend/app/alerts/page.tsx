"use client";
import { useAlerts } from "@/lib/hooks";
import { LoadingSkeleton } from "@/components/shared/loading";
import { EmptyState } from "@/components/shared/empty-state";
import { Bell, X, AlertTriangle, AlertCircle, Info } from "lucide-react";
import { formatRelativeTime, cn } from "@/lib/utils";
import { motion } from "framer-motion";
import type { AlertSeverity } from "@/lib/types";

const SEVERITY_CONFIG: Record<
  AlertSeverity,
  { icon: React.ElementType; color: string; bg: string }
> = {
  critical: { icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/20" },
  high: { icon: AlertCircle, color: "text-orange-400", bg: "bg-orange-500/20" },
  medium: { icon: Info, color: "text-amber-400", bg: "bg-amber-500/20" },
  low: { icon: Info, color: "text-blue-400", bg: "bg-blue-500/20" },
};

export default function AlertsPage() {
  const { data: alerts, loading, dismiss } = useAlerts();

  const activeAlerts = (alerts || []).filter((a) => !a.dismissed);
  const dismissedAlerts = (alerts || []).filter((a) => a.dismissed);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Alerts</h1>
        <p className="text-xs text-muted mt-0.5">
          Monitor critical market events
        </p>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : activeAlerts.length === 0 && dismissedAlerts.length === 0 ? (
        <EmptyState message="No alerts configured" icon={Bell} />
      ) : (
        <>
          {/* Active Alerts */}
          {activeAlerts.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-3">
                Active ({activeAlerts.length})
              </h2>
              <div className="space-y-2">
                {activeAlerts.map((alert, i) => {
                  const config = SEVERITY_CONFIG[alert.severity];
                  const Icon = config.icon;
                  return (
                    <motion.div
                      key={alert.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className={cn(
                        "glass-card p-4 flex items-start gap-3 border-l-2",
                        alert.severity === "critical"
                          ? "border-l-red-500"
                          : alert.severity === "high"
                            ? "border-l-orange-500"
                            : alert.severity === "medium"
                              ? "border-l-amber-500"
                              : "border-l-blue-500",
                      )}
                    >
                      <div className={cn("p-1.5 rounded-lg", config.bg)}>
                        <Icon className={cn("w-4 h-4", config.color)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={cn(
                              "text-xs font-medium uppercase",
                              config.color,
                            )}
                          >
                            {alert.severity}
                          </span>
                          <span className="text-xs text-muted">
                            {formatRelativeTime(alert.created_at)}
                          </span>
                        </div>
                        <p className="text-sm text-foreground">
                          {alert.message}
                        </p>
                      </div>
                      <button
                        onClick={() => dismiss(alert.id)}
                        className="p-1.5 rounded-lg hover:bg-surface-hover text-muted hover:text-foreground transition-colors shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dismissed Alerts */}
          {dismissedAlerts.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-muted uppercase tracking-wider mb-3">
                Dismissed ({dismissedAlerts.length})
              </h2>
              <div className="space-y-2 opacity-50">
                {dismissedAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="glass-card p-3 flex items-center gap-3"
                  >
                    <span className="text-xs text-muted line-through">
                      {alert.message}
                    </span>
                    <span className="text-xs text-muted ml-auto">
                      {formatRelativeTime(alert.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
