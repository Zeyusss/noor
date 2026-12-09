import SubPage, { useL } from "../../shared/components/SubPage";
import { ltr } from "../../shared/lib/bidi";
import { CONTACT } from "../../config";
import { isNative } from "../prayer/native";

export default function Privacy() {
  const { L } = useL();
  const sections: { h: string; p: string[] }[] = [
    {
      h: L("ما هو نور", "What Noor is"),
      p: [L("نور تطبيق مجاني للقرآن الكريم ومواقيت الصلاة والأذكار. لا يوجد حساب ولا تسجيل دخول ولا إعلانات ولا أدوات تحليل أو تتبّع.", "Noor is a free app for the Quran, prayer times and adhkar. There is no account, no sign-in, no ads and no analytics or tracking.")],
    },
    {
      h: L("ما يُحفظ على جهازك فقط", "What stays on your device only"),
      p: [L("إعداداتك (اللغة، المدينة، القارئ، الترجمة)، المفضلة، ما حفظته، آخر موضع قراءة، السبحة، عدّاد القضاء، خطة الختمة، سجل الصلوات، والسور المحمّلة للاستخدام بدون نت. كل هذا يُخزَّن " + (isNative ? "داخل التطبيق" : "داخل المتصفح") + " على هاتفك ولا نستلمه ولا نراه. إذا مسحت بيانات التطبيق" + (isNative ? " أو حذفته" : " أو المتصفح") + " يُمسح كل شيء. أو من الإعدادات ‹ «حذف كل بياناتي».", "Your settings (language, city, reciter, translation), favorites, memorized ayahs, last read place, tasbih, missed prayers counter, khatma plan, prayer log, and surahs downloaded for offline use. All of this is stored " + (isNative ? "inside the app" : "inside the browser") + " on your phone. We never receive or see it. Clearing the app data" + (isNative ? " or uninstalling it" : " or the browser data") + " removes it. You can also use Settings > Delete all my data.")],
    },
    {
      h: L("ما يُرسَل إلى خدمات خارجية", "What is sent to outside services"),
      p: [
        L("نص القرآن الكريم والتفسير الميسر والترجمة الإنجليزية والتجويد وأسماء الله الحسنى والأذكار: محفوظة داخل التطبيق وتعمل بدون إنترنت، ولا يُرسَل شيء عند قراءتها أو البحث فيها.", "The Quran text, Tafsir al-Muyassar, the English translation, tajweed colours, the 99 names and the adhkar are stored inside the app and work without internet. Nothing is sent when you read or search them."),
        L("مواقيت الصلاة واتجاه القبلة والتاريخ الهجري: تُحسب على جهازك. موقعك لا يخرج من هاتفك.", "Prayer times, qibla direction and the Hijri date are calculated on your device. Your location never leaves your phone."),
        L("وقت الاستخدام فقط: لا يُرسَل شيء عند فتح شاشة أو سورة. عند تشغيل تلاوة آية بآية، أو الضغط على قائمة القرّاء أو الترجمات، أو اختيار ترجمة غير محفوظة، يُطلب ذلك من Al Quran Cloud (api.alquran.cloud). يُرسَل رقم السورة واسم القارئ أو الترجمة فقط. استثناء: إذا بحثت في ترجمة غير محفوظة داخل التطبيق فإن الكلمة التي تكتبها تُرسَل إلى نفس الخدمة.", "Only at the time you use it: nothing is sent when a screen or a surah opens. When you play verse-by-verse recitation, tap the reciter or translation list, or pick a translation that is not stored, the request goes to Al Quran Cloud (api.alquran.cloud). It carries the surah number and the reciter or translation name only. Exception: if you search inside a translation that is not stored in the app, the word you type is sent to the same service."),
        L("الصوت: ملفات التلاوة تُحمَّل من cdn.islamic.network عند الاستماع أو عند تحميل سورة للاستخدام بدون نت. تصل إلى هذه الخدمة عنوان الـ IP الخاص بك.", "Audio: recitation files are loaded from cdn.islamic.network when you listen or when you download a surah for offline use. This service sees your IP address."),
        L("البحث عن مدينة خارج مصر: النص الذي تكتبه يُرسَل إلى Open-Meteo (geocoding-api.open-meteo.com). إذا طابق ما تكتبه مدينة من المدن المصرية المحفوظة فلا يُرسَل شيء. لا يُرسَل أي موقع دقيق (إحداثيات) لأي جهة، وزر \"استخدم موقعي الحالي\" لا يرسل إحداثياتك.", "Searching for a city outside Egypt: the text you type is sent to Open-Meteo (geocoding-api.open-meteo.com). If what you type matches one of the stored Egyptian cities, nothing is sent. No precise location (coordinates) is sent to anyone, and the \"use my current location\" button sends your coordinates nowhere."),
        isNative
          ? L("الخدمات الخارجية الوحيدة هي alquran.cloud وcdn.islamic.network (وOpen-Meteo عند البحث عن مدينة). ترى هذه الخدمات عنوان الـ IP الخاص بك كأي خدمة على الإنترنت، ولها سياسات خصوصية خاصة بها. نحن لا نرسل لها اسمك ولا أي بيانات شخصية أخرى، ولا يوجد حساب في التطبيق.", "The only outside services are alquran.cloud and cdn.islamic.network (and Open-Meteo when you search for a city). They see your IP address, like any online service, and have their own privacy policies. We send them no name and no other personal data, and the app has no accounts.")
          : L("الخدمات الخارجية هي alquran.cloud وcdn.islamic.network (وOpen-Meteo عند البحث عن مدينة). هذه الخدمات ترى عنوان الـ IP الخاص بك كأي موقع ويب، ولها سياسات خصوصية خاصة بها. نحن لا نرسل لها اسمك ولا أي بيانات شخصية أخرى. التطبيق نفسه يُستضاف على GitHub Pages، وقد يسجّل GitHub زيارات الصفحة كأي استضافة.", "The outside services are alquran.cloud and cdn.islamic.network (and Open-Meteo when you search for a city). They see your IP address, like any website, and have their own privacy policies. We send them no name and no other personal data. The app itself is hosted on GitHub Pages, and GitHub may log page visits like any host."),
      ],
    },
    {
      h: L("الأذونات", "Permissions"),
      p: [isNative
        ? L("الموقع: اختياري، يُطلب فقط إذا ضغطت \"استخدم موقعي الحالي\". الإشعارات: لتنبيهات الأذان والتذكير، وتفعّلها أنت. المنبّهات الدقيقة والخدمة الأمامية: لتشغيل الأذان في وقته حتى لو التطبيق مقفول، وتشتغل فقط لو فعّلت التنبيهات. التشغيل بعد إعادة تشغيل الهاتف: لإعادة ضبط مواعيد الأذان. إعفاء البطارية يُفتح من إعدادات أندرويد فقط لو اخترته أنت. البوصلة لا تحتاج إذنًا على أندرويد. التطبيق يعمل بالكامل باختيار المدينة يدويًا، ولا يستخدم الكاميرا أو الميكروفون أو جهات الاتصال.", "Location: optional, asked only if you tap \"use my current location\". Notifications: for adhan and reminder alerts, and you turn them on. Exact alarms and the foreground service: so the adhan plays on time even when the app is closed; they run only if you turn alerts on. Run after the phone restarts: to set the adhan times again. Battery exemption opens in Android settings only if you choose it. The compass needs no permission on Android. The app works fully by choosing a city by hand. It does not use the camera, microphone or contacts.")
        : L("الموقع: اختياري، يُطلب فقط إذا ضغطت \"استخدم موقعي الحالي\". حساس الاتجاه: يُطلب فقط لتشغيل البوصلة. التطبيق يعمل بالكامل باختيار المدينة يدويًا. لا يستخدم الكاميرا أو الميكروفون أو جهات الاتصال.", "Location: optional, asked only if you tap \"use my current location\". Motion sensor: asked only to run the compass. The app works fully by choosing a city by hand. It does not use the camera, microphone or contacts.")],
    },
    {
      h: L("التواصل معنا", "Contact"),
      p: [L(`لأي سؤال عن الخصوصية: ${ltr(CONTACT.email)}`, `For any privacy question: ${CONTACT.email}`), L("آخر تحديث: ١ ديسمبر ٢٠٢٦.", "Last updated: 1 December 2026.")],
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
