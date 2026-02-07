"use client";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: { value: number; label: string };
  accentColor?: string;
  index?: number;
}

export function KpiCard({ title, value, subtitle, icon: Icon, trend, accentColor = "text-accent", index = 0 }: KpiCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.3 }}
      className="glass-card p-5 hover:glow-cyan transition-all"
    >
      <div className="flex items-start justify-between mb-3">
        <span className="text-xs text-muted font-medium uppercase tracking-wider">{title}</span>
        <div className={cn("p-2 rounded-lg bg-accent/10", accentColor)}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="text-3xl font-bold text-foreground mb-1 font-mono">{value}</div>
      {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      {trend && (
        <div className={cn("text-xs mt-2 font-medium", trend.value >= 0 ? "text-emerald-400" : "text-red-400")}>
          {trend.value >= 0 ? "↑" : "↓"} {Math.abs(trend.value)}% {trend.label}
        </div>
      )}
    </motion.div>
  );
}
