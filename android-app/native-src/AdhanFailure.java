package io.github.zeyusss.nur;

/**
 * The words shown when an alert could not be started at all: the reason is logged and the user gets a notification,
 * because a silent phone at prayer time looks like the app simply forgot. Pure Java on purpose, so it can be tested
 * without an Android device.
 */
final class AdhanFailure {
    private AdhanFailure() { }

    /** True for the kinds that are a reminder rather than the call to prayer. */
    static boolean isReminder(String kind) {
        if (kind == null) return false;
        switch (kind) {
            case "dhikr": case "remind": case "kahf": case "daily": case "pre": case "ask":
                return true;
            default:
                return false;
        }
    }

    /** What the notification says: which prayer failed, or that a reminder failed. Never empty. */
    static String text(String kind, String prayer) {
        String p = prayer == null ? "" : prayer.trim();
        if (isReminder(kind)) return "تذكير نور لم يعمل. افتح التطبيق لتراه.";
        return p.isEmpty() ? "الأذان لم يعمل. افتح التطبيق لتراه." : "أذان " + p + " لم يعمل. افتح التطبيق لتراه.";
    }
}
