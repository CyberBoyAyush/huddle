/**
 * Display formatting utilities for the UI layer.
 * Pure functions that transform raw values into human-readable strings.
 */

import type { HuddleConnectionState } from "@/types";

/** Map connection state to a user-friendly display label */
export function formatConnectionState(state: HuddleConnectionState): string {
  const labels: Record<HuddleConnectionState, string> = {
    idle: "Ready",
    waiting: "Waiting for peer...",
    connecting: "Connecting...",
    connected: "Connected",
    reconnecting: "Reconnecting...",
    disconnected: "Disconnected",
    failed: "Connection failed",
  };
  return labels[state];
}

/** Format elapsed seconds into mm:ss or hh:mm:ss */
export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, "0");

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/** Truncate a long ID string for display (e.g., peer IDs) */
export function truncateId(id: string, chars = 8): string {
  return id.length <= chars ? id : `${id.slice(0, chars)}...`;
}
