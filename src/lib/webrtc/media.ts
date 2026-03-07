/**
 * Media stream acquisition and track management.
 * Wraps getUserMedia with typed error handling and provides helpers
 * for attaching/detaching tracks to peer connections.
 */

import {
  AUDIO_ONLY_CONSTRAINTS,
  DEFAULT_MEDIA_CONSTRAINTS,
} from "@/constants/webrtc";
import { toAppError } from "@/lib/utils/errors";
import { ok } from "@/lib/utils/result";
import type { AppError, Result } from "@/types";

/** Acquire local media (camera + microphone) with fallback to audio-only */
export async function acquireLocalMedia(): Promise<
  Result<MediaStream, AppError>
> {
  // Try video + audio first
  const videoResult = await tryGetUserMedia(DEFAULT_MEDIA_CONSTRAINTS);
  if (videoResult.ok) return videoResult;

  // Fall back to audio-only if camera is unavailable
  const audioResult = await tryGetUserMedia(AUDIO_ONLY_CONSTRAINTS);
  if (audioResult.ok) return audioResult;

  return audioResult;
}

/** Attempt to acquire media with specific constraints */
async function tryGetUserMedia(
  constraints: MediaStreamConstraints,
): Promise<Result<MediaStream, AppError>> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    return ok(stream);
  } catch (error: unknown) {
    return { ok: false, error: toAppError(error, { constraints }) };
  }
}

/** Attach all tracks from a local stream to a peer connection */
export function attachLocalTracks(
  pc: RTCPeerConnection,
  stream: MediaStream,
): RTCRtpSender[] {
  return stream.getTracks().map((track) => pc.addTrack(track, stream));
}

/** Stop all tracks in a media stream (releases camera/mic hardware) */
export function stopAllTracks(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

/** Remove all senders from a peer connection (detach local tracks) */
export function detachLocalTracks(pc: RTCPeerConnection): void {
  for (const sender of pc.getSenders()) {
    try {
      pc.removeTrack(sender);
    } catch {
      // Track may already be removed
    }
  }
}

/**
 * Check if the browser supports getUserMedia.
 * Returns false on HTTP (non-localhost) or in unsupported browsers.
 */
export function isMediaSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices !== "undefined" &&
    typeof navigator.mediaDevices.getUserMedia === "function"
  );
}
