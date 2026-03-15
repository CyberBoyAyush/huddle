/**
 * Signaling protocol constants.
 * Defines SSE event names, reconnection parameters,
 * and heartbeat configuration for the signaling layer.
 */

/** SSE event names sent from server to client */
export const SSE_EVENTS = {
  PEER_JOINED: "peer-joined",
  PEER_LEFT: "peer-left",
  OFFER: "offer",
  ANSWER: "answer",
  ICE_CANDIDATE: "ice-candidate",
  MEDIA_STATE: "media-state",
  ROOM_FULL: "room-full",
  ERROR: "error",
  CONNECTED: "connected",
} as const;

/** Heartbeat interval (ms) to keep SSE connections alive across proxies */
export const SSE_HEARTBEAT_INTERVAL_MS = 15_000;

/** Maximum number of SSE reconnection attempts before giving up */
export const SSE_MAX_RECONNECT_ATTEMPTS = 10;

/** Base delay (ms) for exponential backoff on SSE reconnection */
export const SSE_RECONNECT_BASE_DELAY_MS = 1_000;

/** Maximum delay (ms) cap for exponential backoff */
export const SSE_RECONNECT_MAX_DELAY_MS = 30_000;

/** Maximum number of peers allowed in a single huddle */
export const MAX_PEERS_PER_HUDDLE = 2;

/** Room TTL (ms) — rooms with no activity are cleaned up after this period */
export const ROOM_TTL_MS = 30 * 60 * 1_000; // 30 minutes

/** Interval (ms) at which the room cleanup sweep runs */
export const ROOM_CLEANUP_INTERVAL_MS = 5_000; // 5 seconds

/** Grace period (ms) before removing a peer after their SSE disconnects */
export const PEER_DISCONNECT_GRACE_MS = 20_000;

/** How long a peer id remains reusable after disconnect/leave */
export const PEER_SESSION_TTL_MS = 30 * 60 * 1_000; // 30 minutes

/** Time a newly joined peer has to connect SSE before their slot is reclaimed */
export const PEER_JOIN_TIMEOUT_MS = 30_000; // 30 seconds
