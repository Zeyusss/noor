import SubPage, { useL } from "../../shared/components/SubPage";
import { makeStore } from "../../shared/lib/store";
import data from "../../data/tasbih.json";

// Phrases come from the Hisn al-Muslim data (see src/data/tasbih.json). Targets: 33, 33, 34 as in the after-prayer dhikr, 100 for the rest.
const PHRASES: string[] = data.phrases;
const TARGETS = [33, 33, 100, 34, 100, 100];
const T = makeStore<{ i: number; c: number; tot: number }>("qk.tasbih", { i: 0, c: 0, tot: 0 });

export default function Tasbih() {
  const { L, nf } = useL();
  const s = T.use();
  const target = TARGETS[s.i] ?? 100;
  const R = 112, C = 2 * Math.PI * R;
  const tap = () => {
    const c = s.c + 1;
    navigator.vibrate?.(c >= target ? [40, 60, 40] : 12);
    T.set({ ...s, c: c >= target ? 0 : c, tot: s.tot + 1, i: s.i });
  };
  // a tap anywhere on the page counts once (buttons and links keep their own job)
  const pageTap = (e: React.MouseEvent) => { if ((e.target as HTMLElement).closest("a,button,input,select,summary,textarea")) return; tap(); };
  return (
    <SubPage title={L("السبحة", "Tasbih")} sub={L("اضغط في أي مكان للعدّ", "Tap anywhere to count")}>
      <div onClick={pageTap} className="min-h-[calc(100dvh-9rem)] select-none px-4 text-center">
        <p lang="ar" dir="rtl" className="quran-text mb-4 min-h-[3.2rem] text-[30px] leading-[1.6] text-brown">{PHRASES[s.i]}</p>
        <button onClick={tap} aria-label={L("عدّ", "Count")} className="relative mx-auto grid size-[270px] place-items-center rounded-full border border-line bg-card shadow-card active:scale-[.98]">
          <svg viewBox="0 0 270 270" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="135" cy="135" r={R} fill="none" stroke="var(--line)" strokeWidth="10" strokeDasharray="2 9" strokeLinecap="round" />
            <circle cx="135" cy="135" r={R} fill="none" stroke="var(--gold)" strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - s.c / target)} style={{ transition: "stroke-dashoffset .15s" }} />
          </svg>
          <span className="relative">
            <b className="counter-num block text-6xl text-brown" dir="ltr">{nf(s.c)}</b>
            <span className="text-sm text-muted">{L(`من ${nf(target)}`, `of ${nf(target)}`)}</span>
          </span>
        </button>
        <p className="mt-4 text-sm text-muted">{L("إجمالي كل الأذكار: ", "Total count: ")}{nf(s.tot)}</p>
        <div className="mt-4 flex justify-center gap-3">
          <button onClick={() => T.set({ ...s, c: 0 })} className="min-h-11 rounded-full border border-gold/60 px-6 py-2 text-sm font-semibold text-brown">{L("تصفير", "Reset")}</button>
          <button onClick={() => T.set({ ...s, c: 0, i: (s.i + 1) % PHRASES.length })} className="min-h-11 rounded-full bg-brown px-6 py-2 text-sm font-semibold text-white">{L("الذكر التالي", "Next dhikr")}</button>
        </div>
        <p className="mt-6 text-xs text-muted">{L("النصوص من حصن المسلم. العدّاد محفوظ على جهازك.", "Phrases from Hisn al-Muslim. The count is saved on this device.")}</p>
      </div>
    </SubPage>
  );
}
