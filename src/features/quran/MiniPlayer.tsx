import { useEffect, useState } from "react";
import { RATES, usePlayer } from "./player";
import { IconNext, IconPause, IconPlay, IconPrev } from "../../shared/components/Icons";
import { useI18n } from "../../shared/i18n/index";

export default function MiniPlayer() {
  const p = usePlayer(); const { t, lang } = useI18n();
  const [menu, setMenu] = useState(false);
  const [open, setOpen] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { if (p.sleep?.kind !== "min") return; const id = setInterval(() => tick((n) => n + 1), 20000); return () => clearInterval(id); }, [p.sleep]);
  if (!p.surah || !(p.playing || p.loading || p.error || p.time > 0 || p.index > 0)) return null;
  const reciter = lang === "ar" ? p.surah.edition.name : p.surah.edition.englishName;
  const ar = lang === "ar";
  const nf = (n: number) => (ar ? String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : String(n));
  const left = p.sleep?.kind === "min" ? Math.max(1, Math.ceil((p.sleep.at - Date.now()) / 60000)) : 0;
  const sleepLabel = p.sleep ? (p.sleep.kind === "end" ? (ar ? "للنهاية" : "To end") : `${nf(left)} ${ar ? "د" : "min"}`) : (ar ? "مؤقت" : "Timer");
  const rateLabel = `${nf(p.rate)}×`.replace(".", ar ? "٫" : ".");
  const nextRate = () => p.setRate(RATES[(RATES.indexOf(p.rate as (typeof RATES)[number]) + 1) % RATES.length]);
  const min = (n: number) => `${nf(n)} ${ar ? "د" : "min"}`;
  const opts: [string, number | "end" | 0][] = [[ar ? "إيقاف" : "Off", 0], [min(15), 15], [min(30), 30], [min(60), 60], [ar ? "آخر السورة" : "End of surah", "end"]];
  const choose = (v: number | "end" | 0) => { p.setSleep(v === 0 ? null : v === "end" ? { kind: "end" } : { kind: "min", at: Date.now() + v * 60000 }); setMenu(false); };
  const frac = p.duration ? p.time / p.duration : 0;
  const pct = p.full ? frac * 100 : ((p.index + frac) / p.surah.ayahs.length) * 100;
  const ayahNo = p.full ? null : Math.min(p.index + 1, p.surah.ayahs.length);
  const sub = [reciter, ayahNo ? (ar ? `آية ${nf(ayahNo)} من ${nf(p.surah.ayahs.length)}` : `Ayah ${ayahNo} of ${p.surah.ayahs.length}`) : null].filter(Boolean).join(" · ");
  const Moon = () => (<svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500z" /></svg>);
  const pill = "inline-flex min-h-11 min-w-16 items-center justify-center gap-1.5 rounded-full border px-3 text-sm font-bold";
  return (
    <div className="sticky bottom-0 z-20 mt-auto border-t border-gold/40 bg-card pb-[max(env(safe-area-inset-bottom),6px)] shadow-[0_-6px_18px_rgba(80,52,20,0.12)]" role="region" aria-label="player">
      <span className="sr-only" role="status" aria-live="polite">{p.error ? t("audioError") : `${p.playing ? (ar ? "قيد التشغيل" : "Playing") : (ar ? "متوقف مؤقتًا" : "Paused")}: ${p.surah.name}`}</span>
      <div className="h-1 bg-gold/20" aria-hidden><div className="h-full bg-gold-dark transition-[width]" style={{ width: `${pct}%` }} /></div>
      {open && (
        <div className="flex flex-wrap items-center justify-center gap-2 px-4 pt-2">
          <button onClick={nextRate} aria-label={ar ? "سرعة التشغيل" : "Playback speed"} dir="ltr" className={`${pill} border-gold/40 bg-beige text-brown`}>{rateLabel}</button>
          <button onClick={() => setMenu((v) => !v)} aria-expanded={menu} aria-label={ar ? "مؤقت النوم" : "Sleep timer"} className={`${pill} ${p.sleep ? "border-brown bg-brown text-white" : "border-gold/40 bg-beige text-brown"}`}><Moon />{sleepLabel}</button>
        </div>
      )}
      {open && menu && (
        <div className="flex flex-wrap justify-center gap-2 px-4 pt-2" role="group" aria-label={ar ? "مؤقت النوم" : "Sleep timer"}>
          {opts.map(([label, v]) => {
            const on = v === 0 ? !p.sleep : v === "end" ? p.sleep?.kind === "end" : false;
            return <button key={label} onClick={() => choose(v)} aria-pressed={on}
              className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${on ? "border-brown bg-brown text-white" : "border-gold/40 bg-card text-brown"}`}>{label}</button>;
          })}
        </div>
      )}
      <div className="flex items-center gap-1.5 px-3 py-1.5">
        <button onClick={p.toggle} aria-label={p.playing ? t("pause") : t("play")} className="grid size-11 shrink-0 place-items-center rounded-full bg-brown text-white active:scale-95">
          {p.playing ? <IconPause /> : <IconPlay />}
        </button>
        <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="min-w-0 flex-1 px-1 text-start">
          <span className="kufi block text-[15px] leading-5 text-ink">{p.surah.name}</span>
          <span className="block truncate text-[11px] leading-4 text-muted">{p.error ? t("audioError") : sub}</span>
        </button>
        <button onClick={p.prev} aria-label={t("prevAyah")} className="grid size-11 shrink-0 place-items-center rounded-full text-brown active:scale-95">{lang === "ar" ? <IconNext /> : <IconPrev />}</button>
        <button onClick={p.next} aria-label={t("nextAyah")} className="grid size-11 shrink-0 place-items-center rounded-full text-brown active:scale-95">{lang === "ar" ? <IconPrev /> : <IconNext />}</button>
      </div>
    </div>
  );
}
