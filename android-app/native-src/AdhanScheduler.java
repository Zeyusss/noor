package io.github.zeyusss.nur;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/** Keeps the list of upcoming prayer alerts and always arms exactly one Android alarm: the next one. */
public class AdhanScheduler {
    static final String PREFS = "noor_adhan";
    static final int REQ_NEXT = 4101, REQ_TEST = 4102, REQ_WATCH = 4103;
    /** How far ahead the watchdog is set. It only re-arms the next alert, so its exact timing does not matter. */
    static final long WATCH_MS = 6L * 60 * 60 * 1000;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    static boolean canExact(Context c) {
        if (Build.VERSION.SDK_INT < 31) return true;
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        return am.canScheduleExactAlarms();
    }

    /** Adhans in the list the app is about to replace that were due while it was closed and never rang: the phone was off, or an OEM
     * stopped the app. The last one that rang is kept in `lastAt`/`lastId`, so anything due after it and still unfired is missed. */
    static JSONObject missedIn(Context c, String oldJson) {
        JSONObject r = new JSONObject();
        if (oldJson == null) return r;
        try {
            JSONArray a = new JSONArray(oldJson);
            SharedPreferences p = prefs(c);
            long lastAt = p.getLong("lastAt", 0);
            int lastId = p.getInt("lastId", Integer.MAX_VALUE);
            long now = System.currentTimeMillis();
            long[] ats = new long[a.length()];
            int[] ids = new int[a.length()];
            String[] kinds = new String[a.length()];
            for (int k = 0; k < a.length(); k++) {
                JSONObject o = a.getJSONObject(k);
                ats[k] = o.getLong("at"); ids[k] = o.optInt("id", 0); kinds[k] = o.optString("kind", "adhan");
            }
            int[] t = AdhanMissed.tally(ats, ids, kinds, lastAt, lastId, now);
            if (t[0] > 0) { r.put("missed", t[0]); r.put("missedPrayer", t[2] >= 0 ? a.getJSONObject(t[2]).optString("p", "") : ""); }
            // a reminder that was due while the app was closed is worth telling too: it is the "it sometimes does not ring" complaint
            if (t[1] > 0) r.put("missedReminders", t[1]);
        } catch (Exception ignored) { }
        return r;
    }

    static JSONObject save(Context c, String itemsJson, boolean alarm) throws Exception {
        JSONArray a = new JSONArray(itemsJson);
        JSONObject r = missedIn(c, prefs(c).getString("items", null));
        java.util.TimeZone tz = java.util.TimeZone.getDefault();
        prefs(c).edit().putString("items", itemsJson).putBoolean("alarm", alarm)
                .putString("tz", tz.getID()).putInt("tzoff", tz.getOffset(System.currentTimeMillis())).apply();
        AdhanService.cancelRenewNotification(c); // the app was just opened, so the list is fresh
        scheduleNext(c);
        r.put("count", a.length());
        return r;
    }

    static final long WARN_MS = 7L * 24 * 60 * 60 * 1000;

    /** Called each time an alert rings: if the saved list ends in under 7 days, show a quiet notification asking the user to open the app. */
    static void warnIfRunningOut(Context c) {
        try {
            String s = prefs(c).getString("items", null);
            if (s == null) return;
            JSONArray a = new JSONArray(s);
            long now = System.currentTimeMillis();
            // the last alert of each kind: dhikr reminders are planned for fewer days than the prayers, so each kind has its own end
            java.util.HashMap<String, Long> lastOf = new java.util.HashMap<>();
            for (int k = 0; k < a.length(); k++) {
                JSONObject o = a.getJSONObject(k);
                String kind = o.optString("kind", "adhan");
                if ("kahf".equals(kind)) continue; // Fridays only: its last one can be up to 6 days earlier by design
                Long prev = lastOf.get(kind);
                long at = o.getLong("at");
                if (prev == null || at > prev) lastOf.put(kind, at);
            }
            for (long l : lastOf.values()) if (l - now < WARN_MS) { AdhanService.renewNotification(c); break; }
        } catch (Exception ignored) { }
    }

