import { Link } from "react-router-dom";
import { ayahService, lastRead } from "../quran/quranService";
import { useAsync } from "../../shared/hooks/useAsync";
import AsyncView from "../../shared/components/AsyncView";
import Emblem from "../../shared/components/Emblem";
import { IconBook, IconHeadphones, IconDua, IconBeads, IconBookmark, IconCheck } from "../../shared/components/Icons";
import { shareAyahCard, shareWithTranslation } from "../quran/shareCard";
import { useState } from "react";
import { settings } from "../settings/settings";
import { useI18n } from "../../shared/i18n/index";
import { hadj, hijriLabel } from "../more/lib/hijri";
import { memorized, useMemorized } from "../quran/memorized";
import AdhkarCard from "../adhkar/AdhkarCard";
import { DayNote, DuaCard, FavoritesCard, KhatmaCard, NextPrayerHero, SurahOfDay, WeekCard } from "./HomeBlocks";

// One random ayah per day. The number is random, the text always comes from the API.
function dailyAyahNumber() {
  const today = new Date().toISOString().slice(0, 10);
  const saved = localStorage.getItem("qk.votd");
  if (saved) { const v = JSON.parse(saved); if (v.day === today) return v.n as number; }
  const n = 1 + Math.floor(Math.random() * 6236);
  localStorage.setItem("qk.votd", JSON.stringify({ day: today, n }));
  return n;
}

function VerseOfDay() {
  const { t, lang } = useI18n();
  const [state, retry] = useAsync(() => ayahService.getAyah(dailyAyahNumber()), []);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  return (
    <section className="card mx-4 border-gold/60 p-4 text-center" style={{ borderColor: "color-mix(in srgb, var(--gold) 60%, transparent)" }}>
      <h2 className="mb-2 text-sm font-semibold text-brown">{t("verseOfDay")}</h2>
      <AsyncView state={state} retry={retry}>
        {(a) => (
          <>
            <p lang="ar" dir="rtl" className="quran-text text-[22px] leading-[2.1] text-ink">{a.text}</p>
            <p className="mt-2 text-xs text-muted">{a.surah.name} · {t("ayahWord")} {a.numberInSurah}</p>
            <button disabled={busy} onClick={async () => { setBusy(true); try { const tid = settings.get().translation; let tr = null; if (tid && shareWithTranslation.get()) { try { tr = { text: (await ayahService.getAyahIn(dailyAyahNumber(), tid.id)).text, dir: tid.dir === "rtl" ? "rtl" as const : "ltr" as const }; } catch { /* no translation: card without it */ } } const r = await shareAyahCard({ text: a.text, surahName: a.surah.name, ayah: a.numberInSurah, translation: tr }); setMsg(r === "downloaded" ? (lang === "ar" ? "تم تنزيل الصورة" : "Image downloaded") : ""); } catch { setMsg(lang === "ar" ? "تعذّر عمل الصورة، حاول تاني" : "Could not make the image"); } setBusy(false); setTimeout(() => setMsg(""), 2500); }}
              className="mt-1 min-h-11 rounded-full border border-gold/40 px-4 text-xs font-bold text-brown disabled:opacity-50">{lang === "ar" ? "مشاركة كصورة" : "Share as image"}</button>
            {msg && <p role="status" className="text-xs text-muted">{msg}</p>}
          </>
        )}
      </AsyncView>
    </section>
  );
}

const tiles = [
  { to: "/quran", label: "surahs", Icon: IconBook },
  { to: "/audio", label: "audio", Icon: IconHeadphones },
  { to: "/more/duas", label: ["الأدعية", "Duas"], Icon: IconDua },
  { to: "/more/adhkar", label: ["الأذكار", "Adhkar"], Icon: IconBeads },
] as const;

export default function Home() {
  const { t, lang } = useI18n();
  useMemorized();
  const memCount = memorized.total();
  const last = lastRead.get();
  const adj = hadj.use();
  return (
    <main className="flex-1 pb-6">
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

      <NextPrayerHero />
      <AdhkarCard />

      <div className="mx-4 mt-3 grid grid-cols-2 gap-3">
        <Link to={last ? `/surah/${last.surah}#a${last.ayah}` : "/quran"} className="card flex items-center gap-3 p-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-beige text-brown"><IconBookmark className="size-5" /></span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-ink">{t("lastRead")}</span>
            <span className="block text-xs leading-5 text-muted">
              {last
                ? `${last.name} · ${t("ayahWord")} ${last.ayah.toLocaleString(lang === "ar" ? "ar-EG" : "en")}`
                : (lang === "ar" ? "ابدأ القراءة" : "Start reading")}
            </span>
          </span>
        </Link>
        <Link to="/memorized" className="card flex items-center gap-3 p-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-beige text-brown"><IconCheck className="size-5" /></span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-ink">{t("memHome")}</span>
            <span className="block text-xs leading-5 text-muted">{memCount ? `${memCount.toLocaleString(lang === "ar" ? "ar-EG" : "en")} ${t("memHomeCount")}` : t("memHomeSub")}</span>
          </span>
        </Link>
      </div>

      <nav className="mx-4 mt-3 grid grid-cols-4 gap-2">
        {tiles.map(({ to, label, Icon }) => (
          <Link key={to} to={to} className="card flex flex-col items-center gap-2 px-1 py-3 text-gold">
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
      <SurahOfDay />

      <Link to="/qibla" className="pat-card mx-4 mt-3 flex items-center justify-between rounded-[var(--radius-card)] px-6 py-6">
        <span>
          <span className="block text-2xl font-bold">{lang === "ar" ? "القبلة" : "Qibla"}</span>
          <span className="mt-1 block text-xs opacity-90">{lang === "ar" ? "اعرف اتجاه الكعبة من مكانك" : "Find the direction of the Kaaba from where you are"}</span>
        </span>
        <svg viewBox="0 0 64 64" className="h-16 w-20 drop-shadow-lg" fill="none" aria-hidden><circle cx="32" cy="32" r="26" stroke="currentColor" strokeWidth="2.5" opacity=".9" /><circle cx="32" cy="32" r="21" stroke="currentColor" strokeWidth="1" strokeDasharray="2 4" opacity=".7" /><path d="M32 10l6 22H26z" fill="currentColor" /><path d="M32 54l-6-22h12z" fill="currentColor" opacity=".35" /><circle cx="32" cy="32" r="3" fill="var(--gold)" /></svg>
      </Link>
    </main>
  );
}
