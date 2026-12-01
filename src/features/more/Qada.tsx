import SubPage, { useL } from "../../shared/components/SubPage";
import { FIVE } from "../prayer/log";
import { qada } from "./lib/qada";
import { btn } from "./ui";

export function Qada() {
  const { L, nf } = useL();
  const q = qada.use();
  const names: Record<(typeof FIVE)[number], [string, string]> = { Fajr: ["الفجر", "Fajr"], Dhuhr: ["الظهر", "Dhuhr"], Asr: ["العصر", "Asr"], Maghrib: ["المغرب", "Maghrib"], Isha: ["العشاء", "Isha"] };
  const set = (k: (typeof FIVE)[number], v: number) => qada.set({ ...q, [k]: Math.max(0, v) });
  const total = FIVE.reduce((a, k) => a + (q[k] || 0), 0);
  return (
    <SubPage title={L("عدّاد القضاء", "Missed prayers counter")} sub={L("اكتب عدد الصلوات اللي عليك، وكل ما تقضي صلاة دوس \"قضيت\"", "Set how many you owe and tap \"Made up\" for each one")}>
      <ul className="mx-4 space-y-2">
        {FIVE.map((k) => (
          <li key={k} className="card flex flex-wrap items-center justify-center gap-x-1.5 gap-y-2 px-3 py-2">
            <span className="min-w-14 shrink-0 font-bold text-ink">{L(...names[k])}</span>
            <button aria-label={L("نقص واحدة", "Subtract one")} onClick={() => set(k, (q[k] || 0) - 1)} className="size-11 shrink-0 rounded-full border border-line text-xl text-brown">−</button>
            <b className="counter-num min-w-10 flex-1 text-center text-2xl text-ink" dir="ltr">{nf(q[k] || 0)}</b>
            <button aria-label={L("زوّد واحدة", "Add one")} onClick={() => set(k, (q[k] || 0) + 1)} className="size-11 shrink-0 rounded-full border border-line text-xl text-brown">+</button>
            <button onClick={() => set(k, (q[k] || 0) - 1)} disabled={!q[k]} className={`${btn} px-4 disabled:border disabled:border-line disabled:bg-beige disabled:text-muted`}>{L("قضيت", "Made up")}</button>
          </li>
        ))}
      </ul>
      <p className="mx-6 mt-4 text-center text-sm text-muted">{L(`المجموع: ${nf(total)} صلاة`, `Total: ${nf(total)} prayers`)}</p>
      <p className="mx-6 mt-1 text-center text-xs text-muted">{L("الأرقام بتتحفظ على جهازك فقط.", "Numbers are saved on this device only.")}</p>
    </SubPage>
  );
}
