/**
 * Barrel export for utility modules.
 * Usage: import { ok, err, toAppError, cn } from "@/lib/utils";
 */

export { cn } from "./cn";
export { isAppError, isRetriableError, toAppError } from "./errors";
export { formatConnectionState, formatDuration, truncateId } from "./format";
export { safeJsonParse, safeJsonStringify } from "./json";
export { appErr, createAppError, err, ok } from "./result";
export { isClientSignal, isIceCandidateInit, isRecord } from "./type-guards";
