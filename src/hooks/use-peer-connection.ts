/**
 * Hook managing the RTCPeerConnection lifecycle for a 1:1 video call.
 * Handles offer/answer creation, ICE candidate exchange, track wiring,
 * connection state monitoring, and proper cleanup.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { DISCONNECT_TIMEOUT_MS } from "@/constants/webrtc";
import type { IceCandidateBuffer } from "@/lib/webrtc";
import {
  applyRemoteDescription,
  attachLocalTracks,
  closePeerConnection,
  createAnswer,
  createIceCandidateBuffer,
  createOffer,
  createPeerConnection,
} from "@/lib/webrtc";
import type { HuddleConnectionState, PeerId } from "@/types";

interface UsePeerConnectionConfig {
  huddleCode: string;
  peerId: PeerId;
  localStream: MediaStream | null;
  onIceCandidate: (candidate: RTCIceCandidateInit) => void;
  onOffer: (sdp: RTCSessionDescriptionInit) => void;
  onAnswer: (sdp: RTCSessionDescriptionInit) => void;
}

interface UsePeerConnectionReturn {
  readonly remoteStream: MediaStream | null;
  readonly connectionState: HuddleConnectionState;
  readonly startCall: () => Promise<void>;
  readonly handleRemoteOffer: (sdp: RTCSessionDescriptionInit) => Promise<void>;
  readonly handleRemoteAnswer: (
    sdp: RTCSessionDescriptionInit,
  ) => Promise<void>;
  readonly handleRemoteIceCandidate: (
    candidate: RTCIceCandidateInit,
  ) => Promise<void>;
  readonly closeConnection: () => void;
  readonly replaceTrack: (newTrack: MediaStreamTrack) => Promise<void>;
}

export function usePeerConnection(
  config: UsePeerConnectionConfig,
): UsePeerConnectionReturn {
  const { localStream, onIceCandidate, onOffer, onAnswer } = config;

  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [connectionState, setConnectionState] =
    useState<HuddleConnectionState>("idle");

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const iceBufferRef = useRef<IceCandidateBuffer>(createIceCandidateBuffer());
  const disconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Stable refs for callbacks to avoid stale closures
  const onIceCandidateRef = useRef(onIceCandidate);
  const onOfferRef = useRef(onOffer);
  const onAnswerRef = useRef(onAnswer);

  useEffect(() => {
    onIceCandidateRef.current = onIceCandidate;
  }, [onIceCandidate]);
  useEffect(() => {
    onOfferRef.current = onOffer;
  }, [onOffer]);
  useEffect(() => {
    onAnswerRef.current = onAnswer;
  }, [onAnswer]);

  const clearDisconnectTimer = useCallback(() => {
    if (disconnectTimerRef.current) {
      clearTimeout(disconnectTimerRef.current);
      disconnectTimerRef.current = null;
    }
  }, []);

  /** Initialize a new RTCPeerConnection with all event handlers */
  const initPeerConnection = useCallback((): RTCPeerConnection => {
    // Clean up existing connection and reset ICE buffer
    if (pcRef.current) {
      closePeerConnection(pcRef.current);
    }
    iceBufferRef.current.reset();

    const pc = createPeerConnection();
    pcRef.current = pc;

    // Wire remote tracks into a MediaStream
    const remote = new MediaStream();
    setRemoteStream(remote);

    pc.ontrack = (event) => {
      for (const track of event.streams[0]?.getTracks() ?? []) {
        remote.addTrack(track);
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        onIceCandidateRef.current(event.candidate.toJSON());
      }
    };

    pc.onconnectionstatechange = () => {
      clearDisconnectTimer();

      switch (pc.connectionState) {
        case "connecting":
          setConnectionState("connecting");
          break;
        case "connected":
          setConnectionState("connected");
          break;
        case "disconnected":
          setConnectionState("reconnecting");
          disconnectTimerRef.current = setTimeout(() => {
            if (pc.connectionState === "disconnected") {
              setConnectionState("disconnected");
            }
          }, DISCONNECT_TIMEOUT_MS);
          break;
        case "failed":
          setConnectionState("failed");
          break;
        case "closed":
          setConnectionState("disconnected");
          break;
      }
    };

    // Attach local tracks if available
    if (localStream) {
      attachLocalTracks(pc, localStream);
      applyVideoSenderPreferences(pc);
    }

    return pc;
  }, [localStream, clearDisconnectTimer]);

  /** Caller: create an offer and send it */
  const startCall = useCallback(async () => {
    const pc = initPeerConnection();
    setConnectionState("connecting");

    const result = await createOffer(pc);
    if (result.ok) {
      onOfferRef.current(result.value);
    } else {
      setConnectionState("failed");
    }
  }, [initPeerConnection]);

  /** Callee: handle an incoming offer and send an answer */
  const handleRemoteOffer = useCallback(
    async (sdp: RTCSessionDescriptionInit) => {
      const existingPc = pcRef.current;
      if (
        existingPc &&
        existingPc.signalingState !== "stable" &&
        existingPc.signalingState !== "closed"
      ) {
        setConnectionState("failed");
        return;
      }

      const pc = initPeerConnection();
      setConnectionState("connecting");

      const remoteResult = await applyRemoteDescription(pc, sdp);
      if (!remoteResult.ok) {
        setConnectionState("failed");
        return;
      }

      iceBufferRef.current.markRemoteDescriptionSet();
      await iceBufferRef.current.flush(pc);

      const answerResult = await createAnswer(pc);
      if (answerResult.ok) {
        onAnswerRef.current(answerResult.value);
      } else {
        setConnectionState("failed");
      }
    },
    [initPeerConnection],
  );

  /** Handle the remote answer (caller side) */
  const handleRemoteAnswer = useCallback(
    async (sdp: RTCSessionDescriptionInit) => {
      const pc = pcRef.current;
      if (!pc) return;

      const result = await applyRemoteDescription(pc, sdp);
      if (result.ok) {
        iceBufferRef.current.markRemoteDescriptionSet();
        await iceBufferRef.current.flush(pc);
      } else {
        setConnectionState("failed");
      }
    },
    [],
  );

  /** Handle an incoming ICE candidate (buffered if remote description not yet set) */
  const handleRemoteIceCandidate = useCallback(
    async (candidate: RTCIceCandidateInit) => {
      const pc = pcRef.current;
      if (!pc) return;

      await iceBufferRef.current.add(pc, candidate);
    },
    [],
  );

  /** Tear down the peer connection */
  const closeConnection = useCallback(() => {
    clearDisconnectTimer();

    if (pcRef.current) {
      closePeerConnection(pcRef.current);
      pcRef.current = null;
    }

    iceBufferRef.current.reset();
    setRemoteStream(null);
    setConnectionState("idle");
  }, [clearDisconnectTimer]);

  /** Replace a local track on the peer connection without renegotiation */
  const replaceTrack = useCallback(async (newTrack: MediaStreamTrack) => {
    const pc = pcRef.current;
    if (!pc) return;

    // Prefer sender with a matching track kind; fall back to transceiver lookup
    // for cases where the sender's track was stopped/null
    const sender =
      pc.getSenders().find((s) => s.track?.kind === newTrack.kind) ??
      pc.getTransceivers().find((t) => t.receiver.track?.kind === newTrack.kind)
        ?.sender;

    if (sender) {
      await sender.replaceTrack(newTrack);
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearDisconnectTimer();
      if (pcRef.current) {
        closePeerConnection(pcRef.current);
        pcRef.current = null;
      }
    };
  }, [clearDisconnectTimer]);

  return {
    remoteStream,
    connectionState,
    startCall,
    handleRemoteOffer,
    handleRemoteAnswer,
    handleRemoteIceCandidate,
    closeConnection,
    replaceTrack,
  };
}

/**
 * Apply degradationPreference to video senders.
 * Tells the browser to reduce resolution before framerate for smoother video.
 */
function applyVideoSenderPreferences(pc: RTCPeerConnection): void {
  for (const sender of pc.getSenders()) {
    if (sender.track?.kind !== "video") continue;

    try {
      const params = sender.getParameters();
      if (params.encodings?.length > 0) {
        params.degradationPreference = "maintain-framerate";
        sender.setParameters(params);
      }
    } catch {
      // Some browsers may not support degradationPreference
    }
  }
}
