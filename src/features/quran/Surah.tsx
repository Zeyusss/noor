import BackButton from "../../shared/components/BackButton";
import { arNum } from "../../shared/lib/bidi";
import { makeStore } from "../../shared/lib/store";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useParams, useLocation, Navigate, Link } from "react-router-dom";
import { quranService, lastRead, type Ayah } from "./quranService";
import { useAsync } from "../../shared/hooks/useAsync";
import AsyncView from "../../shared/components/AsyncView";
import OrnamentNumber from "../../shared/components/OrnamentNumber";
import { useI18n } from "../../shared/i18n/index";
import { usePlayer } from "./player";
import { favorites, useFavorites } from "./favorites";
import MiniPlayer from "./MiniPlayer";
import { IconBookmarkFill, IconPlay, IconCheck } from "../../shared/components/Icons";
import MemorizePanel from "./MemorizePanel";
import { memorized, useMemorized } from "./memorized";
import { TranslationPicker, ReciterPicker } from "./EditionPickers";
import { shareAyahCard, shareWithTranslation } from "./shareCard";
import { TajweedText, TajweedLegend, TajweedColourStyle, tajweedOn } from "./tajweed";
import { TajweedColourEditor } from "../more/LookAndReading";
import { pushBackGuard } from "../../shared/lib/backGuard";
import { useResolvedTheme } from "../../shared/lib/theme";
import { useSettings, settings, FONT_STEPS } from "../settings/settings";
import BrightnessSlider from "../../shared/components/BrightnessSlider";
import { keepAwakeOn, useWakeLock } from "../../shared/hooks/useWakeLock";
import { ayahCount } from "../../shared/lib/plural";
import { ruled, RULED_INLINE } from "../../shared/lib/ruled";

// The translation is optional: if it cannot be loaded (for example offline and not downloaded), the Arabic still opens.
async function load(n: number, translation: string | null) {
  const [ar, en, first, firstEn] = await Promise.all([
    quranService.getArabic(n),
    translation ? quranService.getTranslation(n, translation).catch(() => null) : Promise.resolve(null),
    quranService.getArabic(1),
    // the bismillah is ayah 1 of Al-Fatiha, so its translation comes from the same translation edition
    translation && n !== 1 ? quranService.getTranslation(1, translation).catch(() => null) : Promise.resolve(null),
  ]);
  const bisEn = n === 1 ? en?.ayahs[0]?.text : firstEn?.ayahs[0]?.text;
  return { ar, en, bismillah: first.ayahs[0].text, bisEn: bisEn ?? null, missing: !!translation && !en };
}

// The API puts the bismillah at the start of ayah 1 in every surah except 1 and 9. Show it once, in its own frame.
function stripBismillah(a: Ayah, surah: number, bis: string): string {
  if (surah === 1 || surah === 9 || a.numberInSurah !== 1) return a.text;
  if (a.text.startsWith(bis)) return a.text.slice(bis.length).trim();
  const words = bis.split(" ").length;
  return a.text.split(" ").slice(words).join(" ").trim();
}

const Gear = () => (
  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" />
  </svg>
);


/** The reading line: 40% down the part of the screen that is really visible (the visual viewport, so it follows the phone's own bars and keyboard), measured when used. */
const readLine = () => { const v = window.visualViewport; return (v ? v.offsetTop : 0) + (v?.height ?? window.innerHeight) * 0.4; };
const mushafMode = makeStore<boolean>("qk.mushaf", false);
export default function Surah() {
  const { id } = useParams();
  const n = Number(id);
  if (!Number.isInteger(n) || n < 1 || n > 114) return <Navigate to="/quran" replace />;
  return <Reader key={n} n={n} />;
}

