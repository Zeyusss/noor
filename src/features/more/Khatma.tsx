import { useEffect, useState } from "react";
import { arNum } from "../../shared/lib/bidi";
import { Link } from "react-router-dom";
import SubPage, { useL } from "../../shared/components/SubPage";
import AsyncView from "../../shared/components/AsyncView";
import { useAsync } from "../../shared/hooks/useAsync";
import { quranService, lastRead } from "../quran/quranService";
import { khatma, planToday, portion, pagesOf, streaks, missedDays, endDate, dayDate, ramadanPlan, daysAr, daysCountAr, placeInPortion, warnBeforeWipe, type Plan } from "./lib/khatma";
import { hadj } from "./lib/hijri";
import { isNative, askNotifications, openAppSettings, permissionState } from "../prayer/native";
import { pagesAr } from "../../shared/lib/arCount";
import { btn } from "./ui";
import { Switch } from "./settingsUi";
import { khatmaNotice, khatmaReminderState, reminderSwitch } from "./lib/khatmaReminder";
import { daysGenAr } from "../../shared/lib/arCount";

const PRESETS: [number, string, string][] = [[7, "٧ أيام", "7 days"], [15, "١٥ يوم", "15 days"], [30, "٣٠ يوم", "30 days"], [60, "٦٠ يوم", "60 days"], [90, "٩٠ يوم", "90 days"]];

