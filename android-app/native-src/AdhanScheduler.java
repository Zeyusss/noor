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
    static final int REQ_NEXT = 4101, REQ_TEST = 4102;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    static boolean canExact(Context c) {
        if (Build.VERSION.SDK_INT < 31) return true;
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        return am.canScheduleExactAlarms();
    }

    static int save(Context c, String itemsJson, boolean alarm) throws Exception {
        JSONArray a = new JSONArray(itemsJson);
        prefs(c).edit().putString("items", itemsJson).putBoolean("alarm", alarm).apply();
        AdhanService.cancelRenewNotification(c); // the app was just opened, so the list is fresh
        scheduleNext(c);
        return a.length();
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

    static void clear(Context c) {
        prefs(c).edit().remove("items").apply();
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        am.cancel(pending(c, REQ_NEXT, null, false));
    }

    static PendingIntent pending(Context c, int req, JSONObject item, boolean alarm) {
        Intent i = new Intent(c, AdhanReceiver.class).setAction("io.github.zeyusss.nur.ADHAN");
        if (item != null) { i.putExtra("item", item.toString()); i.putExtra("alarm", alarm); i.putExtra("test", req == REQ_TEST); }
        return PendingIntent.getBroadcast(c, req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void arm(Context c, int req, JSONObject item, boolean alarm) throws Exception {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        long at = item.getLong("at");
        PendingIntent pi = pending(c, req, item, alarm);
        if (canExact(c)) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
    }

    /** Arm the first alert that has not rung yet. Safe to call any time (boot, time change, new list). */
    static void scheduleNext(Context c) {
        try {
            SharedPreferences p = prefs(c);
            String s = p.getString("items", null);
            if (s == null) return;
            long last = p.getLong("lastAt", 0), now = System.currentTimeMillis();
            // alerts that share the same minute are told apart by their id, so none of them is skipped (an older save without lastId keeps the old behaviour)
            int lastId = p.getInt("lastId", Integer.MAX_VALUE);
            JSONArray a = new JSONArray(s);
            JSONObject best = null;
            for (int k = 0; k < a.length(); k++) {
                JSONObject o = a.getJSONObject(k); long at = o.getLong("at");
                // a missed alert (phone was off) still rings if it is under 10 minutes late
                int id = o.optInt("id", 0);
                if (at < last || (at == last && id <= lastId) || at < now - 10 * 60 * 1000) continue;
                if (best == null || at < best.getLong("at") || (at == best.getLong("at") && id < best.optInt("id", 0))) best = o;
            }
            if (best == null) return;
            arm(c, REQ_NEXT, best, p.getBoolean("alarm", true));
        } catch (Exception ignored) { }
    }

    static void setTest(Context c, JSONObject item, boolean alarm) throws Exception {
        arm(c, REQ_TEST, item, alarm);
    }
}
