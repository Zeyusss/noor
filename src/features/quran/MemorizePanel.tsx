import { useState } from "react";
import { usePlayer } from "./player";
import { useI18n } from "../../shared/i18n/index";

const sel = "mt-1 w-full rounded-xl border border-gold/40 bg-card px-3 py-2 text-sm text-ink";
// Repeat a range of ayahs for memorizing. The ayah list comes from the surah being read.
export default function MemorizePanel({ surah, count, hide, setHide }: { surah: number; count: number; hide: boolean; setHide: (v: boolean) => void }) {
  const { t, lang } = useI18n();
  const p = usePlayer();
  const [from, setFrom] = useState(1); const [to, setTo] = useState(Math.min(count, 3));
  const [each, setEach] = useState(3); const [rounds, setRounds] = useState(1);
  const nf = (n: number) => n.toLocaleString(lang === "ar" ? "ar-EG" : "en", { useGrouping: lang !== "ar" });
  const active = p.loop && p.loop.surah === surah ? p.loop : null;
  const nums = Array.from({ length: count }, (_, i) => i + 1);
  return (
    <section className="card mx-4 mb-3 space-y-3 p-4" aria-label={t("memTitle")}>
      <h2 className="font-bold text-ink">{t("memTitle")}</h2>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm">{t("memFrom")}
          <select value={from} onChange={(e) => { const v = Number(e.target.value); setFrom(v); if (to < v) setTo(v); }} className={sel}>{nums.map((n) => <option key={n} value={n}>{nf(n)}</option>)}</select></label>
        <label className="text-sm">{t("memTo")}
          <select value={to} onChange={(e) => setTo(Number(e.target.value))} className={sel}>{nums.filter((n) => n >= from).map((n) => <option key={n} value={n}>{nf(n)}</option>)}</select></label>
        <label className="text-sm">{t("memEach")}
          <select value={each} onChange={(e) => setEach(Number(e.target.value))} className={sel}>{[1, 2, 3, 5, 7, 10].map((n) => <option key={n} value={n}>{nf(n)}</option>)}</select></label>
        <label className="text-sm">{t("memRounds")}
          <select value={rounds} onChange={(e) => setRounds(Number(e.target.value))} className={sel}>{[1, 2, 3, 5].map((n) => <option key={n} value={n}>{nf(n)}</option>)}<option value={0}>{t("memUntilStop")}</option></select></label>
      </div>
      <label className="flex items-center justify-between text-sm">
        <span>{t("memHide")}</span>
        <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} className="size-5 accent-gold" />
      </label>
      {active ? (
        <>
          <p role="status" className="rounded-xl bg-gold/15 px-3 py-2 text-center text-sm text-brown">
            {t("ayahWord")} {nf(p.index + 1)} · {t("memEach")} {nf(active.eachDone)}/{nf(active.each)} · {t("memRound")} {nf(Math.min(active.roundDone, active.rounds || active.roundDone))}{active.rounds ? `/${nf(active.rounds)}` : ""}
          </p>
          <button onClick={p.stopLoop} className="w-full rounded-full border border-gold/40 py-2.5 font-semibold text-brown">{t("memStop")}</button>
        </>
      ) : (
        <button onClick={() => p.startLoop(surah, from - 1, to - 1, each, rounds)} className="w-full rounded-full bg-brown py-2.5 font-semibold text-white">{t("memStart")}</button>
      )}
    </section>
  );
}