export function Khatma() {
  const { L, nf, lang } = useL();
  const plan = khatma.use();
  const adj = hadj.use();
  const [state, retry] = useAsync(() => quranService.listSurahs(), []);
  // the reminder is a phone notification: without permission the switch would look on and nothing would arrive
  const [notif, setNotif] = useState<string | null>(null);
  const remindState = khatmaReminderState.use();
  const remindNotice = khatmaNotice(remindState, !!plan?.remind?.on, isNative, notif);
  const remindSwitch = reminderSwitch(isNative, !!plan?.remind?.on);
  const refreshNotif = () => { if (isNative) permissionState().then((r) => setNotif(r.notifications)).catch(() => {}); };
  useEffect(() => { refreshNotif(); const v = () => document.visibilityState === "visible" && refreshNotif(); document.addEventListener("visibilitychange", v); return () => document.removeEventListener("visibilitychange", v); }, []);
  const [pick, setPick] = useState<number | "ramadan" | "custom">(30);
  const [custom, setCustom] = useState("45");
  const [sel, setSel] = useState<number | null>(null);
  // a plan the user has worked on is never wiped or replaced by one tap: the two destructive actions ask first
  const [confirm, setConfirm] = useState<"cancel" | "new" | null>(null);
  const fmtFull = (d: Date) => new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en", { weekday: "long", day: "numeric", month: "long" }).format(d);
  const fmt = (d: Date) => new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en", { day: "numeric", month: "long" }).format(d);
  return (
    <SubPage title={L("خطة الختمة", "Khatma plan")}>
      <AsyncView state={state} retry={retry}>
        {(surahs) => {
          const counts = surahs.map((s) => s.numberOfAyahs);
          const total = counts.reduce((a, b) => a + b, 0);
          const name = (n: number) => surahs[n - 1].name;
          const start = (days: number, kind: Plan["kind"], from?: Date) => {
            const lr = lastRead.get();
            khatma.set({ days, start: (from ?? new Date()).toISOString(), done: [], kind, base: lr ? { surah: lr.surah, ayah: lr.ayah } : null, remind: plan?.remind });
          };
          const rp = ramadanPlan(adj);
          const days = pick === "ramadan" ? rp.days : pick === "custom" ? Math.min(365, Math.max(1, Number(custom) || 30)) : pick;
          const perDay = Math.ceil(total / days), pages = pagesOf(perDay);
          if (plan) {
            const di = planToday(plan), started = di >= 0, pt = started ? portion(counts, plan.days, di) : null, set = new Set(plan.done);
            const { cur, best } = streaks(plan), missed = missedDays(plan), pct = Math.round((plan.done.length / plan.days) * 100);
            const lr = lastRead.get();
            const place = placeInPortion(counts, plan.days, di, lr);
            // inside today's run, or past its end: either way the reader has this day behind them and the bar is full
            const inside = place.inside || place.past;
            const part = set.has(di) ? 100 : place.part;
            const go = pt ? (inside && lr ? `/surah/${lr.surah}#a${lr.ayah}` : `/surah/${pt.from.surah}#a${pt.from.ayah}`) : "";
            const week = started ? [6, 5, 4, 3, 2, 1, 0].map((b) => di - b) : [0, 1, 2, 3, 4, 5, 6];
            const selDay = sel !== null && sel >= 0 && sel < plan.days ? sel : di;
            const dayBtn = (k: number, big: boolean) => {
              const d = k >= 0 ? dayDate(plan, k) : null, ok = set.has(k), today = k === di, miss = k >= 0 && k < di && !ok, on = k === selDay;
              const circle = ok ? "bg-brown text-white" : today ? "border-2 border-gold text-gold-dark" : miss ? "bg-[#f4e3c8] font-bold text-[#7a4a10]" : "bg-beige text-muted";
              if (!d) return <span key={k} className="flex-1" />;
              const wd = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en", { weekday: lang === "ar" ? "narrow" : "short" }).format(d), dn = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en", { day: "numeric", month: "short" }).format(d);
              return (
                <button key={k} type="button" onClick={() => setSel(k)} aria-pressed={on} aria-label={`${L("يوم", "Day")} ${lang === "ar" ? arNum(k + 1) : k + 1} ${new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en", { weekday: "long" }).format(d)} ${dn}`} className={big ? `min-h-11 rounded-xl py-1 text-center ${on ? "bg-beige" : ""}` : `rounded-lg py-1 text-center ${on ? "ring-2 ring-brown" : ""}`}>
                  {big && <span className="block text-[10px] font-semibold text-ink">{wd}</span>}
                  <span className={`mx-auto my-1 grid ${big ? "size-8 text-sm" : "size-7 text-[11px]"} place-items-center rounded-full ${circle}`}>{ok ? "✓" : miss ? "!" : big ? "" : nf(k + 1)}</span>
                  {big && <span className="block text-[10px] text-muted">{nf(d.getDate())}</span>}
                </button>
              );
            };
            const mp = missed.length ? portion(counts, plan.days, missed[0]) : null;
            const missedPages = missed.reduce((a, k) => a + pagesOf(portion(counts, plan.days, k).count), 0);
            const R = 44, C = 2 * Math.PI * R;
            const setRemind = async (on: boolean, t = plan.remind?.t ?? "05:30") => {
              if (on && isNative) await askNotifications().catch(() => false);
              khatma.set({ ...plan, remind: { on, t } });
            };
            return (
              <div className="mx-4 space-y-3">
                <div className="card p-4 text-center">
                  <div className="relative mx-auto size-28">
                    <svg viewBox="0 0 100 100" className="size-28 -rotate-90" aria-hidden><circle cx="50" cy="50" r={R} fill="none" stroke="var(--beige)" strokeWidth="9" /><circle cx="50" cy="50" r={R} fill="none" stroke="var(--gold)" strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} /></svg>
                    <span className="absolute inset-0 grid place-items-center text-xl font-bold text-brown">{nf(pct)}{lang === "ar" ? "٪" : "%"}</span>
                  </div>
                  <p className="mt-2 font-bold text-ink">{started ? L(`ختمة ${daysGenAr(plan.days)} · يوم ${nf(di + 1)}`, `${plan.days}-day khatma · day ${di + 1}`) : L(`ختمة ${daysGenAr(plan.days)} · لم تبدأ بعد`, `${plan.days}-day khatma · not started yet`)}</p>
                  <p className="text-xs text-muted">{L(`ستنتهي بإذن الله يوم ${fmt(endDate(plan))}`, `Finishing, God willing, on ${fmt(endDate(plan))}`)}</p>
                  <p className="mt-2 flex flex-wrap justify-center gap-2 text-xs font-bold text-gold-dark">
                    <span className="rounded-full border border-gold/50 bg-beige px-3 py-0.5">{L(daysAr(cur), `${cur}-day streak`)}</span>
                    <span className="rounded-full border border-gold/50 bg-beige px-3 py-0.5">{L(`أطول سلسلة: ${daysCountAr(best)}`, `Best: ${best} days`)}</span>
                  </p>
                </div>
                {pt ? (
                  <div className="card p-4">
                    <p className="text-xs text-muted">{L("ورد اليوم", "Today's reading")}</p>
                    <p className="mt-0.5 font-bold text-ink">{L(`${name(pt.from.surah)} ${nf(pt.from.ayah)} إلى ${name(pt.to.surah)} ${nf(pt.to.ayah)} · حوالي ${pagesAr(pagesOf(pt.count))}`, `${name(pt.from.surah)} ${pt.from.ayah} to ${name(pt.to.surah)} ${pt.to.ayah} · about ${pagesOf(pt.count)} pages`)}</p>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-beige"><div className="h-full rounded-full bg-gold" style={{ width: `${part}%` }} /></div>
                    <p className="mt-1 text-xs text-muted">{set.has(di) ? L("أتممت ورد اليوم ✓", "Today's reading is done ✓") : inside && lr ? L(`قرأت حتى ${name(lr.surah)} ${nf(lr.ayah)} (يُحسب تلقائيًا)`, `Read up to ${name(lr.surah)} ${lr.ayah} (tracked automatically)`) : L("تُحتسب تلقائيًا عند وصولك إلى نهاية الورد", "It ticks by itself when you reach the end")}</p>
                    <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2">
                      <Link to={go} className={`${btn} !rounded-2xl text-center`}>{inside ? L("متابعة", "Continue") : L("افتح الورد", "Open")}</Link>
                      <button className="min-h-11 rounded-2xl border border-brown px-2 py-2 text-center text-sm font-semibold text-brown" onClick={() => khatma.set({ ...plan, done: set.has(di) ? plan.done.filter((x) => x !== di) : [...plan.done, di] })}>{set.has(di) ? L("تراجع", "Undo") : L("أتممت اليوم", "Done today")}</button>
                    </div>
                  </div>
                ) : (
                  <div className="card p-4 text-center">
                    <p className="text-xs text-muted">{L("الخطة لم تبدأ بعد", "The plan has not started yet")}</p>
                    <p className="mt-1 font-bold text-ink">{L(`أول ورد يوم ${fmtFull(dayDate(plan, 0))}`, `First reading on ${fmtFull(dayDate(plan, 0))}`)}</p>
                    <p className="mt-1 text-xs text-muted">{L("لن يُعلَّم أي يوم قبل تاريخ البداية.", "No day is marked before the start date.")}</p>
                  </div>
                )}
                {how(plan.days)}
                <div className="card p-4">
                  <div className="flex items-center justify-between"><p className="text-sm font-bold text-ink">{L("أيامك", "Your days")}</p><span className="text-xs text-muted">{L("اضغط على يوم لترى وِرده", "Tap a day to see its reading")}</span></div>
                  <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(2.25rem,1fr))] gap-0.5">
                    {week.map((k) => dayBtn(k, true))}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted" aria-label={L("دليل الألوان", "Legend")}>
                    <span className="flex items-center gap-1"><i className="grid size-4 place-items-center rounded-full bg-brown text-[9px] text-white">✓</i>{L("أتممته", "Done")}</span>
                    <span className="flex items-center gap-1"><i className="grid size-4 place-items-center rounded-full bg-[#f4e3c8] text-[9px] font-bold text-[#7a4a10]">!</i>{L("فاتتك", "Missed")}</span>
                    <span className="flex items-center gap-1"><i className="size-4 rounded-full border-2 border-gold" />{L("اليوم", "Today")}</span>
                    <span className="flex items-center gap-1"><i className="size-4 rounded-full bg-beige" />{L("قادم", "Upcoming")}</span>
                  </div>
                  {selDay >= 0 && (() => {
                    const sp = portion(counts, plan.days, selDay), d = dayDate(plan, selDay), ok = set.has(selDay), isToday = selDay === di, past = selDay < di;
                    const status = ok ? L("أتممته ✓", "Done ✓") : isToday ? L("اليوم", "Today") : past ? L("فاتتك", "Missed") : L("لم يحن بعد", "Upcoming");
                    return (
                      <div className="mt-3 rounded-2xl border border-line bg-beige/50 p-3">
                        <div className="flex items-center justify-between gap-2"><b className="text-sm text-ink">{L(`يوم ${nf(selDay + 1)} · ${fmtFull(d)}`, `Day ${selDay + 1} · ${fmtFull(d)}`)}</b><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${ok ? "bg-brown text-white" : past && !ok ? "bg-[#f4e3c8] text-[#7a4a10]" : "bg-card text-muted"}`}>{status}</span></div>
                        <p className="mt-1 text-sm text-ink">{L(`${name(sp.from.surah)} ${nf(sp.from.ayah)} إلى ${name(sp.to.surah)} ${nf(sp.to.ayah)} · حوالي ${pagesAr(pagesOf(sp.count))}`, `${name(sp.from.surah)} ${sp.from.ayah} to ${name(sp.to.surah)} ${sp.to.ayah} · about ${pagesOf(sp.count)} pages`)}</p>
                        <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2">
                          <Link to={`/surah/${sp.from.surah}#a${sp.from.ayah}`} className="grid min-h-11 place-items-center rounded-2xl border border-brown px-2 py-2 text-center text-sm font-semibold text-brown">{L("افتح الورد", "Open reading")}</Link>
                          {selDay <= di && <button type="button" onClick={() => khatma.set({ ...plan, done: ok ? plan.done.filter((x) => x !== selDay) : [...plan.done, selDay] })} className="min-h-11 rounded-2xl bg-brown px-2 py-2 text-center text-sm font-semibold text-white">{ok ? L("إزالة علامة الإتمام", "Unmark as done") : L("تعليمه كمكتمل", "Mark as done")}</button>}
                        </div>
                      </div>
                    );
                  })()}
                  {missed.length > 0 && mp && (
                    <div className="mt-3 rounded-xl bg-[#f4e3c8] p-3 text-xs leading-relaxed text-[#7a4a10]">
                      {L(`فاتتك ${nf(missed.length)} ${missed.length > 2 ? "أيام" : "يوم"} (حوالي ${pagesAr(missedPages)}).`, `You missed ${missed.length} day${missed.length > 1 ? "s" : ""} (about ${missedPages} pages).`)}
                      <button type="button" onClick={() => setSel(missed[0])} className="ms-2 inline-flex min-h-11 items-center font-bold underline">{L("اعرض أول يوم فاتك", "See the first missed day")}</button>
                    </div>
                  )}
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-bold text-brown">{L(`كل أيام الختمة (${nf(plan.days)})`, `All ${plan.days} days`)}</summary>
                    <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1.5">{Array.from({ length: plan.days }, (_, k) => dayBtn(k, false))}</div>
                  </details>
                </div>
                <div className="card overflow-hidden">
                  {/* the reminder is a phone notification: on the web nothing is ever scheduled, so the switch is off and cannot be armed */}
                  <Switch on={remindSwitch.on} disabled={remindSwitch.disabled} onClick={() => setRemind(!plan.remind?.on)} label={L("فكّرني بورد اليوم", "Remind me of today's reading")} hint={isNative ? L("إشعار يومي في الوقت الذي تختاره", "A daily notification at the time you choose") : L("التذكير يعمل على تطبيق أندرويد فقط", "Reminders work in the Android app only")} />
                  {isNative && plan.remind?.on && <label className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm font-semibold text-ink">{L("وقت التذكير", "Reminder time")}<input type="time" value={plan.remind.t} onChange={(e) => e.target.value && setRemind(true, e.target.value)} className="rounded-lg border border-gold/40 bg-card px-3 py-1.5" /></label>}
                  {remindNotice === "no-list" && (
                    <p role="status" className="border-t border-line px-4 py-3 text-xs text-ink">
                      {L("التذكير مش اتظبط: قايمة السور مش موجودة على الجهاز. افتح التطبيق والنت شغال مرة واحدة، وهيتظبط لوحده.", "The reminder is not set: the surah list is not on the device yet. Open the app once with a connection and it will set itself.")}
                    </p>
                  )}
                  {remindNotice === "no-permission" && (
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line px-4 py-3">
                      <p className="min-w-[10rem] flex-1 text-xs text-ink">{L("الإشعارات مقفولة للتطبيق، فالتذكير مش هيوصلك. اسمح بها من إعدادات الهاتف.", "Notifications are off for the app, so the reminder will not arrive. Allow them in the phone settings.")}</p>
                      <button type="button" onClick={() => { askNotifications().then((g) => { if (!g) openAppSettings(); refreshNotif(); }).catch(() => openAppSettings()); }} className="min-h-10 shrink-0 rounded-full bg-brown px-4 text-xs font-semibold text-white">{L("اسمح", "Allow")}</button>
                    </div>
                  )}
                </div>
                <details className="card p-4">
                  <summary className="cursor-pointer text-sm font-bold text-brown">{L("ابدأ ختمة جديدة", "Start a new khatma")}</summary>
                  {setup()}
                </details>
                {confirm === "cancel" ? (
                  <div role="alertdialog" aria-labelledby="kh-cancel-h" className="card p-4 text-center">
                    <p id="kh-cancel-h" className="text-sm font-bold leading-7 text-ink">{L("إلغاء الخطة يمسح الأيام اللي علّمتها كاملة. مفيش رجوع بعد كده.", "Cancelling the plan deletes the days you marked done. There is no undo.")}</p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      <button type="button" onClick={() => setConfirm(null)} className={btn}>{L("رجوع", "Back")}</button>
                      <button type="button" onClick={() => khatma.set(null)} className="min-h-11 rounded-full border border-line px-5 py-2 text-sm text-muted">{L("نعم، ألغِ الخطة", "Yes, cancel the plan")}</button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => (warnBeforeWipe(plan) ? setConfirm("cancel") : khatma.set(null))} className="min-h-11 rounded-full border border-line px-5 py-2 text-sm text-muted">{L("إلغاء الخطة", "Cancel the plan")}</button>
                )}
              </div>
            );
          }
          return <div className="mx-4">{setup()}</div>;

          function how(days: number) {
            const per = Math.ceil(total / days);
            return (
              <div className="card p-4">
                <p className="text-sm font-bold text-ink">{L("كيف تعمل الختمة؟", "How the khatma works")}</p>
                <ol className="mt-2 list-decimal space-y-1.5 ps-5 text-xs leading-relaxed text-ink">
                  <li>{L(`القرآن ${nf(total)} آية، تُقسَّم بالتساوي على ${daysGenAr(days)}، فيكون لكل يوم ورد متصل من سورة وآية إلى سورة وآية، حوالي ${pagesAr(pagesOf(per))}.`, `The Quran's ${total} ayahs are split evenly over ${days} days, so each day gets one unbroken run from a surah and ayah to a surah and ayah, about ${pagesOf(per)} pages.`)}</li>
                  <li>{L("مكانك هو آخر آية وقفت عندها في شاشة القراءة. التطبيق يحوّل (سورة، آية) إلى رقم واحد في ترتيب المصحف، ويقارنه بأول ورد اليوم وآخره.", "Your place is the last ayah you stopped at in the reader. The app turns (surah, ayah) into a single number in mushaf order and compares it with the start and the end of today's run.")}</li>
                  <li>{L("إن كان مكانك داخل ورد اليوم، يُظهر الشريط كم قرأت منه. وعندما تصل إلى آخر آية فيه يُعلَّم اليوم كمكتمل تلقائيًا.", "If your place is inside today's run, the bar shows how much of it you have read. When you reach its last ayah the day is marked done by itself.")}</li>
                  <li>{L("كل يوم يمر دون أن يُعلَّم يُحسب فائتًا، والسلسلة تعدّ الأيام المتتالية التي أتممتها.", "A day that passes unmarked counts as missed, and the streak counts the days you finished in a row.")}</li>
                </ol>
                <p className="mt-2 text-[13px] leading-6 text-muted">{L("عدد الصفحات تقديري: الآيات تُقسَّم بالتساوي، والصفحات لا.", "Page counts are approximate: the ayahs are split evenly, the pages are not.")}</p>
              </div>
            );
          }
          function setup() {
            return (
              <div className="space-y-3">
                <p className="mt-2 text-sm font-semibold text-ink">{L("ما مدة الختمة؟", "How long to finish?")}</p>
                <div className="flex flex-wrap gap-2" role="radiogroup">
                  {PRESETS.map(([d, ar, en]) => <button key={d} type="button" role="radio" aria-checked={pick === d} onClick={() => setPick(d)} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${pick === d ? "border-brown bg-brown text-white" : "border-line bg-card text-brown"}`}>{L(ar, en)}</button>)}
                  <button type="button" role="radio" aria-checked={pick === "ramadan"} onClick={() => setPick("ramadan")} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${pick === "ramadan" ? "border-brown bg-brown text-white" : "border-line bg-card text-brown"}`}>{L("رمضان", "Ramadan")}</button>
                  <button type="button" role="radio" aria-checked={pick === "custom"} onClick={() => setPick("custom")} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${pick === "custom" ? "border-brown bg-brown text-white" : "border-line bg-card text-brown"}`}>{L("يوم مخصص…", "Custom…")}</button>
                </div>
                {pick === "custom" && <input type="number" inputMode="numeric" min={1} max={365} value={custom} onChange={(e) => setCustom(e.target.value)} className="w-28 rounded-xl border border-gold/40 bg-card px-3 py-2 text-sm" aria-label={L("عدد الأيام", "Number of days")} />}
                <div className="rounded-2xl border border-line bg-card p-3">
                  <p className="font-bold text-ink">{L(`${daysGenAr(days)} = حوالي ${pagesAr(pages)} في اليوم`, `${days} days = about ${pages} pages a day`)}</p>
                  <p className="mt-1 text-xs text-muted">{pick === "ramadan" ? L(`من ${fmt(rp.start)}${hijriNote(rp.start)}. الأيام محسوبة من التقويم الهجري في التطبيق.`, `From ${fmt(rp.start)}${hijriNote(rp.start)}. Days come from the in-app Hijri calendar.`) : L(`تبدأ اليوم وتنتهي ${fmt(new Date(Date.now() + (days - 1) * 864e5))}. القرآن (${nf(total)} آية) تُقسَّم بالتساوي.`, `Starts today, ends ${fmt(new Date(Date.now() + (days - 1) * 864e5))}. The Quran (${total} ayahs) is split evenly.`)}</p>
                </div>
                {confirm === "new" ? (
                  <div role="alertdialog" aria-labelledby="kh-new-h" className="card p-4 text-center">
                    <p id="kh-new-h" className="text-sm font-bold leading-7 text-ink">{L("الخطة الجديدة هتبدّل الحالية، والأيام اللي علّمتها هتتمسح.", "The new plan replaces the current one, and the days you marked done are deleted.")}</p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      <button type="button" onClick={() => setConfirm(null)} className={btn}>{L("رجوع", "Back")}</button>
                      <button type="button" onClick={() => { setConfirm(null); start(days, pick === "ramadan" ? "ramadan" : "days", pick === "ramadan" ? rp.start : undefined); }} className="min-h-11 rounded-full border border-line px-5 py-2 text-sm text-muted">{L("نعم، ابدأ ختمة جديدة", "Yes, start a new khatma")}</button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => (warnBeforeWipe(plan) ? setConfirm("new") : start(days, pick === "ramadan" ? "ramadan" : "days", pick === "ramadan" ? rp.start : undefined))} className={`${btn} w-full`}>{L("ابدأ الختمة", "Start the khatma")}</button>
                )}
                {how(days)}
              </div>
            );
          }
          function hijriNote(_d: Date) { return ""; }
        }}
      </AsyncView>
    </SubPage>
  );
}
