import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "ar" | "en";
const KEY = "qk.lang";

const dict = {
  ar: {
    appName: "نور",
    tabPrayer: "الصلاة", tabHome: "الرئيسية", tabQuran: "القرآن الكريم", tabQibla: "القبلة", tabKhatma: "الختمة", tabFav: "المفضلة",
    language: "اختيار اللغة", home: "الرئيسية",
    surahs: "قائمة السور", surah: "قراءة السورة", audio: "الصوتيات",
    favorites: "المفضلة", downloads: "إدارة التحميلات", qibla: "القبلة",
    support: "المساعدة والدعم",
    chooseLang: "اختار لغتك", chooseLangSub: "لنبدأ رحلتك مع كتاب الله",
    arName: "العربية", arCap: "اللغة الأساسية للتطبيق", enName: "English", enCap: "Continue in English",
    tagline: "نور لهدايتك وحياة أفضل", verseOfDay: "آية اليوم", lastRead: "متابعة القراءة", surahsStat: "السور",
    ayahWord: "الآية", library: "المكتبة", bannerTitle: "اقرأ.. وتدبر", bannerSub: "رحلة إيمانية في كل آية",
    surahTab: "جميع السور", juzTab: "الجزء", hizbTab: "الأحزاب", searchSurah: "ابحث عن سورة أو رقم",
    meccan: "مكية", medinan: "مدنية", quranSub: "كتاب الله.. نور في حياتك", juzLabel: "الجزء", settings: "الإعدادات", translation: "الترجمة", fontSize: "حجم الخط", back: "رجوع", sizeS: "صغير", sizeM: "متوسط", sizeL: "كبير", qiblaTitle: "القبلة", locating: "جارٍ تحديد موقعك", dirCard: "الاتجاه", distCard: "المسافة إلى الكعبة", km: "كم",
    locDenied: "تم رفض إذن الموقع. فعّله من إعدادات المتصفح ثم أعد المحاولة.", locUnsupported: "جهازك لا يدعم تحديد الموقع.", locFailed: "تعذّر تحديد موقعك.",
    enableCompass: "تفعيل البوصلة", compassDenied: "تم رفض إذن حساس الاتجاه. أعد المحاولة ووافق على الإذن.",
    compassUnsupported: "جهازك لا يوفّر حساس البوصلة. يظهر اتجاه القبلة بالنسبة للشمال فقط.", compassNeeds: "اضغط لتفعيل حساس الاتجاه وتدوير البوصلة مع هاتفك.",
    compassLive: "البوصلة تعمل", yourCity: "موقعك الحالي", faceHint: "أدر هاتفك حتى يشير السهم إلى أعلى الشاشة",
    dN: "شمال", dNE: "شمال شرق", dE: "شرق", dSE: "جنوب شرق", dS: "جنوب", dSW: "جنوب غرب", dW: "غرب", dNW: "شمال غرب", reciter: "مشاري راشد العفاسي", play: "تشغيل", pause: "إيقاف مؤقت", nextAyah: "الآية التالية", nextSurah: "السورة التالية", prevSurah: "السورة السابقة", prevAyah: "الآية السابقة", repeatLbl: "تكرار", shuffleLbl: "عشوائي",
    listenSub: "استمع إلى القرآن بصوت", favTitle: "المفضلة", favSub: "كل ما تفضله في مكان واحد", favQuran: "القرآن الكريم", favAudio: "الصوتيات",
    favEmpty: "لا توجد عناصر مفضلة بعد", addFav: "إضافة إلى المفضلة", removeFav: "إزالة من المفضلة", open: "فتح", audioError: "تعذّر تشغيل الصوت", surahWord: "سورة", noResults: "لا توجد نتائج",
    dlTitle: "إدارة التحميلات", dlSub: "يمكنك الاستماع والقراءة بدون إنترنت", storageUsed: "المساحة المستخدمة", dlOfFree: "من المساحة المتاحة على جهازك", dlOf: "من", tabAll: "الكل", tabQuranDl: "القرآن الكريم", tabAudioDl: "الصوتيات",
    dlNew: "تحميل سورة", dlPick: "اختر السورة", dlText: "تحميل النص", dlAudio: "تحميل الصوت (آية آية)", dlFull: "تحميل السورة كاملة (للاستماع)", kindFull: "صوت السورة كاملة", dlRunning: "جارٍ التحميل", dlFailed: "فشل التحميل", dlEmpty: "لا توجد تحميلات بعد", dlEmptySub: "اختر سورة من الأعلى لتحميلها", deleteLbl: "حذف", kindText: "نص", kindAudio: "صوت", approx: "الأحجام تقريبية",     helpTitle: "المساعدة والدعم", helpSub: "نحن هنا لمساعدتك دائمًا", cMsg: "إرسال رسالة من داخل التطبيق", cMsgSub: "اكتب لنا وسنرد عليك", cWa: "واتساب", cMail: "البريد الإلكتروني", faqTitle: "الأسئلة الشائعة",
    fName: "الاسم", fMsg: "رسالتك", fSend: "إرسال", fNote: "سيفتح تطبيق البريد عندك والرسالة جاهزة للإرسال.", fSubject: "رسالة من تطبيق نور", waText: "السلام عليكم، عندي استفسار عن التطبيق",
    q1: "كيف يمكنني تحميل سور القرآن الكريم؟", a1: "افتح «إدارة التحميلات»، اختر السورة من قائمة «تحميل سورة»، ثم اضغط «تحميل النص» أو «تحميل الصوت». سيظهر شريط تقدم حتى يكتمل التحميل.",
    q2: "كيف أستمع إلى الأذكار والسور بدون إنترنت؟", a2: "بعد تحميل صوت سورة، شغّلها من صفحة الصوتيات أو من قراءة السورة بدون اتصال. السور التي لم تُحمَّل تحتاج إلى إنترنت.",
    q3: "كيف أغيّر لغة التطبيق؟", a3: "افتح شاشة اللغة من الزر أدناه واختر العربية أو English.", a3b: "فتح شاشة اللغة",
    q4: "كيف أثبّت التطبيق على هاتفي؟", a4: "على أندرويد: من قائمة المتصفح اختر «تثبيت التطبيق». على آيفون: افتح الموقع في سفاري، اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».",
    q5: "كيف أحذف التحميلات لتوفير المساحة؟", a5: "من «إدارة التحميلات» اضغط أيقونة الحذف بجانب أي عنصر محمّل.",
    noTranslation: "بدون ترجمة", listFailed: "تعذّر تحميل القائمة", reciterPick: "القارئ", smaller: "تصغير الخط", larger: "تكبير الخط", transMissing: "الترجمة المختارة غير متاحة بدون إنترنت. حمّلها من إدارة التحميلات.",
    searchTitle: "البحث في القرآن", searchSub: "ابحث في كلمات الآيات", searchPlaceholder: "اكتب كلمة أو جزءًا من آية", searchHint: "اكتب حرفين على الأقل. بالعربية يبحث في نص القرآن، وبغيرها يبحث في الترجمة المختارة.", searchInArabic: "البحث في نص القرآن", searchInTranslation: "البحث في الترجمة", searchFailed: "تعذّر البحث. البحث يحتاج إلى إنترنت.", resultsWord: "نتيجة", showMore: "عرض المزيد", clear: "مسح", searchVerses: "ابحث في آيات القرآن",
    dlUses: "التحميل سيكون بـ",
    prayerTitle: "مواقيت الصلاة", nextPrayer: "الصلاة القادمة", inTime: "بعد", pFajr: "الفجر", pSunrise: "الشروق", pDhuhr: "الظهر", pAsr: "العصر", pMaghrib: "المغرب", pIsha: "العشاء",
    prayerNeedsLoc: "نحتاج موقعك لحساب مواقيت الصلاة. تُحسب المواقيت على هاتفك ولا يخرج موقعك منه.", prayerAllow: "السماح بتحديد الموقع", prayerFailed: "تعذّر تحميل المواقيت.", prayerOfflineNote: "لا يوجد اتصال. تظهر آخر مواقيت محفوظة.", prayerMethod: "طريقة الحساب", prayerUpdateLoc: "تحديث الموقع", prayerNoAdhan: "التطبيق لا يشغّل أذانًا. تقدر تفعّل نغمة تنبيه وهو مفتوح من الإعدادات.", prayerHome: "مواقيت الصلاة", prayerHomeSub: "اعرف موعد الصلاة القادمة",
    memTitle: "وضع الحفظ", memFrom: "من الآية", memTo: "إلى الآية", memEach: "تكرار الآية", memRounds: "تكرار المقطع", memRound: "الدورة", memUntilStop: "حتى أوقف", memHide: "إخفاء الآيات (اضغط على الآية لإظهارها)", memStart: "ابدأ التكرار", memStop: "إيقاف", memMark: "علّم كمحفوظة", memUnmark: "إزالة علامة الحفظ",
    memScreen: "ما حفظته", memSub: "تابع تقدّمك في الحفظ", memTotal: "آية محفوظة من", memEmpty: "لم تعلّم أي آية بعد", memEmptySub: "افتح سورة ثم اضغط علامة ✓ بجانب كل آية تحفظها", memOpen: "فتح", memHome: "ما حفظته", memHomeSub: "تابع حفظك", memHomeCount: "آية محفوظة",
    tabMore: "المزيد", qiblaPickCity: "اختار مدينتك لحساب اتجاه القبلة. محتاجين اسم المدينة بس.", qiblaChangeCity: "تغيير المدينة",
    tafsir: "تفسير", copy: "نسخ", copied: "اتنسخت الآية", copyFail: "المتصفح منع النسخ", tafsirTitle: "التفسير الميسّر", tafsirFail: "تعذّر تحميل التفسير.",
    loading: "جارٍ التحميل", error: "تعذّر التحميل", retry: "إعادة المحاولة", switchLang: "English",
  },
  en: {
    appName: "Noor",
    tabPrayer: "Prayer", tabHome: "Home", tabQuran: "Quran", tabQibla: "Qibla", tabKhatma: "Khatma", tabFav: "Favorites",
    language: "Choose language", home: "Home",
    surahs: "Surah list", surah: "Surah reading", audio: "Audio",
    favorites: "Favorites", downloads: "Downloads", qibla: "Qibla direction",
    support: "Help & support",
    chooseLang: "Choose your language", chooseLangSub: "Let's start your journey with the Book of Allah",
    arName: "العربية", arCap: "اللغة الأساسية للتطبيق", enName: "English", enCap: "Continue in English",
    tagline: "Light for your guidance, a better life", verseOfDay: "Verse of the day", lastRead: "Last read", surahsStat: "Surahs",
    ayahWord: "Ayah", library: "Library", bannerTitle: "اقرأ.. وتدبر", bannerSub: "A journey of faith in every verse",
    surahTab: "All surahs", juzTab: "Juz", hizbTab: "Hizb", searchSurah: "Search a surah or number",
    meccan: "Meccan", medinan: "Medinan", quranSub: "The Book of Allah, a light in your life", juzLabel: "Juz", settings: "Settings", translation: "Translation", fontSize: "Font size", back: "Back", sizeS: "Small", sizeM: "Medium", sizeL: "Large", qiblaTitle: "Qibla", locating: "Finding your location", dirCard: "Direction", distCard: "Distance to Kaaba", km: "km",
    locDenied: "Location permission was denied. Allow it in your browser settings and retry.", locUnsupported: "Your device does not support location.", locFailed: "Could not get your location.",
    enableCompass: "Enable compass", compassDenied: "Motion sensor permission was denied. Retry and allow it.",
    compassUnsupported: "Your device has no compass sensor. The Qibla bearing is shown relative to north only.", compassNeeds: "Tap to enable the direction sensor so the compass turns with your phone.",
    compassLive: "Compass is live", yourCity: "Your location", faceHint: "Turn your phone until the needle points to the top of the screen",
    dN: "North", dNE: "North-east", dE: "East", dSE: "South-east", dS: "South", dSW: "South-west", dW: "West", dNW: "North-west", reciter: "Mishary Alafasy", play: "Play", pause: "Pause", nextAyah: "Next ayah", prevAyah: "Previous ayah", nextSurah: "Next surah", prevSurah: "Previous surah", repeatLbl: "Repeat", shuffleLbl: "Shuffle",
    listenSub: "Listen to the Quran, recited by", favTitle: "Favorites", favSub: "Everything you love in one place", favQuran: "Quran", favAudio: "Audio",
    favEmpty: "No favorites yet", addFav: "Add to favorites", removeFav: "Remove from favorites", open: "Open", audioError: "Could not play audio", surahWord: "Surah", noResults: "No results",
    dlTitle: "Downloads", dlSub: "Read and listen without internet", storageUsed: "Storage used", dlOfFree: "of the space available on your device", dlOf: "of", tabAll: "All", tabQuranDl: "Quran", tabAudioDl: "Audio",
    dlNew: "Download a surah", dlPick: "Choose a surah", dlText: "Download text", dlAudio: "Download audio (verse by verse)", dlFull: "Download whole surah (listening)", kindFull: "Whole-surah audio", dlRunning: "Downloading", dlFailed: "Download failed", dlEmpty: "No downloads yet", dlEmptySub: "Pick a surah above to download it", deleteLbl: "Delete", kindText: "Text", kindAudio: "Audio", approx: "Sizes are approximate",     helpTitle: "Help & support", helpSub: "We are always here to help", cMsg: "Send a message from the app", cMsgSub: "Write to us and we will reply", cWa: "WhatsApp", cMail: "Email", faqTitle: "Frequently asked questions",
    fName: "Name", fMsg: "Your message", fSend: "Send", fNote: "This opens your email app with the message ready to send.", fSubject: "Message from the Noor app", waText: "Hello, I have a question about the app",
    q1: "How do I download surahs?", a1: "Open Downloads, pick a surah under \"Download a surah\", then tap \"Download text\" or \"Download audio\". A progress bar shows until it finishes.",
    q2: "How do I listen offline?", a2: "After you download a surah's audio, play it from the Audio screen or the reader with no connection. Surahs you have not downloaded need internet.",
    q3: "How do I change the app language?", a3: "Open the language screen with the button below and choose Arabic or English.", a3b: "Open language screen",
    q4: "How do I install the app on my phone?", a4: "On Android: browser menu, then \"Install app\". On iPhone: open the site in Safari, tap Share, then \"Add to Home Screen\".",
    q5: "How do I delete downloads to free space?", a5: "In Downloads, tap the delete icon next to any downloaded item.",
    noTranslation: "No translation", listFailed: "Could not load the list", reciterPick: "Reciter", smaller: "Smaller text", larger: "Larger text", transMissing: "The chosen translation is not available offline. Download it in Downloads.",
    searchTitle: "Search the Quran", searchSub: "Search the words of the verses", searchPlaceholder: "Type a word or part of a verse", searchHint: "Type at least 2 letters. Arabic searches the Quran text; other languages search the chosen translation.", searchInArabic: "Searching the Quran text", searchInTranslation: "Searching the translation", searchFailed: "Search failed. Search needs internet.", resultsWord: "results", showMore: "Show more", clear: "Clear", searchVerses: "Search the verses",
    dlUses: "Downloads use",
    prayerTitle: "Prayer times", nextPrayer: "Next prayer", inTime: "in", pFajr: "Fajr", pSunrise: "Sunrise", pDhuhr: "Dhuhr", pAsr: "Asr", pMaghrib: "Maghrib", pIsha: "Isha",
    prayerNeedsLoc: "We need your location to work out prayer times. The times are calculated on your phone and your location never leaves it.", prayerAllow: "Allow location", prayerFailed: "Could not load the times.", prayerOfflineNote: "No connection. Showing the last saved times.", prayerMethod: "Calculation method", prayerUpdateLoc: "Update location", prayerNoAdhan: "The app does not play adhan. You can turn on a chime while it is open, in Settings.", prayerHome: "Prayer times", prayerHomeSub: "See when the next prayer is",
    memTitle: "Memorize", memFrom: "From ayah", memTo: "To ayah", memEach: "Repeat ayah", memRounds: "Repeat the passage", memRound: "Round", memUntilStop: "Until I stop", memHide: "Hide the verses (tap one to show it)", memStart: "Start repeating", memStop: "Stop", memMark: "Mark as memorized", memUnmark: "Remove memorized mark",
    memScreen: "Memorized", memSub: "Track your memorizing", memTotal: "ayahs memorized of", memEmpty: "No ayahs marked yet", memEmptySub: "Open a surah and tap the ✓ next to each ayah you know", memOpen: "Open", memHome: "Memorized", memHomeSub: "Track memorizing", memHomeCount: "ayahs memorized",
    tabMore: "More", qiblaPickCity: "Pick your city to find the Qibla direction. Only the city name is needed.", qiblaChangeCity: "Change city",
    tafsir: "Tafsir", copy: "Copy", copied: "Verse copied", copyFail: "Copy was blocked by the browser", tafsirTitle: "Al-Muyassar tafsir (Arabic)", tafsirFail: "Could not load the tafsir.",
    loading: "Loading", error: "Could not load", retry: "Retry", switchLang: "العربية",
  },
} as const;
export type Key = keyof typeof dict.ar;

interface Ctx { lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string; chosen: boolean }
const I18n = createContext<Ctx>(null!);

export function I18nProvider({ children }: { children: ReactNode }) {
  const stored = localStorage.getItem(KEY) as Lang | null;
  const [lang, setLangState] = useState<Lang>(stored ?? "ar");
  const [chosen, setChosen] = useState(!!stored);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = (l: Lang) => {
    localStorage.setItem(KEY, l);
    setLangState(l);
    setChosen(true);
  };
  return <I18n.Provider value={{ lang, setLang, chosen, t: (k) => dict[lang][k] }}>{children}</I18n.Provider>;
}
export const useI18n = () => useContext(I18n);
