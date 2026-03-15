/**
 * In-memory room state store for huddle sessions.
 * Manages the lifecycle of huddle rooms: creation, peer join/leave,
 * SSE controller registration, and TTL-based cleanup.
 *
 * Note: This store lives in server process memory and resets on restart.
 * For production deployment across multiple instances, replace with Redis.
 */

import {
  MAX_PEERS_PER_HUDDLE,
  PEER_DISCONNECT_GRACE_MS,
  PEER_JOIN_TIMEOUT_MS,
  PEER_SESSION_TTL_MS,
  ROOM_CLEANUP_INTERVAL_MS,
  ROOM_TTL_MS,
} from "@/constants/signaling";
import type {
  AppError,
  HuddleCode,
  HuddleInfo,
  HuddleRoom,
  PeerId,
  PeerInfo,
  PeerRole,
  Result,
} from "@/types";
import { generateHuddleCode } from "./generate-code";
import { appErr, ok } from "./utils/result";

/** Maximum number of buffered signals per peer before oldest are dropped */
const MAX_PENDING_SIGNALS = 50;

interface RoomStoreGlobals {
  __huddleRooms?: Map<HuddleCode, HuddleRoom>;
  __huddleCleanupStarted?: boolean;
}

const roomStoreGlobals = globalThis as typeof globalThis & RoomStoreGlobals;

/**
 * Global singleton room store.
 * Using globalThis ensures all Next.js route handler bundles share the same
 * in-memory state during local development instead of each route getting its own map.
 */
const rooms =
  roomStoreGlobals.__huddleRooms ?? new Map<HuddleCode, HuddleRoom>();
roomStoreGlobals.__huddleRooms = rooms;

/** Start the periodic room cleanup sweep if not already running */
function ensureCleanupStarted(): void {
  if (roomStoreGlobals.__huddleCleanupStarted) return;
  roomStoreGlobals.__huddleCleanupStarted = true;

  setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms) {
      for (const [peerId, peer] of room.peers) {
        if (peer.disconnectDeadlineAt && now >= peer.disconnectDeadlineAt) {
          peer.disconnectDeadlineAt = null;
          peer.sessionExpiresAt = now + PEER_SESSION_TTL_MS;
          for (const [remainingPeerId] of room.peers) {
            if (remainingPeerId !== peerId) {
              sendToPeer(code, remainingPeerId, "peer-left", { peerId });
            }
          }
        }

        if (peer.sessionExpiresAt && now >= peer.sessionExpiresAt) {
          room.peers.delete(peerId);
          room.pendingSignals.delete(peerId);

          for (const [remainingPeerId] of room.peers) {
            sendToPeer(code, remainingPeerId, "peer-left", { peerId });
          }
        }
      }

      const isExpired = now - room.lastActivityAt > ROOM_TTL_MS;
      const isEmpty = room.peers.size === 0;
      if (isExpired || isEmpty) {
        closeAllSseControllers(room);
        rooms.delete(code);
      }
    }
  }, ROOM_CLEANUP_INTERVAL_MS);
}

/** Remove expired peer reservations before checking room capacity */
function pruneExpiredPeers(room: HuddleRoom): void {
  const now = Date.now();

  for (const [peerId, peer] of room.peers) {
    if (peer.sessionExpiresAt && now >= peer.sessionExpiresAt) {
      room.peers.delete(peerId);
      room.pendingSignals.delete(peerId);
    }
  }
}

/** A peer counts toward room capacity unless they have fully left into reservation mode. */
function isActivePeer(peer: PeerInfo): boolean {
  return peer.sessionExpiresAt === null;
}

/** Remove inactive reserved peers to free slots for new joins. */
function evictInactiveReservedPeers(room: HuddleRoom): void {
  for (const [peerId, peer] of room.peers) {
    if (!isActivePeer(peer)) {
      room.peers.delete(peerId);
      room.pendingSignals.delete(peerId);
    }
  }
}

