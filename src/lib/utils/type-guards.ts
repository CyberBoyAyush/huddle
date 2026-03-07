/**
 * Runtime type guards for validating data at network/storage boundaries.
 * Used to narrow `unknown` payloads from SSE events and POST requests
 * into strongly-typed signal messages.
 */

import type { ClientSignal, ClientSignalType } from "@/types";

const VALID_SIGNAL_TYPES: ReadonlySet<ClientSignalType> = new Set([
  "offer",
  "answer",
  "ice-candidate",
  "leave",
  "media-state",
]);

/** Check if a value is a non-null object (narrowing helper) */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Validate that a parsed payload is a valid ClientSignal */
export function isClientSignal(value: unknown): value is ClientSignal {
  if (!isRecord(value)) return false;
  if (typeof value.type !== "string") return false;
  if (!VALID_SIGNAL_TYPES.has(value.type as ClientSignalType)) return false;
  if (typeof value.peerId !== "string") return false;

  switch (value.type) {
    case "offer":
    case "answer":
      return isRecord(value.sdp) && typeof value.sdp.type === "string";
    case "ice-candidate":
      return isRecord(value.candidate);
    case "leave":
      return true;
    case "media-state":
      return (
        typeof value.audio === "boolean" && typeof value.video === "boolean"
      );
    default:
      return false;
  }
}

/** Validate that a value looks like an RTCIceCandidateInit */
export function isIceCandidateInit(
  value: unknown,
): value is RTCIceCandidateInit {
  if (!isRecord(value)) return false;
  return (
    typeof value.candidate === "string" ||
    typeof value.sdpMLineIndex === "number" ||
    typeof value.sdpMid === "string"
  );
}
