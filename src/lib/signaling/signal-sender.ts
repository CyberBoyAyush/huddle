/**
 * Typed signal sender for posting signaling messages to the server.
 * Provides a strongly-typed interface for each signal type
 * (offer, answer, ICE candidate, leave, media state).
 */

import type { PeerId } from "@/types";

/** Base URL builder for the signal endpoint */
function signalUrl(huddleCode: string): string {
  return `/api/huddles/${huddleCode}/signal`;
}

/** Post a JSON payload to the signal endpoint */
async function postSignal(
  huddleCode: string,
  body: Record<string, unknown>,
): Promise<void> {
  const response = await fetch(signalUrl(huddleCode), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    console.error(`[signal-sender] POST failed (${response.status}):`, text);
  }
}

/** Send an SDP offer to the other peer */
export async function sendOffer(
  huddleCode: string,
  peerId: PeerId,
  sdp: RTCSessionDescriptionInit,
): Promise<void> {
  await postSignal(huddleCode, { type: "offer", peerId, sdp });
}

/** Send an SDP answer to the other peer */
export async function sendAnswer(
  huddleCode: string,
  peerId: PeerId,
  sdp: RTCSessionDescriptionInit,
): Promise<void> {
  await postSignal(huddleCode, { type: "answer", peerId, sdp });
}

/** Send an ICE candidate to the other peer */
export async function sendIceCandidate(
  huddleCode: string,
  peerId: PeerId,
  candidate: RTCIceCandidateInit,
): Promise<void> {
  await postSignal(huddleCode, { type: "ice-candidate", peerId, candidate });
}

/**
 * Notify the server that this peer is leaving.
 * Uses navigator.sendBeacon for reliable delivery during page unload,
 * with a fetch fallback for non-unload contexts.
 */
export function sendLeave(huddleCode: string, peerId: PeerId): void {
  const url = signalUrl(huddleCode);
  const body = JSON.stringify({ type: "leave", peerId });

  // sendBeacon is reliable during beforeunload/visibilitychange
  const sent =
    typeof navigator !== "undefined" &&
    typeof navigator.sendBeacon === "function" &&
    navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));

  // Fallback to fetch with keepalive if sendBeacon fails
  if (!sent) {
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {
      // Best effort — peer will be cleaned up by TTL
    });
  }
}

/** Broadcast local media mute state to the other peer */
export async function sendMediaState(
  huddleCode: string,
  peerId: PeerId,
  audio: boolean,
  video: boolean,
): Promise<void> {
  await postSignal(huddleCode, { type: "media-state", peerId, audio, video });
}