/** Count only peers that currently occupy a room slot. */
function getActivePeerCount(room: HuddleRoom): number {
  let count = 0;

  for (const peer of room.peers.values()) {
    if (isActivePeer(peer)) {
      count++;
    }
  }

  return count;
}

/** Close all SSE controllers for a room (graceful shutdown) */
function closeAllSseControllers(room: HuddleRoom): void {
  for (const peer of room.peers.values()) {
    if (peer.sseController) {
      try {
        peer.sseController.close();
      } catch {
        // Controller may already be closed
      }
      peer.sseController = null;
    }
  }
}

/** Create a new huddle room and return its code */
export function createRoom(): HuddleCode {
  ensureCleanupStarted();

  let code = generateHuddleCode();
  while (rooms.has(code)) {
    code = generateHuddleCode();
  }

  const now = Date.now();
  const room: HuddleRoom = {
    code,
    createdAt: now,
    lastActivityAt: now,
    peers: new Map(),
    pendingSignals: new Map(),
  };

  rooms.set(code, room);
  return code;
}

/** Add a peer to a room. Returns the assigned PeerId and role. */
export function joinRoom(
  code: HuddleCode,
  peerId: PeerId,
): Result<{ peerId: PeerId; role: PeerRole }, AppError> {
  const room = rooms.get(code);
  if (!room) {
    return appErr("HUDDLE_NOT_FOUND", `Huddle "${code}" does not exist`);
  }

  pruneExpiredPeers(room);

  const existingPeer = room.peers.get(peerId);
  if (existingPeer) {
    existingPeer.disconnectDeadlineAt = null;
    existingPeer.sessionExpiresAt = null;
    room.lastActivityAt = Date.now();
    return ok({ peerId, role: existingPeer.role });
  }

  const activePeerCount = getActivePeerCount(room);

  if (
    activePeerCount < MAX_PEERS_PER_HUDDLE &&
    room.peers.size >= MAX_PEERS_PER_HUDDLE
  ) {
    evictInactiveReservedPeers(room);
  }

  if (activePeerCount >= MAX_PEERS_PER_HUDDLE) {
    return appErr("HUDDLE_FULL", `Huddle "${code}" is already full`);
  }

  const role: PeerRole = activePeerCount === 0 ? "caller" : "callee";
  const peerInfo: PeerInfo = {
    id: peerId,
    role,
    connectedAt: Date.now(),
    sseController: null,
    disconnectDeadlineAt: Date.now() + PEER_JOIN_TIMEOUT_MS,
    sessionExpiresAt: null,
  };

  room.peers.set(peerId, peerInfo);
  room.pendingSignals.set(peerId, []);
  room.lastActivityAt = Date.now();

  return ok({ peerId, role });
}

/** Remove a peer from a room */
export function leaveRoom(code: HuddleCode, peerId: PeerId): void {
  const room = rooms.get(code);
  if (!room) return;

  const peer = room.peers.get(peerId);
  if (!peer) return;

  if (peer?.sseController) {
    try {
      peer.sseController.close();
    } catch {
      // Already closed
    }
  }

  peer.sseController = null;
  peer.disconnectDeadlineAt = null;
  peer.sessionExpiresAt = Date.now() + PEER_SESSION_TTL_MS;
  room.lastActivityAt = Date.now();
}

/** Register an SSE stream controller for a peer */
export function registerSseController(
  code: HuddleCode,
  peerId: PeerId,
  controller: ReadableStreamDefaultController<Uint8Array>,
): Result<void, AppError> {
  const room = rooms.get(code);
  if (!room) {
    return appErr("HUDDLE_NOT_FOUND", `Huddle "${code}" does not exist`);
  }

  const peer = room.peers.get(peerId);
  if (!peer) {
    return appErr(
      "INVALID_PEER",
      `Peer "${peerId}" is not in huddle "${code}"`,
    );
  }

  peer.sseController = controller;
  peer.disconnectDeadlineAt = null;
  peer.sessionExpiresAt = null;
  room.lastActivityAt = Date.now();

  // Flush any pending signals that arrived before SSE connected
  const pending = room.pendingSignals.get(peerId);
  if (pending && pending.length > 0) {
    const encoder = new TextEncoder();
    for (const message of pending) {
      try {
        controller.enqueue(encoder.encode(message));
      } catch {
        break; // Controller closed
      }
    }
    pending.length = 0;
  }

  return ok(undefined);
}

