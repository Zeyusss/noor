package io.github.zeyusss.nur;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;

import androidx.core.app.NotificationCompat;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

import org.json.JSONObject;

/**
 * Plays the adhan. Runs as a foreground service so Android lets it keep playing with the screen off.
 * With "alarm stream" on, the sound uses the alarm audio channel, which the ringer's silent and vibrate modes do not mute.
 */
public class AdhanService extends Service {
    static final String CH_PLAY = "noor_adhan_play_v2", CH_DONE = "noor_adhan_done_v2", CH_REMIND = "noor_remind_v1";
    static final int ID_PLAY = 7001;
    static AdhanService instance;

    private MediaPlayer mp;
    private AudioManager am;
    private AudioFocusRequest focus;
    private PowerManager.WakeLock wl;
    private JSONObject item;
    private boolean finishedNotified, spoken;

    static void start(Context c, String itemJson, boolean alarm) {
        Intent i = new Intent(c, AdhanService.class).putExtra("item", itemJson).putExtra("alarm", alarm);
        try {
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
        } catch (Exception e) {
            // Android refused to start a service in the background: show a normal notification with the phone's own sound
            try { fallbackNotification(c, new JSONObject(itemJson)); } catch (Exception ignored) { }
        }
    }

    /** Spoken dhikr: a short recorded voice (AI-generated) for the periodic reminder. Runs the same way as the adhan so Android lets it play with the screen off. */
    static void startSpoken(Context c, String itemJson) {
        Intent i = new Intent(c, AdhanService.class).putExtra("item", itemJson).putExtra("spoken", true);
        try {
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
        } catch (Exception e) {
            try { dhikrNotification(c, new JSONObject(itemJson)); } catch (Exception ignored) { }
        }
    }

    static void stopNow(Context c) {
        if (instance != null) instance.finish(false);
    }

    // ---- "Prayed / Later" quick actions: the prayer log lives in the web part, so a tap here is saved in a small pending list
    // (SharedPreferences) and the app copies it into the log the next time it opens. Nothing here needs the app to be open.
    static final String ACT = "io.github.zeyusss.nur.PRAYER_ACTION", NUDGE = "io.github.zeyusss.nur.NUDGE";
    static final int ID_NUDGE = 7004, NUDGE_REQ = 4103, NUDGE_MIN = 10;
    static final String[] FIVE = {"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"};
    static final String[] FIVE_AR = {"الفجر", "الظهر", "العصر", "المغرب", "العشاء"};

    static int prayerIndex(String p) { for (int i = 0; i < FIVE.length; i++) if (FIVE[i].equals(p)) return i; return -1; }

