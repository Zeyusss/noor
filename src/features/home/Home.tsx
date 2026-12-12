import { Link } from "react-router-dom";
import { ruled } from "../../shared/lib/ruled";
import { ayahService, lastRead } from "../quran/quranService";
import { useAsync } from "../../shared/hooks/useAsync";
import AsyncView from "../../shared/components/AsyncView";
import Emblem from "../../shared/components/Emblem";
import { IconHeadphones, IconDua, IconBeads, IconBookmark, IconCheck, OpenQuran } from "../../shared/components/Icons";
import { useI18n } from "../../shared/i18n/index";
import { adhanPlaying, isNative, stopAdhan } from "../prayer/native";
import { useEffect, useState } from "react";
import { isEligibleVerse } from "./verseOfDay";
import { hadj, hijriLabel } from "../more/lib/hijri";
import { memorized, useMemorized } from "../quran/memorized";
import AdhkarCard from "../adhkar/AdhkarCard";
import { AlertHealthBanner } from "../prayer/NativeAlerts";
import { DayNote, DuaCard, FastDayPopup, FavoritesCard, KhatmaCard, NextPrayerHero, ShareCorner, WeekCard, cardTranslation } from "./HomeBlocks";
import { arNum } from "../../shared/lib/bidi";

// One random ayah per day, chosen only among verses of 6+ words that are not surah-opening letters. The text always comes from the bundled data.
async function dailyAyah() {
  const today = new Date().toISOString().slice(0, 10);
  let saved: number | null = null;
  try { const v = JSON.parse(localStorage.getItem("qk.votd") ?? "null"); if (v?.day === today) saved = v.n as number; } catch { /* no saved choice */ }
  for (let i = 0; i < 60; i++) {
    const n = saved ?? 1 + Math.floor(Math.random() * 6236);
    const a = await ayahService.getAyah(n);
    if (isEligibleVerse(a.text, a.surah.number, a.numberInSurah)) { try { localStorage.setItem("qk.votd", JSON.stringify({ day: today, n })); } catch { /* storage full */ } return a; }
    saved = null; // an old saved choice that no longer qualifies (or a short pick): choose again
  }
  return ayahService.getAyahRef(2, 255); // never reached in practice
}

function VerseOfDay() {
  const { t, lang } = useI18n();
  const [state, retry] = useAsync(() => dailyAyah(), []);
  return (
    <section className="card relative mx-4 border-gold/60 p-4 text-center" style={{ borderColor: "color-mix(in srgb, var(--gold) 60%, transparent)" }}>
      <h2 className="mb-2 text-sm font-semibold text-brown">{t("verseOfDay")}</h2>
      <AsyncView state={state} retry={retry}>
        {(a) => (
          <>
            <p lang="ar" dir="rtl" className="quran-text text-ink" style={ruled(22, 2.3)}>{a.text}</p>
            <p className="mt-2 text-xs text-muted">{a.surah.name} · {t("ayahWord")} {lang === "ar" ? arNum(a.numberInSurah) : a.numberInSurah}</p>
            <ShareCorner input={async () => ({ text: a.text, surahName: a.surah.name, ayah: a.numberInSurah, translation: await cardTranslation(a.number) })} />
          </>
        )}
      </AsyncView>
    </section>
  );
}

const IconQibla = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M12 5.5l2.4 6.5h-4.8z" fill="currentColor" /><path d="M12 18.5l-2.4-6.5h4.8z" opacity=".4" /></svg>
);
const tiles = [
  { to: "/qibla", label: ["القبلة", "Qibla"], Icon: IconQibla },
  { to: "/audio", label: "audio", Icon: IconHeadphones },
  { to: "/more/duas", label: ["الأدعية", "Duas"], Icon: IconDua },
  { to: "/more/adhkar", label: ["الأذكار", "Adhkar"], Icon: IconBeads },
] as const;

