/** The Android notification channels the app uses, named for the screen that has to say one of them is turned off.
 * A channel can be off while the app's own notification permission is granted, and then those alerts never appear. */
export const CHANNEL_NAMES: Record<string, { ar: string; en: string }> = {
  noor_adhan_play_v2: { ar: "الأذان أثناء التشغيل", en: "Adhan playing" },
  noor_adhan_done_v2: { ar: "تنبيهات الصلاة", en: "Prayer alerts" },
  noor_remind_v1: { ar: "تذكيرات الصلاة والجمعة", en: "Prayer and Friday reminders" },
  noor_daily_am_v1: { ar: "رسالة الصباح", en: "Morning message" },
  noor_daily_pm_v1: { ar: "رسالة الليل", en: "Night message" },
  noor_dhikr_phone_v1: { ar: "الذكر الدوري بصوت الهاتف", en: "Dhikr reminders with the phone sound" },
  noor_dhikr_chime_v1: { ar: "الذكر الدوري بنغمة نور", en: "Dhikr reminders with the Noor chime" },
  noor_dhikr_quiet_v1: { ar: "الذكر الدوري بدون صوت", en: "Silent dhikr reminders" },
};

/** The names of the channels that are off, in the screen's language and in the order they were given.
 * A channel id this build does not know is dropped rather than shown raw. */
export const channelNames = (ids: readonly string[], lang: string): string[] =>
  ids.map((id) => CHANNEL_NAMES[id]).filter(Boolean).map((n) => (lang === "en" ? n.en : n.ar));
