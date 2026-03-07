/**
 * Typed SSE client for receiving signaling events from the server.
 * Handles connection lifecycle, automatic reconnection with exponential backoff,
 * and dispatches typed events to registered handlers.
 */

import {
  SSE_MAX_RECONNECT_ATTEMPTS,
  SSE_RECONNECT_BASE_DELAY_MS,
  SSE_RECONNECT_MAX_DELAY_MS,
} from "@/constants/signaling";
import type { PeerId } from "@/types";

/** Handler map for incoming SSE events */
export interface SseEventHandlers {
  onConnected?: () => void;
  onPeerJoined?: (data: { peerId: string; role: string }) => void;
  onPeerLeft?: (data: { peerId: string }) => void;
  onOffer?: (data: { sdp: RTCSessionDescriptionInit }) => void;
  onAnswer?: (data: { sdp: RTCSessionDescriptionInit }) => void;
  onIceCandidate?: (data: { candidate: RTCIceCandidateInit }) => void;
  onMediaState?: (data: { audio: boolean; video: boolean }) => void;
  onRoomFull?: () => void;
  onError?: (data: { message: string }) => void;
  onConnectionLost?: () => void;
}

export interface SseConnection {
  close: () => void;
}

/**
 * Open an SSE connection to the signaling server.
 * Returns a handle with a `close` method for cleanup.
 */
export function createSseConnection(
  huddleCode: string,
  peerId: PeerId,
  handlers: SseEventHandlers,
): SseConnection {
  let eventSource: EventSource | null = null;
  let reconnectAttempts = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let closed = false;

  function connect() {
    if (closed) return;

    const url = `/api/huddles/${huddleCode}/events?peerId=${peerId}`;
    eventSource = new EventSource(url);

    eventSource.addEventListener("connected", () => {
      reconnectAttempts = 0;
      handlers.onConnected?.();
    });

    eventSource.addEventListener("peer-joined", (e) => {
      const data = JSON.parse(e.data) as { peerId: string; role: string };
      handlers.onPeerJoined?.(data);
    });

    eventSource.addEventListener("peer-left", (e) => {
      const data = JSON.parse(e.data) as { peerId: string };
      handlers.onPeerLeft?.(data);
    });

    eventSource.addEventListener("offer", (e) => {
      const data = JSON.parse(e.data) as { sdp: RTCSessionDescriptionInit };
      handlers.onOffer?.(data);
    });

    eventSource.addEventListener("answer", (e) => {
      const data = JSON.parse(e.data) as { sdp: RTCSessionDescriptionInit };
      handlers.onAnswer?.(data);
    });

    eventSource.addEventListener("ice-candidate", (e) => {
      const data = JSON.parse(e.data) as { candidate: RTCIceCandidateInit };
      handlers.onIceCandidate?.(data);
    });

    eventSource.addEventListener("media-state", (e) => {
      const data = JSON.parse(e.data) as { audio: boolean; video: boolean };
      handlers.onMediaState?.(data);
    });

    eventSource.addEventListener("room-full", () => {
      handlers.onRoomFull?.();
    });

    eventSource.addEventListener("error", (e) => {
      if (e instanceof MessageEvent) {
        const data = JSON.parse(e.data) as { message: string };
        handlers.onError?.(data);
      }
    });

    eventSource.onerror = () => {
      if (closed) return;

      eventSource?.close();
      eventSource = null;
      handlers.onConnectionLost?.();

      if (reconnectAttempts < SSE_MAX_RECONNECT_ATTEMPTS) {
        const delay = Math.min(
          SSE_RECONNECT_BASE_DELAY_MS * 2 ** reconnectAttempts,
          SSE_RECONNECT_MAX_DELAY_MS,
        );
        reconnectAttempts++;
        reconnectTimer = setTimeout(connect, delay);
      }
    };
  }

  connect();

  return {
    close() {
      closed = true;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (eventSource) {
        eventSource.close();
        eventSource = null;
      }
    },
  };
}
