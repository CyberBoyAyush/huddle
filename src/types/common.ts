/**
 * Core application types shared across the entire codebase.
 * Defines the Result pattern for typed error handling, branded ID types,
 * and the AppError structure used for consistent error representation.
 */

/** Branded type utility — prevents accidental mixing of plain strings */
type Brand<T, B extends string> = T & { readonly __brand: B };

/** Unique identifier for a huddle room, generated as dictionary words (e.g., "blue-tiger-sunset") */
export type HuddleCode = Brand<string, "HuddleCode">;

/** Unique identifier for a peer in a huddle session */
export type PeerId = Brand<string, "PeerId">;

/** Role of a peer within a huddle — the creator is always the caller */
export type PeerRole = "caller" | "callee";

/**
 * Discriminated union for typed error handling without exceptions.
 * Prefer this over throwing for all expected/recoverable failures.
 */
export type Result<T, E = AppError> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

/** Structured error type with machine-readable code and human-readable message */
export interface AppError {
  readonly code: ErrorCode;
  readonly message: string;
  readonly context?: Record<string, unknown>;
}

/** Exhaustive set of error codes used throughout the application */
export type ErrorCode =
  | "HUDDLE_NOT_FOUND"
  | "HUDDLE_FULL"
  | "HUDDLE_EXPIRED"
  | "INVALID_SIGNAL"
  | "INVALID_PEER"
  | "MEDIA_ACCESS_DENIED"
  | "MEDIA_NOT_AVAILABLE"
  | "PEER_CONNECTION_FAILED"
  | "SIGNALING_ERROR"
  | "SSE_CONNECTION_FAILED"
  | "PARSE_ERROR"
  | "UNKNOWN_ERROR";