    /** The chain of alerts is one alarm long: the next alert is armed only when the one before it rings. If a single
     * alarm is dropped (an OEM cleaner stops the app, the user force-stops it, Doze eats it), nothing is armed again
     * until the app is opened, which is exactly "the reminders sometimes do not fire". This alarm wakes every few hours
     * and does nothing but arm the next alert again, so a broken chain repairs itself instead of waiting for the user. */
    static void armWatch(Context c) {
        try {
            Intent i = new Intent(c, AdhanReceiver.class).setAction("io.github.zeyusss.nur.WATCH");
            PendingIntent pi = PendingIntent.getBroadcast(c, REQ_WATCH, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            // no need for exactness: it only arms the next alert, and it must not be blocked when exact alarms are refused
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + WATCH_MS, pi);
        } catch (Exception ignored) { }
    }

    static void clear(Context c) {
        prefs(c).edit().remove("items").apply();
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        am.cancel(pending(c, REQ_NEXT, null, false));
        try {
            Intent w = new Intent(c, AdhanReceiver.class).setAction("io.github.zeyusss.nur.WATCH");
            am.cancel(PendingIntent.getBroadcast(c, REQ_WATCH, w, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        } catch (Exception ignored) { }
    }

    static PendingIntent pending(Context c, int req, JSONObject item, boolean alarm) {
        Intent i = new Intent(c, AdhanReceiver.class).setAction("io.github.zeyusss.nur.ADHAN");
        if (item != null) { i.putExtra("item", item.toString()); i.putExtra("alarm", alarm); i.putExtra("test", req == REQ_TEST); }
        return PendingIntent.getBroadcast(c, req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** How late a reminder may arrive. */
    static final long WINDOW_MS = 15L * 60 * 1000;

    /** The kinds that are a clock time on the phone rather than a prayer time: the dhikr reminder, the two daily messages
     * and Al-Kahf. Only these may arrive a little late. The adhan and the reminder before and after it must not.
     * Kept separate from the alarm call so the rule can be tested without a phone. */
    static boolean isWindowKind(String kind) {
        return "dhikr".equals(kind) || "daily".equals(kind) || "kahf".equals(kind);
    }

    /**
     * Android lets an app have about one "while idle" alarm every few minutes, and the exact ones count too. A reminder
     * landing just before an adhan could take that turn and push the call to prayer late, so the reminders above are set
     * as a window (any time in the next quarter of an hour) instead of an exact alarm. That takes them out of the count
     * and leaves it to the adhan, and a window needs no exact-alarm permission at all, so these reminders keep working
     * even when the user has not allowed exact alarms. The trade is that a reminder can arrive late, and on a phone that
     * has been idle for a long time Android may hold it back to its next waking window: late, but not lost.
     */
    static void arm(Context c, int req, JSONObject item, boolean alarm) throws Exception {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        long at = item.getLong("at");
        PendingIntent pi = pending(c, req, item, alarm);
        if (isWindowKind(item.optString("kind", "adhan"))) am.setWindow(AlarmManager.RTC_WAKEUP, at, WINDOW_MS, pi);
        else if (canExact(c)) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
    }

    /** Alerts that are a clock time on the phone (dhikr reminders, the two daily messages, Al-Kahf) are saved with the
     * local date (`dy`, yyyymmdd) and minute of day (`md`) they were built for. After the phone's time zone changes they
     * would ring at the old clock time, so they are moved to the same local time in the new zone. Prayer times are real
     * instants for the chosen city, so they are left exactly as they are. Returns the new list, or null if nothing moved. */
    static String rebaseWallClock(JSONArray a) throws Exception {
        java.util.TimeZone tz = java.util.TimeZone.getDefault();
        boolean moved = false;
        for (int k = 0; k < a.length(); k++) {
            JSONObject o = a.getJSONObject(k);
            if (!o.has("md") || !o.has("dy")) continue; // saved by an older build: left as it was
            int dy = o.getInt("dy"), md = o.getInt("md");
            java.util.Calendar cal = java.util.Calendar.getInstance(tz);
            cal.clear();
            cal.set(dy / 10000, (dy / 100) % 100 - 1, dy % 100, md / 60, md % 60, 0);
            long at = cal.getTimeInMillis();
            if (at != o.getLong("at")) { o.put("at", at); moved = true; }
        }
        return moved ? a.toString() : null;
    }

    /** Arm the first alert that has not rung yet. Safe to call any time (boot, time change, new list). */
    static void scheduleNext(Context c) {
        try {
            SharedPreferences p = prefs(c);
            String s = p.getString("items", null);
            if (s == null) return;
            // the phone may have moved to another time zone since the list was saved, or the zone's own offset may have changed
            // (daylight saving keeps the same zone id, so the offset has to be compared as well, or every clock-time reminder
            // rings an hour off until the app is opened)
            java.util.TimeZone tz = java.util.TimeZone.getDefault();
            String tzId = tz.getID();
            int tzOff = tz.getOffset(System.currentTimeMillis());
            if (!tzId.equals(p.getString("tz", "")) || tzOff != p.getInt("tzoff", Integer.MIN_VALUE)) {
                String moved = rebaseWallClock(new JSONArray(s));
                p.edit().putString("tz", tzId).putInt("tzoff", tzOff).putString("items", moved != null ? moved : s).apply();
                if (moved != null) s = moved;
            }
            long last = p.getLong("lastAt", 0), now = System.currentTimeMillis();
            // alerts that share the same minute are told apart by their id, so none of them is skipped (an older save without lastId keeps the old behaviour)
            int lastId = p.getInt("lastId", Integer.MAX_VALUE);
            JSONArray a = new JSONArray(s);
            JSONObject best = null;
            for (int k = 0; k < a.length(); k++) {
                JSONObject o = a.getJSONObject(k); long at = o.getLong("at");
                // a missed alert (phone was off) still rings if it is under 10 minutes late
                int id = o.optInt("id", 0);
                // a reminder that Android delayed (Doze, or inexact alarms) is still worth ringing an hour late; an adhan is not,
                // so the time-sensitive kinds keep the short window. Dropping a delayed reminder is how "it sometimes does not
                // arrive" happens: the alarm goes off late, nothing rings, and the next one is armed instead.
                String kind = o.optString("kind", "adhan");
                long late = ("dhikr".equals(kind) || "daily".equals(kind) || "kahf".equals(kind)) ? 60 * 60 * 1000L : 10 * 60 * 1000L;
                if (at < last || (at == last && id <= lastId) || at < now - late) continue;
                if (best == null || at < best.getLong("at") || (at == best.getLong("at") && id < best.optInt("id", 0))) best = o;
            }
            armWatch(c);
            if (best == null) return;
            arm(c, REQ_NEXT, best, p.getBoolean("alarm", true));
        } catch (Exception e) {
            // A failure to arm used to vanish into a bare catch: no log, no notice, and the phone simply stopped ringing.
            // Record the type and how many alerts the list holds, so a later read can tell a withdrawn exact-alarm
            // permission from a race at boot without guessing. Same store and same file as the fired alerts.
            try {
                SharedPreferences p = prefs(c);
                int count = 0;
                try { String s = p.getString("items", null); if (s != null) count = new JSONArray(s).length(); } catch (Exception ignored) { }
                String rec = AdhanFireLog.line(count, System.currentTimeMillis(), "armfail", e.getClass().getSimpleName(), false, false);
                p.edit().putString("fireLog", AdhanFireLog.add(p.getString("fireLog", null), rec, AdhanFireLog.KEEP)).apply();
            } catch (Exception ignored) { }
        }
    }

    static void setTest(Context c, JSONObject item, boolean alarm) throws Exception {
        arm(c, REQ_TEST, item, alarm);
    }
}
