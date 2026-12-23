/**
 * A value as text for an error message. Never throws: `String()` does for
 * an object with no prototype, and values checked at run time can be
 * anything.
 */
export function describe(value: unknown): string {
  if (Array.isArray(value)) return "an array";
  if (typeof value === "object" && value !== null) return "an object";
  if (typeof value === "function") return "a function";
  return String(value);
}
