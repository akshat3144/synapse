"use client";
import { Clock } from "lucide-react";
import { useState, useEffect } from "react";

export function StatusBar() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const update = () => setTime(new Date().toLocaleTimeString());
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="h-7 flex items-center justify-end px-2 sm:px-4 border-t border-border bg-card/80 text-[11px] text-muted font-mono">
      <div className="flex items-center gap-1.5">
        <Clock className="w-3 h-3" />
        <span>{time}</span>
      </div>
    </div>
  );
}
