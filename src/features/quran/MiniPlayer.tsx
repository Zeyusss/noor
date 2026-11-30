import { usePlayer } from "./player";
import { IconNext, IconPause, IconPlay, IconPrev } from "../../shared/components/Icons";
import { useI18n } from "../../shared/i18n/index";

export default function MiniPlayer() {
  const p = usePlayer(); const { t, lang } = useI18n();
  if (!p.surah) return null;
  const reciter = lang === "ar" ? p.surah.edition.name : p.surah.edition.englishName;
  const pct = ((p.index + (p.duration ? p.time / p.duration : 0)) / p.surah.ayahs.length) * 100;
  return (
    <div className="sticky bottom-0 z-20 mt-auto border-t border-gold/30 bg-card/95 px-4 pb-[max(env(safe-area-inset-bottom),10px)] pt-2 backdrop-blur" role="region" aria-label="player">
      <div className="mb-2 h-[3px] overflow-hidden rounded-full bg-gold/20"><div className="h-full bg-gold transition-[width]" style={{ width: `${pct}%` }} /></div>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-ink">{p.surah.name}</p>
          <p className="truncate text-xs text-muted">{p.error ? t("audioError") : reciter}</p>
        </div>
        <button onClick={p.prev} aria-label={t("prevAyah")} className="grid size-11 place-items-center text-brown">{lang === "ar" ? <IconNext /> : <IconPrev />}</button>
        <button onClick={p.toggle} aria-label={p.playing ? t("pause") : t("play")} className="grid size-11 place-items-center rounded-full bg-brown text-white shadow-card">
          {p.playing ? <IconPause /> : <IconPlay />}
        </button>
        <button onClick={p.next} aria-label={t("nextAyah")} className="grid size-11 place-items-center text-brown">{lang === "ar" ? <IconPrev /> : <IconNext />}</button>
      </div>
    </div>
  );
}
