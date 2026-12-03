package io.github.zeyusss.nur;

import android.app.Activity;
import android.app.KeyguardManager;
import android.app.NotificationManager;
import android.content.Intent;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.text.format.DateFormat;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Iterator;
import java.util.Locale;

/**
 * The full-screen adhan screen. The adhan notification shows it through a full-screen intent, only when the user
 * turned the setting on and (Android 14+) granted the full-screen permission themselves. It shows the prayer name
 * and time, a "Prayed" button, the last 7 days for this prayer, and shortcuts to the Quran and Qibla screens.
 * Drawn in code (no layout files), in the app's own colors.
 */
public class AdhanScreenActivity extends Activity {
    static final int CREAM = 0xFFF7F0E3, INK = 0xFF2B1D12, BROWN = 0xFF4C3423, GOLD = 0xFFC9A227, GREEN = 0xFF2E7D32, MUTED = 0xFF8A7A68, LINE = 0xFFE3D5BD, RED = 0xFFB3261E;

    private String p, k;
    private long at;
    private int nid;
    private LinearLayout week;
    private TextView record;

    @Override
    public void onCreate(Bundle b) {
        super.onCreate(b);
        // over the lock screen, screen on: the calls on Android 8.1+, the window flags before that
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
            KeyguardManager km = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
            if (km != null) km.requestDismissKeyguard(this, null);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD);
        }
        Intent in = getIntent();
        p = in.getStringExtra("p");
        at = in.getLongExtra("at", System.currentTimeMillis());
        k = in.getStringExtra("k");
        nid = in.getIntExtra("nid", 1);
        if (k == null) k = AdhanService.dayKey(at);
        int pi = AdhanService.prayerIndex(p);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setBackgroundColor(CREAM);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        int pad = dp(24);
        root.setPadding(pad, dp(48), pad, pad);

        ImageView mark = new ImageView(this);
        mark.setImageResource(R.drawable.ic_stat_noor);
        mark.setColorFilter(BROWN);
        int ms = dp(56);
        root.addView(mark, new LinearLayout.LayoutParams(ms, ms));

        root.addView(text("حان الآن موعد الأذان", 15, MUTED, false), margins(0, 18, 0, 0));
        TextView name = text(pi >= 0 ? AdhanService.FIVE_AR[pi] : "", 44, BROWN, true);
        root.addView(name, margins(0, 4, 0, 0));
        root.addView(text(DateFormat.getTimeFormat(this).format(new Date(at)), 20, INK, false), margins(0, 2, 0, 0));

        week = new LinearLayout(this);
        week.setOrientation(LinearLayout.HORIZONTAL);
        week.setGravity(Gravity.CENTER);
        root.addView(week, margins(0, 28, 0, 0));
        renderWeek();

        record = button("صليت ✓ · Prayed", GREEN, 0xFFFFFFFF);
        record.setOnClickListener(v -> recordPrayed());
        root.addView(record, margins(0, 28, 0, 0));

        LinearLayout shortcuts = new LinearLayout(this);
        shortcuts.setOrientation(LinearLayout.HORIZONTAL);
        shortcuts.setGravity(Gravity.CENTER);
        shortcuts.addView(outline("المصحف", "quran"));
        View gap = new View(this);
        shortcuts.addView(gap, new LinearLayout.LayoutParams(dp(12), 1));
        shortcuts.addView(outline("القبلة", "qibla"));
        root.addView(shortcuts, margins(0, 14, 0, 0));

        TextView stop = text("إيقاف الأذان · Stop", 14, MUTED, false);
        stop.setPadding(dp(16), dp(14), dp(16), dp(14));
        stop.setOnClickListener(v -> { AdhanService.stopNow(this); finish(); });
        root.addView(stop, margins(0, 18, 0, 0));

        setContentView(root);
    }

    /** The record button: save the mark (same small pending list the notification actions use), stop the adhan, refresh. */
    private void recordPrayed() {
        if (AdhanService.prayerIndex(p) < 0) return;
        AdhanService.savePrayed(this, p, k);
        AdhanService.stopNow(this);
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancel(nid);
        record.setText("تم التسجيل ✓");
        record.setEnabled(false);
        renderWeek();
    }

    /** A shortcut: remember where to go, open the app (it reads the route when it shows), close this screen. */
    private void go(String route) {
        AdhanScheduler.prefs(this).edit().putString("route", route).apply();
        try {
            Intent i = getPackageManager().getLaunchIntentForPackage(getPackageName());
            if (i != null) startActivity(i);
        } catch (Exception ignored) { }
        finish();
    }

    /** Seven circles, ending today: ✓ prayed, ✗ missed (only for days the log covers), · today still pending or before the log. */
    private void renderWeek() {
        week.removeAllViews();
        JSONObject log;
        try { log = new JSONObject(AdhanScheduler.prefs(this).getString("log", "{}")); }
        catch (Exception e) { log = new JSONObject(); }
        String first = null;
        for (Iterator<String> it = log.keys(); it.hasNext();) {
            String key = it.next();
            if (first == null || key.compareTo(first) < 0) first = key;
        }
        String today = AdhanService.dayKey(System.currentTimeMillis());
        Calendar cal = Calendar.getInstance();
        SimpleDateFormat wd = new SimpleDateFormat("EEE", new Locale("ar"));
        for (int i = 6; i >= 0; i--) {
            cal.setTime(new Date());
            cal.add(Calendar.DATE, -i);
            String dk = AdhanService.dayKey(cal.getTimeInMillis());
            boolean prayed = false;
            try {
                JSONArray a = log.optJSONArray(dk);
                if (a != null) for (int j = 0; j < a.length(); j++) if (p.equals(a.optString(j))) { prayed = true; break; }
            } catch (Exception ignored) { }
            String mark; int color;
            if (prayed) { mark = "✓"; color = GREEN; }
            else if (dk.equals(today) || first == null || dk.compareTo(first) < 0 || dk.compareTo(today) > 0) { mark = "·"; color = MUTED; }
            else { mark = "✗"; color = RED; }

            LinearLayout cell = new LinearLayout(this);
            cell.setOrientation(LinearLayout.VERTICAL);
            cell.setGravity(Gravity.CENTER_HORIZONTAL);
            TextView d = text(wd.format(cal.getTime()), 11, MUTED, false);
            cell.addView(d);
            TextView c = text(mark, 16, color, true);
            c.setGravity(Gravity.CENTER);
            GradientDrawable ring = new GradientDrawable();
            ring.setShape(GradientDrawable.OVAL);
            ring.setColor(prayed ? GREEN : CREAM);
            ring.setStroke(dp(1), prayed ? GREEN : LINE);
            if (prayed) c.setTextColor(0xFFFFFFFF);
            c.setBackground(ring);
            int cs = dp(34);
            LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(cs, cs);
            cp.setMargins(0, dp(4), 0, 0);
            cell.addView(c, cp);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
            week.addView(cell, lp);
        }
    }

    private TextView text(String s, int sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    private TextView button(String s, int bg, int fg) {
        TextView t = text(s, 17, fg, true);
        t.setGravity(Gravity.CENTER);
        t.setMinHeight(dp(52));
        GradientDrawable g = new GradientDrawable();
        g.setColor(bg);
        g.setCornerRadius(dp(26));
        t.setBackground(g);
        return t;
    }

    private TextView outline(String s, String route) {
        TextView t = text(s, 15, BROWN, true);
        t.setGravity(Gravity.CENTER);
        t.setMinHeight(dp(48));
        t.setPadding(dp(24), 0, dp(24), 0);
        GradientDrawable g = new GradientDrawable();
        g.setColor(CREAM);
        g.setStroke(dp(1), GOLD);
        g.setCornerRadius(dp(24));
        t.setBackground(g);
        t.setOnClickListener(v -> go(route));
        return t;
    }

    private LinearLayout.LayoutParams margins(int l, int t, int r, int b) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.setMargins(dp(l), dp(t), dp(r), dp(b));
        return lp;
    }

    private int dp(int n) { return (int) (n * getResources().getDisplayMetrics().density + 0.5f); }
}
