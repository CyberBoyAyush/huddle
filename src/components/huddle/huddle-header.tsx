/**
 * Header bar for the huddle room page.
 * Displays the room code, connection state indicator, and a call duration timer.
 */

"use client";

import { Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils/cn";
import { formatConnectionState, formatDuration } from "@/lib/utils/format";
import type { HuddleConnectionState } from "@/types";

interface HuddleHeaderProps {
  code: string;
  connectionState: HuddleConnectionState;
}

const stateColors: Record<HuddleConnectionState, string> = {
  idle: "bg-text-tertiary",
  waiting: "bg-warning animate-pulse-soft",
  connecting: "bg-warning animate-pulse-soft",
  connected: "bg-success",
  reconnecting: "bg-warning animate-pulse-soft",
  disconnected: "bg-danger",
  failed: "bg-danger",
};

export function HuddleHeader({ code, connectionState }: HuddleHeaderProps) {
  const [elapsed, setElapsed] = useState(0);
  const isConnected = connectionState === "connected";

  useEffect(() => {
    if (!isConnected) {
      setElapsed(0);
      return;
    }

    const interval = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isConnected]);

  return (
    <header className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 py-3 sm:px-6">
      {/* Logo + room code */}
      <div className="flex items-center gap-3 rounded-xl bg-controls-bg px-3 py-2 shadow-sm backdrop-blur-md">
        <Zap className="h-4 w-4 text-text-primary" />
        <span className="font-mono text-xs font-medium text-text-primary tracking-wide">
          {code}
        </span>
      </div>

      {/* Connection status + timer */}
      <div className="flex items-center gap-2 rounded-xl bg-controls-bg px-3 py-2 shadow-sm backdrop-blur-md">
        <span
          className={cn("h-2 w-2 rounded-full", stateColors[connectionState])}
        />
        <span className="text-xs text-text-secondary">
          {isConnected
            ? formatDuration(elapsed)
            : formatConnectionState(connectionState)}
        </span>
      </div>
    </header>
  );
}
