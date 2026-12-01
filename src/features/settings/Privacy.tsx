import SubPage, { useL } from "../../shared/components/SubPage";
import { CONTACT } from "../../config";

export default function Privacy() {
  const { L } = useL();
  const sections: { h: string; p: string[] }[] = [
    {
      h: L("ما هو نور", "What Noor is"),
      p: [L("نور تطبيق مجاني للقرآن الكريم ومواقيت الصلاة والأذكار. لا يوجد حساب ولا تسجيل دخول ولا إعلانات ولا أدوات تحليل أو تتبّع.", "Noor is a free app for the Quran, prayer times and adhkar. There is no account, no sign-in, no ads and no analytics or tracking.")],
    },
    {
      h: L("ما يُحفظ على جهازك فقط", "What stays on your device only"),
      p: [L("إعداداتك (اللغة، المدينة، القارئ، الترجمة)، المفضلة، ما حفظته، آخر موضع قراءة، السبحة، عدّاد القضاء، خطة الختمة، سجل الصلوات، والسور المحمّلة للاستخدام بدون نت. كل هذا يُخزَّن داخل المتصفح على هاتفك ولا نستلمه ولا نراه. لو مسحت بيانات التطبيق أو المتصفح يُمسح كل شيء.", "Your settings (language, city, reciter, translation), favorites, memorized ayahs, last read place, tasbih, missed prayers counter, khatma plan, prayer log, and surahs downloaded for offline use. All of this is stored inside the browser on your phone. We never receive or see it. Clearing the app or browser data removes it.")],
    },
    {
      h: L("ما يُرسَل إلى خدمات خارجية", "What is sent to outside services"),
      p: [
        L("القرآن والترجمات والتفسير والصوت: يطلبها التطبيق من Al Quran Cloud (api.alquran.cloud) وملفات الصوت من cdn.islamic.network. يُرسَل رقم السورة أو الآية أو كلمة البحث التي تكتبها.", "Quran text, translations, tafsir and audio are requested from Al Quran Cloud (api.alquran.cloud) and audio files from cdn.islamic.network. The surah or ayah number, or the search word you type, is sent."),
        L("مواقيت الصلاة والقبلة: يُرسَل إحداثيات مدينتك (أو موقعك لو اخترت \"استخدم موقعي الحالي\") إلى Aladhan (api.aladhan.com) لحساب المواقيت واتجاه القبلة.", "Prayer times and qibla: the coordinates of your chosen city (or of your location if you tap \"use my current location\") are sent to Aladhan (api.aladhan.com) to calculate times and the qibla direction."),
        L("البحث عن مدينة: النص الذي تكتبه يُرسَل إلى Open-Meteo (geocoding-api.open-meteo.com).", "City search: the text you type is sent to Open-Meteo (geocoding-api.open-meteo.com)."),
        L("اسم مدينتك من موقعك: لو سمحت بتحديد الموقع، تُرسَل إحداثياتك إلى BigDataCloud (api.bigdatacloud.net) لمعرفة اسم المدينة فقط.", "Your city name from your location: if you allow location, your coordinates are sent to BigDataCloud (api.bigdatacloud.net) only to get the city name."),
        L("الأذكار وأسماء الله الحسنى وصيغ السبحة محفوظة داخل التطبيق. أسماء الله الحسنى تُطلب من Aladhan.", "Adhkar and tasbih phrases are bundled inside the app. The 99 names are requested from Aladhan."),
        L("هذه الخدمات ترى عنوان الـ IP الخاص بك كأي موقع ويب، ولها سياسات خصوصية خاصة بها. نحن لا نرسل لها اسمك ولا أي بيانات شخصية أخرى. التطبيق نفسه يُستضاف على GitHub Pages، وقد يسجّل GitHub زيارات الصفحة كأي استضافة.", "These services see your IP address, like any website, and have their own privacy policies. We send them no name and no other personal data. The app itself is hosted on GitHub Pages, and GitHub may log page visits like any host."),
      ],
    },
    {
      h: L("الأذونات", "Permissions"),
      p: [L("الموقع: اختياري، يُطلب فقط لو ضغطت \"استخدم موقعي الحالي\". حساس الاتجاه: يُطلب فقط لتشغيل البوصلة. التطبيق يعمل بالكامل باختيار المدينة يدويًا. لا يستخدم الكاميرا أو الميكروفون أو جهات الاتصال.", "Location: optional, asked only if you tap \"use my current location\". Motion sensor: asked only to run the compass. The app works fully by choosing a city by hand. It does not use the camera, microphone or contacts.")],
    },
    {
      h: L("التواصل معنا", "Contact"),
      p: [L(`لأي سؤال عن الخصوصية: ${CONTACT.email}`, `For any privacy question: ${CONTACT.email}`), L("آخر تحديث: ٣٠ نوفمبر ٢٠٢٦.", "Last updated: 30 November 2026.")],
    },
  ];
  return (
    <SubPage title={L("سياسة الخصوصية", "Privacy policy")} sub={L("تطبيق نور", "Noor app")} back="/help">
      <div className="mx-4 space-y-3">
        {sections.map((s) => (
          <section key={s.h} className="card p-4">
            <h2 className="mb-2 font-bold text-brown">{s.h}</h2>
            {s.p.map((x, i) => <p key={i} className="mt-2 text-sm leading-7 text-ink first:mt-0" dir="auto">{x}</p>)}
          </section>
        ))}
      </div>
    </SubPage>
  );
}
