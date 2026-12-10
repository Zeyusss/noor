// A value read back from the phone, and whether what was saved is something this app wrote. A damaged value is not a choice:
// the app opens on the default and Settings says so (see ./persist), instead of quietly pretending the user never chose.
export type Restored<T> = { value: T; damaged: boolean };

/** One of a known set of strings. Anything else in the slot, including an empty string, is damaged rather than a choice. */
export function restoreOneOf<T extends string>(raw: string | null, allowed: readonly T[], fallback: T): Restored<T> {
  if (raw === null) return { value: fallback, damaged: false };
  return (allowed as readonly string[]).includes(raw) ? { value: raw as T, damaged: false } : { value: fallback, damaged: true };
}

/** One of a known set of numbers, saved as text. A number outside the set is damaged: the app never wrote it. */
export function restoreNumber(raw: string | null, allowed: readonly number[], fallback: number): Restored<number> {
  if (raw === null) return { value: fallback, damaged: false };
  const n = Number(raw);
  return allowed.includes(n) ? { value: n, damaged: false } : { value: fallback, damaged: true };
}
