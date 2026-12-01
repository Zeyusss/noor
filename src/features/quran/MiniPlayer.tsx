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
  return (
    <div className="sticky bottom-0 z-20 mt-auto border-t border-gold/30 bg-card/95 px-4 pb-[max(env(safe-area-inset-bottom),10px)] pt-2 backdrop-blur" role="region" aria-label="player">
      <div className="mb-2 h-[3px] overflow-hidden rounded-full bg-gold/20"><div className="h-full bg-gold transition-[width]" style={{ width: `${pct}%` }} /></div>
      {menu && (
        <div className="mb-2 flex flex-wrap gap-2" role="group" aria-label={ar ? "مؤقت النوم" : "Sleep timer"}>
          {opts.map(([label, v]) => {
            const on = v === 0 ? !p.sleep : v === "end" ? p.sleep?.kind === "end" : false;
            return <button key={label} onClick={() => choose(v)} aria-pressed={on}
              className={`min-h-9 rounded-full border px-3 text-xs font-semibold ${on ? "border-brown bg-brown text-white" : "border-gold/30 bg-card text-brown"}`}>{label}</button>;
          })}
        </div>
      )}
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-ink">{p.surah.name}</p>
          <p className="truncate text-xs text-muted">{p.error ? t("audioError") : reciter}</p>
        </div>
        <button onClick={nextRate} aria-label={ar ? "سرعة التشغيل" : "Playback speed"} dir="ltr" className="min-h-9 min-w-11 rounded-full border border-gold/30 px-2 text-xs font-bold text-brown">{rateLabel}</button>
        <button onClick={() => setMenu((v) => !v)} aria-expanded={menu} aria-label={ar ? "مؤقت النوم" : "Sleep timer"} className={`min-h-9 rounded-full border px-2.5 text-xs font-bold ${p.sleep ? "border-brown bg-brown text-white" : "border-gold/30 text-brown"}`}>{sleepLabel}</button>
        <button onClick={p.prev} aria-label={t("prevAyah")} className="grid size-11 place-items-center text-brown">{lang === "ar" ? <IconNext /> : <IconPrev />}</button>
        <button onClick={p.toggle} aria-label={p.playing ? t("pause") : t("play")} className="grid size-11 place-items-center rounded-full bg-brown text-white shadow-card">
          {p.playing ? <IconPause /> : <IconPlay />}
        </button>
        <button onClick={p.next} aria-label={t("nextAyah")} className="grid size-11 place-items-center text-brown">{lang === "ar" ? <IconPrev /> : <IconNext />}</button>
      </div>
    </div>
  );
}
