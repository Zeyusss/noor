import { useSyncExternalStore } from "react";

// One flag for "the phone refused a write". Everything is kept in memory, so the app keeps working, but a restart loses the
// change and the user would never know why: settings that quietly go back to their old value look like a broken app.
let failed = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const storageHealth = {
  failed: () => failed,
  /** Called from the catch around a localStorage write. */
  note: () => { if (!failed) { failed = true; emit(); } },
  use: () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => failed),
};
