import SubPage, { useL } from "../../shared/components/SubPage";

interface Row { h: [string, string]; p: [string, string]; links?: [string, string][] }

const NOTICE = `Tanzil Quran Text
Copyright (C) 2007-2021 Tanzil Project
License: Creative Commons Attribution 3.0

This copy of the Quran text is carefully produced, highly verified and continuously monitored by a group of specialists in Tanzil Project.

TERMS OF USE:
- Permission is granted to copy and distribute verbatim copies of this text, but CHANGING IT IS NOT ALLOWED.
- This Quran text can be used in any website or application, provided that its source (Tanzil Project) is clearly indicated, and a link is made to tanzil.net to enable users to keep track of changes.
- This copyright notice shall be included in all verbatim copies of the text, and shall be reproduced appropriately in all files derived from or containing substantial portion of this text.`;

const ROWS: Row[] = [
  { h: ["نص القرآن الكريم", "Quran text"], p: ["نص المصحف (الرسم العثماني) من مشروع Tanzil، منسوخ كما هو بدون أي تعديل، ومحفوظ داخل التطبيق للقراءة بدون إنترنت. وصل إلينا عبر واجهة Al Quran Cloud.", "The Quran text (Uthmani script) is from the Tanzil Project, copied verbatim with no changes, and stored inside the app so it reads without internet. It reached us through the Al Quran Cloud API."], links: [["tanzil.net", "https://tanzil.net"], ["api.alquran.cloud", "https://alquran.cloud"]] },
  { h: ["التفسير الميسر", "Tafsir al-Muyassar"], p: ["التفسير الميسر، مجمع الملك فهد لطباعة المصحف الشريف، عبر Al Quran Cloud.", "Tafsir al-Muyassar by the King Fahd Glorious Qur'an Printing Complex, through Al Quran Cloud."] },
  { h: ["الترجمة الإنجليزية", "English translation"], p: ["Saheeh International، عبر Al Quran Cloud. حقوق كل ترجمة تخص مترجمها. الترجمات الأخرى القابلة للاختيار تُحمَّل من Al Quran Cloud وتُنسب لأصحابها هناك.", "Saheeh International, through Al Quran Cloud. Each translation belongs to its translator. The other translations you can pick are loaded from Al Quran Cloud and credited to their authors there."], links: [["alquran.cloud/credits", "https://alquran.cloud/credits"]] },
  { h: ["التلاوة الصوتية", "Recitation audio"], p: ["ملفات الصوت من cdn.islamic.network (شبكة Islamic Network). حقوق التلاوات لأصحابها من القرّاء، والتلاوة الافتراضية بصوت الشيخ مشاري العفاسي. تُحمَّل عند الاستماع أو عند اختيار تحميل سورة. تبويب الصوتيات يشغّل ملفاً واحداً لكل سورة (مسار audio-surah من نفس الشبكة) بدون فواصل بين الآيات، وشاشة القراءة تبقى آية آية.", "Audio files come from cdn.islamic.network (Islamic Network). Recitation rights belong to the reciters; the default is Sheikh Mishary Alafasy. Audio is loaded when you listen or when you choose to download a surah. The Audio tab plays one file per surah (the audio-surah path of the same network) with no gaps between ayahs; the reading screen stays ayah by ayah."], links: [["islamic.network", "https://islamic.network"]] },
  { h: ["مواقيت الصلاة", "Prayer times"], p: ["تُحسب على جهازك بمكتبة adhan-js (رخصة MIT، Batoul Apps) بدون إرسال موقعك لأي جهة. قد تختلف دقيقة أو دقيقتين عن مصادر أخرى، فراجع مسجدك المحلي. التاريخ الهجري بتقويم أم القرى من جهازك.", "Calculated on your device with the adhan-js library (MIT licence, Batoul Apps), without sending your location anywhere. Times can differ by a minute or two from other sources, so check with your local mosque. The Hijri date uses the Umm al-Qura calendar from your device."], links: [["adhan-js", "https://github.com/batoulapps/adhan-js"]] },
  { h: ["أصوات الأذان (في تطبيق الأندرويد)", "Adhan sounds (Android app)"], p: ["مؤذن ١: «Beautiful adhan.ogg» تسجيل Adam-synagda، مؤذن ٢: «Adhan.ogg» تسجيل Aishatu98. الاثنان من ويكيميديا كومنز برخصة CC0 (بدون قيود). نغمة التنبيه القصيرة صنعناها بأنفسنا.", "Voice 1: \"Beautiful adhan.ogg\" by Adam-synagda. Voice 2: \"Adhan.ogg\" by Aishatu98. Both are from Wikimedia Commons under CC0 (no restrictions). The short chime was made by us."], links: [["Beautiful adhan.ogg", "https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg"], ["Adhan.ogg", "https://commons.wikimedia.org/wiki/File:Adhan.ogg"]] },
  { h: ["أسماء الله الحسنى", "Names of Allah"], p: ["القائمة منسوخة من واجهة AlAdhan (Islamic Network) ومحفوظة داخل التطبيق.", "The list was copied from the AlAdhan API (Islamic Network) and is stored inside the app."], links: [["aladhan.com", "https://aladhan.com"]] },
  { h: ["الأذكار", "Adhkar"], p: ["نصوص حصن المسلم للشيخ سعيد بن علي بن وهف القحطاني، من موقع hisnmuslim.com، منسوخة كما هي ومحفوظة داخل التطبيق.", "Hisn al-Muslim texts by Sheikh Sa'id bin Ali bin Wahf al-Qahtani, from hisnmuslim.com, copied as they are and stored inside the app."], links: [["hisnmuslim.com", "https://hisnmuslim.com"]] },
  { h: ["المدن", "Cities"], p: ["أسماء ومواقع المدن المصرية محفوظة داخل التطبيق، وبيانات المدن من GeoNames عبر Open-Meteo (رخصة CC BY 4.0). البحث عن مدينة خارج مصر يرسل النص الذي تكتبه إلى Open-Meteo.", "Egyptian city names and positions are stored inside the app. City data is from GeoNames through Open-Meteo (CC BY 4.0). Searching for a city outside Egypt sends the text you type to Open-Meteo."], links: [["open-meteo.com", "https://open-meteo.com/"], ["geonames.org", "https://www.geonames.org/"]] },
  { h: ["الخطوط", "Fonts"], p: ["Cairo (حقوق Cairo Project Authors) وAmiri Quran (حقوق Amiri Project Authors، خالد حسني). الخطان برخصة SIL Open Font License 1.1 وهي تسمح بالاستخدام والتضمين مجانًا.", "Cairo (Copyright Cairo Project Authors) and Amiri Quran (Copyright Amiri Project Authors, Khaled Hosny). Both are under the SIL Open Font License 1.1, which allows free use and embedding."], links: [["OFL 1.1", "https://openfontlicense.org/open-font-license-official-text/"]] },
];

