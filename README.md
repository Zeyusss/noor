# نور · Noor

[العربية](#العربية) · English

A free Quran and prayer app that runs in the browser and installs on a phone like a normal app. Arabic first, English too. No ads, no account, no tracking. **Status: beta.**

**Open the app:** <https://zeyusss.github.io/noor/>
**Privacy policy:** <https://zeyusss.github.io/noor/privacy>

![Noor screens: home, reading, prayer times, adhkar, more](docs/screens.png)

## What it does

- **Quran:** all 114 surahs in Uthmani script, a translation (118 editions to choose from), Tafsir al-Muyassar, five text sizes, last read position, favorites and search.
- **Listening:** verse by verse with 15 reciters. Audio moves on from ayah to ayah.
- **Memorizing:** repeat an ayah range, hide verses, mark what you know and see your progress.
- **Prayer times and Qibla:** pick your city (or use your location). Countdown to the next prayer, a seven day log, Qibla compass, and an optional chime while the app is open.
- **Adhkar and tasbih:** morning, evening, sleep, after prayer and more from Hisn al-Muslim, with a tasbih counter.
- **Plans and tools:** khatma plan, missed prayers counter, 99 names of Allah, Quran supplications, Hijri calendar with occasions, zakat calculator.
- **Offline:** download surahs (text and audio) or the whole Quran text and read without internet.
- **Languages:** Arabic and English, full right-to-left layout.

## Install on a phone

- **Android (Chrome):** open the link, tap the three dots, then "Install app".
- **iPhone (Safari):** open the link, tap Share, then "Add to Home Screen".

## Where the data comes from

Nothing in the Quran text is typed by hand. It all comes from a public API and is cached on your device.

| Data | Source |
| --- | --- |
| Quran text, translations, Tafsir al-Muyassar | [Al Quran Cloud API](https://alquran.cloud/api) |
| Recitation audio | [Islamic Network CDN](https://islamic.network) |
| Prayer times, Qibla, 99 names | [Aladhan API](https://aladhan.com/prayer-times-api) |
| Adhkar and tasbih phrases | [Hisn al-Muslim](https://hisnmuslim.com), downloaded once and bundled unchanged |
| City search | [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api) |
| City name from location (optional) | [BigDataCloud](https://www.bigdatacloud.com) |
| Hijri date | The browser's Umm al-Qura calendar |

Full credits and font licenses are in [NOTICE.md](NOTICE.md).

## Privacy

Your settings, bookmarks, counters and plans are stored on your device only. The app has no account and no analytics. It does call the services above, and they see your IP address like any website does. Details: [privacy page](https://zeyusss.github.io/noor/privacy).

## Build it yourself

```
npm install
npm run dev      # local
npm run build    # output in dist/
```

Stack: Vite, React, TypeScript, React Router, Tailwind CSS v4, vite-plugin-pwa. The base path is set in `vite.config.ts` (`/noor/`). Every push to `main` is built and published by the GitHub Action in `.github/workflows/deploy.yml`.

## Project structure

```
src/
  features/     one folder per area
    home/  quran/  prayer/  adhkar/  downloads/  settings/
    more/       one file per tool (names, duas, khatma, qada, calendar, zakat, settings) and lib/
  shared/       components, hooks, i18n, lib (store, idb)
  styles/       global CSS
  assets/       fonts
  data/         bundled JSON (cities, hisn, tasbih)
  App.tsx  main.tsx  config.ts
public/         icons
docs/           README screenshots
```

## Known limits

- This is a beta. It has not been tested on many devices yet.
- A web page cannot sound the adhan while the app is closed. The chime only works while the app is open.
- The Hijri date can differ by a day from the one announced in Egypt. There is a manual adjustment.
- Background audio and lock screen controls depend on the browser. iPhone may pause between ayahs with the screen off.
- No recitation checking.

## License

Code and original artwork: [MIT](LICENSE). Third-party data, fonts and audio keep their own terms, see [NOTICE.md](NOTICE.md).

Contact: zeyad.dev911@gmail.com

---

## العربية

**نور** تطبيق مجاني للقرآن الكريم ومواقيت الصلاة والأذكار. يعمل من المتصفح ويتثبّت على الهاتف مثل أي تطبيق. بدون إعلانات ولا حساب ولا تتبّع. **النسخة الحالية تجريبية (Beta).**

**افتح التطبيق:** <https://zeyusss.github.io/noor/>
**سياسة الخصوصية:** <https://zeyusss.github.io/noor/privacy>

### المميزات

- **القرآن:** ١١٤ سورة بالرسم العثماني، مع ترجمة (١١٨ إصدارًا)، وتفسير الميسّر، وخمسة أحجام للخط، وآخر موضع قراءة، والمفضلة والبحث.
- **الاستماع:** آية بآية مع ١٥ قارئًا، وينتقل الصوت من آية إلى التي بعدها.
- **الحفظ:** تكرار مدى من الآيات، وإخفاء الآيات، وتعليم ما حفظته ومتابعة تقدّمك.
- **المواقيت والقبلة:** اختر مدينتك أو استخدم موقعك. عدّاد للصلاة القادمة، وسجل آخر ٧ أيام، وبوصلة القبلة، ونغمة اختيارية والتطبيق مفتوح.
- **الأذكار والسبحة:** أذكار الصباح والمساء والنوم وبعد الصلاة وغيرها من حصن المسلم، مع عدّاد للسبحة.
- **أدوات:** خطة ختمة، وعدّاد القضاء، وأسماء الله الحسنى، وأدعية من القرآن، والتقويم الهجري والمناسبات، وحاسبة الزكاة.
- **بدون إنترنت:** حمّل السور (النص والصوت) أو نص القرآن كله واقرأ بدون نت.
- **اللغات:** العربية والإنجليزية بتخطيط كامل من اليمين لليسار.

### التثبيت على الهاتف

- **أندرويد (كروم):** افتح الرابط، ثم النقاط الثلاث، ثم "تثبيت التطبيق".
- **آيفون (سفاري):** افتح الرابط، ثم زر المشاركة، ثم "إضافة إلى الشاشة الرئيسية".

### مصادر البيانات

نص القرآن لا يُكتب باليد في هذا المشروع. كله يأتي من واجهة برمجية عامة ويُحفظ مؤقتًا على جهازك. المصادر: Al Quran Cloud للنص والترجمات والتفسير، وIslamic Network للصوت، وAladhan للمواقيت والقبلة وأسماء الله الحسنى، وحصن المسلم للأذكار، وOpen-Meteo للبحث عن المدن. التفاصيل في [NOTICE.md](NOTICE.md).

### الخصوصية

إعداداتك وعلاماتك وعدّاداتك تبقى على جهازك فقط. لا يوجد حساب ولا أدوات تحليل. التطبيق يتصل بالخدمات المذكورة أعلاه، وهي ترى عنوان الـ IP الخاص بك كأي موقع ويب.

### التراخيص

الكود والتصميم الأصلي بترخيص [MIT](LICENSE). أما البيانات والخطوط والصوتيات من أطراف أخرى فلها شروطها الخاصة.

للتواصل: zeyad.dev911@gmail.com
