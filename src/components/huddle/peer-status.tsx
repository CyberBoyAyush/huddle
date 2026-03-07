/**
 * Overlay indicator for the remote peer's media state.
 * Shows when the peer has their camera or microphone muted.
 */

"use client";

import { CameraOff, MicOff } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { MediaState } from "@/types";

interface PeerStatusProps {
  mediaState: MediaState;
  className?: string;
}

export function PeerStatus({ mediaState, className }: PeerStatusProps) {
  const showAudioOff = !mediaState.audio;
  const showVideoOff = !mediaState.video;

  if (!showAudioOff && !showVideoOff) return null;

  return (
    <div className={cn("absolute top-4 left-4 z-10 flex gap-2", className)}>
      {showAudioOff && (
        <div className="flex items-center gap-1.5 rounded-lg bg-video-overlay px-2.5 py-1.5 animate-fade-in">
          <MicOff className="h-3.5 w-3.5 text-white/80" />
          <span className="text-xs text-white/80">Muted</span>
        </div>
      )}
      {showVideoOff && (
        <div className="flex items-center gap-1.5 rounded-lg bg-video-overlay px-2.5 py-1.5 animate-fade-in">
          <CameraOff className="h-3.5 w-3.5 text-white/80" />
          <span className="text-xs text-white/80">Camera off</span>
        </div>
      )}
    </div>
  );
}
