"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Bell, Wifi, WifiOff } from "lucide-react";
import { useConnectionStatus } from "@/lib/hooks";

export function Header() {
  const [searchValue, setSearchValue] = useState("");
  const router = useRouter();
  const connected = useConnectionStatus();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchValue.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchValue.trim())}`);
    }
  };

  return (
    <header className="h-14 flex items-center justify-between px-3 sm:px-6 border-b border-border bg-card/50 backdrop-blur-sm">
      {/* Spacer for mobile hamburger */}
      <div className="w-10 md:hidden" />

      {/* Search */}
      <form onSubmit={handleSearch} className="flex-1 max-w-md">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input
            type="text"
            placeholder="Search events, entities, drugs…"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-surface border border-border text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-accent/50 transition-colors"
          />
        </div>
      </form>

      {/* Right side */}
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Live indicator */}
        <div className="flex items-center gap-1.5 sm:gap-2 text-xs">
          {connected ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400 font-medium hidden sm:inline">
                LIVE
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-live-pulse" />
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-red-400" />
              <span className="text-red-400 font-medium hidden sm:inline">
                OFFLINE
              </span>
            </>
          )}
        </div>

        {/* Alerts bell */}
        <button
          onClick={() => router.push("/alerts")}
          className="relative p-2 rounded-lg hover:bg-surface-hover transition-colors text-muted hover:text-foreground"
        >
          <Bell className="w-4.5 h-4.5" />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
        </button>
      </div>
    </header>
  );
}
