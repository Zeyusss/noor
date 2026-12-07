import { Link } from "react-router-dom";
import SubPage, { useL } from "../../shared/components/SubPage";
import { DUA_REFS } from "./lib/duas";
import { row } from "./ui";

export default function More() {
  const { L, nf, lang } = useL();
  type Item = [string, string, string, string];
  const groups: [string, Item[]][] = [
    [L("العبادة والأذكار", "Worship and remembrance"), [
      ["/more/adhkar", L("الأذكار", "Adhkar"), L("صباح ومساء ونوم وبعد الصلاة", "Morning, evening, sleep and after prayer"), L("ذكر", "Dhikr")],
      ["/more/ruqyah", L("الرقية الشرعية", "Ruqyah"), L("آيات وأدعية ثابتة مع المصدر", "Verses and supplications with sources"), L("رقية", "Ruqya")],
      ["/more/tasbih", L("السبحة", "Tasbih"), L("عدّاد أذكار مع تصفير واهتزاز خفيف", "Dhikr counter with a light buzz"), L("سبح", "Tasbih")],
      ["/khatma", L("خطة الختمة", "Khatma plan"), L("اختم القرآن في المدة التي تناسبك", "Finish the Quran in the time that suits you"), L("ختم", "Khatm")],
      ["/more/qada", L("عدّاد القضاء", "Missed prayers counter"), L("الصلوات الفائتة وقضاؤها", "Prayers you are making up"), L("قضاء", "Qada")],
      ["/more/names", L("أسماء الله الحسنى", "Names of Allah"), L("٩٩ اسم، واسم لكل يوم", "99 names, one for each day"), L("٩٩", "99")],
      ["/more/duas", L("أدعية من القرآن", "Quran supplications"), L(`${nf(DUA_REFS.length)} دعاء`, `${nf(DUA_REFS.length)} duas`), L("دعاء", "Dua")],
    ]],
    [L("القرآن", "Quran"), [
      ["/favorites", L("المفضلة", "Favorites"), L("آياتك وسورك المفضلة", "Your saved verses and surahs"), "♥"],
      ["/memorized", L("ما حفظته", "Memorized"), L("تابع حفظك", "Track memorizing"), "✓"],
      ["/search", L("البحث في القرآن", "Search the Quran"), L("بالعربية أو بالترجمة", "In Arabic or in a translation"), "⌕"],
    ]],
    [L("أدوات", "Tools"), [
      ["/more/calendar", L("التقويم والمناسبات", "Calendar and occasions"), L("رمضان والأعياد", "Ramadan and the Eids"), L("هجري", "Hijri")],
      ["/more/zakat", L("حاسبة الزكاة", "Zakat calculator"), L("النصاب والمقدار", "Nisab and the amount"), L("٢٫٥٪", "2.5%")],
    ]],
    [L("الإعدادات والمساعدة", "Settings and help"), [
      ["/downloads", L("التحميلات", "Downloads"), L("القراءة والاستماع بدون إنترنت", "Read and listen offline"), "⇩"],
      ["/more/settings", L("الإعدادات", "Settings"), L("المدينة وطريقة الحساب والقارئ", "Location, calculation method and reciter"), "⚙"],
      ["/more/permissions", L("الأذونات", "Permissions"), L("ما يستخدمه التطبيق ولماذا", "What the app uses and why"), L("إذن", "Info")],
      ["/help", L("المساعدة والدعم", "Help and support"), L("تواصل معنا", "Contact us"), L("؟", "?")],
      ["/sources", L("المصادر والتراخيص", "Sources and licences"), L("من أين جاء القرآن والبيانات", "Where the Quran and data come from"), L("مصادر", "Sources")],
      ["/privacy", L("سياسة الخصوصية", "Privacy policy"), L("ما الذي يُحفظ وما الذي يُرسل", "What is stored and what is sent"), L("أمان", "Privacy")],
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
                  <span className={`grid size-11 shrink-0 place-items-center rounded-full border border-gold/60 bg-beige font-bold text-brown ${lang === "en" ? "px-0.5 text-[10px] leading-none" : "text-sm"}`} aria-hidden>{mark}</span>
                  <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{title}</span><span className="block text-xs text-muted">{desc}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mx-6 mt-6 text-center text-xs text-muted">{L("كل ما تحفظه هنا (الصلوات، القضاء، الختمة) يُخزَّن على جهازك فقط.", "Everything you save here (prayers, missed prayers, khatma) stays on this device only.")}</p>
      <footer dir="ltr" className="mx-6 mb-3 mt-5 text-center">
        <div className="mx-auto mb-3 flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-gold/40" />
          <span className="size-1.5 rotate-45 bg-gold/70" />
          <span className="h-px flex-1 bg-gold/40" />
        </div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brown">Noor · {__APP_VERSION__}</p>
        <p className="mt-2 text-[11px] text-muted">Designed &amp; Developed by Zeyad Mohamed</p>
        <p className="mt-1 text-[10px] text-muted/80">© {new Date().getFullYear()} Zeyad Mohamed. All rights reserved.</p>
      </footer>
    </SubPage>
  );
}
