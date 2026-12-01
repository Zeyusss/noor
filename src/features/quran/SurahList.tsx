import BackButton from "../../shared/components/BackButton";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { quranService, type SurahMeta } from "./quranService";
import { useAsync } from "../../shared/hooks/useAsync";
import AsyncView from "../../shared/components/AsyncView";
import OrnamentNumber from "../../shared/components/OrnamentNumber";
import { IconSearch } from "../../shared/components/Icons";
import { useI18n } from "../../shared/i18n/index";
import EmptyState from "../../shared/components/EmptyState";
import { favorites, useFavorites } from "./favorites";
import { IconBookmarkFill } from "../../shared/components/Icons";
import JuzHizbList from "./JuzHizbList";
import { ayahCount } from "../../shared/lib/plural";

type Tab = "surah" | "juz" | "hizb";

function norm(s: string) {
  return s.normalize("NFKD").replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]/g, "").replace(/([a-z])\1+/g, "$1");
}

export default function SurahList() {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<Tab>("surah");
  const [q, setQ] = useState("");
  const favs = useFavorites();
  const [state, retry] = useAsync(() => quranService.listSurahs(), []);

  const filter = useMemo(() => {
    const nq = norm(q);
    return (list: SurahMeta[]) => !nq ? list : list.filter((s) =>
      String(s.number) === q.trim() || norm(s.name).includes(nq) || norm(s.englishName).includes(nq) || norm(s.englishNameTranslation).includes(nq));
  }, [q]);

  const tabs: [Tab, string][] = [["surah", t("surahTab")], ["juz", t("juzTab")], ["hizb", t("hizbTab")]];

  return (
    <main className="flex-1 pb-4">
      <header className="relative px-6 pb-3 pt-8 text-center">
        <BackButton to="/" className="absolute start-4 top-8" />
        <h1 className="page-title">{t("appName")}</h1>
        <p className="text-sm text-muted">{t("quranSub")}</p>
      </header>

      <div className="card mx-4 flex items-center gap-2 px-4 py-2.5 text-muted">
        <IconSearch />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchSurah")} inputMode="search"
          className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted" />
      </div>

      <Link to={q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : "/search"} className="mx-4 mt-2 flex min-h-11 items-center justify-center text-center text-sm font-semibold text-brown underline-offset-4 hover:underline">{t("searchVerses")} {lang === "ar" ? "←" : "→"}</Link>

      <div role="tablist" className="mx-4 mt-3 grid grid-cols-3 gap-2">
        {tabs.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`min-h-11 rounded-full border py-2 text-sm font-semibold ${tab === k ? "border-brown bg-brown text-white" : "border-gold/30 bg-card text-brown"}`}>
            {label}
          </button>
        ))}
      </div>

      {tab !== "surah" ? (
        <JuzHizbList kind={tab} />
      ) : (
        <AsyncView state={state} retry={retry}>
          {(all) => {
            const list = filter(all);
            if (!list.length) return <EmptyState icon={<IconSearch className="size-7" />} title={t("noResults")} hint={lang === "ar" ? "جرّب اسم السورة أو رقمها." : "Try the surah name or number."} />;
            return (
              <ul className="mx-4 mt-3 space-y-2">
                {list.map((s) => (
                  <li key={s.number} className="card flex items-center pe-2">
                    <Link to={`/surah/${s.number}`} className="flex flex-1 items-center gap-3 px-3 py-3">
                      <OrnamentNumber n={s.number} size={42} />
                      <span className="flex-1">
                        <span className="block text-base font-bold text-ink">{lang === "ar" ? s.name : s.englishName}</span>
                        <span className="block text-xs text-muted">
                          {ayahCount(s.numberOfAyahs, lang)} · {s.revelationType === "Meccan" ? t("meccan") : t("medinan")}
                        </span>
                      </span>
                      <span className="text-gold-dark" aria-hidden>{lang === "ar" ? "‹" : "›"}</span>
                    </Link>
                    {(() => { const on = favs.surahs.some((f) => f.surah === s.number); return (
                      <button aria-label={on ? t("removeFav") : t("addFav")} aria-pressed={on}
                        onClick={() => favorites.toggleSurah("surahs", { surah: s.number, name: s.name, count: s.numberOfAyahs })}
                        className="grid size-11 place-items-center text-gold-dark"><IconBookmarkFill className="size-5" on={on} /></button>); })()}
                  </li>
                ))}
              </ul>
            );
          }}
        </AsyncView>
      )}
    </main>
  );
}
