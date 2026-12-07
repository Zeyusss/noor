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
    <SubPage title={L("عدّاد القضاء", "Missed prayers counter")} sub={L("اكتب عدد الصلوات التي عليك، وكلما قضيت صلاة اضغط \"قضيت\"", "Set how many you owe and tap \"Made up\" for each one")}>
      {/* Two lines per row: the name with the counter, then "made up" under them. On a narrow phone the English "Made up"
          is too wide to share one line with the longest prayer name, and wrapping it there made the rows uneven. */}
      <ul className="mx-4 space-y-2">
        {FIVE.map((k) => (
          <li key={k} className="card flex flex-col px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-ink">{L(...names[k])}</span>
              <div className="flex shrink-0 items-center gap-1.5">
                <button aria-label={L("نقص واحدة", "Subtract one")} onClick={() => set(k, (q[k] || 0) - 1)} className="size-11 shrink-0 rounded-full border border-line text-xl text-brown">−</button>
                <b className="counter-num min-w-10 text-center text-2xl text-ink" dir="ltr">{nf(q[k] || 0)}</b>
                <button aria-label={L("زوّد واحدة", "Add one")} onClick={() => set(k, (q[k] || 0) + 1)} className="size-11 shrink-0 rounded-full border border-line text-xl text-brown">+</button>
              </div>
            </div>
            <button onClick={() => set(k, (q[k] || 0) - 1)} disabled={!q[k]} className={`${btn} mt-1.5 self-end px-5 disabled:border disabled:border-line disabled:bg-beige disabled:text-muted`}>{L("قضيت", "Made up")}</button>
          </li>
        ))}
      </ul>
      <p className="mx-6 mt-4 text-center text-sm text-muted">{L(`المجموع: ${nf(total)} صلاة`, `Total: ${nf(total)} prayers`)}</p>
      <p className="mx-6 mt-1 text-center text-xs text-muted">{L("تُحفظ الأرقام على جهازك فقط.", "Numbers are saved on this device only.")}</p>
    </SubPage>
  );
}
