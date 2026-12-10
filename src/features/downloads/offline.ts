import { useSyncExternalStore } from "react";
import { quranService, type SurahMeta } from "../quran/quranService";
import { idb } from "../../shared/lib/idb";
import { settings } from "../settings/settings";
import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { audioBytes, audioUrlsOf, itemId, textPathsFor } from "./lib/downloadMath";
import { ESTIMATE, canStart, cacheCap, planEvictions, type Space } from "./lib/storagePolicy";
import type { DownloadResult } from "./lib/downloadAll";

// Offline downloads. Text goes to IndexedDB, audio files go to the Cache API ("quran-audio"),
// which the service worker serves back when the network is gone.
export const AUDIO_CACHE = "quran-audio";
export type Kind = "text" | "audio" | "full";
/** One recording per whole surah (what the Audio tab plays). */
export const fullUrl = (n: number, ed: string) => `https://cdn.islamic.network/quran/audio-surah/128/${ed}/${n}.mp3`;
const fullFile = (n: number, ed: string) => `noor-audio/${ed}/${n}.mp3`;
export interface Item { id: string; surah: number; kind: Kind; edition: string; editionName: string; name: string; englishName: string; bytes: number; count: number; at: number }
export interface Job { done: number; total: number; error?: boolean; noSpace?: boolean }

// A download belongs to one translation (text) or one reciter (audio), so changing either never deletes what was downloaded.
/** Android app: the downloaded file on the phone, as an address the player can open (null on the web or when not downloaded). */
async function localFull(n: number, ed: string): Promise<string | null> {
  if (!Capacitor.isNativePlatform() || !items.some((i) => i.id === idOf(n, "full", ed))) return null;
  try { const { uri } = await Filesystem.getUri({ path: fullFile(n, ed), directory: Directory.Data }); return Capacitor.convertFileSrc(uri); } catch { return null; }
}
const textPaths = textPathsFor;
const audioPath = (n: number, ed: string) => `/surah/${n}/${ed}`;
const idOf = (n: number, k: Kind, ed: string) => itemId(n, k, ed);
/** The edition a new download would use right now. */
export const currentEdition = (k: Kind) => { const st = settings.get(); return k === "text" ? { id: st.translation?.id ?? "none", name: st.translation?.englishName ?? "" } : k === "full" ? { id: st.fullReciter.id, name: st.fullReciter.englishName } : { id: st.reciter.id, name: st.reciter.englishName }; };

let items: Item[] = [];
let jobs: Record<string, Job> = {};
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const setJob = (id: string, j: Job | null) => { const c = { ...jobs }; if (j) c[id] = j; else delete c[id]; jobs = c; emit(); };

export async function refresh() {
  // downloads made before editions existed used the defaults; keep them and give them the new id shape
  for (const old of (await idb.allItems<Item>()).filter((i) => !i.edition)) {
    const edition = old.kind === "text" ? "en.sahih" : "ar.alafasy";
    await idb.delItem(old.id); await idb.putItem({ ...old, edition, editionName: old.kind === "text" ? "Saheeh International" : "Alafasy", id: idOf(old.surah, old.kind, edition) });
  }
  items = (await idb.allItems<Item>()).sort((a, b) => a.surah - b.surah);
  emit();
}
if (typeof indexedDB !== "undefined") refresh().catch(() => {});

/** What the phone says about its space, or zeros when it will not say. */
async function spaceNow(): Promise<Space> {
  try { const e = await navigator.storage.estimate(); return { quota: e.quota ?? 0, usage: e.usage ?? 0 }; } catch { return { quota: 0, usage: 0 }; }
}

/** Keep the downloads under the app's share of the space: the oldest go first. */
async function prune(s: Space) {
  const cap = cacheCap(s);
  if (!cap) return;
  for (const id of planEvictions(items, 0, cap)) {
    const it = items.find((i) => i.id === id);
    if (it) await offline.remove(it);
  }
}

function duration(url: string): Promise<number> {
  return new Promise((res) => {
    const a = new Audio(); a.preload = "metadata";
    const done = (v: number) => { a.removeAttribute("src"); res(v); };
    const t = setTimeout(() => done(0), 6000);
    a.onloadedmetadata = () => { clearTimeout(t); done(isFinite(a.duration) ? a.duration : 0); };
    a.onerror = () => { clearTimeout(t); done(0); };
    a.src = url;
  });
}
// The audio host sends no CORS headers, so files are stored as opaque responses and their size
// cannot be read. Size is estimated from each file's length at the bitrate in its URL.

async function pool<T>(list: T[], size: number, f: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (i < list.length) await f(list[i++]); }));
}

