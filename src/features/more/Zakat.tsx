import { useState } from "react";
import SubPage, { useL } from "../../shared/components/SubPage";
import { field } from "./ui";
import { groupNum } from "../../shared/lib/arCount";

export function Zakat() {
  const { L, lang } = useL();
  const [g, setG] = useState(""), [m, setM] = useState(""), [d, setD] = useState("");
  const gold = Number(g), money = Number(m), debt = Number(d) || 0;
  const nisab = gold * 85 * (24 / 21), net = money - debt;
  const fmt = (n: number) => groupNum(n, lang);
  return (
    <SubPage title={L("حاسبة الزكاة", "Zakat calculator")} sub={L("زكاة المال ٢٫٥٪ إذا بلغ النصاب وحال عليه الحول", "Zakat on wealth is 2.5% once it reaches the nisab and a lunar year has passed")}>
      <div className="mx-4 space-y-3">
        {[[L("سعر جرام الذهب عيار ٢١ بالجنيه", "Price of one gram of 21k gold (EGP)"), g, setG], [L("إجمالي ما تملكه من نقد وذهب وفضة وأسهم للتجارة", "Total cash, gold, silver and trade shares you own"), m, setM], [L("الديون المستحقة عليك الآن", "Debts due from you now"), d, setD]].map(([label, val, set], i) => (
          <label key={i} className="block text-sm font-semibold text-ink">{label as string}
            <input type="number" inputMode="decimal" min="0" className={field} value={val as string} onChange={(e) => (set as (v: string) => void)(e.target.value)} />
          </label>
        ))}
        {gold > 0 && money > 0 && (
          <div className="card p-4 text-center">
            {net >= nisab ? (<><p className="text-sm text-muted">{L("الزكاة المستحقة", "Zakat due")}</p><p className="text-3xl font-bold text-brown">{fmt(net * 0.025)} {L("جنيه", "EGP")}</p><p className="text-xs text-muted">{L("النصاب", "Nisab")} {fmt(nisab)} {L("جنيه", "EGP")}</p></>)
              : <p className="text-ink">{L(`مالك بعد الدين أقل من النصاب (${fmt(nisab)} جنيه)، فلا زكاة عليك حاليًا.`, `Your wealth after debts is below the nisab (${fmt(nisab)} EGP), so no zakat is due now.`)}</p>}
          </div>
        )}
        <p className="text-xs text-muted">{L("النصاب = ما يعادل ٨٥ جرام ذهب عيار ٢٤، أي نحو ٩٧ جرامًا من عيار ٢١. اكتب السعر الحالي من محل الصاغة. للفتوى الشخصية اسأل أهل العلم.", "Nisab = the value of 85 g of 24k gold, about 97 g of 21k. Enter today's price from a jeweller. For a personal ruling ask a scholar.")}</p>
      </div>
    </SubPage>
  );
}
