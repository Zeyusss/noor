import { useEffect, useState } from "react";
import { RATES, usePlayer } from "./player";
import { IconNext, IconPause, IconPlay, IconPrev } from "../../shared/components/Icons";
import { useI18n } from "../../shared/i18n/index";

export default function MiniPlayer() {
  const p = usePlayer(); const { t, lang } = useI18n();
  const [menu, setMenu] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { if (p.sleep?.kind !== "min") return; const id = setInterval(() => tick((n) => n + 1), 20000); return () => clearInterval(id); }, [p.sleep]);
  if (!p.surah) return null;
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
    <div className="sticky bottom-0 z-20 mt-auto rounded-t-3xl border-t border-gold/40 bg-card px-5 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 shadow-[0_-10px_28px_rgba(80,52,20,0.14)]" role="region" aria-label="player">
      <div className="relative mb-3 h-1.5 rounded-full bg-gold/20" aria-hidden>
        <div className="h-full rounded-full bg-gradient-to-l from-gold to-gold-dark transition-[width]" style={{ width: `${pct}%` }} />
        <span className="absolute top-1/2 size-3.5 -translate-y-1/2 rounded-full border-2 border-card bg-gold-dark shadow" style={{ insetInlineStart: `calc(${pct}% - 7px)` }} />
      </div>
      {menu && (
        <div className="mb-3 flex flex-wrap justify-center gap-2" role="group" aria-label={ar ? "مؤقت النوم" : "Sleep timer"}>
          {opts.map(([label, v]) => {
            const on = v === 0 ? !p.sleep : v === "end" ? p.sleep?.kind === "end" : false;
            return <button key={label} onClick={() => choose(v)} aria-pressed={on}
              className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${on ? "border-brown bg-brown text-white" : "border-gold/40 bg-card text-brown"}`}>{label}</button>;
          })}
        </div>
      )}
      <div className="text-center">
        <p className="kufi text-lg text-ink">{p.surah.name}</p>
        <p className="mt-0.5 text-xs text-muted">{p.error ? t("audioError") : sub}</p>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
        <button onClick={nextRate} aria-label={ar ? "سرعة التشغيل" : "Playback speed"} dir="ltr" className={`${pill} border-gold/40 bg-beige text-brown`}>{rateLabel}</button>
        <div className="flex items-center gap-3">
          <button onClick={p.prev} aria-label={t("prevAyah")} className="grid size-12 place-items-center rounded-full bg-beige text-brown active:scale-95">{lang === "ar" ? <IconNext /> : <IconPrev />}</button>
          <button onClick={p.toggle} aria-label={p.playing ? t("pause") : t("play")} className="grid size-16 place-items-center rounded-full bg-brown text-white shadow-card ring-4 ring-gold/30 active:scale-95">
            {p.playing ? <IconPause /> : <IconPlay />}
          </button>
          <button onClick={p.next} aria-label={t("nextAyah")} className="grid size-12 place-items-center rounded-full bg-beige text-brown active:scale-95">{lang === "ar" ? <IconPrev /> : <IconNext />}</button>
        </div>
        <button onClick={() => setMenu((v) => !v)} aria-expanded={menu} aria-label={ar ? "مؤقت النوم" : "Sleep timer"} className={`${pill} ${p.sleep ? "border-brown bg-brown text-white" : "border-gold/40 bg-beige text-brown"}`}><Moon />{sleepLabel}</button>
      </div>
    </div>
  );
}
