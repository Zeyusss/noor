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
  { h: ["أصوات الأذان (في تطبيق الأندرويد)", "Adhan sounds (Android app)"], p: ["كلها من ويكيميديا كومنز. قُصّ الصمت والضوضاء قبل الصوت وبعده، وأُزيل الهدير المنخفض، وطُبّقت إزالة ضوضاء خفيفة جدًا، وضُبط مستوى الصوت بالتضخيم فقط (بدون ضغط ديناميكي)، وحُوّلت إلى Ogg. في أذان الفجر قُصّت سعلة قبل أول تكبيرة. مؤذن ١: «Beautiful adhan» تسجيل Adam-synagda، رخصة CC0. مؤذن ٢: «Azan» تسجيل Andrewler، رخصة CC BY-SA 4.0. مؤذن ٣: «The Adhan - Muslim Call to Prayer - Aaqib Azeez» رفعه Atcovi، رخصة CC BY-SA 4.0. أذان الحرم المكي: «Adhan, Great Mosque of Mecca - Jan 21, 2013» رفعه Seyfula Islam، رخصة CC BY 3.0 (مرفوع أصلًا من يوتيوب، ولم نتحقق من حقوق التسجيل الأصلي). أذان الفجر: «Eid al-Fitr Fajr azan at Malmö Mosque - 19 August 2012» من مركز مالمو الإسلامي (Besim Azemi)، رخصة CC BY 3.0. نغمة التنبيه القصيرة صنعناها بأنفسنا.", "All from Wikimedia Commons. Silence and noise before and after the voice were trimmed, low rumble was removed, a very light noise reduction was applied, and the volume was set by plain gain (no dynamic compression); files are Ogg Vorbis. In the Fajr adhan a cough before the first takbir was cut out. Muezzin 1: \"Beautiful adhan\" by Adam-synagda, CC0. Muezzin 2: \"Azan\" by Andrewler, CC BY-SA 4.0. Muezzin 3: \"The Adhan - Muslim Call to Prayer - Aaqib Azeez\" uploaded by Atcovi, CC BY-SA 4.0. Makkah adhan: \"Adhan, Great Mosque of Mecca - Jan 21, 2013\" uploaded by Seyfula Islam, CC BY 3.0 (a re-upload from YouTube; we could not verify the rights of the original recording). Fajr adhan: \"Eid al-Fitr Fajr azan at Malmö Mosque - 19 August 2012\" by the Islamic Center Malmö (Besim Azemi), CC BY 3.0. The short chime was made by us."], links: [["Beautiful adhan", "https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg"], ["Azan", "https://commons.wikimedia.org/wiki/File:Azan.ogg"], ["Aaqib Azeez", "https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3"], ["Mecca", "https://commons.wikimedia.org/wiki/File:Adhan,_Great_Mosque_of_Mecca_-_Jan_21,_2013.webm"], ["Fajr Malmö", "https://commons.wikimedia.org/wiki/File:Eid_al-Fitr_Fajr_azan_at_Malm%C3%B6_Mosque_-_19_August_2012.webm"], ["CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/"], ["CC BY 3.0", "https://creativecommons.org/licenses/by/3.0/"]] },
  { h: ["الذكر المنطوق (في تطبيق الأندرويد)", "Spoken dhikr (Android app)"], p: ["مقاطع الذكر الدوري المنطوق صوت مولَّد بالذكاء الاصطناعي (Google Gemini، الصوت Algieba) وليست تسجيلًا لشخص. النصوص هي نفس نصوص الإشعارات.", "The spoken dhikr clips of the periodic reminder are AI-generated speech (Google Gemini text-to-speech, voice Algieba), not a recording of a person. The texts are the same as the notification texts."], links: [] },
  { h: ["تنبيه ما قبل الصلاة المنطوق (في تطبيق الأندرويد)", "Spoken before-prayer announcement (Android app)"], p: ["مقاطع «باقي على الصلاة عشر دقائق» صوت مولَّد بالذكاء الاصطناعي (Google Gemini، الصوت Algieba) وليست تسجيلًا لشخص.", "The \"ten minutes left to the prayer\" clips are AI-generated speech (Google Gemini text-to-speech, voice Algieba), not a recording of a person."], links: [] },
  { h: ["أسماء الله الحسنى", "Names of Allah"], p: ["القائمة منسوخة من واجهة AlAdhan (Islamic Network). المعاني العربية للأسماء منسوخة بالبرمجة من husna.islamtab.com (منصة حُسنى)، ولم تُكتب يدويًا ولم تُترجم من السطر الإنجليزي. الاثنان محفوظان داخل التطبيق.", "The list was copied from the AlAdhan API (Islamic Network). The Arabic meanings were copied by script from husna.islamtab.com, not typed by hand and not translated from the English line. Both are stored inside the app."], links: [["aladhan.com", "https://aladhan.com"], ["husna.islamtab.com", "https://husna.islamtab.com/names"]] },
  { h: ["الأذكار", "Adhkar"], p: ["نصوص حصن المسلم للشيخ سعيد بن علي بن وهف القحطاني، من موقع hisnmuslim.com، منسوخة كما هي ومحفوظة داخل التطبيق.", "Hisn al-Muslim texts by Sheikh Sa'id bin Ali bin Wahf al-Qahtani, from hisnmuslim.com, copied as they are and stored inside the app."], links: [["hisnmuslim.com", "https://hisnmuslim.com"]] },
  { h: ["الرقية الشرعية ورسالة الصباح والليل", "Ruqyah and the morning and night message"], p: ["الآيات منسوخة بالبرمجة من نص القرآن المضمّن (Tanzil) بأرقام السور والآيات، والأدعية من حصن المسلم بأرقام الأبواب. لم يُكتب أي نص ديني يدويًا. اختيار الآيات والأدعية وترتيبها من عمل المطوّر.", "Verses are copied by script from the bundled Quran text (Tanzil) by surah and ayah numbers, and supplications from Hisn al-Muslim by chapter and item. No religious text was typed by hand. The choice and order of the verses and supplications is the developer's."] },
  { h: ["المدن", "Cities"], p: ["أسماء ومواقع المدن المصرية محفوظة داخل التطبيق، وبيانات المدن من GeoNames عبر Open-Meteo (رخصة CC BY 4.0). البحث عن مدينة خارج مصر يرسل النص الذي تكتبه إلى Open-Meteo.", "Egyptian city names and positions are stored inside the app. City data is from GeoNames through Open-Meteo (CC BY 4.0). Searching for a city outside Egypt sends the text you type to Open-Meteo."], links: [["open-meteo.com", "https://open-meteo.com/"], ["geonames.org", "https://www.geonames.org/"]] },
  { h: ["الخطوط", "Fonts"], p: ["Cairo (حقوق Cairo Project Authors) وAmiri Quran (حقوق Amiri Project Authors، خالد حسني) وNoto Kufi Arabic (حقوق Google LLC 2019، يُستخدم في العناوين والشعار). الخطوط الثلاثة برخصة SIL Open Font License 1.1 وهي تسمح بالاستخدام والتضمين مجانًا.", "Cairo (Copyright Cairo Project Authors), Amiri Quran (Copyright Amiri Project Authors, Khaled Hosny) and Noto Kufi Arabic (Copyright 2019 Google LLC, used for titles and the logo). All three are under the SIL Open Font License 1.1, which allows free use and embedding."], links: [["OFL 1.1", "https://openfontlicense.org/open-font-license-official-text/"], ["Noto Kufi Arabic", "https://fonts.google.com/noto/specimen/Noto+Kufi+Arabic"]] },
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
          <p className="text-sm leading-7 text-ink" dir="ltr">SIL OPEN FONT LICENSE Version 1.1. Cairo, Amiri Quran and Noto Kufi Arabic are licensed under this licence. Full text: <a href="https://openfontlicense.org/open-font-license-official-text/" target="_blank" rel="noopener noreferrer" className="text-brown underline">openfontlicense.org</a></p>
        </section>
        <p dir="ltr" className="pb-2 pt-1 text-center text-[11px] text-muted">Designed &amp; Developed by Zeyad Mohamed</p>
      </div>
    </SubPage>
  );
}
