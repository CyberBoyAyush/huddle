/**
 * Barrel export for WebRTC utility modules.
 * Usage: import { createPeerConnection, acquireLocalMedia } from "@/lib/webrtc";
 */

export type { AudioBoostPipeline } from "./audio-boost";
export { createAudioBoostPipeline } from "./audio-boost";
export type { IceCandidateBuffer } from "./ice";
export {
  addIceCandidateSafe,
  createIceCandidateBuffer,
} from "./ice";
export {
  acquireLocalMedia,
  attachLocalTracks,
  detachLocalTracks,
  isMediaSupported,
  stopAllTracks,
} from "./media";
export {
  closePeerConnection,
  createPeerConnection,
  isPeerConnectionAlive,
} from "./peer-connection";
export {
  applyRemoteDescription,
  createAnswer,
  createOffer,
} from "./sdp";
