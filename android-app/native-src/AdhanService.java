package io.github.zeyusss.nur;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.IntentFilter;
import android.database.ContentObserver;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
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
    private boolean finishedNotified;
    private BroadcastReceiver volReceiver;
    private ContentObserver volObserver;
    private long volArmedAt;
    private int lastAlarmVol = -1, lastMusicVol = -1, lastRingVol = -1;

    /**
     * Pressing the phone's volume buttons while the adhan plays stops it (useful in a meeting).
     * An app cannot read hardware key presses directly, so this watches for the system changing a volume level.
     * Limit: if the volume is already at its maximum or minimum, the press changes nothing and cannot be seen.
     */
    private void watchVolume() {
        unwatchVolume();
        lastAlarmVol = am.getStreamVolume(AudioManager.STREAM_ALARM);
        lastMusicVol = am.getStreamVolume(AudioManager.STREAM_MUSIC);
        lastRingVol = am.getStreamVolume(AudioManager.STREAM_RING);
        volArmedAt = System.currentTimeMillis() + 1200; // ignore changes caused by starting the sound
        volReceiver = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) { checkVolume(); }
        };
        IntentFilter f = new IntentFilter("android.media.VOLUME_CHANGED_ACTION");
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(volReceiver, f, Context.RECEIVER_EXPORTED); else registerReceiver(volReceiver, f);
        volObserver = new ContentObserver(new Handler(Looper.getMainLooper())) {
            @Override public void onChange(boolean selfChange) { checkVolume(); }
        };
        getContentResolver().registerContentObserver(Settings.System.CONTENT_URI, true, volObserver);
    }

    private void checkVolume() {
        if (am == null || mp == null || System.currentTimeMillis() < volArmedAt) return;
        int a = am.getStreamVolume(AudioManager.STREAM_ALARM), m = am.getStreamVolume(AudioManager.STREAM_MUSIC), r = am.getStreamVolume(AudioManager.STREAM_RING);
        boolean changed = a != lastAlarmVol || m != lastMusicVol || r != lastRingVol;
        lastAlarmVol = a; lastMusicVol = m; lastRingVol = r;
        if (changed) finish(true);
    }

    private void unwatchVolume() {
        try { if (volReceiver != null) unregisterReceiver(volReceiver); } catch (Exception ignored) { }
        try { if (volObserver != null) getContentResolver().unregisterContentObserver(volObserver); } catch (Exception ignored) { }
        volReceiver = null; volObserver = null;
    }

    static void start(Context c, String itemJson, boolean alarm) {
        Intent i = new Intent(c, AdhanService.class).putExtra("item", itemJson).putExtra("alarm", alarm);
        try {
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
        } catch (Exception e) {
            // Android refused to start a service in the background: show a normal notification with the phone's own sound
            try { fallbackNotification(c, new JSONObject(itemJson)); } catch (Exception ignored) { }
        }
    }

    static void stopNow(Context c) {
        if (instance != null) instance.finish(false);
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

    static final int ID_RENEW = 7002;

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
        Notification n = base(c, it, CH_DONE).setAutoCancel(true).setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(Notification.DEFAULT_SOUND | Notification.DEFAULT_VIBRATE).build();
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
        boolean alarm = intent.getBooleanExtra("alarm", true);
        releaseAudio();
        channels(this);
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, AdhanService.class).setAction("STOP"), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = base(this, item, CH_PLAY).setOngoing(true).setPriority(NotificationCompat.PRIORITY_HIGH)
            .addAction(0, getString(R.string.adhan_stop), stop).build();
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
        watchVolume();
        return START_NOT_STICKY;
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
        unwatchVolume();
        releaseAudio();
        stopForeground(true);
        if (leaveNote && item != null && !finishedNotified) {
            finishedNotified = true;
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            nm.notify(item.optInt("id", 1), base(this, item, CH_DONE).setAutoCancel(true).setTimeoutAfter(6 * 60 * 60 * 1000L).build());
        }
        instance = null;
        stopSelf();
    }

    @Override public void onDestroy() { releaseAudio(); unwatchVolume(); instance = null; super.onDestroy(); }
}