function Reader({ n }: { n: number }) {
  const { t, lang } = useI18n();
  const { hash } = useLocation();
  const { translation, fontStep } = useSettings();
  useWakeLock(keepAwakeOn.use());
  // opening a surah (also the next one, from the end of the previous one) starts at its top, unless a link points to an ayah
  useEffect(() => { if (!hash.startsWith("#a")) window.scrollTo(0, 0); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [state, retry] = useAsync(() => load(n, translation?.id ?? null), [n, translation?.id]);
  const tj = tajweedOn.use();
  const mushaf = mushafMode.use(); // remembers the last chosen reading mode (normal / mushaf)
  // colours are optional: the plain text always shows, and this only adds the markers when they arrive
  const [tjState, tjRetry] = useAsync(() => (tj ? Promise.all([quranService.getTajweed(n), quranService.getTajweed(1)]) : Promise.resolve(null)), [n, tj]);
  const tjData = tjState.status === "ready" ? tjState.data : null;
  const size = FONT_STEPS[fontStep]; const setStep = (v: number) => settings.set({ fontStep: Math.max(0, Math.min(FONT_STEPS.length - 1, v)) });
  const [panel, setPanel] = useState(false);
  const [memo, setMemo] = useState(false);
  const [taf, setTaf] = useState<{ open: number[]; text: string[] | "load" | "err" | null }>({ open: [], text: null });
  const [note, setNote] = useState("");
  const loadTaf = () => {
    setTaf((v) => ({ ...v, text: "load" }));
    quranService.getTafsir(n).then((d) => setTaf((v) => ({ ...v, text: d.ayahs.map((x) => x.text) }))).catch(() => setTaf((v) => ({ ...v, text: "err" })));
  };
  const toggleTaf = (ay: number) => {
    setTaf((v) => ({ ...v, open: v.open.includes(ay) ? v.open.filter((x) => x !== ay) : [...v.open, ay] }));
    if (taf.text === null || taf.text === "err") loadTaf();
  };
  const copyAyah = async (text: string, ay: number, name: string) => {
    try { await navigator.clipboard.writeText(`${text} \uFD3F${ay.toLocaleString("ar-EG")}\uFD3E [${name}]`); setNote(t("copied")); } catch { setNote(t("copyFail")); }
    setTimeout(() => setNote(""), 2000);
  };
  const [sharing, setSharing] = useState(false);
  const shareTr = shareWithTranslation.use();
  const shareAyah = async (text: string, ay: number, name: string, tr: string | undefined) => {
    if (sharing) return; setSharing(true);
    try {
      const r = await shareAyahCard({ text, surahName: name, ayah: ay, translation: shareTr && tr && translation ? { text: tr, dir: translation.dir === "rtl" ? "rtl" : "ltr" } : null });
      setNote(r === "downloaded" ? (lang === "ar" ? "تم تنزيل الصورة" : "Image downloaded") : r === "shared" ? (lang === "ar" ? "تمت المشاركة" : "Shared") : "");
    } catch { setNote(lang === "ar" ? "تعذّر إنشاء الصورة، حاول مرة أخرى" : "Could not make the image, try again"); }
    setSharing(false); setTimeout(() => setNote(""), 2500);
  };
  const [hide, setHide] = useState(false);
  const [colourSheet, setColourSheet] = useState(false);
  const theme = useResolvedTheme();
  // while the colour sheet is open, back (and Escape) closes it rather than leaving the page
  useEffect(() => {
    if (!colourSheet) return;
    const off = pushBackGuard(() => setColourSheet(false));
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setColourSheet(false); };
    window.addEventListener("keydown", key);
    return () => { off(); window.removeEventListener("keydown", key); };
  }, [colourSheet]);
  const [shownAyah, setShownAyah] = useState<number | null>(null);
  const mem = useMemorized();
  const savingOn = useRef(false);
  const player = usePlayer();
  const favs = useFavorites();
  const here = player.surah?.number === n && !player.full;
  // the verse at the reading line follows the scroll: it is highlighted, and moves down to the next verse as you scroll
  const [reading, setReading] = useState<number | null>(null);
  const [sel, setSel] = useState<number | null>(null); // mushaf mode: the verse picked with a long press (its actions open at the bottom)
  const hl = (num: number): "sel" | "play" | "read" | "" =>
    sel === num ? "sel" : here && player.index === num - 1 && (player.playing || player.time > 0) ? "play" : !memo && !(here && player.playing) && reading === num ? "read" : "";
  // follow the ayah that is playing
  useEffect(() => {
    if (!here || !player.playing) return;
    const id = n === 1 && player.index === 0 ? "bis" : `a${player.index + 1}`;
    document.getElementById(id)?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.index, here, n]);


  // auto-save last-read: the first ayah whose top passes the upper third of the screen
  const ready = state.status === "ready" ? state.data : null;
  useEffect(() => {
    if (!ready) return;
    savingOn.current = false;
    if (hash.startsWith("#a")) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
    const arm = setTimeout(() => { savingOn.current = true; }, 600);
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-ayah]"));
    const io = new IntersectionObserver((entries) => {
      if (!savingOn.current) return;
      const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (hit) lastRead.set({ surah: n, ayah: Number((hit.target as HTMLElement).dataset.ayah), name: ready.ar.name });
    }, { rootMargin: "0px 0px -60% 0px", threshold: 0 });
    els.forEach((e) => io.observe(e));
    return () => { clearTimeout(arm); io.disconnect(); };
  }, [ready, n, hash]);

  // reading line: one third down the screen. The verse that has a line box across it is the current one (inline verses use their own line boxes).
  useEffect(() => {
    if (!ready) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-ayah]"));
    let raf = 0;
    const find = () => {
      raf = 0;
      const y = readLine(); let pick: number | null = null;
      for (const el of els) {
        const rs = el.getClientRects();
        if (!rs.length) continue;
        if (rs[0].top > y) break;
        pick = Number(el.dataset.ayah);
        for (const r of Array.from(rs)) if (r.top <= y && r.bottom >= y) { setReading((v) => (v === pick ? v : pick)); return; }
      }
      if (pick !== null) setReading((v) => (v === pick ? v : pick));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(find); };
    find();
    window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, [ready, mushaf, memo]);

  const info = useMemo(() => {
    if (!ready) return "";
    const kind = ready.ar.revelationType === "Meccan" ? t("meccan") : t("medinan");
    return `${t("juzLabel")} ${lang === "ar" ? arNum(ready.ar.ayahs[0].juz) : ready.ar.ayahs[0].juz} | ${ayahCount(ready.ar.numberOfAyahs, lang)} | ${kind}`;
  }, [ready, t, lang]);

  // long press (about half a second, finger not moving) on a verse in mushaf mode picks it
  const lp = useRef<{ t: number; x: number; y: number }>({ t: 0, x: 0, y: 0 });
  const press = (num: number) => ({
    onPointerDown: (e: React.PointerEvent) => { lp.current.x = e.clientX; lp.current.y = e.clientY; clearTimeout(lp.current.t); lp.current.t = window.setTimeout(() => { setSel(num); navigator.vibrate?.(15); }, 500); },
    onPointerMove: (e: React.PointerEvent) => { if (Math.abs(e.clientX - lp.current.x) > 10 || Math.abs(e.clientY - lp.current.y) > 10) clearTimeout(lp.current.t); },
    onPointerUp: () => clearTimeout(lp.current.t), onPointerCancel: () => clearTimeout(lp.current.t), onPointerLeave: () => clearTimeout(lp.current.t),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  useEffect(() => { setSel(null); }, [mushaf, memo]);

  return (
    <main className="flex min-h-full flex-1 flex-col">
      <div className="flex-1 pb-10">
      <header className="relative px-4 pb-2 pt-5 text-center">
        <div className="flex items-start justify-between">
          <BackButton to="/quran" className="" />
          <div className="flex-1 pt-1">
            <h1 className="quran-text text-[34px] leading-[1.5] text-brown">{ready?.ar.name ?? (lang === "ar" ? `سورة رقم ${String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)])}` : `Surah ${n}`)}</h1>
            <p className="text-xs text-muted">{ready?.ar.englishName ?? "\u00A0"}</p>
          </div>
          <button onClick={() => setPanel((v) => !v)} aria-label={t("settings")} aria-expanded={panel}
            className="hbtn"><Gear /></button>
        </div>
        {ready && <p className="mt-2 text-xs text-muted">{info}</p>}
        {ready && (() => {
          const mode = memo ? "memo" : mushaf ? "mushaf" : "normal";
          const pick = (m: string) => { if (m === mode) return; if (memo) setHide(false); setMemo(m === "memo"); mushafMode.set(m === "mushaf"); setShownAyah(null); };
          const opts: [string, string][] = [["normal", lang === "ar" ? "عادي" : "Normal"], ["mushaf", lang === "ar" ? "مصحف" : "Mushaf"], ["memo", lang === "ar" ? "حفظ" : "Memorize"]];
          return (
            <div role="radiogroup" aria-label={lang === "ar" ? "وضع القراءة" : "Reading mode"} className="mx-auto mt-3 flex max-w-xs gap-1 rounded-full border border-gold/40 bg-beige p-1">
              {opts.map(([k, label]) => (
                <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => pick(k)}
                  className={`min-h-11 flex-1 rounded-full px-2 text-sm font-bold transition-colors ${mode === k ? "bg-brown text-white shadow-sm" : "text-brown"}`}>{label}</button>
              ))}
            </div>
          );
        })()}
        {panel && (
          <div className="card mx-1 mt-3 space-y-3 p-4 text-start">
            <TranslationPicker />
            <ReciterPicker />
            <button role="switch" aria-checked={tj} onClick={() => tajweedOn.set(!tj)} className="flex min-h-11 w-full items-center justify-between gap-3 text-start">
              <span><span className="block text-sm">{lang === "ar" ? "ألوان التجويد" : "Tajweed colours"}</span><span className="block text-xs text-muted">{lang === "ar" ? "تلوين أحكام التلاوة في النص" : "Colour the recitation rules in the text"}</span></span>
              <span aria-hidden className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${tj ? "bg-brown" : "bg-beige"}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${tj ? "start-[22px]" : "start-0.5"}`} /></span>
            </button>
            {translation && (
              <button role="switch" aria-checked={shareTr} onClick={() => shareWithTranslation.set(!shareTr)} className="flex min-h-11 w-full items-center justify-between gap-3 text-start">
                <span><span className="block text-sm">{lang === "ar" ? "الترجمة في صورة المشاركة" : "Translation on the share image"}</span></span>
                <span aria-hidden className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${shareTr ? "bg-brown" : "bg-beige"}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${shareTr ? "start-[22px]" : "start-0.5"}`} /></span>
              </button>
            )}
            <div>
              <p className="mb-2 text-sm">{t("fontSize")}</p>
              <div className="flex items-center gap-3" dir="ltr">
                <button onClick={() => setStep(fontStep - 1)} disabled={fontStep === 0} aria-label={t("smaller")} className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/40 text-lg font-bold text-brown disabled:opacity-40">A−</button>
                <div className="flex flex-1 justify-center gap-1.5" aria-hidden>{FONT_STEPS.map((_, i) => <span key={i} className={`h-1.5 w-6 rounded-full ${i <= fontStep ? "bg-gold" : "bg-beige"}`} />)}</div>
                <button onClick={() => setStep(fontStep + 1)} disabled={fontStep === FONT_STEPS.length - 1} aria-label={t("larger")} className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/40 text-lg font-bold text-brown disabled:opacity-40">A+</button>
              </div>
            </div>
            <BrightnessSlider />
          </div>
        )}
      </header>

      {tj && <TajweedColourStyle />}
      {tj && (
        <div className="card mx-4 mb-2 px-3 py-2">
          {tjState.status === "error" ? (
            <p role="status" className="text-xs text-muted">{lang === "ar" ? "تعذّر تحميل ألوان التجويد، النص الأصلي ظاهر." : "Could not load tajweed colours, plain text is shown."} <button onClick={tjRetry} className="font-bold text-brown underline">{t("retry")}</button></p>
          ) : (
            <details>
              <summary className="min-h-11 cursor-pointer py-1 text-xs font-bold text-brown">{lang === "ar" ? "دليل ألوان التجويد" : "Tajweed colour guide"}{tjState.status !== "ready" && <span className="ms-2 font-normal text-muted">{t("loading")}</span>}</summary>
              <div className="pb-2 pt-1">
                <TajweedLegend lang={lang} />
                <button type="button" onClick={() => { setColourSheet(true); setTimeout(() => document.getElementById("a2")?.scrollIntoView({ block: "start" }), 60); }}
                  className="mt-1 flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-gold/30 px-3 text-xs font-bold text-brown">
                  <span>{lang === "ar" ? "الإعدادات" : "Settings"}</span>
                  <span aria-hidden className="text-gold-dark">{lang === "ar" ? "‹" : "›"}</span>
                </button>
              </div>
            </details>
          )}
        </div>
      )}
      {colourSheet && createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/20" role="dialog" aria-modal="true"
          aria-label={lang === "ar" ? "ألوان القواعد" : "Rule colours"} onClick={() => setColourSheet(false)}>
          <div className="max-h-[58vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-card pb-3 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-gold/20 bg-card px-4 py-2">
              <span className="min-w-0">
                <p className="text-sm font-bold text-brown">{lang === "ar" ? "ألوان القواعد" : "Rule colours"}</p>
                {/* the sheet edits the theme on screen, and the panel that used to say so is not shown inside it */}
                <p className="text-xs text-muted">{theme === "dark"
                  ? (lang === "ar" ? "بتتعدل في الوضع الداكن" : "Editing the dark theme")
                  : (lang === "ar" ? "بتتعدل في الوضع الفاتح" : "Editing the light theme")}</p>
              </span>
              <button type="button" onClick={() => setColourSheet(false)} aria-label={lang === "ar" ? "إغلاق" : "Close"}
                className="grid size-9 shrink-0 place-items-center rounded-full border border-gold/40 text-brown">✕</button>
            </div>
            <TajweedColourEditor bare />
          </div>
        </div>, document.body)}
      <AsyncView state={state} retry={retry}>
        {({ ar, en, bismillah, bisEn, missing }) => (
          <>
            {memo && <MemorizePanel surah={n} count={ar.numberOfAyahs} hide={hide} setHide={(v) => { setHide(v); setShownAyah(null); }} />}
            {missing && <p role="status" className="card mx-4 mb-2 px-3 py-2 text-center text-xs text-muted">{t("transMissing")}</p>}
            {n !== 9 && (
              <div id="bis" className={`bis-frame mx-4 my-4 px-4 py-4 text-center ${here && n === 1 && player.index === 0 && player.playing ? "bg-gold/20" : "bg-card/70"}`}>
                <p lang="ar" dir="rtl" className="quran-text text-[26px] leading-[2] text-ink"><TajweedText text={bismillah} marked={tjData?.[1].ayahs[0]?.text} /></p>
                {bisEn && <p lang={translation?.lang} dir={translation?.dir} className="mt-1 text-sm text-muted">{bisEn}</p>}
              </div>
            )}
            {mushaf && !memo ? (
              <div lang="ar" dir="rtl" className="quran-text mx-4 mb-4 rounded-2xl border border-gold/30 bg-card/70 px-4 text-justify text-ink" style={ruled(Math.round(size * 0.82))}>
                {ar.ayahs.filter((a) => !(n === 1 && a.numberInSurah === 1)).map((a) => (
                  <span key={a.number} id={`a${a.numberInSurah}`} data-ayah={a.numberInSurah} style={RULED_INLINE} {...press(a.numberInSurah)} className={`scroll-mt-4 box-decoration-clone rounded-lg px-1.5 transition-colors ${{ sel: "bg-gold/55", play: "bg-gold/40", read: "bg-gold/25", "": "" }[hl(a.numberInSurah)]}`}>
                    <TajweedText text={stripBismillah(a, n, bismillah)} marked={tjData?.[0].ayahs[a.numberInSurah - 1]?.text} />{" "}
                    <span className="inline-block align-middle" style={RULED_INLINE}><OrnamentNumber n={a.numberInSurah.toLocaleString("ar-EG")} size={Math.round(size * 0.82 * 1.1)} /></span>{" "}
                  </span>
                ))}
              </div>
            ) : (
            <ol className="mx-4">
              {ar.ayahs.filter((a) => !(n === 1 && a.numberInSurah === 1)).map((a, i) => (
                <li key={a.number} id={`a${a.numberInSurah}`} data-ayah={a.numberInSurah} className={`scroll-mt-4 rounded-xl px-2 py-5 transition-colors ${i ? "border-t border-gold/30" : ""} ${{ sel: "bg-gold/30", play: "bg-gold/15", read: "bg-gold/10", "": "" }[hl(a.numberInSurah)]}`}>
                  <p lang="ar" dir="rtl" className={`quran-text text-right text-ink transition-[filter] ${hide && shownAyah !== a.numberInSurah ? "cursor-pointer select-none blur-md" : ""}`} style={{ fontSize: size, lineHeight: 2.1 }}
                    onClick={hide ? () => setShownAyah(shownAyah === a.numberInSurah ? null : a.numberInSurah) : undefined}>
                    <TajweedText text={stripBismillah(a, n, bismillah)} marked={tjData?.[0].ayahs[a.numberInSurah - 1]?.text} />{" "}
                    <span className="inline-block align-middle"><OrnamentNumber n={a.numberInSurah.toLocaleString("ar-EG")} size={Math.round(size * 1.15)} /></span>
                  </p>
                  <div className="mt-1 flex flex-nowrap items-center justify-between text-brown" dir="ltr">
                    <button aria-label={t("play")} onClick={() => { here ? player.playAyah(a.numberInSurah - 1) : player.playSurah(n, a.numberInSurah - 1); }} className="grid h-11 min-w-0 flex-1 place-items-center rounded-full"><IconPlay className="size-4" /></button>
                    <button aria-label={mem[n]?.includes(a.numberInSurah) ? t("memUnmark") : t("memMark")} aria-pressed={!!mem[n]?.includes(a.numberInSurah)} onClick={() => memorized.toggle(n, a.numberInSurah)}
                      className={`grid h-11 min-w-0 flex-1 place-items-center rounded-full ${mem[n]?.includes(a.numberInSurah) ? "text-green" : ""}`}><IconCheck className="size-[18px]" on={!!mem[n]?.includes(a.numberInSurah)} /></button>
                    <button aria-label={t("tafsir")} aria-pressed={taf.open.includes(a.numberInSurah)} onClick={() => toggleTaf(a.numberInSurah)} className={`grid h-11 shrink-0 place-items-center whitespace-nowrap rounded-full px-2 text-[13px] font-bold ${taf.open.includes(a.numberInSurah) ? "text-green" : ""}`}>{t("tafsir")}</button>
                    <button aria-label={t("copy")} onClick={() => copyAyah(stripBismillah(a, n, bismillah), a.numberInSurah, ar.name)} className="grid h-11 shrink-0 place-items-center whitespace-nowrap rounded-full px-2 text-[13px] font-bold">{t("copy")}</button>
                    <button aria-label={lang === "ar" ? "مشاركة كصورة" : "Share as image"} disabled={sharing} onClick={() => shareAyah(stripBismillah(a, n, bismillah), a.numberInSurah, ar.name, en?.ayahs[a.numberInSurah - 1]?.text)} className="grid h-11 shrink-0 place-items-center whitespace-nowrap rounded-full px-2 text-[13px] font-bold disabled:opacity-50">{lang === "ar" ? "مشاركة" : "Share"}</button>
                    {(() => { const on = favs.ayahs.some((f) => f.surah === n && f.ayah === a.numberInSurah); return (
                      <button aria-label={on ? t("removeFav") : t("addFav")} aria-pressed={on} onClick={() => favorites.toggleAyah({ surah: n, ayah: a.numberInSurah, name: ar.name })} className="grid h-11 min-w-0 flex-1 place-items-center rounded-full"><IconBookmarkFill className="size-[18px]" on={on} /></button>); })()}
                  </div>
                  {taf.open.includes(a.numberInSurah) && (
                    <div className="mt-2 rounded-xl border border-gold/30 bg-card/70 p-3 text-start text-ink" style={ruled(15, 2.2)} dir="rtl" lang="ar" role="status">
                      <span className="block text-xs font-bold text-brown">{t("tafsirTitle")}</span>
                      {taf.text === "load" || taf.text === null ? t("loading") : taf.text === "err"
                        ? <span>{t("tafsirFail")} <button onClick={loadTaf} className="font-bold text-brown underline">{t("retry")}</button></span>
                        : taf.text[a.numberInSurah - 1]}
                    </div>)}
                  {en && <p lang={translation?.lang} dir={translation?.dir} className="mt-2 text-start leading-relaxed text-muted" style={{ fontSize: Math.max(14, Math.round(size * 0.5)) }}>{en.ayahs[a.numberInSurah - 1]?.text}</p>}
                </li>
              ))}
            </ol>
            )}
          </>
        )}
      </AsyncView>
      {ready && <SurahNav n={n} />}
      </div>
      {sel !== null && ready && mushaf && !memo && (() => {
        const a = ready.ar.ayahs[sel - 1]; if (!a) return null;
        const txt = stripBismillah(a, n, ready.bismillah), on = favs.ayahs.some((f) => f.surah === n && f.ayah === sel);
        const bt = "min-h-11 flex-1 rounded-full border border-gold/50 px-2 text-sm font-bold text-brown";
        return (
          <div role="dialog" aria-label={lang === "ar" ? `الآية ${arNum(sel)}` : `Verse ${sel}`} className="fixed inset-x-3 z-40 mx-auto max-w-[456px] rounded-2xl border border-gold/40 bg-card p-4 shadow-card" style={{ bottom: "calc(max(env(safe-area-inset-bottom, 0px), 24px) + 56px)" }} dir={lang === "ar" ? "rtl" : "ltr"}>
            <div className="flex items-start justify-between gap-3">
              <p lang="ar" dir="rtl" className="quran-text line-clamp-2 flex-1 text-lg leading-8 text-ink">{txt}</p>
              <button type="button" onClick={() => setSel(null)} aria-label={lang === "ar" ? "إغلاق" : "Close"} className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/40 text-brown">×</button>
            </div>
            <p className="mt-1 text-xs text-muted">{ready.ar.name} · {lang === "ar" ? `الآية ${sel.toLocaleString("ar-EG")}` : `Verse ${sel}`}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={bt} onClick={() => { here ? player.playAyah(sel - 1) : player.playSurah(n, sel - 1); }}>{t("play")}</button>
              <button type="button" className={bt} aria-pressed={on} onClick={() => favorites.toggleAyah({ surah: n, ayah: sel, name: ready.ar.name })}>{lang === "ar" ? (on ? "✓ مفضلة" : "مفضلة") : (on ? "✓ Saved" : "Save")}</button>
              <button type="button" className={bt} aria-pressed={taf.open.includes(sel)} onClick={() => toggleTaf(sel)}>{t("tafsir")}</button>
              <button type="button" className={bt} onClick={() => copyAyah(txt, sel, ready.ar.name)}>{t("copy")}</button>
              <button type="button" className={bt} disabled={sharing} onClick={() => shareAyah(txt, sel, ready.ar.name, undefined)}>{lang === "ar" ? "مشاركة" : "Share"}</button>
            </div>
            {taf.open.includes(sel) && (
              <div className="mt-3 max-h-48 overflow-y-auto rounded-xl border border-gold/30 p-3 text-sm leading-7 text-ink" dir="rtl" lang="ar" role="status">
                <span className="mb-1 block text-xs font-bold text-brown">{t("tafsirTitle")}</span>
                {taf.text === "load" || taf.text === null ? t("loading") : taf.text === "err"
                  ? <span>{t("tafsirFail")} <button onClick={loadTaf} className="font-bold text-brown underline">{t("retry")}</button></span>
                  : taf.text[sel - 1]}
              </div>)}
          </div>
        );
      })()}
      {note && <div role="status" className="fixed inset-x-0 bottom-24 z-30 mx-auto w-fit rounded-full bg-brown px-4 py-2 text-sm text-white shadow-card">{note}</div>}
      <MiniPlayer />
    </main>
  );
}

