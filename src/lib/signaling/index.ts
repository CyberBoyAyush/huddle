/**
 * Barrel export for signaling modules.
 * Usage: import { createSseConnection, sendOffer } from "@/lib/signaling";
 */

export {
  sendAnswer,
  sendIceCandidate,
  sendLeave,
  sendMediaState,
  sendOffer,
} from "./signal-sender";
export type { SseConnection, SseEventHandlers } from "./sse-client";
export { createSseConnection } from "./sse-client";
