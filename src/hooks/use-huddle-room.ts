/**
 * Orchestrator hook that composes signaling, peer connection, media,
 * audio boost, and device selection hooks into a single unified interface.
 *
 * Offerer election is deterministic: only the existing peer receives
 * `peer-joined` and initiates the offer. The newly joined peer stays passive
 * and only answers the incoming offer.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SseConnection } from "@/lib/signaling";
import {
  createSseConnection,
  sendAnswer,
  sendIceCandidate,
  sendLeave,
  sendMediaState,
  sendOffer,
} from "@/lib/signaling";
import type { HuddleConnectionState, MediaState, PeerId } from "@/types";

import { useAudioBoost } from "./use-audio-boost";
import { useLocalMedia } from "./use-local-media";
import { useMediaControls } from "./use-media-controls";
import type { MediaDeviceItem } from "./use-media-devices";
import { useMediaDevices } from "./use-media-devices";
import { usePeerConnection } from "./use-peer-connection";

export type { MediaDeviceItem } from "./use-media-devices";

interface UseHuddleRoomConfig {
  huddleCode: string;
  peerId: PeerId;
}

interface UseHuddleRoomReturn {
  readonly localStream: MediaStream | null;
  readonly remoteStream: MediaStream | null;
  readonly connectionState: HuddleConnectionState;
  readonly isAudioMuted: boolean;
  readonly isVideoMuted: boolean;
  readonly remoteMediaState: MediaState;
  readonly error: string | null;
  readonly isWaiting: boolean;
  readonly hasPeer: boolean;
  readonly toggleAudio: () => void;
  readonly toggleVideo: () => void;
  readonly leaveHuddle: () => void;
  readonly copyInviteLink: () => Promise<boolean>;
  // Audio boost
  readonly remoteGain: number;
  readonly setRemoteGain: (value: number) => void;
  readonly isAudioBoostActive: boolean;
  // Device selection
  readonly cameras: ReadonlyArray<MediaDeviceItem>;
  readonly microphones: ReadonlyArray<MediaDeviceItem>;
  readonly selectedCameraId: string | null;
  readonly selectedMicId: string | null;
  readonly switchCamera: (deviceId: string) => Promise<void>;
  readonly switchMicrophone: (deviceId: string) => Promise<void>;
}

export function useHuddleRoom(
  config: UseHuddleRoomConfig,
): UseHuddleRoomReturn {
  const { huddleCode, peerId } = config;

  const [hasPeer, setHasPeer] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remoteMediaState, setRemoteMediaState] = useState<MediaState>({
    audio: true,
    video: true,
  });

  const sseRef = useRef<SseConnection | null>(null);
  const hasLeftRef = useRef(false);

  /** Guard against duplicate startCall invocations from repeated peer-joined events */
  const isNegotiatingRef = useRef(false);

  const localMedia = useLocalMedia();
  const mediaControls = useMediaControls();

  const peerConnection = usePeerConnection({
    huddleCode,
    peerId,
    localStream: localMedia.localStream,
    onIceCandidate: useCallback(
      (candidate: RTCIceCandidateInit) => {
        sendIceCandidate(huddleCode, peerId, candidate);
      },
      [huddleCode, peerId],
    ),
    onOffer: useCallback(
      (sdp: RTCSessionDescriptionInit) => {
        sendOffer(huddleCode, peerId, sdp);
      },
      [huddleCode, peerId],
    ),
    onAnswer: useCallback(
      (sdp: RTCSessionDescriptionInit) => {
        sendAnswer(huddleCode, peerId, sdp);
      },
      [huddleCode, peerId],
    ),
  });

  // Audio boost for remote stream
  const audioBoost = useAudioBoost(peerConnection.remoteStream);

  // Device selection (mute state passed so new tracks preserve enabled/disabled)
  const devices = useMediaDevices({
    localStream: localMedia.localStream,
    isAudioMuted: mediaControls.isAudioMuted,
    isVideoMuted: mediaControls.isVideoMuted,
    onTrackAcquired: peerConnection.replaceTrack,
  });

  /**
   * Stable refs for peer connection methods used inside the SSE effect.
   * This avoids listing them as dependencies (which would cause SSE reconnects
   * every time the peer connection is re-created).
   */
  const pcRef = useRef(peerConnection);
  useEffect(() => {
    pcRef.current = peerConnection;
  }, [peerConnection]);

  // Sync local stream to media controls
  useEffect(() => {
    mediaControls.setStream(localMedia.localStream);
  }, [localMedia.localStream, mediaControls.setStream]);

  // Broadcast media state changes to the other peer
  useEffect(() => {
    if (!hasPeer) return;
    sendMediaState(
      huddleCode,
      peerId,
      !mediaControls.isAudioMuted,
      !mediaControls.isVideoMuted,
    );
  }, [
    mediaControls.isAudioMuted,
    mediaControls.isVideoMuted,
    hasPeer,
    huddleCode,
    peerId,
  ]);

  // Acquire local media on mount
  useEffect(() => {
    localMedia.acquire();
  }, [localMedia.acquire]);

  // Set up SSE connection for signaling
  useEffect(() => {
    if (!localMedia.localStream) return;

    const sse = createSseConnection(huddleCode, peerId, {
      onConnected: () => {
        setError(null);
      },

      onPeerJoined: () => {
        setHasPeer(true);

        // Only the already-connected peer receives this event.
        if (!isNegotiatingRef.current) {
          isNegotiatingRef.current = true;
          pcRef.current.startCall();
        }
      },

      onPeerLeft: () => {
        setHasPeer(false);
        isNegotiatingRef.current = false;
        pcRef.current.closeConnection();
        setRemoteMediaState({ audio: true, video: true });
      },

      onOffer: ({ sdp }) => {
        setHasPeer(true);
        isNegotiatingRef.current = true;
        pcRef.current.handleRemoteOffer(sdp);
      },

      onAnswer: ({ sdp }) => {
        setHasPeer(true);
        pcRef.current.handleRemoteAnswer(sdp);
      },

      onIceCandidate: ({ candidate }) => {
        pcRef.current.handleRemoteIceCandidate(candidate);
      },

      onMediaState: ({ audio, video }) => {
        setRemoteMediaState({ audio, video });
      },

      onRoomFull: () => {
        setError("This huddle is already full. Only 2 people can join.");
      },

      onError: ({ message }) => {
        setError(message);
      },

      onConnectionLost: () => {
        setError("Connection to server lost. Attempting to reconnect...");
      },
    });

    sseRef.current = sse;

    return () => {
      sse.close();
      sseRef.current = null;
    };
  }, [localMedia.localStream, huddleCode, peerId]);

  useEffect(() => {
    if (
      peerConnection.connectionState === "connected" ||
      peerConnection.connectionState === "failed" ||
      peerConnection.connectionState === "disconnected" ||
      peerConnection.connectionState === "idle"
    ) {
      isNegotiatingRef.current = false;
    }
  }, [peerConnection.connectionState]);

  const leaveHuddle = useCallback(() => {
    if (hasLeftRef.current) return;
    hasLeftRef.current = true;

    sendLeave(huddleCode, peerId);
    pcRef.current.closeConnection();
    localMedia.release();
    sseRef.current?.close();
  }, [huddleCode, peerId, localMedia.release]);

  const copyInviteLink = useCallback(async (): Promise<boolean> => {
    try {
      const url = `${window.location.origin}/huddle/${huddleCode}`;
      await navigator.clipboard.writeText(url);
      return true;
    } catch {
      return false;
    }
  }, [huddleCode]);

  const isWaiting = !hasPeer && peerConnection.connectionState === "idle";

  return {
    localStream: localMedia.localStream,
    remoteStream: peerConnection.remoteStream,
    connectionState: isWaiting ? "waiting" : peerConnection.connectionState,
    isAudioMuted: mediaControls.isAudioMuted,
    isVideoMuted: mediaControls.isVideoMuted,
    remoteMediaState,
    error: error || localMedia.error,
    isWaiting,
    hasPeer,
    toggleAudio: mediaControls.toggleAudio,
    toggleVideo: mediaControls.toggleVideo,
    leaveHuddle,
    copyInviteLink,
    // Audio boost
    remoteGain: audioBoost.gain,
    setRemoteGain: audioBoost.setGain,
    isAudioBoostActive: audioBoost.isActive,
    // Device selection
    cameras: devices.cameras,
    microphones: devices.microphones,
    selectedCameraId: devices.selectedCameraId,
    selectedMicId: devices.selectedMicId,
    switchCamera: devices.switchCamera,
    switchMicrophone: devices.switchMicrophone,
  };
}
