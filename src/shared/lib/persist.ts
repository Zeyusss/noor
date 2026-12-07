import { useSyncExternalStore } from "react";

// Why the app is not keeping the user's settings, shown in one banner in Settings. Everything is kept in memory, so the app
// keeps working, but a restart loses the change and the user would never know why: settings that quietly go back to their old
// value look like a broken app.
//   "write"   the phone refused to save a change
//   "corrupt" something saved earlier could not be read, so the app started from its default
export type StorageReason = "write" | "corrupt";
let reason: StorageReason | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const storageHealth = {
  failed: () => reason !== null,
  reason: () => reason,
  /** Called from the catch around a localStorage read or write. A refused write is the more useful thing to report, so it wins. */
  note: (r: StorageReason = "write") => {
    const next: StorageReason | null = reason === null ? r : reason === "corrupt" && r === "write" ? "write" : reason;
    if (next !== reason) { reason = next; emit(); }
  },
  use: () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => reason),
};
