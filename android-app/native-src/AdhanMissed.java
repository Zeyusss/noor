package io.github.zeyusss.nur;

/**
 * Alerts that were due while the app was closed and never rang: the phone was off, or an OEM stopped the app.
 * An adhan is only worth ringing a few minutes late; a reminder is still useful an hour later. Pure Java, so the rule
 * can be tested without a phone.
 */
final class AdhanMissed {
    private AdhanMissed() { }

    static final long ADHAN_LATE_MS = 10L * 60 * 1000;
    static final long REMINDER_LATE_MS = 60L * 60 * 1000;

    /** True for the kinds that are a reminder rather than the call to prayer. */
    static boolean isReminder(String kind) {
        if (kind == null) return false;
        switch (kind) {
            case "dhikr": case "daily": case "kahf": case "pre": case "remind": case "ask":
                return true;
            default:
                return false;
        }
    }

    /**
     * Counts what was missed. `ats`, `ids` and `kinds` are parallel arrays of the saved alerts.
     * Returns {missed adhans, missed reminders, index of the newest missed adhan or -1}.
     */
    static int[] tally(long[] ats, int[] ids, String[] kinds, long lastAt, int lastId, long now) {
        int adhan = 0, reminders = 0, newest = -1;
        long newestAt = 0;
        for (int i = 0; i < ats.length; i++) {
            long at = ats[i];
            if (at < lastAt || (at == lastAt && ids[i] <= lastId)) continue; // it rang
            boolean reminder = isReminder(kinds[i]);
            if (at > now - (reminder ? REMINDER_LATE_MS : ADHAN_LATE_MS)) continue; // not due yet, or still in its window
            if (reminder) reminders++;
            else {
                adhan++;
                if (newest < 0 || at >= newestAt) { newest = i; newestAt = at; }
            }
        }
        return new int[]{adhan, reminders, newest};
    }
}
