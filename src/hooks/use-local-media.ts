/**
 * Hook for acquiring and managing local media streams (camera + microphone).
 * Handles getUserMedia with graceful fallback to audio-only,
 * and ensures proper track cleanup on unmount.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  acquireLocalMedia,
  isMediaSupported,
  stopAllTracks,
} from "@/lib/webrtc";

interface UseLocalMediaReturn {
  readonly localStream: MediaStream | null;
  readonly isAcquiring: boolean;
  readonly error: string | null;
  readonly hasVideo: boolean;
  readonly hasAudio: boolean;
  readonly acquire: () => Promise<void>;
  readonly release: () => void;
}

export function useLocalMedia(): UseLocalMediaReturn {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [isAcquiring, setIsAcquiring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const release = useCallback(() => {
    stopAllTracks(streamRef.current);
    streamRef.current = null;
    setLocalStream(null);
  }, []);

  const acquire = useCallback(async () => {
    if (streamRef.current) return;

    if (!isMediaSupported()) {
      setError(
        "Camera/microphone access is not supported in this browser or context (HTTPS required).",
      );
      return;
    }

    setIsAcquiring(true);
    setError(null);

    const result = await acquireLocalMedia();

    if (result.ok) {
      streamRef.current = result.value;
      setLocalStream(result.value);
    } else {
      setError(result.error.message);
    }

    setIsAcquiring(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAllTracks(streamRef.current);
      streamRef.current = null;
    };
  }, []);

  const hasVideo =
    localStream?.getVideoTracks().some((t) => t.readyState === "live") ?? false;
  const hasAudio =
    localStream?.getAudioTracks().some((t) => t.readyState === "live") ?? false;

  return {
    localStream,
    isAcquiring,
    error,
    hasVideo,
    hasAudio,
    acquire,
    release,
  };
}
