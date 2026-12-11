import { useEffect, useState } from "react";
import { ruled } from "../../shared/lib/ruled";
import { daysGenAr, pagesAr } from "../../shared/lib/arCount";
import { Link } from "react-router-dom";
import AsyncView from "../../shared/components/AsyncView";
import { useL } from "../../shared/components/SubPage";
import { useAsync } from "../../shared/hooks/useAsync";
import { ayahService, quranService, lastRead } from "../quran/quranService";
import { FIVE, dateKey, prayerLog, prayerLogTrimmed, togglePrayed, type Five } from "../prayer/log";
import { daysAr } from "../more/lib/khatma";
import { hadj, hijri } from "../more/lib/hijri";
import { duaOfToday } from "../more/lib/duas";
import { IconShare } from "../../shared/components/Icons";
import { shareAyahCard, shareWithTranslation, type CardInput } from "../quran/shareCard";
import { settings } from "../settings/settings";
import { khatma, pagesOf, streaks, dayDate, placeInPortion, todayPortion } from "../more/lib/khatma";
import { useFavorites } from "../quran/favorites";
import CityPicker from "../prayer/CityPicker";
import { cityLabel } from "../prayer/cities";
import { dayKey, ddmmyyyy, ensureDays, fmtClock, fmtTime, secondsNow, toMinutes, usePrayerStore, type Day } from "../prayer/prayer";

const NAMES: Record<Five, [string, string]> = { Fajr: ["الفجر", "Fajr"], Dhuhr: ["الظهر", "Dhuhr"], Asr: ["العصر", "Asr"], Maghrib: ["المغرب", "Maghrib"], Isha: ["العشاء", "Isha"] };

/** Next prayer, its time and a live countdown. Reads only the times saved by the prayer screen: Home never asks for location. */
export function NextPrayerHero() {
  const { L, lang } = useL();
  const s = usePrayerStore();
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => { if (document.visibilityState === "visible") tick((n) => n + 1); }, 1000); return () => clearInterval(id); }, []);
  const today: Day | undefined = s.loc ? s.days[dayKey(s.loc, s.method, ddmmyyyy(0))] : undefined;
  const tomorrow: Day | undefined = s.loc ? s.days[dayKey(s.loc, s.method, ddmmyyyy(1))] : undefined;
  const need = s.loc ? `${s.loc.lat},${s.loc.lon},${s.method},${s.school},${s.adj},${ddmmyyyy(0)}` : "";
  const [net, setNet] = useState<"ok" | "failed">("ok");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!s.loc || today) return;
    const ctl = new AbortController(); setNet("ok");
    ensureDays(ctl.signal).catch((e) => { if (e?.name !== "AbortError") setNet("failed"); });
    return () => ctl.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [need, attempt]);
  if (!s.loc) {
    return (
      <section className="hero" aria-label={L("مواقيت الصلاة", "Prayer times")}>
        <span className="block text-center text-xs opacity-80">{L("مواقيت الصلاة", "Prayer times")}</span>
        <span className="mb-3 mt-1 block text-center text-lg font-bold">{L("اختر مدينتك لعرض المواقيت", "Pick your city to see prayer times")}</span>
        <CityPicker tone="dark" />
      </section>
    );
  }
  if (!today) {
    return (
      <div className="hero" role="status">
        <span className="block text-xs opacity-80">{L("الصلاة القادمة", "Next prayer")} · {cityLabel(s.loc, lang)}</span>
        {net === "failed"
          ? (<><span className="mt-1 block text-base font-bold">{L("تعذّر حساب المواقيت. أعد المحاولة.", "Could not calculate the prayer times. Try again.")}</span>
              <button onClick={() => setAttempt((n) => n + 1)} className="mt-3 min-h-11 rounded-full bg-white/15 px-5 py-1.5 text-sm">{L("إعادة المحاولة", "Retry")}</button></>)
          : <span className="mt-1 block text-base">{L("جارٍ تحميل المواقيت...", "Loading prayer times...")}</span>}
      </div>
    );
  }
  const now = secondsNow(today.tz);
  const list = FIVE.map((p) => ({ p, at: toMinutes(today.timings[p]) * 60 }));
  const hit = list.find((x) => x.at > now);
  const nextP: Five = hit ? hit.p : "Fajr";
  const nextTime = hit ? today.timings[hit.p] : (tomorrow?.timings.Fajr ?? today.timings.Fajr);
  const left = hit ? hit.at - now : 86400 - now + toMinutes(nextTime) * 60;
  const before = [...list].reverse().find((x) => x.at <= now);
  const prevAt = before ? before.at : toMinutes(today.timings.Isha) * 60 - 86400;
  const nextAt = now + left;
  const pct = Math.min(100, Math.max(0, ((now - prevAt) / (nextAt - prevAt)) * 100));
  return (
    <>
    {/* Spoken once per prayer (and once in the last minute), not every second: the visible countdown is a silent timer */}
    <span className="sr-only" role="status" aria-live="polite">{left <= 60 ? L(`باقي أقل من دقيقة على ${NAMES[nextP][0]}`, `Less than a minute until ${NAMES[nextP][1]}`) : L(`الصلاة القادمة ${NAMES[nextP][0]} الساعة ${fmtTime(nextTime, lang)}`, `Next prayer ${NAMES[nextP][1]} at ${fmtTime(nextTime, lang)}`)}</span>
    <Link to="/prayer" className="hero" aria-label={L("الصلاة القادمة", "Next prayer")}>
      <span className="h-label block">{L("الصلاة القادمة", "Next prayer")}{!hit ? L(" · غدًا", " · tomorrow") : ""}{s.loc?.city ? ` · ${cityLabel(s.loc, lang)}` : ""}</span>
      <span className="h-name block">{L(...NAMES[nextP])}</span>
      <span className="h-time block">{fmtTime(nextTime, lang)}</span>
      <span className="h-cd" role="timer" aria-live="off">{L("باقي", "in")} <span dir="ltr" className="tabular-nums" style={{ unicodeBidi: "isolate" }}>{fmtClock(left, lang)}</span></span>
      <span className="h-prog block"><span style={{ width: `${pct}%` }} /></span>
    </Link>
    </>
  );
}