/** At the end of a surah: go straight to the next one (or the previous one) without going back to the list. */
function SurahNav({ n }: { n: number }) {
  const { lang } = useI18n();
  const [list] = useAsync(() => quranService.listSurahs(), []);
  const name = (k: number) => (list.status === "ready" ? list.data.find((x) => x.number === k)?.name : undefined);
  const cls = "card flex min-h-14 flex-1 flex-col items-center justify-center px-3 py-2 text-center";
  return (
    <nav aria-label={lang === "ar" ? "التنقل بين السور" : "Surah navigation"} className="mx-4 mt-6 flex gap-3">
      {n < 114 ? (
        <Link to={`/surah/${n + 1}`} replace className={cls}>
          <span className="text-xs text-muted">{lang === "ar" ? "السورة التالية" : "Next surah"}</span>
          <span className="quran-text text-lg text-brown">{name(n + 1) ?? (lang === "ar" ? `السورة ${arNum(n + 1)}` : `Surah ${n + 1}`)}</span>
        </Link>
      ) : <span className="flex-1" />}
      {n > 1 ? (
        <Link to={`/surah/${n - 1}`} replace className={cls}>
          <span className="text-xs text-muted">{lang === "ar" ? "السورة السابقة" : "Previous surah"}</span>
          <span className="quran-text text-lg text-brown">{name(n - 1) ?? (lang === "ar" ? `السورة ${arNum(n - 1)}` : `Surah ${n - 1}`)}</span>
        </Link>
      ) : <span className="flex-1" />}
    </nav>
  );
}
