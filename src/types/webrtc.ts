/**
 * WebRTC-related types for connection state management and media control.
 * These types model the client-side state machine for a video huddle.
 */

/** High-level connection states for the huddle UI */
export type HuddleConnectionState =
  | "idle"
  | "waiting"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected"
  | "failed";

/** Tracks the mute/unmute state of local media */
export interface MediaState {
  readonly audio: boolean;
  readonly video: boolean;
}

/** State exposed by the huddle room orchestrator hook */
export interface HuddleState {
  readonly connectionState: HuddleConnectionState;
  readonly localStream: MediaStream | null;
  readonly remoteStream: MediaStream | null;
  readonly localMedia: MediaState;
  readonly remoteMedia: MediaState;
  readonly isAudioMuted: boolean;
  readonly isVideoMuted: boolean;
  readonly error: string | null;
}

/** Actions exposed by the huddle room orchestrator hook */
export interface HuddleActions {
  readonly toggleAudio: () => void;
  readonly toggleVideo: () => void;
  readonly leaveHuddle: () => void;
  readonly copyInviteLink: () => Promise<void>;
}
