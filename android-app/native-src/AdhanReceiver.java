package io.github.zeyusss.nur;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import org.json.JSONObject;

/** Rings when an alarm fires: starts the adhan service, then arms the next alarm. Also re-arms after reboot or clock changes. */
public class AdhanReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        String a = intent.getAction();
        if ("io.github.zeyusss.nur.ADHAN".equals(a)) {
            try {
                String item = intent.getStringExtra("item");
                boolean test = intent.getBooleanExtra("test", false);
                if (item != null) {
                    if (!test) AdhanScheduler.prefs(c).edit().putLong("lastAt", new JSONObject(item).getLong("at")).apply();
                    JSONObject o = new JSONObject(item);
                    String kind = o.optString("kind", "adhan");
                    if ("remind".equals(kind) || "kahf".equals(kind)) AdhanService.remindNotification(c, o);
                    else AdhanService.start(c, item, intent.getBooleanExtra("alarm", true));
                    if (!test) AdhanScheduler.warnIfRunningOut(c);
                }
            } catch (Exception ignored) { }
        }
        AdhanScheduler.scheduleNext(c);
    }
}
