/**
 * Media stream acquisition and track management.
 * Wraps getUserMedia with typed error handling and provides helpers
 * for attaching/detaching tracks to peer connections.
 */

import { DEFAULT_MEDIA_CONSTRAINTS } from "@/constants/webrtc";
import { toAppError } from "@/lib/utils/errors";
import { ok } from "@/lib/utils/result";
import type { AppError, Result } from "@/types";

/** Acquire local media (camera + microphone) with fallback to audio-only */
export async function acquireLocalMedia(
  audioDeviceId?: string,
  videoDeviceId?: string,
): Promise<Result<MediaStream, AppError>> {
  const constraints = buildConstraints(audioDeviceId, videoDeviceId);

  // Try video + audio first
  const videoResult = await tryGetUserMedia(constraints);
  if (videoResult.ok) {
    applyTrackHints(videoResult.value);
    return videoResult;
  }

  // Fall back to audio-only if camera is unavailable
  const audioOnlyConstraints = buildConstraints(audioDeviceId, undefined);
  audioOnlyConstraints.video = false;
  const audioResult = await tryGetUserMedia(audioOnlyConstraints);
  if (audioResult.ok) return audioResult;

  return audioResult;
}

/** Build media constraints with optional specific device IDs */
function buildConstraints(
  audioDeviceId?: string,
  videoDeviceId?: string,
): MediaStreamConstraints {
  const audio: MediaTrackConstraints = {
    ...(DEFAULT_MEDIA_CONSTRAINTS.audio as MediaTrackConstraints),
    ...(audioDeviceId ? { deviceId: { exact: audioDeviceId } } : {}),
  };
  const video: MediaTrackConstraints = {
    ...(DEFAULT_MEDIA_CONSTRAINTS.video as MediaTrackConstraints),
    ...(videoDeviceId ? { deviceId: { exact: videoDeviceId } } : {}),
  };
  return { audio, video };
}

/** Set content hints on tracks to help the encoder optimize */
function applyTrackHints(stream: MediaStream): void {
  for (const track of stream.getVideoTracks()) {
    if ("contentHint" in track) {
      track.contentHint = "motion";
    }
  }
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
