import { useEffect, useState } from "react";
import { quranService, lastRead } from "../quran/quranService";
import { khatma, planToday, posOf, shouldTick } from "./lib/khatma";
import { khatmaReminderState, syncKhatmaReminder } from "./lib/khatmaReminder";

/** Runs in the background: ticks today's reading once the reader passes its end, and keeps the daily reminder scheduled. */
export default function KhatmaTracker() {
  const plan = khatma.use();
  const [meta, setMeta] = useState<{ counts: number[]; names: string[] } | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => { if (!plan || meta) return; quranService.listSurahs().then((s) => setMeta({ counts: s.map((x) => x.numberOfAyahs), names: s.map((x) => x.name) })).catch(() => {}); }, [!!plan, !!meta]);
  useEffect(() => { const f = () => setTick((t) => t + 1); window.addEventListener("qk-lastread", f); document.addEventListener("visibilitychange", f); return () => { window.removeEventListener("qk-lastread", f); document.removeEventListener("visibilitychange", f); }; }, []);
  useEffect(() => {
    const p = khatma.get(), lr = lastRead.get();
    if (!p || !meta || !lr) return;
    const di = planToday(p);
    if (p.done.includes(di)) return;
    const here = posOf(meta.counts, lr.surah, lr.ayah), base = p.base ? posOf(meta.counts, p.base.surah, p.base.ayah) : 0;
    if (shouldTick(meta.counts, p.days, di, here, base)) khatma.set({ ...p, done: [...p.done, di] });
  }, [meta, tick, plan]);
  useEffect(() => { syncKhatmaReminder(khatma.get(), meta?.names ?? null, meta?.counts ?? null).then((st) => khatmaReminderState.set(st)).catch(() => khatmaReminderState.set("failed")); }, [meta, plan?.remind?.on, plan?.remind?.t, plan?.days, plan?.start, plan?.done.length]);
  return null;
}
