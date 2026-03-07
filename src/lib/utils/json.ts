/**
 * Safe JSON parsing with typed error handling.
 * Prevents uncaught exceptions from malformed payloads at network boundaries.
 */

import type { AppError, Result } from "@/types";
import { appErr, ok } from "./result";

/** Parse a JSON string safely, returning a Result instead of throwing */
export function safeJsonParse<T = unknown>(text: string): Result<T, AppError> {
  try {
    const parsed = JSON.parse(text) as T;
    return ok(parsed);
  } catch {
    return appErr("PARSE_ERROR", `Failed to parse JSON: ${text.slice(0, 100)}`);
  }
}

/** Serialize a value to JSON, returning a Result instead of throwing */
export function safeJsonStringify(value: unknown): Result<string, AppError> {
  try {
    return ok(JSON.stringify(value));
  } catch {
    return appErr("PARSE_ERROR", "Failed to serialize value to JSON");
  }
}
