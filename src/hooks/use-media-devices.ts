/**
 * Hook for enumerating and switching media input devices.
 * Lists available cameras/microphones and allows seamless switching
 * via RTCRtpSender.replaceTrack() — no renegotiation needed.
 * Preserves mute state across device switches and cleans up on failure.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { acquireLocalMedia } from "@/lib/webrtc";

export interface MediaDeviceItem {
  readonly deviceId: string;
  readonly label: string;
  readonly kind: MediaDeviceKind;
}

interface UseMediaDevicesConfig {
  localStream: MediaStream | null;
  isAudioMuted: boolean;
  isVideoMuted: boolean;
  onTrackAcquired: (track: MediaStreamTrack) => Promise<void>;
}

interface UseMediaDevicesReturn {
  readonly cameras: ReadonlyArray<MediaDeviceItem>;
  readonly microphones: ReadonlyArray<MediaDeviceItem>;
  readonly selectedCameraId: string | null;
  readonly selectedMicId: string | null;
  readonly switchCamera: (deviceId: string) => Promise<void>;
  readonly switchMicrophone: (deviceId: string) => Promise<void>;
}

export function useMediaDevices(
  config: UseMediaDevicesConfig,
): UseMediaDevicesReturn {
  const { localStream, isAudioMuted, isVideoMuted, onTrackAcquired } = config;
  const [cameras, setCameras] = useState<MediaDeviceItem[]>([]);
  const [microphones, setMicrophones] = useState<MediaDeviceItem[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string | null>(null);
  const [selectedMicId, setSelectedMicId] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  streamRef.current = localStream;

  // Stable refs to avoid stale closures in switch callbacks
  const isAudioMutedRef = useRef(isAudioMuted);
  isAudioMutedRef.current = isAudioMuted;
  const isVideoMutedRef = useRef(isVideoMuted);
  isVideoMutedRef.current = isVideoMuted;

  const isSwitchingRef = useRef(false);

  const enumerateDevices = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.enumerateDevices
    )
      return;

    const devices = await navigator.mediaDevices.enumerateDevices();
    setCameras(
      devices
        .filter((d) => d.kind === "videoinput" && d.label)
        .map((d) => ({
          deviceId: d.deviceId,
          label: d.label,
          kind: d.kind,
        })),
    );
    setMicrophones(
      devices
        .filter((d) => d.kind === "audioinput" && d.label)
        .map((d) => ({
          deviceId: d.deviceId,
          label: d.label,
          kind: d.kind,
        })),
    );
  }, []);

  // Enumerate on mount and when stream becomes available
  useEffect(() => {
    if (!localStream) return;

    enumerateDevices();

    const videoTrack = localStream.getVideoTracks()[0];
    const audioTrack = localStream.getAudioTracks()[0];
    if (videoTrack)
      setSelectedCameraId(videoTrack.getSettings().deviceId ?? null);
    if (audioTrack) setSelectedMicId(audioTrack.getSettings().deviceId ?? null);
  }, [localStream, enumerateDevices]);

  // Listen for device hot-plugging
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices) return;

    const handler = () => enumerateDevices();
    navigator.mediaDevices.addEventListener("devicechange", handler);
    return () =>
      navigator.mediaDevices.removeEventListener("devicechange", handler);
  }, [enumerateDevices]);

  /** Stop all tracks in a stream (releases hardware) */
  const stopStream = useCallback((stream: MediaStream) => {
    for (const t of stream.getTracks()) t.stop();
  }, []);

  const switchCamera = useCallback(
    async (deviceId: string) => {
      const current = streamRef.current;
      if (!current || isSwitchingRef.current) return;
      isSwitchingRef.current = true;

      let newStream: MediaStream | null = null;
      try {
        const currentMicId =
          current.getAudioTracks()[0]?.getSettings().deviceId ?? undefined;
        const result = await acquireLocalMedia(currentMicId, deviceId);
        if (!result.ok) return;

        newStream = result.value;
        const newVideoTrack = newStream.getVideoTracks()[0];
        if (!newVideoTrack) {
          stopStream(newStream);
          newStream = null;
          return;
        }

        // Apply mute state before sending to peer to prevent brief unmute blip
        newVideoTrack.enabled = !isVideoMutedRef.current;

        // Replace in peer connection
        await onTrackAcquired(newVideoTrack);

        // Stop old video track and swap in the new one
        const oldVideoTrack = current.getVideoTracks()[0];
        if (oldVideoTrack) {
          current.removeTrack(oldVideoTrack);
          oldVideoTrack.stop();
        }
        current.addTrack(newVideoTrack);

        // Stop extra audio tracks from the new stream (we keep the old one)
        for (const t of newStream.getAudioTracks()) t.stop();
        newStream = null;

        setSelectedCameraId(deviceId);
        enumerateDevices();
      } catch {
        if (newStream) stopStream(newStream);
      } finally {
        isSwitchingRef.current = false;
      }
    },
    [onTrackAcquired, enumerateDevices, stopStream],
  );

  const switchMicrophone = useCallback(
    async (deviceId: string) => {
      const current = streamRef.current;
      if (!current || isSwitchingRef.current) return;
      isSwitchingRef.current = true;

      let newStream: MediaStream | null = null;
      try {
        const currentCamId =
          current.getVideoTracks()[0]?.getSettings().deviceId ?? undefined;
        const result = await acquireLocalMedia(deviceId, currentCamId);
        if (!result.ok) return;

        newStream = result.value;
        const newAudioTrack = newStream.getAudioTracks()[0];
        if (!newAudioTrack) {
          stopStream(newStream);
          newStream = null;
          return;
        }

        // Apply mute state before sending to peer to prevent brief unmute blip
        newAudioTrack.enabled = !isAudioMutedRef.current;

        // Replace in peer connection
        await onTrackAcquired(newAudioTrack);

        // Stop old audio track and swap in the new one
        const oldAudioTrack = current.getAudioTracks()[0];
        if (oldAudioTrack) {
          current.removeTrack(oldAudioTrack);
          oldAudioTrack.stop();
        }
        current.addTrack(newAudioTrack);

        // Stop extra video tracks from the new stream (we keep the old one)
        for (const t of newStream.getVideoTracks()) t.stop();
        newStream = null;

        setSelectedMicId(deviceId);
        enumerateDevices();
      } catch {
        if (newStream) stopStream(newStream);
      } finally {
        isSwitchingRef.current = false;
      }
    },
    [onTrackAcquired, enumerateDevices, stopStream],
  );

  return {
    cameras,
    microphones,
    selectedCameraId,
    selectedMicId,
    switchCamera,
    switchMicrophone,
  };
}