export default function Sources() {
  const { L } = useL();
  const i = (a: [string, string]) => L(a[0], a[1]);
  return (
    <SubPage title={L("المصادر والتراخيص", "Sources and licences")} sub={L("من أين جاء كل شيء في نور", "Where everything in Noor comes from")} back="/help">
      <div className="mx-4 space-y-3">
        {ROWS.map((r) => (
          <section key={r.h[1]} className="card p-4">
            <h2 className="mb-2 font-bold text-brown">{i(r.h)}</h2>
            <p className="text-sm leading-7 text-ink" dir="auto">{i(r.p)}</p>
            {r.links && <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">{r.links.map(([t, u]) => <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="min-h-6 text-brown underline">{t}</a>)}</p>}
          </section>
        ))}
        <section className="card p-4">
          <h2 className="mb-2 font-bold text-brown">{L("إشعار ترخيص Tanzil", "Tanzil licence notice")}</h2>
          <p className="mb-2 text-sm leading-7 text-ink">{L("هذا الإشعار مطلوب مع كل نسخة من النص. الرابط: ", "This notice must accompany every copy of the text. Link: ")}<a href="https://tanzil.net" target="_blank" rel="noopener noreferrer" className="text-brown underline">tanzil.net</a></p>
          <pre dir="ltr" className="whitespace-pre-wrap rounded-xl bg-cream/60 p-3 text-start text-xs leading-6 text-ink">{NOTICE}</pre>
        </section>
        <section className="card p-4">
          <h2 className="mb-2 font-bold text-brown">{L("خطوط: نص الترخيص", "Fonts: licence text")}</h2>
          <p className="text-sm leading-7 text-ink" dir="ltr">SIL OPEN FONT LICENSE Version 1.1. Cairo and Amiri Quran are licensed under this licence. Full text: <a href="https://openfontlicense.org/open-font-license-official-text/" target="_blank" rel="noopener noreferrer" className="text-brown underline">openfontlicense.org</a></p>
        </section>
      </div>
    </SubPage>
  );
}
