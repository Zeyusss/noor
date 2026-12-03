package io.github.zeyusss.nur;

import android.app.Activity;
import android.app.KeyguardManager;
import android.app.NotificationManager;
import android.content.Intent;
import android.graphics.Typeface;
import android.content.res.ColorStateList;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.os.Build;
import android.os.Bundle;
import android.text.format.DateFormat;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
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
    static final int CREAM = 0xFFF7F0E3, DARK = 0xFF1C140E, GOLD = 0xFFD9B45A, GREEN = 0xFF6FBF73, MUTED = 0xFF9C8B76, LINE = 0xFF4A3A2B, RED = 0xFFE0705F;

    private String p, k;
    private long at;
    private int nid;
    private LinearLayout week;
    private TextView record;

    @Override
    public void onCreate(Bundle b) {
        super.onCreate(b);
        // over the lock screen with the screen on. The keyguard is NOT dismissed: asking for that put the system unlock layer over the
        // window and swallowed touches. Quran and Qibla open the app, and Android asks for the unlock by itself when the phone is locked.
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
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
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        int pad = dp(24);
        root.setPadding(pad, dp(40), pad, dp(28));

        // top: the app's star, a gold hairline, and the label
        ImageView mark = new ImageView(this);
        mark.setImageResource(R.drawable.ic_stat_noor);
        mark.setColorFilter(GOLD);
        root.addView(mark, new LinearLayout.LayoutParams(dp(36), dp(36)));
        TextView label = text("حان الآن موعد الأذان", 16, GOLD, false);
        label.setGravity(Gravity.CENTER);
        root.addView(label, margins(0, 12, 0, 0));

        // middle: the prayer name and time, as large as the screen allows
        TextView name = text(pi >= 0 ? "أذان " + AdhanService.FIVE_AR[pi] : "أذان", 56, CREAM, true);
        name.setGravity(Gravity.CENTER);
        root.addView(name, margins(0, 36, 0, 0));
        View rule = new View(this);
        rule.setBackgroundColor(GOLD);
        LinearLayout.LayoutParams rl = new LinearLayout.LayoutParams(dp(64), dp(2));
        rl.setMargins(0, dp(10), 0, dp(10));
        root.addView(rule, rl);
        TextView wish = text("تقبل الله", 24, GOLD, false);
        wish.setGravity(Gravity.CENTER);
        root.addView(wish, margins(0, 0, 0, 8));
        TextView time = text(DateFormat.getTimeFormat(this).format(new Date(at)), 40, GOLD, false);
        time.setGravity(Gravity.CENTER);
        root.addView(time);

        // elastic space pushes the controls to the bottom on tall screens and collapses on short ones
        root.addView(new View(this), new LinearLayout.LayoutParams(1, 0, 1f));

        week = new LinearLayout(this);
        week.setOrientation(LinearLayout.HORIZONTAL);
        week.setGravity(Gravity.CENTER);
        root.addView(week, margins(0, 24, 0, 0));
        renderWeek();

        record = button("صليت ✓", GOLD, DARK, 26, 76, 0);
        record.setOnClickListener(v -> recordPrayed());
        root.addView(record, margins(0, 24, 0, 0));

        LinearLayout shortcuts = new LinearLayout(this);
        shortcuts.setOrientation(LinearLayout.HORIZONTAL);
        TextView q = button("المصحف", 0, CREAM, 18, 56, 1);
        q.setOnClickListener(v -> go("quran"));
        TextView qb = button("القبلة", 0, CREAM, 18, 56, 1);
        qb.setOnClickListener(v -> go("qibla"));
        shortcuts.addView(q, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
        shortcuts.addView(new View(this), new LinearLayout.LayoutParams(dp(12), 1));
        shortcuts.addView(qb, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
        root.addView(shortcuts, margins(0, 14, 0, 0));

        TextView stop = button("إيقاف الأذان", 0, MUTED, 16, 52, 2);
        stop.setOnClickListener(v -> { AdhanService.stopNow(this); finish(); });
        root.addView(stop, margins(0, 6, 0, 0));

        // a scroll view around everything: on a small screen the lower buttons stay reachable instead of falling off the bottom
        ScrollView sv = new ScrollView(this);
        sv.setFillViewport(true);
        sv.setBackgroundColor(DARK);
        sv.addView(root, new ScrollView.LayoutParams(ScrollView.LayoutParams.MATCH_PARENT, ScrollView.LayoutParams.WRAP_CONTENT));
        setContentView(sv);
    }

    /** The record button: save the mark (same small pending list the notification actions use), stop the adhan, refresh. */
    private void recordPrayed() {
        // a test alert has no real prayer: nothing is saved, but the button still answers (check mark, sound stops)
        if (AdhanService.prayerIndex(p) >= 0) AdhanService.savePrayed(this, p, k);
        AdhanService.stopNow(this);
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancel(nid);
        record.setText(AdhanService.prayerIndex(p) >= 0 ? "✓ تم التسجيل" : "✓");
        record.setAlpha(0.6f);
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
            ring.setColor(prayed ? GREEN : 0x00000000);
            ring.setStroke(dp(1), prayed ? GREEN : LINE);
            if (prayed) c.setTextColor(DARK);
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

    /** kind 0: filled gold, 1: gold outline, 2: plain text. A real ripple, a full-width touch target, focusable and clickable. */
    private TextView button(String s, int bg, int fg, int sp, int heightDp, int kind) {
        TextView t = text(s, sp, fg, kind != 2);
        t.setGravity(Gravity.CENTER);
        t.setMinHeight(dp(heightDp));
        t.setClickable(true);
        t.setFocusable(true);
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(dp(14));
        if (kind == 0) g.setColor(bg);
        else if (kind == 1) { g.setColor(0x00000000); g.setStroke(dp(1), GOLD); }
        else g.setColor(0x00000000);
        t.setBackground(new RippleDrawable(ColorStateList.valueOf(0x33FFFFFF), g, null));
        return t;
    }

    private LinearLayout.LayoutParams margins(int l, int t, int r, int b) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.setMargins(dp(l), dp(t), dp(r), dp(b));
        return lp;
    }

    private int dp(int n) { return (int) (n * getResources().getDisplayMetrics().density + 0.5f); }
}
