/**
 * Small picture-in-picture local video preview.
 * Overlays the bottom-right corner of the main video area.
 * Draggable positioning is intentionally omitted for simplicity.
 */

"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";
import { VideoPlayer } from "./video-player";

interface LocalPreviewProps {
  stream: MediaStream | null;
  isVideoMuted: boolean;
  audioMuted?: boolean;
  mirrored?: boolean;
  label?: string;
  onClick?: () => void;
  overlay?: ReactNode;
  className?: string;
}

export function LocalPreview({
  stream,
  isVideoMuted,
  audioMuted = true,
  mirrored = true,
  label,
  onClick,
  overlay,
  className,
}: LocalPreviewProps) {
  if (!onClick) {
    return (
      <div
        className={cn(
          "absolute bottom-24 right-4 z-10",
          "h-32 w-44 sm:h-40 sm:w-56",
          "overflow-hidden rounded-xl",
          "border-2 border-white/20 shadow-lg",
          "transition-all duration-200",
          className,
        )}
      >
        {isVideoMuted ? (
          <div className="flex h-full w-full items-center justify-center bg-video-bg">
            <span className="text-xs text-white/50">Camera off</span>
          </div>
        ) : (
          <VideoPlayer
            stream={stream}
            audioMuted={audioMuted}
            mirrored={mirrored}
            label={label}
          />
        )}
        {overlay}
      </div>
    );
  }

  return (
    <button
      type="button"
      className={cn(
        "absolute bottom-24 right-4 z-10",
        "h-32 w-44 sm:h-40 sm:w-56",
        "overflow-hidden rounded-xl",
        "border-2 border-white/20 shadow-lg",
        "transition-all duration-200",
        "cursor-pointer hover:border-white/40",
        "block appearance-none bg-transparent p-0 text-left",
        className,
      )}
      onClick={onClick}
      aria-label="Swap main and preview videos"
    >
      {isVideoMuted ? (
        <div className="flex h-full w-full items-center justify-center bg-video-bg">
          <span className="text-xs text-white/50">Camera off</span>
        </div>
      ) : (
        <VideoPlayer
          stream={stream}
          audioMuted={audioMuted}
          mirrored={mirrored}
          label={label}
        />
      )}
      {overlay}
    </button>
  );
}
