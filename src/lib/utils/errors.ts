/**
 * Error normalization and classification utilities.
 * Converts unknown caught values into structured AppError objects
 * and provides helpers for retry logic.
 */

import type { AppError, ErrorCode } from "@/types";

/** Normalize any caught value into a structured AppError */
export function toAppError(
  error: unknown,
  context?: Record<string, unknown>,
): AppError {
  if (isAppError(error)) {
    return context
      ? { ...error, context: { ...error.context, ...context } }
      : error;
  }

  if (error instanceof DOMException) {
    return {
      code: domExceptionToErrorCode(error),
      message: error.message,
      context: { name: error.name, ...context },
    };
  }

  if (error instanceof Error) {
    return {
      code: "UNKNOWN_ERROR",
      message: error.message,
      context: { name: error.name, stack: error.stack, ...context },
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    message: String(error),
    context,
  };
}

/** Type guard for AppError */
export function isAppError(value: unknown): value is AppError {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.code === "string" && typeof record.message === "string";
}

/** Check if an error is likely transient and worth retrying */
export function isRetriableError(error: AppError): boolean {
  const retriableCodes: ReadonlySet<ErrorCode> = new Set([
    "SSE_CONNECTION_FAILED",
    "SIGNALING_ERROR",
    "PEER_CONNECTION_FAILED",
  ]);
  return retriableCodes.has(error.code);
}

/** Map DOMException names to app error codes (common in WebRTC/media APIs) */
function domExceptionToErrorCode(error: DOMException): ErrorCode {
  switch (error.name) {
    case "NotAllowedError":
      return "MEDIA_ACCESS_DENIED";
    case "NotFoundError":
    case "NotReadableError":
    case "OverconstrainedError":
      return "MEDIA_NOT_AVAILABLE";
    default:
      return "UNKNOWN_ERROR";
  }
}
