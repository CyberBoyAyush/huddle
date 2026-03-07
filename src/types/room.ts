/**
 * Server-side huddle room types.
 * Defines the shape of room state stored in-memory on the server,
 * including peer tracking and SSE stream controller references.
 */

import type { HuddleCode, PeerId, PeerRole } from "./common";

/** Represents a single peer connected to a huddle */
export interface PeerInfo {
  readonly id: PeerId;
  readonly role: PeerRole;
  readonly connectedAt: number;
  /** SSE stream controller for pushing events to this peer — null if not yet connected to SSE */
  sseController: ReadableStreamDefaultController<Uint8Array> | null;
  /** Timestamp after which a disconnected peer should be evicted if they do not reconnect */
  disconnectDeadlineAt: number | null;
  /** Timestamp after which this peer id reservation expires and can be removed */
  sessionExpiresAt: number | null;
}

/** Represents a huddle room on the server */
export interface HuddleRoom {
  readonly code: HuddleCode;
  readonly createdAt: number;
  readonly peers: Map<PeerId, PeerInfo>;
  /** Signals buffered while the target peer hasn't connected to SSE yet */
  readonly pendingSignals: Map<PeerId, Array<string>>;
  /** Timestamp of last activity — used for TTL-based cleanup */
  lastActivityAt: number;
}

/** Public-facing room info returned by the API (no internal state exposed) */
export interface HuddleInfo {
  readonly code: string;
  readonly peerCount: number;
  readonly createdAt: number;
  readonly isFull: boolean;
}
