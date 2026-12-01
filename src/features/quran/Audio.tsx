import BackButton from "../../shared/components/BackButton";
import { quranService } from "./quranService";
import { useAsync } from "../../shared/hooks/useAsync";
import AsyncView from "../../shared/components/AsyncView";
import OrnamentNumber from "../../shared/components/OrnamentNumber";
import { IconNext, IconPause, IconPlay, IconPrev, IconRepeat, IconShuffle, IconBookmarkFill } from "../../shared/components/Icons";
import { usePlayer, fmt } from "./player";
import { favorites, useFavorites } from "./favorites";
import { useI18n } from "../../shared/i18n/index";
import { ReciterPicker } from "./EditionPickers";
import { useSettings } from "../settings/settings";
import { ayahCount } from "../../shared/lib/plural";

export default function Audio() {
  const { t, lang } = useI18n();
  const p = usePlayer(); const favs = useFavorites();
  const [state, retry] = useAsync(() => quranService.listSurahs(), []);
  const chosen = useSettings().reciter;
  const reciter = lang === "ar" ? chosen.name : chosen.englishName;

  return (
    <main className="flex-1 pb-4">
      <header className="relative px-6 pb-3 pt-8 text-center">
        <BackButton to="/" className="absolute start-4 top-8" />
        <h1 className={p.surah ? "quran-text text-[34px] leading-[1.7] text-brown" : "page-title"}>{p.surah?.name ?? t("audio")}</h1>
        <p className="text-sm text-muted">{reciter}</p>
      </header>

      <section className="card mx-4 p-4" aria-label="player">
        <input type="range" min={0} max={p.duration || 0} step={0.1} value={Math.min(p.time, p.duration || 0)} disabled={!p.surah}
          onChange={(e) => p.seek(Number(e.target.value))} aria-label="progress" dir="ltr" className="w-full accent-gold" />
        <div className="mt-1 flex justify-between text-xs text-muted" dir="ltr"><span>{fmt(p.time, lang === "ar")}</span><span>{fmt(p.duration, lang === "ar")}</span></div>
        {p.surah && <p className="mt-1 text-center text-xs text-muted">{t("ayahWord")} {p.index + 1} / {p.surah.numberOfAyahs}</p>}
        <div className="mt-3 flex items-center justify-between px-2" dir="ltr">
          <button onClick={p.toggleShuffle} aria-label={t("shuffleLbl")} aria-pressed={p.shuffle} className={`grid size-11 place-items-center ${p.shuffle ? "text-gold" : "text-muted"}`}><IconShuffle /></button>
          <button onClick={p.prev} aria-label={t("prevAyah")} className="grid size-11 place-items-center text-brown"><IconPrev className="size-6" /></button>
          <button onClick={p.toggle} disabled={!p.surah} aria-label={p.playing ? t("pause") : t("play")}
            className="grid size-16 place-items-center rounded-full bg-brown text-white shadow-card disabled:opacity-50">{p.playing ? <IconPause className="size-8" /> : <IconPlay className="size-8" />}</button>
          <button onClick={p.next} aria-label={t("nextAyah")} className="grid size-11 place-items-center text-brown"><IconNext className="size-6" /></button>
          <button onClick={p.toggleRepeat} aria-label={t("repeatLbl")} aria-pressed={p.repeat} className={`grid size-11 place-items-center ${p.repeat ? "text-gold" : "text-muted"}`}><IconRepeat /></button>
        </div>
        {p.error && <p className="mt-2 text-center text-xs text-red-700">{t("audioError")}</p>}
        <ReciterPicker className="mt-3" />
      </section>

      <AsyncView state={state} retry={retry}>
        {(all) => (
          <ul className="mx-4 mt-4 space-y-2">
            {all.map((s) => {
              const current = p.surah?.number === s.number;
              const on = favs.audio.some((f) => f.surah === s.number);
              return (
                <li key={s.number} className="card flex items-center gap-3 px-3 py-2.5">
                  <OrnamentNumber n={s.number} size={40} />
                  <span className="flex-1">
                    <span className="block font-bold text-ink">{lang === "ar" ? s.name : s.englishName}</span>
                    <span className="block text-xs text-muted">{ayahCount(s.numberOfAyahs, lang)}</span>
                  </span>
                  <button aria-label={on ? t("removeFav") : t("addFav")} aria-pressed={on} className="grid size-11 place-items-center text-gold"
                    onClick={() => favorites.toggleSurah("audio", { surah: s.number, name: s.name, count: s.numberOfAyahs })}><IconBookmarkFill className="size-5" on={on} /></button>
                  <button aria-label={t("play")} onClick={() => (current && p.playing ? p.toggle() : current && !p.error ? (p.time > 0 || p.playing ? p.toggle() : p.playSurah(s.number)) : p.playSurah(s.number))}
                    className="grid size-11 place-items-center rounded-full bg-brown text-white">{current && p.playing ? <IconPause className="size-4" /> : <IconPlay className="size-4" />}</button>
                </li>
              );
            })}
          </ul>
        )}
      </AsyncView>
    </main>
  );
}