/** Today's five check-ins and the last seven days. */
export function WeekCard() {
  const { L, lang, nf } = useL();
  const log = prayerLog.use();
  const trimmed = prayerLogTrimmed.use();
  const todayDone = log[dateKey()] ?? [];
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  return (
    <section className="card mx-4 mt-3 p-4" aria-label={L("صلواتك في آخر ٧ أيام", "Your prayers, last 7 days")}>
      <h2 className="sec-h mb-1 text-sm font-bold text-ink">{L("صلواتك في آخر ٧ أيام", "Your prayers, last 7 days")}</h2>
      {/* the log keeps two months; say so, and say what has already gone, instead of dropping it in silence */}
      <p className="mb-3 text-[13px] text-muted">{trimmed > 0
        ? L(`السجل بيحفظ آخر شهرين، واتمسح ${daysGenAr(trimmed)} أقدم.`, `The log keeps the last two months; ${trimmed} older day(s) have been removed.`)
        : L("السجل بيحفظ آخر شهرين. الأقدم من كده بيتمسح.", "The log keeps the last two months. Anything older is removed.")}</p>
      <div className="mb-3 grid grid-cols-5 gap-1.5">
        {FIVE.map((p) => {
          const on = todayDone.includes(p);
          return (
            <button key={p} onClick={() => { togglePrayed(p); navigator.vibrate?.(15); }} aria-pressed={on}
              className={`min-h-11 rounded-xl border py-2 text-xs font-semibold ${on ? "border-green bg-green text-white" : "border-line bg-bg text-ink"}`}>{L(...NAMES[p])}</button>
          );
        })}
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {days.map((d) => {
          const c = (log[dateKey(d)] ?? []).length;
          return (
            <div key={dateKey(d)} className="text-[11px] text-muted">
              {d.toLocaleDateString(lang === "ar" ? "ar-EG" : "en", { weekday: "short" })}
              <span className={`mx-auto mt-1 grid size-8 place-items-center rounded-full border text-sm font-bold ${c === 5 ? "border-green bg-green text-white" : c ? "border-gold bg-gold/15 text-brown" : "border-line text-muted"}`}>{nf(c)}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Small share icon pinned to a card corner. Shares the text as a designed image; the image text is the API text as-is. */
export function ShareCorner({ input }: { input: () => Promise<CardInput> }) {
  const { L } = useL();
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  return (
    <>
      <button disabled={busy} aria-label={L("مشاركة", "Share")} title={L("مشاركة كصورة", "Share as image")} onClick={async () => { setBusy(true); try { const r = await shareAyahCard(await input()); setMsg(r === "downloaded" ? L("تم تنزيل الصورة", "Image downloaded") : ""); } catch { setMsg(L("تعذّر إنشاء الصورة، حاول مرة أخرى", "Could not make the image")); } setBusy(false); setTimeout(() => setMsg(""), 2500); }}
        className="absolute left-1 top-1 grid size-11 place-items-center rounded-full text-brown active:bg-beige disabled:opacity-50">
        <IconShare className="size-5" />
      </button>
      {msg && <p role="status" className="text-xs text-muted">{msg}</p>}
    </>
  );
}

/** The translation of an ayah for its share card, when the setting is on and a translation is chosen. */
export async function cardTranslation(global: number): Promise<CardInput["translation"]> {
  const tid = settings.get().translation;
  if (!tid || !shareWithTranslation.get()) return null;
  try { return { text: (await ayahService.getAyahIn(global, tid.id)).text, dir: tid.dir === "rtl" ? "rtl" as const : "ltr" as const }; } catch { return null; }
}

/** One supplication from the Quran a day. Only the reference is chosen here, the text comes from the bundled Quran data. */
export function DuaCard() {
  const { L, nf } = useL();
  const [s, a] = duaOfToday();
  const [state, retry] = useAsync(() => ayahService.getAyahRef(s, a), []);
  return (
    <section className="card relative mx-4 mt-3 p-4 text-center" style={{ borderColor: "color-mix(in srgb, var(--gold) 60%, transparent)" }}>
      <h2 className="mb-2 text-sm font-bold text-brown">{L("دعاء اليوم", "Dua of the day")}</h2>
      <AsyncView state={state} retry={retry}>
        {(x) => (
          <>
            <p lang="ar" dir="rtl" className="quran-text text-ink" style={ruled(22, 2.3)}>{x.text}</p>
            <p className="mt-1 text-xs text-muted">{L("من القرآن", "From the Quran")} · {x.surah.name} · {nf(x.numberInSurah)}</p>
            <ShareCorner input={async () => ({ text: x.text, surahName: x.surah.name, ayah: x.numberInSurah, translation: await cardTranslation(x.number) })} />
            <Link to="/more/duas" className="mt-1 inline-flex min-h-11 items-center px-2 text-xs font-semibold text-brown underline">{L("كل الأدعية", "All supplications")}</Link>
          </>
        )}
      </AsyncView>
    </section>
  );
}

/** Today's khatma portion with progress, streak and a button that continues where the reader stopped. */
export function KhatmaCard() {
  const { L, nf, lang } = useL();
  const plan = khatma.use();
  const [state] = useAsync(() => quranService.listSurahs(), []);
  if (!plan) {
    return (
      <Link to="/khatma" className="card mx-4 mt-3 flex items-center gap-3 p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-beige text-xl text-gold-dark" aria-hidden>❖</span>
        <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{L("ابدأ ختمتك", "Start your khatma")}</span><span className="block text-xs text-muted">{L("اختر المدة ونقسّم لك الورد اليومي", "Pick a duration and we split the daily reading")}</span></span>
        <span className="text-gold-dark" aria-hidden>‹</span>
      </Link>
    );
  }
  if (state.status !== "ready" || !state.data) return null;
  const counts = state.data.map((x) => x.numberOfAyahs);
  const today = todayPortion(counts, plan);
  const pct = Math.round((plan.done.length / plan.days) * 100), { cur } = streaks(plan);
  const R = 30, C = 2 * Math.PI * R;
  // a Ramadan plan made before Ramadan has no reading today: say so, instead of asking for a day that does not exist
  if (!today) {
    const first = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en", { weekday: "long", day: "numeric", month: "long" }).format(dayDate(plan, 0));
    return (
      <Link to="/khatma" className="card mx-4 mt-3 flex items-center gap-3 p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-beige text-xl text-gold-dark" aria-hidden>❖</span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-muted">{L(`ختمة ${daysGenAr(plan.days)}`, `${plan.days}-day khatma`)}</span>
          <span className="block font-bold text-ink">{L("الخطة لم تبدأ بعد", "The plan has not started yet")}</span>
          <span className="block text-xs text-muted">{L(`أول ورد يوم ${first}`, `First reading on ${first}`)}</span>
        </span>
        <span className="text-gold-dark" aria-hidden>‹</span>
      </Link>
    );
  }
  const { di, pt } = today;
  const set = new Set(plan.done), done = set.has(di);
  const name = (n: number) => state.data![n - 1].name;
  const lr = lastRead.get();
  const place = placeInPortion(counts, plan.days, di, lr);
  // inside today's run, or past its end: the reader has this day behind them either way
  const inside = place.inside || place.past;
  const left = place.past ? 0 : place.inside ? pagesOf(place.endPos - place.here) : pagesOf(pt.count);
  const go = inside && lr ? `/surah/${lr.surah}#a${lr.ayah}` : `/surah/${pt.from.surah}#a${pt.from.ayah}`;
  return (
    <div className="card mx-4 mt-3 p-4">
      <Link to="/khatma" className="flex items-center gap-3">
        <span className="relative size-[74px] shrink-0">
          <svg viewBox="0 0 74 74" className="size-[74px] -rotate-90" aria-hidden><circle cx="37" cy="37" r={R} fill="none" stroke="var(--beige)" strokeWidth="7" /><circle cx="37" cy="37" r={R} fill="none" stroke="var(--gold)" strokeWidth="7" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} /></svg>
          <span className="absolute inset-0 grid place-items-center text-sm font-bold text-brown">{nf(pct)}٪</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-muted">{L(`ورد اليوم · يوم ${nf(di + 1)} من ${nf(plan.days)}`, `Today's reading · day ${di + 1} of ${plan.days}`)}</span>
          <span className="block font-bold leading-6 text-ink">{name(pt.from.surah)} {nf(pt.from.ayah)} – {name(pt.to.surah)} {nf(pt.to.ayah)}</span>
          <span className="block text-xs text-muted">{done ? L("أتممت ورد اليوم ✓", "Done for today ✓") : L(`حوالي ${pagesAr(pagesOf(pt.count))} · المتبقي نحو ${pagesAr(left)}`, `About ${pagesOf(pt.count)} pages · about ${left} left`)}</span>
        </span>
      </Link>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="rounded-full border border-gold/50 bg-beige px-3 py-0.5 text-xs font-bold text-[#7a5a1e]">{L(daysAr(cur), `${cur}-day streak`)}</span>
        <span className="text-xs text-muted">{L(`أتممت ${nf(plan.done.length)} من ${nf(plan.days)} يومًا`, `${plan.done.length} of ${plan.days} days done`)}</span>
      </div>
      <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2">
        <Link to={go} className="flex min-h-12 flex-col items-center justify-center rounded-2xl bg-brown px-3 py-1.5 text-center text-white">
          <span className="text-sm font-bold leading-5">{inside && lr ? L("متابعة", "Continue") : L("ورد اليوم", "Open")}</span>
          {inside && lr && <span className="max-w-full text-[11px] leading-4 opacity-80">{name(lr.surah)} · {L("آية", "ayah")} {nf(lr.ayah)}</span>}
        </Link>
        <button type="button" onClick={() => khatma.set({ ...plan, done: done ? plan.done.filter((x) => x !== di) : [...plan.done, di] })} className="min-h-12 rounded-2xl border-[1.5px] border-brown px-2 py-1 text-center text-sm font-bold text-brown">{done ? L("تراجع", "Undo") : L("أتممت اليوم", "Done today")}</button>
      </div>
    </div>
  );
}

/** A short list of the latest saved verses and surahs, hidden until there is something saved. */
export function FavoritesCard() {
  const { L, nf } = useL();
  const f = useFavorites();
  const items = [
    ...f.ayahs.map((a) => ({ k: `a${a.surah}:${a.ayah}`, label: `${a.name} · ${L("آية", "ayah")} ${nf(a.ayah)}`, to: `/surah/${a.surah}#a${a.ayah}` })),
    ...f.surahs.map((s) => ({ k: `s${s.surah}`, label: s.name, to: `/surah/${s.surah}` })),
  ].slice(0, 3);
  if (!items.length) return null;
  return (
    <section className="card mx-4 mt-3 p-4" aria-label={L("المفضلة", "Favorites")}>
      <div className="flex items-center justify-between"><h2 className="text-sm font-bold text-ink">{L("المفضلة", "Favorites")}</h2><Link to="/favorites" className="text-xs font-bold text-gold-dark underline">{L("عرض الكل", "See all")}</Link></div>
      <ul className="mt-2 divide-y divide-line">
        {items.map((i) => <li key={i.k}><Link to={i.to} className="flex min-h-11 items-center justify-between gap-3 text-sm text-ink"><span>{i.label}</span><span className="text-gold-dark" aria-hidden>‹</span></Link></li>)}
      </ul>
    </section>
  );
}


/** Monday and Thursday: one reminder that opens with the app on those days and stays dismissed for that day. The card on the
    home screen stays as it is; this is the same words, shown once, because the owner asked for a popup. */
export function FastDayPopup() {
  const { L } = useL();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const d = new Date(), w = d.getDay();
    if (w !== 1 && w !== 4) return;
    try { if (localStorage.getItem(`qk.fastPop.${dateKey(d)}`)) return; } catch { /* storage blocked: show once per open */ }
    setShow(true);
  }, []);
  if (!show) return null;
  const close = () => { try { localStorage.setItem(`qk.fastPop.${dateKey(new Date())}`, "1"); } catch { /* nothing */ } setShow(false); };
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-6" role="dialog" aria-modal="true" aria-labelledby="fast-h">
      <div className="card w-full max-w-sm p-5 text-center">
        <h2 id="fast-h" className="kufi text-lg text-brown">{L("الاثنين والخميس", "Monday and Thursday")}</h2>
        <p className="mt-2 text-sm leading-7 text-ink">{L("يُستحب صيامهما، وفيهما تُعرض الأعمال على الله.", "Fasting them is recommended; deeds are presented to Allah on these days.")}</p>
        <button type="button" onClick={close} className="mt-4 min-h-11 rounded-full bg-brown px-6 text-sm font-semibold text-white">{L("تمام", "Got it")}</button>
      </div>
    </div>
  );
}

/** Today's six times with a check for each of the five prayers. The current prayer is highlighted. */
// Each note shows only on its own day (device local day). Several can apply at once, so they stack. Hidden otherwise.
export function DayNote() {
  const { L } = useL();
  const now = new Date(), h = hijri(now, hadj.use()), w = now.getDay();
  const notes: [string, string, string, string][] = [];
  if (h.m === 9) notes.push(["شهر رمضان", "Ramadan", "صيام وقيام وختمة. اقرأ وردك قبل الفجر.", "Fasting, night prayer and a khatma. Read your portion before Fajr."]);
  if (w === 5) notes.push(["يوم الجمعة", "Friday", "اقرأ سورة الكهف، وأكثر من الصلاة على النبي، وفيه ساعة إجابة.", "Read Surat al-Kahf, send many blessings on the Prophet, and there is an hour of answered prayer."]);
  if ([13, 14, 15].includes(h.d)) notes.push(["من الأيام البيض", "The white days", "يُستحب صيام اليوم الثالث عشر والرابع عشر والخامس عشر من كل شهر هجري.", "Fasting the 13th, 14th and 15th of each Hijri month is recommended."]);
  if (w === 1 || w === 4) notes.push(["الاثنين والخميس", "Monday and Thursday", "يُستحب صيامهما، وفيهما تُعرض الأعمال على الله.", "Fasting them is recommended; deeds are presented to Allah on these days."]);
  return (
    <>
      {notes.map(([ta, te, ba, be]) => (
        <section key={ta} className="card mx-4 mt-3 p-4">
          <h2 className="sec-h mb-1 text-sm font-bold text-brown">{L(ta, te)}</h2>
          <p className="text-sm leading-relaxed text-ink">{L(ba, be)}</p>
        </section>
      ))}
    </>
  );
}