export const offline = {
  localFull,
  /** Downloads one surah and says what happened, so a caller that promises the whole Quran is on the device can count the failures. */
  async download(meta: SurahMeta, kind: Kind): Promise<DownloadResult> {
    const ed = currentEdition(kind);
    const id = idOf(meta.number, kind, ed.id);
    if (jobs[id]) return "busy";
    // a download that cannot fit would fail halfway and leave the phone full: say so before it starts
    const room = canStart(ESTIMATE[kind], await spaceNow());
    if (!room.ok) { setJob(id, { done: 0, total: 1, error: true, noSpace: true }); return "noSpace"; }
    setJob(id, { done: 0, total: 1 });
    try {
      navigator.storage?.persist?.().catch(() => {});
      let bytes = 0, count = 0;
      if (kind === "text") {
        const [ar, en] = await Promise.all([quranService.getArabic(meta.number), ed.id === "none" ? Promise.resolve(null) : quranService.getTranslation(meta.number, ed.id)]);
        const [pa, pe] = textPaths(meta.number, ed.id);
        await idb.putApi(pa, ar); if (en) await idb.putApi(pe, en);
        bytes = new Blob([JSON.stringify(ar), en ? JSON.stringify(en) : ""]).size; count = ar.ayahs.length;
      } else if (kind === "full") {
        const url = fullUrl(meta.number, ed.id);
        if (Capacitor.isNativePlatform()) {
          // the phone downloads the file itself (no browser limits), straight into the app's private storage
          const lis = await Filesystem.addListener("progress", (p) => { if (p.url === url && p.contentLength > 0) setJob(id, { done: p.bytes, total: p.contentLength }); });
          try { await Filesystem.downloadFile({ url, path: fullFile(meta.number, ed.id), directory: Directory.Data, recursive: true, progress: true }); } finally { lis.remove(); }
          bytes = (await Filesystem.stat({ path: fullFile(meta.number, ed.id), directory: Directory.Data })).size;
          if (bytes < 10000) throw new Error("short file");
        } else {
          const cache = await caches.open(AUDIO_CACHE);
          const res = await fetch(url, { mode: "no-cors" });
          await cache.put(url, res);
          bytes = ((await duration(url)) * 128 * 1000) / 8;
        }
        count = meta.numberOfAyahs;
      } else {
        const aud = await quranService.getAudio(meta.number, ed.id);
        const urls = audioUrlsOf((aud?.ayahs ?? []) as { audio?: string | null }[]);
        setJob(id, { done: 0, total: urls.length });
        const cache = await caches.open(AUDIO_CACHE);
        let done = 0;
        // ayahs already cached: a download that stops halfway has to take them back out, or the audio stays in the cache with
        // nothing listing it, so "remove" can never free that space
        const put: string[] = [];
        try {
          await pool(urls, 4, async (u) => {
            const res = await fetch(u, { mode: "no-cors" });
            await cache.put(u, res);
            put.push(u);
            const d = (await duration(u)) || 7;
            bytes += audioBytes(d, u);
            setJob(id, { done: ++done, total: urls.length });
          });
        } catch (e) {
          for (const u of put) await cache.delete(u).catch(() => {});
          throw e;
        }
        await idb.putApi(audioPath(meta.number, ed.id), aud); count = urls.length;
      }
      await idb.putItem({ id, surah: meta.number, kind, edition: ed.id, editionName: ed.name, name: meta.name, englishName: meta.englishName, bytes: Math.round(bytes), count, at: Date.now() } satisfies Item);
      setJob(id, null); await refresh(); await prune(await spaceNow());
      return "ok";
    } catch {
      // a half-written file must not stay on the phone: nothing would list it, so "remove" could never delete it and the
      // space it takes would be invisible until storage fills up
      if (kind === "full") {
        if (Capacitor.isNativePlatform()) await Filesystem.deleteFile({ path: fullFile(meta.number, ed.id), directory: Directory.Data }).catch(() => {});
        else { const c = await caches.open(AUDIO_CACHE).catch(() => null); await c?.delete(fullUrl(meta.number, ed.id)).catch(() => {}); }
      }
      setJob(id, { done: 0, total: 1, error: true });
      return "failed";
    }
  },
  async remove(item: Item) {
    if (item.kind === "text") for (const p of textPaths(item.surah, item.edition)) { if (p.endsWith("quran-uthmani") && items.some((i) => i.id !== item.id && i.kind === "text" && i.surah === item.surah)) continue; await idb.delApi(p); }
    else if (item.kind === "full") {
      if (Capacitor.isNativePlatform()) {
        // keep the row when the file is still there, so the user can try again instead of losing sight of it
        try { await Filesystem.deleteFile({ path: fullFile(item.surah, item.edition), directory: Directory.Data }); }
        catch { const still = await Filesystem.stat({ path: fullFile(item.surah, item.edition), directory: Directory.Data }).then(() => true).catch(() => false); if (still) { setJob(item.id, { done: 0, total: 1, error: true }); return; } }
      }
      else await (await caches.open(AUDIO_CACHE)).delete(fullUrl(item.surah, item.edition));
    } else {
      const aud = await idb.getApi<{ ayahs: { audio?: string }[] }>(audioPath(item.surah, item.edition));
      const cache = await caches.open(AUDIO_CACHE);
      for (const a of aud?.ayahs ?? []) if (a.audio) await cache.delete(a.audio);
      await idb.delApi(audioPath(item.surah, item.edition));
    }
    await idb.delItem(item.id); await refresh();
  },
  clearError: (id: string) => setJob(id, null),
  async quota(): Promise<number> {
    try { return (await navigator.storage.estimate()).quota ?? 0; } catch { return 0; }
  },
};

const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useDownloads = () => ({ items: useSyncExternalStore(sub, () => items), jobs: useSyncExternalStore(sub, () => jobs) });
export const idOfItem = idOf;
