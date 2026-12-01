import { Link } from "react-router-dom";
import SubPage, { useL } from "../../shared/components/SubPage";
import { DUA_REFS } from "./lib/duas";
import { row } from "./ui";

export default function More() {
  const { L } = useL();
  type Item = [string, string, string, string];
  const groups: [string, Item[]][] = [
    [L("العبادة والأذكار", "Worship and remembrance"), [
      ["/more/adhkar", L("الأذكار", "Adhkar"), L("صباح ومساء ونوم وبعد الصلاة", "Morning, evening, sleep and after prayer"), "ذكر"],
      ["/more/tasbih", L("السبحة", "Tasbih"), L("عدّاد أذكار بتصفير وهزّة خفيفة", "Dhikr counter with a light buzz"), "سبح"],
      ["/more/khatma", L("خطة الختمة", "Khatma plan"), L("اختم القرآن في المدة اللي تناسبك", "Finish the Quran in the time that suits you"), "ختم"],
      ["/more/qada", L("عدّاد القضاء", "Missed prayers counter"), L("صلوات فاتتك وبتقضيها", "Prayers you are making up"), "قضاء"],
      ["/more/names", L("أسماء الله الحسنى", "Names of Allah"), L("٩٩ اسم، واسم لكل يوم", "99 names, one for each day"), "٩٩"],
      ["/more/duas", L("أدعية من القرآن", "Quran supplications"), L(`${DUA_REFS.length} دعاء`, `${DUA_REFS.length} duas`), "دعاء"],
    ]],
    [L("القرآن", "Quran"), [
      ["/favorites", L("المفضلة", "Favorites"), L("آياتك وسورك المفضلة", "Your saved verses and surahs"), "♥"],
      ["/memorized", L("ما حفظته", "Memorized"), L("تابع حفظك", "Track memorizing"), "✓"],
      ["/search", L("البحث في القرآن", "Search the Quran"), L("بالعربي أو بالترجمة", "In Arabic or in a translation"), "⌕"],
    ]],
    [L("أدوات", "Tools"), [
      ["/more/calendar", L("التقويم والمناسبات", "Calendar and occasions"), L("رمضان والأعياد", "Ramadan and the Eids"), "هجري"],
      ["/more/zakat", L("حاسبة الزكاة", "Zakat calculator"), L("النصاب والمقدار", "Nisab and the amount"), "٢٫٥٪"],
    ]],
    [L("الإعدادات والمساعدة", "Settings and help"), [
      ["/downloads", L("التحميلات", "Downloads"), L("القراءة والاستماع بدون إنترنت", "Read and listen offline"), "⇩"],
      ["/more/settings", L("الإعدادات", "Settings"), L("المدينة وطريقة الحساب والقارئ", "Location, calculation method and reciter"), "⚙"],
      ["/help", L("المساعدة والدعم", "Help and support"), L("تواصل معنا", "Contact us"), "؟"],
      ["/sources", L("المصادر والتراخيص", "Sources and licences"), L("من أين جاء القرآن والبيانات", "Where the Quran and data come from"), "مصادر"],
      ["/privacy", L("سياسة الخصوصية", "Privacy policy"), L("إيه اللي بيتحفظ وإيه اللي بيتبعت", "What is stored and what is sent"), "أمان"],
    ]],
  ];
  return (
    <SubPage title={L("المزيد", "More")} back="/">
      {groups.map(([heading, items], gi) => (
        <section key={gi} className={gi ? "mt-6" : ""} aria-label={heading}>
          <h2 className="sec-h mx-5 mb-2.5 text-sm font-bold text-brown">{heading}</h2>
          <ul className="mx-4 space-y-2.5">
            {items.map(([to, title, desc, mark]) => (
              <li key={to}>
                <Link to={to} className={row}>
                  <span className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/60 bg-beige text-sm font-bold text-brown" aria-hidden>{mark}</span>
                  <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{title}</span><span className="block text-xs text-muted">{desc}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mx-6 mt-6 text-center text-xs text-muted">{L("كل ما تحفظه هنا (الصلوات، القضاء، الختمة) بيتخزن على جهازك فقط.", "Everything you save here (prayers, missed prayers, khatma) stays on this device only.")}</p>
    </SubPage>
  );
}
