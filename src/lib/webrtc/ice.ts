/**
 * ICE candidate handling with buffering support.
 * Manages the race condition where ICE candidates arrive before
 * the remote description is set on the peer connection.
 */

import { appErr, ok } from "@/lib/utils/result";
import type { AppError, Result } from "@/types";

/**
 * Safely add an ICE candidate to a peer connection.
 * Returns an error Result instead of throwing on failure.
 */
export async function addIceCandidateSafe(
  pc: RTCPeerConnection,
  candidate: RTCIceCandidateInit,
): Promise<Result<void, AppError>> {
  try {
    await pc.addIceCandidate(new RTCIceCandidate(candidate));
    return ok(undefined);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return appErr(
      "PEER_CONNECTION_FAILED",
      `Failed to add ICE candidate: ${message}`,
    );
  }
}

/**
 * Create an ICE candidate buffer for handling candidates that arrive
 * before the remote description is set. Call `flush` after setting
 * the remote description to apply all buffered candidates.
 */
export function createIceCandidateBuffer() {
  const buffer: RTCIceCandidateInit[] = [];
  let remoteDescriptionSet = false;

  return {
    /** Mark that the remote description has been set */
    markRemoteDescriptionSet() {
      remoteDescriptionSet = true;
    },

    /** Whether the remote description has been set */
    get isReady() {
      return remoteDescriptionSet;
    },

    /**
     * Add a candidate — buffers it if remote description isn't set yet,
     * otherwise applies it directly to the peer connection.
     */
    async add(
      pc: RTCPeerConnection,
      candidate: RTCIceCandidateInit,
    ): Promise<Result<void, AppError>> {
      if (!remoteDescriptionSet) {
        buffer.push(candidate);
        return ok(undefined);
      }
      return addIceCandidateSafe(pc, candidate);
    },

    /** Flush all buffered candidates to the peer connection */
    async flush(pc: RTCPeerConnection): Promise<void> {
      for (const candidate of buffer) {
        await addIceCandidateSafe(pc, candidate);
      }
      buffer.length = 0;
    },

    /** Reset the buffer state (for reconnection) */
    reset() {
      buffer.length = 0;
      remoteDescriptionSet = false;
    },
  };
}

export type IceCandidateBuffer = ReturnType<typeof createIceCandidateBuffer>;
