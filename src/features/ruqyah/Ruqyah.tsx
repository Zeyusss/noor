import SubPage, { useL } from "../../shared/components/SubPage";
import { ruled } from "../../shared/lib/ruled";
import data from "../../data/ruqyah.json";

// Read-only page. Every text comes by script from the bundled Quran data and Hisn al-Muslim (scripts/make-ruqyah.mjs); nothing is typed here.
interface Entry { title: string; t: string; src: string }
const SECTIONS = data as { title: string; items: Entry[] }[];

export default function Ruqyah() {
  const { L } = useL();
  return (
    <SubPage title={L("الرقية الشرعية", "Ruqyah (Quran and Sunnah)")} sub={L("آيات وأدعية ثابتة، مع المصدر", "Verses and supplications from the Sunnah, with sources")}>
      <div className="mx-4 space-y-5">
        {SECTIONS.map((s) => (
          <section key={s.title} aria-label={s.title}>
            <h2 className="mb-2 text-center text-base font-bold text-brown">{L(s.title, s.title === "من القرآن" ? "From the Quran" : "From the Sunnah")}</h2>
            <div className="space-y-3">
              {s.items.map((x, i) => (
                <div key={i} className="card p-4">
                  {x.title && <p lang="ar" dir="rtl" className="mb-2 text-center text-sm font-bold text-brown">{x.title}</p>}
                  <span lang="ar" dir="rtl" className="quran-text block text-ink" style={ruled(22, 2.3)}>{x.t}</span>
                  <p lang="ar" dir="rtl" className="mt-2 text-center text-xs text-muted">{x.src}</p>
                </div>
              ))}
            </div>
          </section>
        ))}
        <p className="pb-4 text-center text-xs leading-6 text-muted">{L("القرآن من نص مجمع التنزيل (tanzil.net) والأدعية من حصن المسلم. هذه نصوص للقراءة فقط، والرقية لا تغني عن مراجعة الطبيب عند المرض.", "Quran text from Tanzil, supplications from Hisn al-Muslim. Reading only. Ruqyah does not replace seeing a doctor when you are ill.")}</p>
      </div>
    </SubPage>
  );
}
