// Space rules for the offline downloads: how much the app may keep, when a download must not start, and what to remove
// first when the downloads outgrow their share. Pure, so it can be checked without a browser or a phone.
export const MB = 1024 * 1024;

/** Space kept free so the phone never fills up completely. */
export const RESERVE_BYTES = 150 * MB;

/** The app keeps its own downloads under this share of the space it is allowed to use. */
export const CACHE_SHARE = 0.6;

export interface Space { quota: number; usage: number }
export interface Stored { id: string; bytes: number; at: number }

/** A rough size to expect before a download starts, used only to decide whether there is room. */
export const ESTIMATE: Record<"text" | "full" | "audio", number> = { text: 3 * MB, full: 40 * MB, audio: 20 * MB };

/** How much the downloads may take in total. Zero when the browser will not say. */
export const cacheCap = (s: Space) =>
  s.quota > 0 ? Math.max(0, Math.floor(Math.min(s.quota * CACHE_SHARE, s.quota - RESERVE_BYTES))) : 0;

/** Free space on the phone, or 0 when it cannot be read. */
export const freeBytes = (s: Space) => Math.max(0, s.quota - s.usage);

/** A download may start when the phone has room for it plus the reserve. An unreadable quota lets it start. */
export function canStart(need: number, s: Space) {
  if (s.quota <= 0) return { ok: true, free: 0, cap: 0 };
  const free = freeBytes(s);
  return { ok: free - need >= RESERVE_BYTES, free, cap: cacheCap(s) };
}

/** Ids to remove, oldest first, so the downloads fit under `cap` once `need` more bytes arrive. */
export function planEvictions(items: readonly Stored[], need: number, cap: number): string[] {
  if (cap <= 0) return [];
  let total = items.reduce((a, i) => a + i.bytes, 0) + need;
  if (total <= cap) return [];
  const oldest = [...items].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
  const out: string[] = [];
  for (const i of oldest) {
    if (total <= cap) break;
    out.push(i.id);
    total -= i.bytes;
  }
  return out;
}