    /** The local day (yyyy-MM-dd) of the alert, the same key the web part uses for its log. */
    static String dayKey(long at) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(at)); }

    static PendingIntent action(Context c, String what, String p, String k, int nid) {
        Intent i = new Intent(c, AdhanReceiver.class).setAction(ACT).putExtra("do", what).putExtra("p", p).putExtra("k", k).putExtra("nid", nid);
        // one request code per prayer and action, so an older notification keeps its own prayer
        return PendingIntent.getBroadcast(c, 6000 + prayerIndex(p) * 10 + ("PRAYED".equals(what) ? 1 : 2), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static NotificationCompat.Builder withActions(Context c, NotificationCompat.Builder b, JSONObject it, boolean later) {
        String p = it.optString("p");
        if (prayerIndex(p) < 0) return b;
        String k = dayKey(it.optLong("at", System.currentTimeMillis()));
        int nid = it.optInt("id", 1);
        b.addAction(0, "صليت ✓ · Prayed", action(c, "PRAYED", p, k, nid));
        if (later) b.addAction(0, "لسه · Later", action(c, "LATER", p, k, nid));
        return b;
    }

    /** Handles a tap on "Prayed" or "Later": stop the adhan, clear its notifications, then save the mark or plan a nudge. */
    static void handleAction(Context c, Intent in) {
        String what = in.getStringExtra("do"), p = in.getStringExtra("p"), k = in.getStringExtra("k");
        int nid = in.getIntExtra("nid", 1);
        NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
        stopNow(c);
        nm.cancel(nid); nm.cancel(ID_NUDGE);
        android.app.AlarmManager am = (android.app.AlarmManager) c.getSystemService(ALARM_SERVICE);
        am.cancel(nudgePending(c, null, null));
        if (prayerIndex(p) < 0 || k == null) return;
        if ("PRAYED".equals(what)) {
            savePrayed(c, p, k);
        } else if ("LATER".equals(what)) {
            am.setAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + NUDGE_MIN * 60 * 1000L, nudgePending(c, p, k));
        }
    }

    /** Saves a "Prayed" mark (from a notification action or the full-screen adhan screen) and mirrors it into the week snapshot the screen draws. */
    static void savePrayed(Context c, String p, String k) {
        synchronized (AdhanService.class) {
            try {
                android.content.SharedPreferences sp = AdhanScheduler.prefs(c);
                org.json.JSONArray a = new org.json.JSONArray(sp.getString("prayed", "[]"));
                a.put(new JSONObject().put("k", k).put("p", p));
                sp.edit().putString("prayed", a.toString()).apply();
            } catch (Exception ignored) { }
            try {
                android.content.SharedPreferences sp = AdhanScheduler.prefs(c);
                JSONObject log = new JSONObject(sp.getString("log", "{}"));
                org.json.JSONArray a = log.optJSONArray(k);
                if (a == null) a = new org.json.JSONArray();
                boolean has = false;
                for (int i = 0; i < a.length(); i++) if (p.equals(a.optString(i))) { has = true; break; }
                if (!has) { a.put(p); log.put(k, a); sp.edit().putString("log", log.toString()).apply(); }
            } catch (Exception ignored) { }
        }
    }

    /** Whether Android lets this app use full-screen intents right now (always allowed before Android 14). */
    static boolean fullscreenGranted(Context c) {
        if (Build.VERSION.SDK_INT >= 34) {
            NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
            return nm.canUseFullScreenIntent();
        }
        return true;
    }

    /** The full-screen adhan screen shows only when the user turned the setting on AND Android allows it. */
    static boolean fullscreenAllowed(Context c) {
        return AdhanScheduler.prefs(c).getBoolean("fullscreen", false) && fullscreenGranted(c);
    }

    static PendingIntent nudgePending(Context c, String p, String k) {
        Intent i = new Intent(c, AdhanReceiver.class).setAction(NUDGE);
        if (p != null) i.putExtra("p", p).putExtra("k", k);
        return PendingIntent.getBroadcast(c, NUDGE_REQ, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Quiet question 10 minutes after "Later": did you pray? Same two buttons. */
    static void nudgeNotification(Context c, String p, String k) {
        int pi = prayerIndex(p);
        if (pi < 0 || k == null) return;
        channels(c);
        NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
        Notification n = new NotificationCompat.Builder(c, CH_REMIND)
            .setSmallIcon(R.drawable.ic_stat_noor)
            .setContentTitle("هل صلّيت " + FIVE_AR[pi] + "؟").setContentText("صليت ولا لا؟ اضغط «صليت» لتسجيلها في نور.")
            .setColor(0xFF4C3423).setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setContentIntent(open(c)).setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT).setTimeoutAfter(3 * 60 * 60 * 1000L)
            .addAction(0, "صليت ✓ · Prayed", action(c, "PRAYED", p, k, ID_NUDGE))
            .addAction(0, "لسه · Later", action(c, "LATER", p, k, ID_NUDGE)).build();
        nm.notify(ID_NUDGE, n);
    }

    /** The check 12 minutes after the adhan: a light notification, only if the prayer is not already marked in the log. */
    static void askNotification(Context c, JSONObject it) {
        String p = it.optString("p");
        if (prayerIndex(p) < 0) return;
        String k = dayKey(it.optLong("ref", it.optLong("at", System.currentTimeMillis())));
        try {
            JSONObject log = new JSONObject(AdhanScheduler.prefs(c).getString("log", "{}"));
            org.json.JSONArray a = log.optJSONArray(k);
            if (a != null) for (int i = 0; i < a.length(); i++) if (p.equals(a.optString(i))) return;
        } catch (Exception ignored) { }
        nudgeNotification(c, p, k);
    }

    /** True while the adhan sound is on (used by the Home banner). */
    static boolean isPlaying() {
        AdhanService s = instance;
        return s != null && s.mp != null && !s.spoken;
    }

    static void channels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
        NotificationChannel play = new NotificationChannel(CH_PLAY, "الأذان أثناء التشغيل / Adhan playing", NotificationManager.IMPORTANCE_HIGH);
        play.setSound(null, null); play.enableVibration(false); play.setShowBadge(false); play.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(play);
        NotificationChannel done = new NotificationChannel(CH_DONE, "تنبيهات الصلاة / Prayer alerts", NotificationManager.IMPORTANCE_DEFAULT);
        done.setSound(null, null); done.enableVibration(false); done.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(done);
        // pre-prayer and Friday reminders: a normal notification with the phone's own sound, so silent and vibrate modes are respected
        NotificationChannel rem = new NotificationChannel(CH_REMIND, "تذكيرات الصلاة والجمعة / Prayer and Friday reminders", NotificationManager.IMPORTANCE_DEFAULT);
        rem.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(rem);
        // periodic dhikr reminders: the phone's notification sound, a short chime shipped with the app, or no sound
        NotificationChannel dp = new NotificationChannel(CH_DHIKR_PHONE, "ذكر دوري (صوت الهاتف) / Dhikr reminders (phone sound)", NotificationManager.IMPORTANCE_DEFAULT);
        dp.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(dp);
        NotificationChannel dc = new NotificationChannel(CH_DHIKR_CHIME, "ذكر دوري (نغمة نور) / Dhikr reminders (Noor chime)", NotificationManager.IMPORTANCE_DEFAULT);
        dc.setSound(Uri.parse("android.resource://" + c.getPackageName() + "/raw/noor_chime"),
            new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        dc.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(dc);
        NotificationChannel dq = new NotificationChannel(CH_DHIKR_QUIET, "ذكر دوري (بدون صوت) / Dhikr reminders (silent)", NotificationManager.IMPORTANCE_LOW);
        dq.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(dq);
    }

    static PendingIntent open(Context c) {
        Intent i = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static NotificationCompat.Builder base(Context c, JSONObject it, String ch) {
        return new NotificationCompat.Builder(c, ch)
            .setSmallIcon(R.drawable.ic_stat_noor)
            .setContentTitle(it.optString("title")).setContentText(it.optString("body"))
            .setStyle(new NotificationCompat.BigTextStyle().bigText(it.optString("body")))
            .setColor(0xFF4C3423).setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setContentIntent(open(c));
    }

    /** A quiet reminder (before a prayer, or Friday Al-Kahf): one notification, no adhan audio, no foreground service. */
    static void remindNotification(Context c, JSONObject it) {
        channels(c);
        NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
        Notification n = new NotificationCompat.Builder(c, CH_REMIND)
            .setSmallIcon(R.drawable.ic_stat_noor)
            .setContentTitle(it.optString("title")).setContentText(it.optString("body"))
            .setStyle(new NotificationCompat.BigTextStyle().bigText(it.optString("body")))
            .setColor(0xFF4C3423).setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setContentIntent(open(c))
            .setAutoCancel(true).setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setTimeoutAfter("remind".equals(it.optString("kind")) ? 2 * 60 * 60 * 1000L : 12 * 60 * 60 * 1000L).build();
        nm.notify(it.optInt("id", 2), n);
    }

    static final int ID_RENEW = 7002, ID_DHIKR = 7003;
    static final String CH_DHIKR_PHONE = "noor_dhikr_phone_v1", CH_DHIKR_CHIME = "noor_dhikr_chime_v1", CH_DHIKR_QUIET = "noor_dhikr_quiet_v1";

    /** Periodic dhikr reminder: one notification, always the same id so they replace each other. "sound" is phone, chime or none. */
    static void dhikrNotification(Context c, JSONObject it) {
        channels(c);
        String sound = it.optString("sound", "phone");
        String ch = "chime".equals(sound) ? CH_DHIKR_CHIME : "none".equals(sound) || "spoken".equals(sound) ? CH_DHIKR_QUIET : CH_DHIKR_PHONE;
        NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
        Notification n = new NotificationCompat.Builder(c, ch)
            .setSmallIcon(R.drawable.ic_stat_noor)
            .setContentTitle(it.optString("title")).setContentText(it.optString("body"))
            .setStyle(new NotificationCompat.BigTextStyle().bigText(it.optString("body")))
            .setColor(0xFF4C3423).setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setContentIntent(open(c))
            .setAutoCancel(true).setPriority("none".equals(sound) || "spoken".equals(sound) ? NotificationCompat.PRIORITY_LOW : NotificationCompat.PRIORITY_DEFAULT)
            .setTimeoutAfter(6 * 60 * 60 * 1000L).build();
        nm.notify(ID_DHIKR, n);
    }

    /** Quiet notification (phone's own sound settings): the saved alert list is about to run out. Same id each time, so it never piles up. */
    static void renewNotification(Context c) {
        channels(c);
        NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
        Notification n = new NotificationCompat.Builder(c, CH_REMIND)
            .setSmallIcon(R.drawable.ic_stat_noor)
            .setContentTitle("افتح نور لتجديد التنبيهات").setContentText("تنبيهات الأذان المسجّلة ستنتهي خلال أيام.")
            .setColor(0xFF4C3423).setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setContentIntent(open(c))
            .setAutoCancel(true).setOnlyAlertOnce(true).setPriority(NotificationCompat.PRIORITY_LOW).build();
        nm.notify(ID_RENEW, n);
    }

    static void cancelRenewNotification(Context c) {
        ((NotificationManager) c.getSystemService(NOTIFICATION_SERVICE)).cancel(ID_RENEW);
    }

    static void fallbackNotification(Context c, JSONObject it) {
        channels(c);
        NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
        Notification n = withActions(c, base(c, it, CH_DONE).setAutoCancel(true).setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(Notification.DEFAULT_SOUND | Notification.DEFAULT_VIBRATE), it, true).build();
        nm.notify(it.optInt("id", 1), n);
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "STOP".equals(intent.getAction())) { finish(false); return START_NOT_STICKY; }
        instance = this;
        String s = intent == null ? null : intent.getStringExtra("item");
        if (s == null) { stopSelf(); return START_NOT_STICKY; }
        try { item = new JSONObject(s); } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        spoken = intent.getBooleanExtra("spoken", false);
        if (spoken) { playSpoken(); return START_NOT_STICKY; }
        boolean alarm = intent.getBooleanExtra("alarm", true);
        releaseAudio();
        channels(this);
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, AdhanService.class).setAction("STOP"), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder nb = base(this, item, CH_PLAY).setOngoing(true).setPriority(NotificationCompat.PRIORITY_HIGH)
            .addAction(0, getString(R.string.adhan_stop), stop);
        // the optional full-screen adhan screen (off by default; the user grants Android's permission themselves)
        if (fullscreenAllowed(this)) {
            Intent fs = new Intent(this, AdhanScreenActivity.class)
                .putExtra("p", item.optString("p")).putExtra("at", item.optLong("at", System.currentTimeMillis()))
                .putExtra("nid", item.optInt("id", 1)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            nb.setFullScreenIntent(PendingIntent.getActivity(this, 6100 + Math.max(0, prayerIndex(item.optString("p"))), fs, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE), true);
        }
        Notification n = withActions(this, nb, item, false).build();
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(ID_PLAY, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(ID_PLAY, n);
        } catch (Exception e) { fallbackNotification(this, item); stopSelf(); return START_NOT_STICKY; }

        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "noor:adhan"); wl.acquire(8 * 60 * 1000L);
        am = (AudioManager) getSystemService(AUDIO_SERVICE);
        // in silent or vibrate mode the phone makes no sound of its own, so a short buzz tells the user it is time
        if (alarm && am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL) {
            Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
            if (v != null && v.hasVibrator()) {
                if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(new long[]{0, 400, 200, 400}, -1)); else v.vibrate(new long[]{0, 400, 200, 400}, -1);
            }
        }
        play(item.optString("sound", "muezzin1"), alarm);
        return START_NOT_STICKY;
    }

    /** Plays d<clip>.ogg for a dhikr reminder (notification audio stream: silent and vibrate modes are respected), or the pre-adhan voice (alarm stream: they are not). The text notification stays after it ends. */
    private void playSpoken() {
        releaseAudio();
        channels(this);
        int clip = item.optInt("clip", 0);
        Notification n = new NotificationCompat.Builder(this, CH_DHIKR_QUIET)
            .setSmallIcon(R.drawable.ic_stat_noor)
            .setContentTitle(item.optString("title")).setContentText(item.optString("body"))
            .setStyle(new NotificationCompat.BigTextStyle().bigText(item.optString("body")))
            .setColor(0xFF4C3423).setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setContentIntent(open(this))
            .setOngoing(true).setPriority(NotificationCompat.PRIORITY_LOW).build();
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(ID_DHIKR, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(ID_DHIKR, n);
        } catch (Exception e) { dhikrNotification(this, item); spoken = false; stopSelf(); return; }
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "noor:dhikr"); wl.acquire(60 * 1000L);
        am = (AudioManager) getSystemService(AUDIO_SERVICE);
        // the ten-minutes-before voice is a prayer alert like the adhan: it plays on the alarm stream, so silent and vibrate do not mute it
        // (the spoken dhikr stays on the notification stream and follows silent mode). The volume is the user's alarm volume.
        boolean pre = "pre".equals(item.optString("kind"));
        AudioAttributes attrs = new AudioAttributes.Builder().setUsage(pre ? AudioAttributes.USAGE_ALARM : AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(attrs).build();
                am.requestAudioFocus(focus);
            }
            mp = new MediaPlayer();
            mp.setAudioAttributes(attrs);
            AssetFileDescriptor fd = getAssets().openFd(item.optString("file", "").length() > 0 ? "public/adhan/" + item.optString("file") : "public/adhan/dhikr/d" + clip + ".ogg");
            mp.setDataSource(fd.getFileDescriptor(), fd.getStartOffset(), fd.getLength()); fd.close();
            mp.setOnCompletionListener(m -> finish(true));
            mp.setOnErrorListener((m, w, e) -> { finish(true); return true; });
            mp.setOnPreparedListener(MediaPlayer::start);
            mp.prepareAsync();
        } catch (Exception e) { finish(true); }
    }

    private final AudioManager.OnAudioFocusChangeListener focusListener = change -> {
        if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) finish(false);
        // AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK (a short system sound) is ignored: the adhan keeps playing
    };

    private void play(String sound, boolean alarm) {
        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(alarm ? AudioAttributes.USAGE_ALARM : AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build();
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                // The adhan always starts, even over music (the result of this request is not checked on purpose).
                // After it has started, a phone call or another app taking the audio stops it.
                focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(attrs)
                    .setOnAudioFocusChangeListener(focusListener, new android.os.Handler(android.os.Looper.getMainLooper())).build();
                am.requestAudioFocus(focus);
            }
            mp = new MediaPlayer();
            mp.setAudioAttributes(attrs);
            if ("system".equals(sound)) {
                Uri u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
                mp.setDataSource(this, u);
            } else {
                AssetFileDescriptor fd = getAssets().openFd("public/adhan/" + sound + ".ogg");
                mp.setDataSource(fd.getFileDescriptor(), fd.getStartOffset(), fd.getLength()); fd.close();
            }
            mp.setOnCompletionListener(m -> finish(true));
            mp.setOnErrorListener((m, w, e) -> { finish(false); return true; });
            mp.setOnPreparedListener(MediaPlayer::start);
            mp.prepareAsync();
        } catch (Exception e) { fallbackNotification(this, item); finish(false); }
    }

    private void releaseAudio() {
        try { if (mp != null) { mp.release(); } } catch (Exception ignored) { }
        mp = null;
        if (Build.VERSION.SDK_INT >= 26 && focus != null && am != null) { am.abandonAudioFocusRequest(focus); focus = null; }
        if (wl != null && wl.isHeld()) wl.release();
        wl = null;
    }

    /** Stop playing. When the adhan ended by itself, leave a normal notification the user can swipe away. */
    private void finish(boolean leaveNote) {
        releaseAudio();
        stopForeground(true);
        if (spoken) {
            spoken = false;
            if (item != null) dhikrNotification(this, item); // the text reminder stays after the voice
            instance = null;
            stopSelf();
            return;
        }
        if (leaveNote && item != null && !finishedNotified) {
            finishedNotified = true;
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            nm.notify(item.optInt("id", 1), withActions(this, base(this, item, CH_DONE).setAutoCancel(true).setTimeoutAfter(6 * 60 * 60 * 1000L), item, true).build());
        }
        instance = null;
        stopSelf();
    }

    @Override public void onDestroy() { releaseAudio(); instance = null; super.onDestroy(); }
}