/** Unregister an SSE controller (peer disconnected from SSE) */
export function unregisterSseController(
  code: HuddleCode,
  peerId: PeerId,
): void {
  const room = rooms.get(code);
  if (!room) return;

  const peer = room.peers.get(peerId);
  if (peer) {
    peer.sseController = null;
    peer.disconnectDeadlineAt = Date.now() + PEER_DISCONNECT_GRACE_MS;
    peer.sessionExpiresAt = null;
    room.lastActivityAt = Date.now();
  }
}

/**
 * Send an SSE-formatted message to a specific peer.
 * If the peer's SSE is not connected, the message is buffered.
 */
export function sendToPeer(
  code: HuddleCode,
  targetPeerId: PeerId,
  event: string,
  data: unknown,
): void {
  const room = rooms.get(code);
  if (!room) return;

  const peer = room.peers.get(targetPeerId);
  if (!peer) return;

  const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  room.lastActivityAt = Date.now();

  if (peer.sseController) {
    try {
      const encoder = new TextEncoder();
      peer.sseController.enqueue(encoder.encode(message));
    } catch {
      // Controller closed — buffer instead
      const pending = room.pendingSignals.get(targetPeerId);
      if (pending) {
        if (pending.length >= MAX_PENDING_SIGNALS) {
          pending.shift();
        }
        pending.push(message);
      }
    }
  } else {
    const pending = room.pendingSignals.get(targetPeerId);
    if (pending) {
      // Bound the buffer to prevent unbounded growth
      if (pending.length >= MAX_PENDING_SIGNALS) {
        pending.shift();
      }
      pending.push(message);
    }
  }
}

/** Send an SSE event to all peers in a room except the sender */
export function broadcastToPeers(
  code: HuddleCode,
  senderPeerId: PeerId,
  event: string,
  data: unknown,
): void {
  const room = rooms.get(code);
  if (!room) return;

  for (const [peerId] of room.peers) {
    if (peerId !== senderPeerId) {
      sendToPeer(code, peerId, event, data);
    }
  }
}

/** Get info for a specific peer in a huddle */
export function getPeerInfo(code: HuddleCode, peerId: PeerId): PeerInfo | null {
  const room = rooms.get(code);
  if (!room) return null;
  return room.peers.get(peerId) ?? null;
}

/** Get the other peer in a huddle (for 1:1 signaling) */
export function getOtherPeer(
  code: HuddleCode,
  currentPeerId: PeerId,
): PeerInfo | null {
  const room = rooms.get(code);
  if (!room) return null;

  for (const [peerId, peer] of room.peers) {
    if (peerId !== currentPeerId && !peer.sessionExpiresAt) return peer;
  }
  return null;
}

/** Get public room info (safe to expose via API) */
export function getRoomInfo(code: HuddleCode): Result<HuddleInfo, AppError> {
  const room = rooms.get(code);
  if (!room) {
    return appErr("HUDDLE_NOT_FOUND", `Huddle "${code}" does not exist`);
  }

  pruneExpiredPeers(room);

  const activePeerCount = getActivePeerCount(room);

  return ok({
    code: room.code,
    peerCount: activePeerCount,
    createdAt: room.createdAt,
    isFull: activePeerCount >= MAX_PEERS_PER_HUDDLE,
  });
}

/** Check if a room exists */
export function roomExists(code: HuddleCode): boolean {
  return rooms.has(code);
}
