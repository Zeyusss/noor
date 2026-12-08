package io.github.zeyusss.nur;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import org.json.JSONObject;

/** Rings when an alarm fires: arms the next alarm, then starts the adhan service. Also re-arms after reboot or clock changes. */
public class AdhanReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        String a = intent.getAction();
        if (AdhanService.ACT.equals(a)) { AdhanService.handleAction(c, intent); return; }
        if (AdhanService.NUDGE.equals(a)) { AdhanService.nudgeNotification(c, intent.getStringExtra("p"), intent.getStringExtra("k")); return; }
        if ("io.github.zeyusss.nur.ADHAN".equals(a)) {
            String item = intent.getStringExtra("item");
            boolean test = intent.getBooleanExtra("test", false);
            JSONObject o = null;
            try {
                if (item != null) {
                    o = new JSONObject(item);
                    if (!test) AdhanScheduler.prefs(c).edit().putLong("lastAt", o.getLong("at")).putInt("lastId", o.optInt("id", 0)).apply();
                }
            } catch (Exception ignored) { }
            // Arm the next alert FIRST, so that nothing below (starting the sound, a crash, a refused service) can leave the list without its next alarm.
            AdhanScheduler.scheduleNext(c);
            try {
                if (o != null) {
                    String kind = o.optString("kind", "adhan");
                    if ("dhikr".equals(kind) || "pre".equals(kind)) { if ("spoken".equals(o.optString("sound")) && AdhanScheduler.canExact(c) && (o.optInt("clip", 0) > 0 || o.optString("file").length() > 0)) AdhanService.startSpoken(c, item); else AdhanService.dhikrNotification(c, o); }
                    else if ("ask".equals(kind)) AdhanService.askNotification(c, o);
                    else if ("remind".equals(kind) || "kahf".equals(kind) || "daily".equals(kind)) AdhanService.remindNotification(c, o);
                    else AdhanService.start(c, item, intent.getBooleanExtra("alarm", true));
                    if (!test) AdhanScheduler.warnIfRunningOut(c);
                }
            } catch (Exception e) {
                // silence with no trace is worse than a quiet note: log why, and tell the user the alert did not start
                AdhanService.failureNotification(c, item, e);
            }
            return;
        }
        AdhanScheduler.scheduleNext(c);
    }
}
