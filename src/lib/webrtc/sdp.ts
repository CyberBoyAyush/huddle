/**
 * SDP offer/answer creation and application helpers.
 * Wraps RTCPeerConnection's negotiation methods with typed error handling
 * and sensible defaults for 1:1 video calls.
 */

import { appErr, ok } from "@/lib/utils/result";
import type { AppError, Result } from "@/types";

/** Create an SDP offer with default options for video calling */
export async function createOffer(
  pc: RTCPeerConnection,
): Promise<Result<RTCSessionDescriptionInit, AppError>> {
  try {
    const offer = await pc.createOffer({
      offerToReceiveAudio: true,
      offerToReceiveVideo: true,
    });
    await pc.setLocalDescription(offer);
    return ok(pc.localDescription as RTCSessionDescriptionInit);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return appErr(
      "PEER_CONNECTION_FAILED",
      `Failed to create offer: ${message}`,
    );
  }
}

/** Create an SDP answer after receiving an offer */
export async function createAnswer(
  pc: RTCPeerConnection,
): Promise<Result<RTCSessionDescriptionInit, AppError>> {
  try {
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    return ok(pc.localDescription as RTCSessionDescriptionInit);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return appErr(
      "PEER_CONNECTION_FAILED",
      `Failed to create answer: ${message}`,
    );
  }
}

/** Apply a remote SDP description (offer or answer) to a peer connection */
export async function applyRemoteDescription(
  pc: RTCPeerConnection,
  sdp: RTCSessionDescriptionInit,
): Promise<Result<void, AppError>> {
  try {
    await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    return ok(undefined);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return appErr(
      "PEER_CONNECTION_FAILED",
      `Failed to set remote description: ${message}`,
    );
  }
}
