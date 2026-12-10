import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { arNum } from "../../shared/lib/bidi";
import { quranService, type Ayah, type SurahContent } from "./quranService";
import { settings, useSettings } from "../settings/settings";
import { Capacitor } from "@capacitor/core";
import { offline, fullUrl } from "../downloads/offline";
import { surahArtwork } from "../../shared/lib/artwork";
import { storageHealth } from "../../shared/lib/persist";
import { restoreNumber } from "../../shared/lib/restore";

interface PlayerState {
  surah: SurahContent | null; index: number; playing: boolean; loading: boolean; error: boolean;
  time: number; duration: number; repeat: boolean; shuffle: boolean;
  /** true while the Audio tab plays one whole-surah recording (no verse-by-verse stepping) */
  full: boolean;
}
export type Sleep = { kind: "min"; at: number } | { kind: "end" } | null;
export const RATES = [0.75, 1, 1.25, 1.5] as const;
interface Api extends PlayerState {
  ayah: Ayah | null;
  prepare: (n: number) => Promise<void>;
  playSurah: (n: number, index?: number) => Promise<void>;
  playFull: (n: number) => Promise<void>;
  playAyah: (index: number) => void;
  toggle: () => void; next: () => void; prev: () => void; seek: (t: number) => void;
  toggleRepeat: () => void; toggleShuffle: () => void;
  rate: number; setRate: (r: number) => void;
  sleep: Sleep; setSleep: (s: Sleep) => void;
  // memorizing: repeat each ayah of a range N times, and the range M times (0 = until stopped)
  loop: LoopState | null;
  startLoop: (surah: number, from: number, to: number, each: number, rounds: number) => Promise<void>;
  stopLoop: () => void;
}
export interface LoopState { surah: number; from: number; to: number; each: number; rounds: number; eachDone: number; roundDone: number }
const Ctx = createContext<Api>(null!);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const el = useRef<HTMLAudioElement>(null!);
  if (!el.current && typeof Audio !== "undefined") el.current = new Audio();
  const warm = useRef<HTMLAudioElement>(null!); // loads the next ayah early so the gap between ayahs stays short
  if (!warm.current && typeof Audio !== "undefined") { warm.current = new Audio(); warm.current.preload = "auto"; }
  const retries = useRef(0);
  const [rate, setRateState] = useState<number>(() => {
    try {
      const { value, damaged } = restoreNumber(localStorage.getItem("qk.rate"), RATES, 1);
      if (damaged) storageHealth.note("corrupt");
      return value;
    } catch { storageHealth.note("corrupt"); return 1; }
  });
  const rateRef = useRef(rate); rateRef.current = rate;
  const [sleep, setSleep] = useState<Sleep>(null);
  const sleepRef = useRef<Sleep>(null); sleepRef.current = sleep;
  const setRate = useCallback((r: number) => { setRateState(r); try { localStorage.setItem("qk.rate", String(r)); } catch { storageHealth.note("write"); } }, []);
  const [loop, setLoop] = useState<LoopState | null>(null);
  const loopRef = useRef<LoopState | null>(null); loopRef.current = loop;
  const { reciter, fullReciter } = useSettings();
  const [s, setS] = useState<PlayerState>({ surah: null, index: 0, playing: false, loading: false, error: false, time: 0, duration: 0, repeat: false, shuffle: false, full: false });
  const ref = useRef(s); ref.current = s;
  const patch = (p: Partial<PlayerState>) => setS((x) => ({ ...x, ...p }));

  const load = useCallback(async (n: number) => {
    const ed = settings.get().reciter.id;
    if (ref.current.surah?.number === n && !ref.current.full && ref.current.surah.edition.identifier === ed) return ref.current.surah;
    patch({ loading: true, error: false });
    try { const data = await quranService.getAudio(n, ed); return data; }
    catch { patch({ loading: false, error: true }); return null; }
  }, []);

  const start = useCallback((surah: SurahContent, index: number, autoplay: boolean) => {
    const a = surah.ayahs[index]; if (!a?.audio) return;
    el.current.src = a.audio; retries.current = 0; el.current.playbackRate = rateRef.current;
    const nxt = surah.ayahs[index + 1]?.audio; if (nxt) warm.current.src = nxt;
    patch({ surah, index, time: 0, duration: 0, loading: false, error: false, full: false });
    if (autoplay) el.current.play().catch(() => patch({ playing: false, error: true }));
    else { el.current.pause(); patch({ playing: false }); }
  }, []);

  // Audio tab: one file for the whole surah, so there is no gap between ayahs. The downloaded copy is used when there is one.
  const fullSrc = useRef<{ remote: string; local?: string; tried: boolean }>({ remote: "", tried: false });
  const seekTo = useRef(0);
  const startFull = useCallback(async (surah: SurahContent, autoplay: boolean, at = 0) => {
    const ed = surah.edition.identifier;
    const remote = fullUrl(surah.number, ed);
    const local = await offline.localFull(surah.number, ed).catch(() => null);
    fullSrc.current = { remote, local: local ?? undefined, tried: false };
    seekTo.current = at; retries.current = 0;
    el.current.src = local ?? remote; el.current.playbackRate = rateRef.current;
    patch({ surah, index: 0, full: true, time: at, duration: 0, loading: true, error: false });
    if (autoplay) el.current.play().catch(() => patch({ playing: false, error: true, loading: false }));
    else { el.current.pause(); patch({ playing: false }); }
  }, []);
  const fullMeta = useCallback(async (n: number): Promise<SurahContent> => {
    const ed = settings.get().fullReciter;
    const meta = await quranService.getArabic(n);
    return { ...meta, edition: { identifier: ed.id, name: ed.name, englishName: ed.englishName } };
  }, []);
  const playFull = useCallback(async (n: number) => {
    if (loopRef.current) setLoopBoth(null);
    patch({ loading: true, error: false });
    try { await startFull(await fullMeta(n), true); } catch { patch({ loading: false, error: true }); }
  }, [startFull, fullMeta]);

  const prepare = useCallback(async (n: number) => {
    if (ref.current.playing) return;
    const d = await load(n); if (d && d !== ref.current.surah && !ref.current.playing) start(d, 0, false);
  }, [load, start]);
  const playSurah = useCallback(async (n: number, index = 0) => { const l = loopRef.current; if (l && l.surah !== n) setLoopBoth(null); const d = await load(n); if (d) start(d, index, true); }, [load, start]);
  const playAyah = useCallback((i: number) => { const c = ref.current.surah; if (!c) return; if (ref.current.full) void playSurah(c.number, i); else start(c, i, true); }, [start, playSurah]);

  const setLoopBoth = (l: LoopState | null) => { loopRef.current = l; setLoop(l); };
  // called when an ayah finishes by itself; inside a memorizing loop it repeats before moving on
  const advance = useCallback(() => {
    const l = loopRef.current; const { surah, index } = ref.current;
    if (!l || !surah || surah.number !== l.surah) return false;
    if (l.eachDone < l.each) { setLoopBoth({ ...l, eachDone: l.eachDone + 1 }); el.current.currentTime = 0; el.current.play().catch(() => patch({ playing: false, error: true })); return true; }
    if (index < l.to) { setLoopBoth({ ...l, eachDone: 1 }); start(surah, index + 1, true); return true; }
    if (l.rounds === 0 || l.roundDone < l.rounds) { setLoopBoth({ ...l, eachDone: 1, roundDone: l.roundDone + 1 }); start(surah, l.from, true); return true; }
    setLoopBoth(null); patch({ playing: false }); return true; // all rounds done
  }, [start]);

  const next = useCallback(() => {
    const { surah, index } = ref.current; if (!surah) return;
    if (ref.current.full) {
      // shuffle moves between surahs only, never between ayahs
      if (ref.current.shuffle) { let r = surah.number; while (r === surah.number) r = 1 + Math.floor(Math.random() * 114); playFull(r); }
      else if (surah.number < 114) playFull(surah.number + 1);
      return;
    }
    const l = loopRef.current;
    if (l && surah.number === l.surah) { setLoopBoth({ ...l, eachDone: 1 }); start(surah, index < l.to ? index + 1 : l.from, true); return; }
    if (sleepRef.current?.kind === "end" && index >= surah.ayahs.length - 1) { setSleep(null); el.current.pause(); return; }
    if (index < surah.ayahs.length - 1) start(surah, index + 1, true);
    else if (ref.current.repeat) start(surah, 0, true);
    else { patch({ playing: false }); }
  }, [start, playSurah, playFull]);
  const prev = useCallback(() => {
    const { surah, index } = ref.current; if (!surah) return;
    if (ref.current.full) { if (el.current.currentTime > 3 || surah.number <= 1) el.current.currentTime = 0; else playFull(surah.number - 1); return; }
    const l = loopRef.current; const lo = l && l.surah === surah.number ? l.from : 0;
    if (el.current.currentTime > 3 || index <= lo) el.current.currentTime = 0; else start(surah, index - 1, true);
  }, [start, playFull]);
  const toggle = useCallback(() => {
    const { surah } = ref.current; if (!surah) return;
    if (el.current.paused) el.current.play().catch(() => patch({ playing: false, error: true })); else el.current.pause();
  }, []);

  useEffect(() => {
    const a = el.current; if (!a) return;
    const on = (ev: string, f: () => void) => { a.addEventListener(ev, f); return () => a.removeEventListener(ev, f); };
    const offs = [
      on("play", () => patch({ playing: true })),
      on("pause", () => patch({ playing: false })),
      on("waiting", () => patch({ loading: true })),
      on("playing", () => patch({ loading: false, playing: true })),
      on("timeupdate", () => patch({ time: a.currentTime })),
      on("loadedmetadata", () => { patch({ duration: a.duration }); if (seekTo.current > 0 && isFinite(a.duration)) { a.currentTime = Math.min(seekTo.current, a.duration); seekTo.current = 0; } }),
      on("error", () => {
        // the downloaded copy would not open: fall back to streaming the same file
        const f = fullSrc.current;
        if (ref.current.full && f.local && !f.tried) { f.tried = true; const at = a.currentTime; seekTo.current = at; a.src = f.remote; a.play().catch(() => patch({ playing: false, error: true })); return; }
        // one dropped connection should not end a recitation: try the same ayah again a couple of times
        if (retries.current < 2 && ref.current.surah) {
          retries.current++; const at = a.currentTime;
          setTimeout(() => { a.load(); a.currentTime = at; a.play().catch(() => patch({ playing: false, error: true })); }, 800 * retries.current);
          patch({ loading: true });
        } else patch({ error: true, playing: false, loading: false });
      }),
      on("ended", () => {
        if (ref.current.full) {
          const n = ref.current.surah?.number ?? 1;
          if (sleepRef.current?.kind === "end") { setSleep(null); a.pause(); patch({ playing: false }); }
          else if (ref.current.repeat) { a.currentTime = 0; a.play().catch(() => {}); }
          else if (ref.current.shuffle) next();
          else { patch({ playing: false }); void n; }
          return;
        }
        if (!advance()) next();
      }),
    ];
    return () => offs.forEach((f) => f());
  }, [next, advance, playFull]);

  // a different reciter takes over from the same surah and ayah, and keeps playing if it was playing
  const lastReciter = useRef(reciter.id);
  useEffect(() => {
    if (lastReciter.current === reciter.id) return;
    lastReciter.current = reciter.id;
    const { surah, index, playing } = ref.current; if (!surah || ref.current.full) return;
    const wasPlaying = playing;
    quranService.getAudio(surah.number, reciter.id).then((d) => start(d, index, wasPlaying)).catch(() => patch({ error: true, playing: false }));
  }, [reciter.id, start]);

  // the Audio tab's reciter changed: same surah, same position, new voice
  const lastFull = useRef(fullReciter.id);
  useEffect(() => {
    if (lastFull.current === fullReciter.id) return;
    lastFull.current = fullReciter.id;
    const { surah, playing, full } = ref.current; if (!surah || !full) return;
    const at = el.current.currentTime;
    fullMeta(surah.number).then((d) => startFull(d, playing, at)).catch(() => patch({ error: true, playing: false }));
  }, [fullReciter.id, fullMeta, startFull]);

  useEffect(() => { if (el.current) { el.current.defaultPlaybackRate = rate; el.current.playbackRate = rate; } }, [rate]);
  // sleep timer: pause after N minutes, or when the surah ends
  useEffect(() => {
    if (sleep?.kind !== "min") return;
    const id = setTimeout(() => { el.current.pause(); setSleep(null); }, Math.max(0, sleep.at - Date.now()));
    return () => clearTimeout(id);
  }, [sleep]);

  // lock-screen controls where the browser supports them
  useEffect(() => {
    if (Capacitor.isNativePlatform() || !("mediaSession" in navigator) || !s.surah) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: s.full ? s.surah.name : `${s.surah.name} · ${s.index + 1}`, artist: s.surah.edition.englishName });
    navigator.mediaSession.setActionHandler("nexttrack", next);
    navigator.mediaSession.setActionHandler("previoustrack", prev);
  }, [s.surah, s.index, next, prev]);

  // Android: media notification + lock screen controls, and a foreground service that keeps playback alive with the screen off
  const sessionRef = useRef<{ M: import("@capgo/capacitor-media-session").MediaSessionPlugin } | null>(null);
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let dead = false;
    import("@capgo/capacitor-media-session").then((m) => {
      if (dead) return;
      const M = m.MediaSession; sessionRef.current = { M };
      const a = el.current;
      M.setActionHandler({ action: "play" }, () => { a.play().catch(() => {}); }).catch(() => {});
      M.setActionHandler({ action: "pause" }, () => { a.pause(); }).catch(() => {});
      M.setActionHandler({ action: "nexttrack" }, () => nextRef.current()).catch(() => {});
      M.setActionHandler({ action: "previoustrack" }, () => prevRef.current()).catch(() => {});
      M.setActionHandler({ action: "seekto" }, (d) => { if (d.seekTime != null) a.currentTime = d.seekTime; }).catch(() => {});
    }).catch(() => {});
    return () => { dead = true; };
  }, []);
  useEffect(() => {
    const M = sessionRef.current?.M; if (!M || !s.surah) return;
    const meta = { title: s.full ? s.surah.name : `${s.surah.name} · آية ${arNum(s.index + 1)}`, artist: s.surah.edition.name || s.surah.edition.englishName, album: "نور" };
    M.setMetadata(meta).catch(() => {});
    // the cover is drawn on the phone (surah name on the Noor star); it is added a moment later so the controls never wait for it
    let dead = false;
    surahArtwork(s.surah.name).then((src) => { if (!dead && src) M.setMetadata({ ...meta, artwork: [{ src, sizes: "512x512", type: "image/png" }] }).catch(() => {}); });
    return () => { dead = true; };
  }, [s.surah, s.index, s.full]);
  useEffect(() => {
    const M = sessionRef.current?.M; if (!M || !s.surah) return;
    M.setPlaybackState({ playbackState: s.playing ? "playing" : "paused" }).catch(() => {});
  }, [s.playing, s.surah, s.index]);
  useEffect(() => {
    const M = sessionRef.current?.M; if (!M || !s.surah || !isFinite(s.duration) || s.duration <= 0) return;
    M.setPositionState({ duration: s.duration, position: Math.min(el.current.currentTime, s.duration), playbackRate: rateRef.current }).catch(() => {});
  }, [s.duration, s.playing, s.index, s.surah]);

  const nextRef = useRef(next); nextRef.current = next;
  const prevRef = useRef(prev); prevRef.current = prev;
  const startLoop = useCallback(async (n: number, from: number, to: number, each: number, rounds: number) => {
    const d = await load(n); if (!d) return;
    setLoopBoth({ surah: n, from, to, each, rounds, eachDone: 1, roundDone: 1 });
    start(d, from, true);
  }, [load, start]);
  const stopLoop = useCallback(() => { setLoopBoth(null); el.current.pause(); }, []);

  const api = useMemo<Api>(() => ({
    ...s, loop, startLoop, stopLoop, ayah: s.surah?.ayahs[s.index] ?? null,
    prepare, playSurah, playFull, playAyah, toggle, next, prev,
    seek: (t) => { el.current.currentTime = t; },
    toggleRepeat: () => patch({ repeat: !ref.current.repeat }),
    toggleShuffle: () => patch({ shuffle: !ref.current.shuffle }),
    rate, setRate, sleep, setSleep,
  }), [s, rate, setRate, sleep, loop, startLoop, stopLoop, prepare, playSurah, playFull, playAyah, toggle, next, prev]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
export const usePlayer = () => useContext(Ctx);
export const fmt = (t: number, arabicDigits = false) => {
  const s = !isFinite(t) ? "0:00" : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  return arabicDigits ? s.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : s;
};
