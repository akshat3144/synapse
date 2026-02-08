"use client";
import { useConnectionStatus } from "@/lib/hooks";
import { Activity, Database, Clock } from "lucide-react";
import { useState, useEffect } from "react";

export function StatusBar() {
  const connected = useConnectionStatus();
  const [time, setTime] = useState("");

  useEffect(() => {
    const update = () => setTime(new Date().toLocaleTimeString());
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="h-7 flex items-center justify-between px-2 sm:px-4 border-t border-border bg-card/80 text-[11px] text-muted font-mono">
      <div className="flex items-center gap-2 sm:gap-4">
        <div className="flex items-center gap-1.5">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              connected ? "bg-emerald-400 animate-pulse" : "bg-red-400"
            }`}
          />
          <span>{connected ? "Connected" : "Reconnecting…"}</span>
        </div>
        <div className="hidden sm:flex items-center gap-1.5">
          <Activity className="w-3 h-3" />
          <span>WebSocket Feed</span>
        </div>
        <div className="hidden sm:flex items-center gap-1.5">
          <Database className="w-3 h-3" />
          <span>localhost:8000</span>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <Clock className="w-3 h-3" />
        <span>{time}</span>
      </div>
    </div>
  );
}
