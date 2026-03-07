/**
 * Generates memorable, human-readable huddle room codes.
 * Uses dictionary word combinations (adjective-color-animal) instead of UUIDs
 * for easy sharing in conversation. Example: "brave-coral-falcon"
 */

import {
  adjectives,
  animals,
  type Config,
  colors,
  uniqueNamesGenerator,
} from "unique-names-generator";

import type { HuddleCode } from "@/types";

const CODE_CONFIG: Config = {
  dictionaries: [adjectives, colors, animals],
  separator: "-",
  length: 3,
  style: "lowerCase",
};

/** Generate a unique huddle code like "brave-coral-falcon" */
export function generateHuddleCode(): HuddleCode {
  return uniqueNamesGenerator(CODE_CONFIG) as HuddleCode;
}

/**
 * Validate that a string matches the expected huddle code format.
 * Codes must be lowercase words separated by hyphens (2-4 segments).
 */
export function isValidHuddleCode(value: string): value is HuddleCode {
  const pattern = /^[a-z]+-[a-z]+-[a-z]+$/;
  return pattern.test(value) && value.length >= 5 && value.length <= 80;
}
