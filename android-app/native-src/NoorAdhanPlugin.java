package io.github.zeyusss.nur;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import org.json.JSONObject;

/** Bridge between the web app and the native adhan alarms. */
@CapacitorPlugin(name = "NoorAdhan")
public class NoorAdhanPlugin extends Plugin {
    @PluginMethod
    public void schedule(PluginCall call) {
        try {
            JSArray items = call.getArray("items");
            boolean alarm = Boolean.TRUE.equals(call.getBoolean("alarmStream", true));
            JSONObject saved = AdhanScheduler.save(getContext(), items.toString(), alarm);
            JSObject r = new JSObject();
            r.put("count", saved.optInt("count", 0));
            r.put("exact", AdhanScheduler.canExact(getContext()));
            // an adhan that was due while the app was closed and never rang: the web side shows it instead of staying silent about it
            if (saved.optInt("missed", 0) > 0) { r.put("missed", saved.optInt("missed", 0)); r.put("missedPrayer", saved.optString("missedPrayer", "")); }
            if (saved.optInt("missedReminders", 0) > 0) r.put("missedReminders", saved.optInt("missedReminders", 0));
            call.resolve(r);
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    /** In-app brightness: only this window (needs no permission). -1 = follow the phone setting. */
    @PluginMethod
    public void setBrightness(PluginCall call) {
        final float v = call.getFloat("value", -1f);
        try {
            getActivity().runOnUiThread(() -> {
                android.view.WindowManager.LayoutParams lp = getActivity().getWindow().getAttributes();
                lp.screenBrightness = v < 0 ? android.view.WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE : Math.max(0.05f, Math.min(1f, v));
                getActivity().getWindow().setAttributes(lp);
            });
            call.resolve();
        } catch (Exception e) { call.reject("brightness failed"); }
    }

    @PluginMethod
    public void cancelAll(PluginCall call) {
        AdhanScheduler.clear(getContext());
        call.resolve();
    }

    /** "Delete all my data": stop the sound, cancel the alarm, empty the saved alert list and preferences, remove every notification of the app. */
    @PluginMethod
    public void wipe(PluginCall call) {
        try {
            AdhanService.stopNow(getContext());
            AdhanScheduler.clear(getContext());
            ((android.app.AlarmManager) getContext().getSystemService(android.content.Context.ALARM_SERVICE)).cancel(AdhanService.nudgePending(getContext(), null, null));
            AdhanScheduler.prefs(getContext()).edit().clear().apply();
            ((android.app.NotificationManager) getContext().getSystemService(android.content.Context.NOTIFICATION_SERVICE)).cancelAll();
            call.resolve();
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod
    public void test(PluginCall call) {
        try {
            JSObject item = call.getObject("item");
            boolean alarm = Boolean.TRUE.equals(call.getBoolean("alarmStream", true));
            AdhanScheduler.setTest(getContext(), new JSONObject(item.toString()), alarm);
            call.resolve();
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        AdhanService.stopNow(getContext());
        call.resolve();
    }

    /** The "Prayed" marks tapped in notifications since the app was last open: returned once, then cleared. */
    @PluginMethod
    public void takePrayed(PluginCall call) {
        JSObject r = new JSObject();
        synchronized (AdhanService.class) {
            try {
                android.content.SharedPreferences sp = AdhanScheduler.prefs(getContext());
                r.put("items", new com.getcapacitor.JSArray(sp.getString("prayed", "[]")));
                sp.edit().remove("prayed").apply();
            } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); return; }
        }
        call.resolve(r);
    }

    @PluginMethod
    public void isPlaying(PluginCall call) {
        JSObject r = new JSObject();
        r.put("playing", AdhanService.isPlaying());
        call.resolve(r);
    }

    /** The prayer log, mirrored kept on the phone for the "did you pray" notification while the app is closed. */
    @PluginMethod
    public void setLogSnapshot(PluginCall call) {
        AdhanScheduler.prefs(getContext()).edit().putString("log", call.getString("json", "{}")).apply();
        call.resolve();
    }

    /** Where the full-screen adhan screen asked to go (Quran or Qibla): returned once, then cleared. */
    @PluginMethod
    public void takeRoute(PluginCall call) {
        android.content.SharedPreferences sp = AdhanScheduler.prefs(getContext());
        String route = sp.getString("route", "");
        if (!route.isEmpty()) sp.edit().remove("route").apply();
        JSObject r = new JSObject();
        r.put("route", route);
        call.resolve(r);
    }

    @PluginMethod
    public void batteryState(PluginCall call) {
        PowerManager pm = (PowerManager) getContext().getSystemService(android.content.Context.POWER_SERVICE);
        JSObject r = new JSObject();
        r.put("unrestricted", pm.isIgnoringBatteryOptimizations(getContext().getPackageName()));
        call.resolve(r);
    }

    /** Opens the system list of battery optimisation settings (no special permission needed). */
    @PluginMethod
    public void openBattery(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { openAppSettings(call); }
    }

    /** The phone's alarm volume. The adhan plays on the alarm stream, so at zero it is heard as silence on a loud phone. */
    @PluginMethod
    public void alarmVolume(PluginCall call) {
        try {
            android.media.AudioManager am = (android.media.AudioManager) getContext().getSystemService(android.content.Context.AUDIO_SERVICE);
            JSObject r = new JSObject();
            r.put("volume", am.getStreamVolume(android.media.AudioManager.STREAM_ALARM));
            r.put("max", am.getStreamMaxVolume(android.media.AudioManager.STREAM_ALARM));
            call.resolve(r);
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    /** The phone's sound settings, where the alarm volume slider is. */
    @PluginMethod
    public void openSoundSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_SOUND_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { openAppSettings(call); }
    }

    /** Channels the user turned off in the phone settings. The app's own notification permission can be granted while a
     * channel is off, and then those alerts never appear: the web side names them so the user can turn them back on. */
    @PluginMethod
    public void blockedChannels(PluginCall call) {
        JSObject r = new JSObject();
        com.getcapacitor.JSArray off = new com.getcapacitor.JSArray();
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                android.app.NotificationManager nm = (android.app.NotificationManager) getContext().getSystemService(android.content.Context.NOTIFICATION_SERVICE);
                for (String id : AdhanService.CHANNELS) {
                    android.app.NotificationChannel ch = nm.getNotificationChannel(id);
                    if (ch != null && ch.getImportance() == android.app.NotificationManager.IMPORTANCE_NONE) off.put(id);
                }
            }
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); return; }
        r.put("off", off);
        call.resolve(r);
    }

    /** The last alerts that fired on this phone, newest first, one record per line (due, fired, kind, prayer, idle, screenOn).
     * Local only: it is read by the troubleshoot section so a late alert can be seen as a number. */
    @PluginMethod
    public void fireLog(PluginCall call) {
        JSObject r = new JSObject();
        try { r.put("log", AdhanScheduler.prefs(getContext()).getString("fireLog", "")); } catch (Exception e) { r.put("log", ""); }
        call.resolve(r);
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }
}