/** Android only: shown while the adhan is playing, with a stop button. The notification button is the main way to stop it. */
function AdhanBanner() {
  const { lang } = useI18n();
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!isNative) return;
    let alive = true;
    const check = () => { if (document.visibilityState === "visible") adhanPlaying().then((v) => { if (alive) setOn(v); }); };
    check();
    const id = setInterval(check, 5000);
    return () => { alive = false; clearInterval(id); };
  }, []);
  if (!on) return null;
  return (
    <div role="status" className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-2xl border border-gold/70 bg-beige px-4 py-2">
      <span className="text-sm font-semibold text-brown">{lang === "ar" ? "الأذان شغال" : "Adhan is playing"}</span>
      <button type="button" onClick={() => { stopAdhan().then(() => setOn(false)); }} className="min-h-11 rounded-full bg-brown px-5 text-sm font-semibold text-white">{lang === "ar" ? "إيقاف" : "Stop"}</button>
    </div>
  );
}

export default function Home() {
  const { t, lang } = useI18n();
  useMemorized();
  const memCount = memorized.total();
  const last = lastRead.get();
  const adj = hadj.use();
  return (
    <main className="flex-1 pb-6">
      <AdhanBanner />
      <header className="flex items-center justify-between gap-3 px-5 pb-1 pt-5">
        <span className="flex items-center gap-2">
          <Emblem size={30} />
          <span className="flex flex-col items-start gap-1">
            <h1 className="kufi text-xl leading-none text-brown">{t("appName")}</h1>
            <span className="rounded-full border border-gold/70 px-2 text-[11px] font-bold leading-[18px] tracking-wide text-brown">Beta</span>
          </span>
        </span>
        <span className="text-end">
          <span className="block text-sm font-bold text-brown">{hijriLabel(new Date(), lang, adj)}</span>
          <span className="block text-xs text-muted">{new Date().toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
        </span>
      </header>

      <AlertHealthBanner />
      <NextPrayerHero />
      <AdhkarCard />

      <div className="mx-4 mt-3 grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-3">
        <Link to={last ? `/surah/${last.surah}#a${last.ayah}` : "/quran"} className="card flex flex-col items-start gap-1 p-3">
          <span className="flex items-center gap-2"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-beige text-brown"><IconBookmark className="size-4" /></span><span className="text-sm font-bold text-ink">{t("lastRead")}</span></span>
          <span className="min-w-0 w-full">
            {last ? (
              <>
                <span className="block text-xs leading-5 text-ink">{last.name}</span>
                <span className="block text-xs leading-5 text-muted">{t("ayahWord")} {last.ayah.toLocaleString(lang === "ar" ? "ar-EG" : "en", { useGrouping: lang !== "ar" })}</span>
              </>
            ) : <span className="block text-xs leading-5 text-muted">{lang === "ar" ? "ابدأ القراءة" : "Start reading"}</span>}
          </span>
        </Link>
        <Link to="/memorized" className="card flex flex-col items-start gap-1 p-3">
          <span className="flex items-center gap-2"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-beige text-brown"><IconCheck className="size-4" /></span><span className="text-sm font-bold text-ink">{t("memHome")}</span></span>
          <span className="min-w-0 w-full">
            <span className="block text-xs leading-5 text-muted">{memCount ? `${memCount.toLocaleString(lang === "ar" ? "ar-EG" : "en", { useGrouping: lang !== "ar" })} ${t("memHomeCount")}` : t("memHomeSub")}</span>
          </span>
        </Link>
      </div>

      <nav className="mx-4 mt-3 grid grid-cols-4 gap-2">
        {tiles.map(({ to, label, Icon }) => (
          <Link key={to} to={to} className="card flex flex-col items-center gap-2 px-1 py-3 text-gold-dark">
            <Icon className="size-7" />
            <span className="text-xs font-semibold text-ink">{typeof label === "string" ? t(label) : label[lang === "ar" ? 0 : 1]}</span>
          </Link>
        ))}
      </nav>

      <WeekCard />
      <KhatmaCard />
      <FavoritesCard />
      <DuaCard />

      <div className="mt-3"><VerseOfDay /></div>
      <DayNote />
      <FastDayPopup />

      <Link to="/quran" className="pat-card mx-4 mt-3 flex items-center justify-between rounded-[var(--radius-card)] px-6 py-6">
        <span>
          <span className="block text-2xl font-bold">{t("bannerTitle")}</span>
          <span className="mt-1 block text-xs opacity-90">{t("bannerSub")}</span>
        </span>
        <OpenQuran className="h-16 w-24 drop-shadow-lg" />
      </Link>
    </main>
  );
}
