/**
 * Floating control bar for the video call interface.
 * Provides mic/camera toggle, leave call, and invite link copy buttons.
 * Rendered as a pill-shaped overlay at the bottom center of the viewport.
 */

"use client";

import {
  Camera,
  CameraOff,
  Check,
  Link2,
  LogOut,
  Mic,
  MicOff,
} from "lucide-react";
import { useState } from "react";

import { IconButton } from "@/components/ui/icon-button";
import { Tooltip } from "@/components/ui/tooltip";

interface ControlsBarProps {
  isAudioMuted: boolean;
  isVideoMuted: boolean;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onLeave: () => void;
  onCopyLink: () => Promise<boolean>;
}

export function ControlsBar({
  isAudioMuted,
  isVideoMuted,
  onToggleAudio,
  onToggleVideo,
  onLeave,
  onCopyLink,
}: ControlsBarProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopyLink() {
    const success = await onCopyLink();
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="absolute bottom-6 left-1/2 z-20 -translate-x-1/2 animate-slide-up">
      <div className="flex items-center gap-2 rounded-2xl bg-controls-bg px-4 py-2.5 shadow-controls backdrop-blur-md sm:gap-3 sm:px-5 sm:py-3">
        {/* Microphone toggle */}
        <Tooltip content={isAudioMuted ? "Unmute mic" : "Mute mic"}>
          <IconButton
            icon={isAudioMuted ? <MicOff /> : <Mic />}
            variant={isAudioMuted ? "active" : "default"}
            label={isAudioMuted ? "Unmute microphone" : "Mute microphone"}
            onClick={onToggleAudio}
          />
        </Tooltip>

        {/* Camera toggle */}
        <Tooltip content={isVideoMuted ? "Turn on camera" : "Turn off camera"}>
          <IconButton
            icon={isVideoMuted ? <CameraOff /> : <Camera />}
            variant={isVideoMuted ? "active" : "default"}
            label={isVideoMuted ? "Turn on camera" : "Turn off camera"}
            onClick={onToggleVideo}
          />
        </Tooltip>

        {/* Separator */}
        <div className="mx-1 h-8 w-px bg-border" />

        {/* Copy invite link */}
        <Tooltip content={copied ? "Copied!" : "Copy invite link"}>
          <IconButton
            icon={copied ? <Check className="text-success" /> : <Link2 />}
            variant="default"
            label="Copy invite link"
            onClick={handleCopyLink}
          />
        </Tooltip>

        {/* Leave call */}
        <Tooltip content="Leave huddle">
          <IconButton
            icon={<LogOut />}
            variant="danger"
            label="Leave huddle"
            onClick={onLeave}
          />
        </Tooltip>
      </div>
    </div>
  );
}
