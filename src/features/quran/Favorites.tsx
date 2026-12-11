import BackButton from "../../shared/components/BackButton";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFavorites, favorites } from "./favorites";
import { usePlayer } from "./player";
import { HeartFill, IconPlay, IconBook, IconHeart } from "../../shared/components/Icons";
import { useI18n } from "../../shared/i18n/index";
import EmptyState from "../../shared/components/EmptyState";
import { ayahCount } from "../../shared/lib/plural";
import { arNum } from "../../shared/lib/bidi";

export default function Favorites() {
  const { t, lang } = useI18n();
  const nav = useNavigate(); const p = usePlayer(); const favs = useFavorites();
  const [tab, setTab] = useState<"quran" | "audio">("quran");
  const quran = [
    ...favs.ayahs.map((a) => ({ key: `a${a.surah}:${a.ayah}`, name: a.name, info: `${t("ayahWord")} ${lang === "ar" ? arNum(a.ayah) : a.ayah}`, go: () => nav(`/surah/${a.surah}#a${a.ayah}`), remove: () => favorites.toggleAyah(a) })),
    ...favs.surahs.map((s) => ({ key: `s${s.surah}`, name: s.name, info: ayahCount(s.count, lang), go: () => nav(`/surah/${s.surah}`), remove: () => favorites.toggleSurah("surahs", s) })),
  ];
  const audio = favs.audio.map((s) => ({ key: `u${s.surah}`, name: s.name, info: ayahCount(s.count, lang), go: () => p.playFull(s.surah), remove: () => favorites.toggleSurah("audio", s) }));
  const list = tab === "quran" ? quran : audio;
  return (
    <main className="flex-1 pb-6">
      <header className="relative px-4 pb-3 pt-5 text-center">
        <BackButton to={"/"} />
        <h1 className="page-title pt-1">{t("favTitle")}</h1>
        <p className="text-sm text-muted">{t("favSub")}</p>
      </header>
      <div role="tablist" className="mx-4 grid grid-cols-2 gap-2">
        {([["quran", t("favQuran")], ["audio", t("favAudio")]] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`min-h-11 rounded-full border text-sm font-semibold ${tab === k ? "border-brown bg-brown text-white" : "border-gold/30 bg-card text-brown"}`}>{label}</button>
        ))}
      </div>
      {!list.length ? <EmptyState icon={<IconHeart className="size-7" />} title={t("favEmpty")} hint={lang === "ar" ? "اضغط على علامة القلب بجانب أي سورة أو آية لتظهر هنا." : "Tap the heart next to any surah or ayah and it will show up here."} to="/quran" cta={lang === "ar" ? "تصفح السور" : "Browse surahs"} /> : (
        <ul className="mx-4 mt-3 space-y-2">
          {list.map((f) => (
            <li key={f.key} className="card flex items-center gap-3 px-3 py-3">
              <button onClick={f.remove} aria-label={t("removeFav")} className="grid size-11 place-items-center text-gold-dark"><HeartFill /></button>
              <span className="flex-1">
                <span className="block font-bold text-ink">{f.name}</span>
                <span className="block text-xs text-muted">{f.info}</span>
              </span>
              <button onClick={f.go} aria-label={tab === "audio" ? t("play") : t("open")} className="grid size-11 place-items-center rounded-full bg-brown text-white">
                {tab === "audio" ? <IconPlay className="size-4" /> : <IconBook className="size-5" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
