/**
 * RTCPeerConnection factory and lifecycle management.
 * Provides a clean interface for creating, configuring, and tearing down
 * peer connections with proper event handler cleanup.
 */

import { PEER_CONNECTION_CONFIG } from "@/constants/webrtc";

/**
 * Create a new RTCPeerConnection with the app's default ICE configuration.
 * Optionally accepts a custom config for testing or TURN server overrides.
 */
export function createPeerConnection(
  config: RTCConfiguration = PEER_CONNECTION_CONFIG,
): RTCPeerConnection {
  return new RTCPeerConnection(config);
}

/**
 * Safely close a peer connection and remove all event handlers.
 * Idempotent — safe to call multiple times or on an already-closed connection.
 */
export function closePeerConnection(pc: RTCPeerConnection): void {
  pc.onicecandidate = null;
  pc.ontrack = null;
  pc.onconnectionstatechange = null;
  pc.oniceconnectionstatechange = null;
  pc.onnegotiationneeded = null;
  pc.onicegatheringstatechange = null;
  pc.onsignalingstatechange = null;
  pc.ondatachannel = null;

  if (pc.signalingState !== "closed") {
    pc.close();
  }
}

/** Check if a peer connection is in a terminal/unusable state */
export function isPeerConnectionAlive(pc: RTCPeerConnection): boolean {
  const deadConnectionStates: ReadonlySet<RTCPeerConnectionState> = new Set([
    "closed",
    "failed",
  ]);

  const deadIceStates: ReadonlySet<RTCIceConnectionState> = new Set([
    "closed",
    "failed",
  ]);

  return (
    !deadConnectionStates.has(pc.connectionState) &&
    !deadIceStates.has(pc.iceConnectionState)
  );
}
