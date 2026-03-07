/**
 * Result pattern constructors for typed error handling.
 * Provides a functional alternative to try/catch for expected failures.
 * All recoverable operations in this app return Result<T, E> instead of throwing.
 */

import type { AppError, ErrorCode, Result } from "@/types";

/** Wrap a successful value in a Result */
export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

/** Wrap an error in a Result */
export function err<E = AppError>(error: E): Result<never, E> {
  return { ok: false, error };
}

/** Create a typed AppError with optional context */
export function createAppError(
  code: ErrorCode,
  message: string,
  context?: Record<string, unknown>,
): AppError {
  return { code, message, context };
}

/** Shorthand: create an error Result from code + message */
export function appErr(
  code: ErrorCode,
  message: string,
  context?: Record<string, unknown>,
): Result<never, AppError> {
  return err(createAppError(code, message, context));
}
