/**
 * Hook for toggling audio/video mute state on a local media stream.
 * Operates by enabling/disabling individual MediaStreamTracks,
 * which keeps the hardware active but stops sending data to the peer.
 */

"use client";

import { useCallback, useState } from "react";

interface UseMediaControlsReturn {
  readonly isAudioMuted: boolean;
  readonly isVideoMuted: boolean;
  readonly toggleAudio: () => void;
  readonly toggleVideo: () => void;
  readonly setStream: (stream: MediaStream | null) => void;
}

export function useMediaControls(): UseMediaControlsReturn {
  const [stream, setStreamState] = useState<MediaStream | null>(null);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);

  const setStream = useCallback((newStream: MediaStream | null) => {
    setStreamState(newStream);
    setIsAudioMuted(false);
    setIsVideoMuted(false);
  }, []);

  const toggleAudio = useCallback(() => {
    if (!stream) return;

    const audioTracks = stream.getAudioTracks();
    const newMutedState = !isAudioMuted;

    for (const track of audioTracks) {
      track.enabled = !newMutedState;
    }

    setIsAudioMuted(newMutedState);
  }, [stream, isAudioMuted]);

  const toggleVideo = useCallback(() => {
    if (!stream) return;

    const videoTracks = stream.getVideoTracks();
    const newMutedState = !isVideoMuted;

    for (const track of videoTracks) {
      track.enabled = !newMutedState;
    }

    setIsVideoMuted(newMutedState);
  }, [stream, isVideoMuted]);

  return { isAudioMuted, isVideoMuted, toggleAudio, toggleVideo, setStream };
}
