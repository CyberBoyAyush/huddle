/**
 * Central type re-exports for convenient imports.
 * Usage: import type { HuddleCode, PeerId, Result } from "@/types";
 */

export type {
  AppError,
  ErrorCode,
  HuddleCode,
  PeerId,
  PeerRole,
  Result,
} from "./common";

export type {
  HuddleInfo,
  HuddleRoom,
  PeerInfo,
} from "./room";

export type {
  ClientSignal,
  ClientSignalType,
  ServerEvent,
  ServerEventType,
} from "./signaling";

export type {
  HuddleActions,
  HuddleConnectionState,
  HuddleState,
  MediaState,
} from "./webrtc";
