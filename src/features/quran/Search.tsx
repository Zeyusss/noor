import BackButton from "../../shared/components/BackButton";
import { ruled } from "../../shared/lib/ruled";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { quranService, type SearchHit } from "./quranService";
import { DEFAULT_TRANSLATION, useSettings } from "../settings/settings";
import { IconSearch } from "../../shared/components/Icons";
import { useI18n } from "../../shared/i18n/index";
import EmptyState from "../../shared/components/EmptyState";

const MARKS = /[\u064B-\u065F\u0670\u0640]/g; // Arabic vowel marks and tatweel
const isArabic = (s: string) => /[\u0600-\u06FF]/.test(s);
const BISMILLAH = "بسم الله الرحمن الرحيم";
const PAGE = 30;
type State = { status: "idle" } | { status: "loading" } | { status: "error" } | { status: "ready"; hits: SearchHit[] };

function Mark({ text, word }: { text: string; word: string }) {
  const i = text.toLowerCase().indexOf(word.toLowerCase());
  if (i < 0 || !word) return <>{text}</>;
  return <>{text.slice(0, i)}<mark className="rounded bg-gold/30 px-0.5 text-inherit">{text.slice(i, i + word.length)}</mark>{text.slice(i + word.length)}</>;
}

export default function Search() {
  const { t, lang } = useI18n();
  const { translation } = useSettings();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [state, setState] = useState<State>({ status: "idle" });
  const [shown, setShown] = useState(PAGE);
  const [tick, setTick] = useState(0);
  const word = isArabic(q) ? q.replace(MARKS, "").trim() : q.trim();
  const arabic = isArabic(q);
  // A Latin-letter word cannot match an Arabic-script translation (Urdu, Persian...), so it falls back to the English one
  const tr = translation && !["ar", "ur", "fa", "ps", "sd", "ug", "ku"].includes(translation.lang) ? translation : DEFAULT_TRANSLATION;
  const edition = arabic ? "quran-simple-clean" : tr.id;
  const timer = useRef<number>(0);

  useEffect(() => {
    clearTimeout(timer.current); setShown(PAGE);
    if (word.length < 2) { setState({ status: "idle" }); return; }
    const ctl = new AbortController();
    setState({ status: "loading" });
    timer.current = window.setTimeout(() => {
      setParams(word ? { q } : {}, { replace: true });
      quranService.search(word, edition, ctl.signal).then((raw) => {
        // the API puts the bismillah in front of ayah 1 of most surahs; a word found only there is not a real hit
        const hits = raw.filter((h) => !(isArabic(word) && h.surah.number !== 1 && h.numberInSurah === 1) || h.text.replace(/^\uFEFF/, "").replace(BISMILLAH, "").includes(word));
        setState({ status: "ready", hits });
      }).catch((e) => { if (e?.name !== "AbortError") setState({ status: "error" }); });
    }, 400);
    return () => { clearTimeout(timer.current); ctl.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word, edition, tick]);

  const nf = (n: number) => n.toLocaleString(lang === "ar" ? "ar-EG" : "en", { useGrouping: lang !== "ar" });
  return (
    <main className="flex-1 pb-8">
      <header className="relative px-4 pb-3 pt-5 text-center">
        <BackButton to={"/quran"} />
        <h1 className="page-title pt-1">{t("searchTitle")}</h1>
        <p className="text-sm text-muted">{t("searchSub")}</p>
      </header>
      <div className="card mx-4 flex items-center gap-2 px-4 py-2.5 text-muted">
        <IconSearch />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")} inputMode="search" enterKeyHint="search"
          aria-label={t("searchTitle")} className="w-full bg-transparent text-ink outline-none placeholder:text-muted" />
        {q && <button onClick={() => setQ("")} aria-label={t("clear")} className="text-lg text-brown">×</button>}
      </div>
      <p className="mx-5 mt-2 text-xs text-muted">{arabic ? t("searchInArabic") : `${t("searchInTranslation")}: ${tr.englishName}`}</p>

      <div aria-live="polite">
        {state.status === "idle" && <p className="p-8 text-center text-sm text-muted">{t("searchHint")}</p>}
        {state.status === "loading" && <div role="status" aria-label={t("loading")} className="space-y-3 p-4">{[0, 1, 2].map((i) => <div key={i} className="card h-20 animate-pulse" />)}</div>}
        {state.status === "error" && (
          <div className="card m-4 p-6 text-center"><p className="mb-3 text-muted">{t("searchFailed")}</p>
            <button onClick={() => setTick((n) => n + 1)} className="rounded-full bg-brown px-6 py-2 text-white">{t("retry")}</button></div>
        )}
        {state.status === "ready" && !state.hits.length && <EmptyState icon={<IconSearch className="size-7" />} title={t("noResults")} hint={lang === "ar" ? "جرّب كلمة أخرى أو اكتبها بدون تشكيل." : "Try another word or a shorter one."} />}
        {state.status === "ready" && !!state.hits.length && (
          <>
            <p className="mx-5 mt-3 text-sm font-semibold text-brown">{nf(state.hits.length)} {t("resultsWord")}</p>
            <ul className="mx-4 mt-2 space-y-2">
              {state.hits.slice(0, shown).map((h) => {
                const text = (arabic && h.surah.number !== 1 && h.numberInSurah === 1 ? h.text.replace(/^\uFEFF/, "").replace(BISMILLAH, "") : h.text).trim();
                const to = h.surah.number === 1 && h.numberInSurah === 1 ? "/surah/1" : `/surah/${h.surah.number}#a${h.numberInSurah}`;
                return (
                  <li key={h.number}>
                    <Link to={to} className="card block px-4 py-3">
                      <span className="mb-1 flex items-center justify-between text-xs text-brown">
                        <span className="font-bold">{lang === "ar" ? h.surah.name : h.surah.englishName}</span>
                        <span>{t("ayahWord")} {nf(h.numberInSurah)}</span>
                      </span>
                      {arabic
                        ? <span lang="ar" dir="rtl" className="quran-text block text-ink" style={ruled(20, 2.3)}><Mark text={text} word={word} /></span>
                        : <span lang={tr.lang} dir={tr.dir} className="block text-sm leading-relaxed text-ink"><Mark text={text} word={word} /></span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
            {shown < state.hits.length && <button onClick={() => setShown((n) => n + PAGE)} className="mx-auto mt-3 block rounded-full border border-gold/40 px-6 py-2 text-sm font-semibold text-brown">{t("showMore")}</button>}
          </>
        )}
      </div>
    </main>
  );
}
