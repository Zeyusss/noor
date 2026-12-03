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
            int n = AdhanScheduler.save(getContext(), items.toString(), alarm);
            JSObject r = new JSObject(); r.put("count", n); r.put("exact", AdhanScheduler.canExact(getContext()));
            call.resolve(r);
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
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

    /** App options the native part needs while the app is closed. Today: the full-screen adhan screen on/off. */
    @PluginMethod
    public void setOptions(PluginCall call) {
        AdhanScheduler.prefs(getContext()).edit().putBoolean("fullscreen", Boolean.TRUE.equals(call.getBoolean("fullscreen", false))).apply();
        call.resolve();
    }

    /** Whether Android currently lets this app use full-screen intents (Android 14+ special app access; always allowed before). */
    @PluginMethod
    public void fullscreenState(PluginCall call) {
        JSObject r = new JSObject();
        r.put("allowed", AdhanService.fullscreenGranted(getContext()));
        call.resolve(r);
    }

    /** Opens the system's full-screen intent setting for this app (Android 14+); older versions fall back to the app's settings page. */
    @PluginMethod
    public void openFullscreenSettings(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                Intent i = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + getContext().getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                call.resolve();
            } else openAppSettings(call);
        } catch (Exception e) { openAppSettings(call); }
    }

    /** The prayer log, mirrored so the full-screen adhan screen can draw the week while the app is closed. */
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

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }
}
