/**
 * Signaling protocol types for WebRTC negotiation.
 * All messages exchanged between peers via the signaling server are defined here
 * as discriminated unions, enabling exhaustive type narrowing.
 */

import type { PeerId } from "./common";

/**
 * Messages sent from client to server via POST /api/huddles/[code]/signal.
 * Each message carries the sender's peerId for routing.
 */
export type ClientSignal =
  | {
      readonly type: "offer";
      readonly sdp: RTCSessionDescriptionInit;
      readonly peerId: PeerId;
    }
  | {
      readonly type: "answer";
      readonly sdp: RTCSessionDescriptionInit;
      readonly peerId: PeerId;
    }
  | {
      readonly type: "ice-candidate";
      readonly candidate: RTCIceCandidateInit;
      readonly peerId: PeerId;
    }
  | { readonly type: "leave"; readonly peerId: PeerId }
  | {
      readonly type: "media-state";
      readonly audio: boolean;
      readonly video: boolean;
      readonly peerId: PeerId;
    };

/**
 * Events pushed from server to client via SSE /api/huddles/[code]/events.
 * The `event` field maps to the SSE event name.
 */
export type ServerEvent =
  | {
      readonly event: "peer-joined";
      readonly data: { readonly peerId: PeerId; readonly role: string };
    }
  | { readonly event: "peer-left"; readonly data: { readonly peerId: PeerId } }
  | {
      readonly event: "offer";
      readonly data: { readonly sdp: RTCSessionDescriptionInit };
    }
  | {
      readonly event: "answer";
      readonly data: { readonly sdp: RTCSessionDescriptionInit };
    }
  | {
      readonly event: "ice-candidate";
      readonly data: { readonly candidate: RTCIceCandidateInit };
    }
  | {
      readonly event: "media-state";
      readonly data: { readonly audio: boolean; readonly video: boolean };
    }
  | { readonly event: "room-full"; readonly data: null }
  | { readonly event: "error"; readonly data: { readonly message: string } };

/** The discriminant values of ClientSignal for type guards */
export type ClientSignalType = ClientSignal["type"];

/** The discriminant values of ServerEvent for type guards */
export type ServerEventType = ServerEvent["event"];
