/**
 * Video player component that binds a MediaStream to a &lt;video&gt; element.
 * Handles the srcObject assignment lifecycle and auto-play behavior.
 * Used for both local preview and remote peer video display.
 */

"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils/cn";

interface VideoPlayerProps {
  stream: MediaStream | null;
  audioMuted?: boolean;
  mirrored?: boolean;
  className?: string;
  label?: string;
  onClick?: () => void;
  isInteractive?: boolean;
}

export function VideoPlayer({
  stream,
  audioMuted = false,
  mirrored = false,
  className,
  label,
  onClick,
  isInteractive = false,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (stream) {
      video.srcObject = stream;
    } else {
      video.srcObject = null;
    }

    return () => {
      if (video) {
        video.srcObject = null;
      }
    };
  }, [stream]);

  const content = (
    <>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={audioMuted}
        className={cn("h-full w-full object-cover", mirrored && "-scale-x-100")}
      />

      {/* Stream unavailable overlay */}
      {!stream && (
        <div className="absolute inset-0 flex items-center justify-center bg-video-bg">
          <div className="h-16 w-16 rounded-full bg-surface-active/20" />
        </div>
      )}

      {/* Label */}
      {label && (
        <span className="absolute bottom-3 left-3 rounded-md bg-video-overlay px-2 py-0.5 text-xs font-medium text-white/90">
          {label}
        </span>
      )}
    </>
  );

  if (isInteractive) {
    return (
      <button
        type="button"
        className={cn(
          "relative block overflow-hidden bg-video-bg",
          "appearance-none border-0 p-0 text-left cursor-pointer",
          className,
        )}
        onClick={onClick}
        aria-label="Swap main and preview videos"
      >
        {content}
      </button>
    );
  }

  return (
    <div className={cn("relative overflow-hidden bg-video-bg", className)}>
      {content}
    </div>
  );
}
