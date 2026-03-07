/**
 * Tailwind class name merge utility.
 * Concatenates class strings and filters out falsy values
 * for clean conditional class application in components.
 */

/** Merge class names, filtering out falsy values */
export function cn(
  ...classes: Array<string | boolean | undefined | null>
): string {
  return classes.filter(Boolean).join(" ");
}
