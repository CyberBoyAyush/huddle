/**
 * Floating control bar for the video call interface.
 * Provides mic/camera toggle, volume slider, device selection,
 * leave call, and invite link copy buttons.
 */

"use client";

import {
  Camera,
  CameraOff,
  Check,
  ChevronUp,
  Link2,
  LogOut,
  Mic,
  MicOff,
  Volume2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { IconButton } from "@/components/ui/icon-button";
import { Tooltip } from "@/components/ui/tooltip";
import type { MediaDeviceItem } from "@/hooks/use-media-devices";

interface ControlsBarProps {
  isAudioMuted: boolean;
  isVideoMuted: boolean;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onLeave: () => void;
  onCopyLink: () => Promise<boolean>;
  // Volume
  remoteGain: number;
  onGainChange: (value: number) => void;
  // Devices
  cameras: ReadonlyArray<MediaDeviceItem>;
  microphones: ReadonlyArray<MediaDeviceItem>;
  selectedCameraId: string | null;
  selectedMicId: string | null;
  onSwitchCamera: (deviceId: string) => Promise<void>;
  onSwitchMicrophone: (deviceId: string) => Promise<void>;
}

export function ControlsBar({
  isAudioMuted,
  isVideoMuted,
  onToggleAudio,
  onToggleVideo,
  onLeave,
  onCopyLink,
  remoteGain,
  onGainChange,
  cameras,
  microphones,
  selectedCameraId,
  selectedMicId,
  onSwitchCamera,
  onSwitchMicrophone,
}: ControlsBarProps) {
  const [copied, setCopied] = useState(false);
  const [openMenu, setOpenMenu] = useState<"mic" | "camera" | "volume" | null>(
    null,
  );
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clean up copy feedback timer on unmount
  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  async function handleCopyLink() {
    const success = await onCopyLink();
    if (success) {
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    }
  }

  const toggleMenu = useCallback((menu: "mic" | "camera" | "volume") => {
    setOpenMenu((current) => (current === menu ? null : menu));
  }, []);

  // Close menu on outside click
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!openMenu) return;
    function handleClick(e: MouseEvent) {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [openMenu]);

  return (
    <div
      ref={barRef}
      className="absolute bottom-6 left-1/2 z-20 -translate-x-1/2 animate-slide-up"
    >
      {/* Floating menus */}
      {openMenu === "mic" && microphones.length > 0 && (
        <DeviceMenu
          devices={microphones}
          selectedId={selectedMicId}
          onSelect={(id) => {
            onSwitchMicrophone(id);
            setOpenMenu(null);
          }}
          label="Microphone"
        />
      )}
      {openMenu === "camera" && cameras.length > 0 && (
        <DeviceMenu
          devices={cameras}
          selectedId={selectedCameraId}
          onSelect={(id) => {
            onSwitchCamera(id);
            setOpenMenu(null);
          }}
          label="Camera"
        />
      )}
      {openMenu === "volume" && (
        <VolumeSlider gain={remoteGain} onGainChange={onGainChange} />
      )}

      {/* Main controls */}
      <div className="flex items-center gap-2 rounded-2xl bg-controls-bg px-4 py-2.5 shadow-controls backdrop-blur-md sm:gap-3 sm:px-5 sm:py-3">
        {/* Microphone toggle + device picker */}
        <div className="relative flex items-center">
          <Tooltip content={isAudioMuted ? "Unmute mic" : "Mute mic"}>
            <IconButton
              icon={isAudioMuted ? <MicOff /> : <Mic />}
              variant={isAudioMuted ? "active" : "default"}
              label={isAudioMuted ? "Unmute microphone" : "Mute microphone"}
              onClick={onToggleAudio}
            />
          </Tooltip>
          {microphones.length > 1 && (
            <button
              type="button"
              onClick={() => toggleMenu("mic")}
              className="ml-0.5 flex h-6 w-5 cursor-pointer items-center justify-center rounded text-text-tertiary transition-colors hover:text-text-primary"
              aria-label="Select microphone"
            >
              <ChevronUp className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Camera toggle + device picker */}
        <div className="relative flex items-center">
          <Tooltip
            content={isVideoMuted ? "Turn on camera" : "Turn off camera"}
          >
            <IconButton
              icon={isVideoMuted ? <CameraOff /> : <Camera />}
              variant={isVideoMuted ? "active" : "default"}
              label={isVideoMuted ? "Turn on camera" : "Turn off camera"}
              onClick={onToggleVideo}
            />
          </Tooltip>
          {cameras.length > 1 && (
            <button
              type="button"
              onClick={() => toggleMenu("camera")}
              className="ml-0.5 flex h-6 w-5 cursor-pointer items-center justify-center rounded text-text-tertiary transition-colors hover:text-text-primary"
              aria-label="Select camera"
            >
              <ChevronUp className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Volume control */}
        <Tooltip content="Peer volume">
          <IconButton
            icon={<Volume2 />}
            variant={openMenu === "volume" ? "active" : "default"}
            label="Adjust peer volume"
            onClick={() => toggleMenu("volume")}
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

/** Floating device selection menu */
function DeviceMenu({
  devices,
  selectedId,
  onSelect,
  label,
}: {
  devices: ReadonlyArray<MediaDeviceItem>;
  selectedId: string | null;
  onSelect: (deviceId: string) => void;
  label: string;
}) {
  return (
    <div className="mb-2 w-full rounded-xl bg-controls-bg px-2 py-2 shadow-controls backdrop-blur-md">
      <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">
        {label}
      </p>
      {devices.map((device) => (
        <button
          key={device.deviceId}
          type="button"
          onClick={() => onSelect(device.deviceId)}
          className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-text-primary transition-colors hover:bg-surface-hover"
        >
          <span className="flex h-4 w-4 shrink-0 items-center justify-center">
            {device.deviceId === selectedId && (
              <Check className="h-3.5 w-3.5 text-accent" />
            )}
          </span>
          <span className="truncate">{device.label || "Unknown device"}</span>
        </button>
      ))}
    </div>
  );
}

/** Floating volume slider */
function VolumeSlider({
  gain,
  onGainChange,
}: {
  gain: number;
  onGainChange: (value: number) => void;
}) {
  const percentage = Math.round((gain / 3) * 100);

  return (
    <div className="mb-2 flex w-full items-center gap-3 rounded-xl bg-controls-bg px-4 py-3 shadow-controls backdrop-blur-md">
      <Volume2 className="h-4 w-4 shrink-0 text-text-tertiary" />
      <input
        type="range"
        min="0"
        max="3"
        step="0.1"
        value={gain}
        onChange={(e) => onGainChange(Number.parseFloat(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-border accent-accent [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent [&::-webkit-slider-thumb]:shadow-sm"
        aria-label="Peer volume"
      />
      <span className="min-w-[3ch] text-right text-xs font-medium text-text-secondary tabular-nums">
        {percentage}%
      </span>
    </div>
  );
}
