# Turns the freshly generated Capacitor Android project into the Noor build. Run from android-app/ after `npx cap sync android`. Safe to re-run.
# Version: package.json of the web app (root). versionCode = major*10000 + minor*100 + patch. versionName = the tag in env NOOR_TAG without the "v" (CI), else "<version>-test".
# Signing: android/keystore.properties (local builds) or the env vars KEYSTORE_PATH, KEYSTORE_PASSWORD, KEY_ALIAS, KEY_PASSWORD (CI). No key or password is stored in the repo.
import os, math, glob, re, shutil
from PIL import Image, ImageDraw
A = "android/app/src/main"
os.makedirs(f"{A}/res/raw", exist_ok=True)
# adhan sounds now live in the web assets (public/adhan) and are played by the native NoorAdhan service; no res/raw files
for f in glob.glob(f"{A}/res/raw/*"): os.remove(f)
# the one raw file: the short chime that the dhikr reminder channel uses as its notification sound (made for this project)
shutil.copy("../public/adhan/chime.ogg", f"{A}/res/raw/noor_chime.ogg")
JV = f"{A}/java/io/github/zeyusss/nur"
for f in glob.glob("native-src/*.java"): shutil.copy(f, JV)
open(f"{JV}/MainActivity.java", "w").write("""package io.github.zeyusss.nur;

import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NoorAdhanPlugin.class);
        super.onCreate(savedInstanceState);
        fixTextZoom();
    }

    @Override
    public void onResume() {
        super.onResume();
        fixTextZoom();
    }

    // The phone's system font size must not scale the app a second time: only the in-app text size setting counts.
    private void fixTextZoom() {
        try {
            WebView w = getBridge().getWebView();
            if (w != null) {
                WebSettings st = w.getSettings();
                if (st.getTextZoom() != 100) st.setTextZoom(100);
            }
        } catch (Exception ignored) {
        }
    }
}
""")
open(f"{A}/res/values/adhan_strings.xml", "w").write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="adhan_stop">إيقاف · Stop</string>\n</resources>\n')
# status bar icon: the Noor mark, solid white (Android tints it)
os.makedirs(f"{A}/res/drawable", exist_ok=True)
shutil.copy("stat-noor.xml", f"{A}/res/drawable/ic_stat_noor.xml")
# the media (Quran playback) notification of the media-session plugin uses this name for its small icon: give it the Noor star
shutil.copy(f"{A}/res/drawable/ic_stat_noor.xml", f"{A}/res/drawable/ic_baseline_volume_up_24.xml")
# launcher icons from the web app's own icons
mask = Image.open("mask-512.png").convert("RGBA"); full = Image.open("mark-512.png").convert("RGBA")
sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
for d, px in sizes.items():
    base = Image.new("RGBA", (512, 512), (247, 240, 227, 255)); base.alpha_composite(full)
    sq = base.resize((px, px), Image.LANCZOS)
    sq.save(f"{A}/res/mipmap-{d}/ic_launcher.png")
    m = Image.new("L", (px*4, px*4), 0); ImageDraw.Draw(m).ellipse((0, 0, px*4-1, px*4-1), fill=255)
    rd = sq.copy(); rd.putalpha(m.resize((px, px), Image.LANCZOS)); rd.save(f"{A}/res/mipmap-{d}/ic_launcher_round.png")
    fp = int(px * 108 / 48)  # adaptive foreground is 108dp; keep the star inside the safe zone
    fg = Image.new("RGBA", (fp, fp), (0, 0, 0, 0)); star = full.resize((int(fp*0.62), int(fp*0.62)), Image.LANCZOS)
    fg.alpha_composite(star, ((fp-star.width)//2, (fp-star.height)//2)); fg.save(f"{A}/res/mipmap-{d}/ic_launcher_foreground.png")
open(f"{A}/res/values/ic_launcher_background.xml", "w").write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#F7F0E3</color>\n</resources>\n')
# splash: plain cream with the star
for f in glob.glob(f"{A}/res/drawable*/splash.png"):
    w, h = Image.open(f).size; im = Image.new("RGBA", (w, h), (247, 240, 227, 255)); s = int(min(w, h) * 0.40)
    st = full.resize((s, s), Image.LANCZOS); im.alpha_composite(st, ((w-s)//2, (h-s)//2)); im.convert("RGB").save(f)

# dark cold start: night splash image, night colors, and a splash icon that stays readable on dark
import os
R = f"{A}/res"
night = Image.new("RGBA", full.size, (0, 0, 0, 0))
px_ = full.load(); npx = night.load()
for yy in range(full.height):
    for xx in range(full.width):
        r, g, b, a = px_[xx, yy]
        npx[xx, yy] = (236, 211, 162, a) if (a and r < 110 and g < 90) else (r, g, b, a)
for f in [x for x in glob.glob(f"{R}/drawable*/splash.png") if "night" not in x]:
    q = (lambda n: "drawable-night" if n == "drawable" else re.sub(r"^drawable-(land|port)-", r"drawable-\1-night-", n))(os.path.basename(os.path.dirname(f)))
    os.makedirs(f"{R}/{q}", exist_ok=True)
    w, h = Image.open(f).size; im = Image.new("RGBA", (w, h), (15, 11, 8, 255)); s = int(min(w, h) * 0.40)
    im.alpha_composite(night.resize((s, s), Image.LANCZOS), ((w-s)//2, (h-s)//2)); im.convert("RGB").save(f"{R}/{q}/splash.png")
def icon(mark, path):
    fp = 432; fg = Image.new("RGBA", (fp, fp), (0, 0, 0, 0)); st = mark.resize((int(fp*0.5), int(fp*0.5)), Image.LANCZOS)
    fg.alpha_composite(st, ((fp-st.width)//2, (fp-st.height)//2)); fg.save(path)
os.makedirs(f"{R}/drawable-nodpi", exist_ok=True)
icon(full, f"{R}/drawable-nodpi/splash_icon.png"); icon(night, f"{R}/drawable-nodpi/splash_icon_night.png")
os.makedirs(f"{R}/values-night", exist_ok=True)
for q in ["values", "values-night"]:
    dk = q == "values-night"
    open(f"{R}/{q}/splash_colors.xml", "w").write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="noor_splash_bg">%s</color>\n</resources>\n' % ("#0F0B08" if dk else "#F7F0E3"))
open(f"{R}/values/styles.xml", "w").write('''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.DarkActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:windowBackground">@color/noor_splash_bg</item>
    </style>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
        <item name="windowSplashScreenBackground">@color/noor_splash_bg</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/splash_icon</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>
</resources>
''')
open(f"{R}/values-night/styles.xml", "w").write('''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
        <item name="windowSplashScreenBackground">@color/noor_splash_bg</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/splash_icon_night</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>
</resources>
''')
# manifest: the plugin adds notifications, exact alarm and boot permissions itself
mp = f"{A}/AndroidManifest.xml"; m = open(mp).read()
for perm in ["INTERNET", "ACCESS_COARSE_LOCATION", "VIBRATE"]:
    if f"android.permission.{perm}" not in m: m = m.replace("</manifest>", f'    <uses-permission android:name="android.permission.{perm}" />\n</manifest>')
for feat in ['<uses-feature android:name="android.hardware.location.gps" android:required="false" />', '<uses-feature android:name="android.hardware.sensor.compass" android:required="false" />']:
    if feat not in m: m = m.replace("</manifest>", f"    {feat}\n</manifest>")
# approximate location is enough (city-level for prayer times and Qibla): no precise-location permission
m = re.sub(r'\s*<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />', '', m)
m = re.sub(r'\s*<receiver android:name="\.Noor(Widget|Strip)Provider".*?</receiver>', '', m, flags=re.S)
for perm in ["FOREGROUND_SERVICE", "FOREGROUND_SERVICE_MEDIA_PLAYBACK", "WAKE_LOCK", "USE_FULL_SCREEN_INTENT"]:
    if f"android.permission.{perm}" not in m: m = m.replace("</manifest>", f'    <uses-permission android:name="android.permission.{perm}" />\n</manifest>')
if "AdhanService" not in m:
    m = m.replace("    </application>", """        <activity android:name=".AdhanScreenActivity" android:exported="false" android:launchMode="singleInstance" android:excludeFromRecents="true" android:showWhenLocked="true" android:turnScreenOn="true" android:theme="@style/AppTheme.NoActionBar" />
        <service android:name=".AdhanService" android:exported="false" android:foregroundServiceType="mediaPlayback" />
        <receiver android:name=".AdhanReceiver" android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
                <action android:name="android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" />
            </intent-filter>
        </receiver>
    </application>""")
if "SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" not in m:
    m = m.replace('<action android:name="android.intent.action.TIMEZONE_CHANGED" />', '<action android:name="android.intent.action.TIMEZONE_CHANGED" />\n                <action android:name="android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" />', 1)
m = m.replace('android:allowBackup="true"', 'android:allowBackup="false"')
open(mp, "w").write(m)
# version + signing
import json
ver = json.load(open("../package.json"))["version"]
mj, mn, pt = [int(x) for x in ver.split(".")[:3]]
code = mj * 10000 + mn * 100 + pt
tag = os.environ.get("NOOR_TAG", "")
name = tag[1:] if tag.startswith("v") else ver + "-test"
g = open("android/app/build.gradle").read()
g = re.sub(r"versionCode \d+", f"versionCode {code}", g); g = re.sub(r'versionName "[^"]*"', f'versionName "{name}"', g)
if "noorSign" not in g:
    g = g.replace("android {", """// noorSign: signing key from android/keystore.properties (local) or from environment variables (CI). Nothing secret lives in the repo.
def ksFile = rootProject.file('keystore.properties')
def ksProps = new Properties()
if (ksFile.exists()) { ksFile.withInputStream { ksProps.load(it) } }
def noorSign = [
    path : ksProps['storeFile'] ?: System.getenv('KEYSTORE_PATH'),
    store: ksProps['storePassword'] ?: System.getenv('KEYSTORE_PASSWORD'),
    alias: ksProps['keyAlias'] ?: System.getenv('KEY_ALIAS'),
    key  : ksProps['keyPassword'] ?: System.getenv('KEY_PASSWORD'),
]

android {""", 1)
    g = g.replace("    buildTypes {", """    signingConfigs {
        if (noorSign.path) {
            noorRelease {
                storeFile file(noorSign.path)
                storePassword noorSign.store
                keyAlias noorSign.alias
                keyPassword noorSign.key
            }
        }
    }
    buildTypes {""", 1)
    g = g.replace("        release {\n", "        release {\n            if (noorSign.path) { signingConfig signingConfigs.noorRelease }\n", 1)
open("android/app/build.gradle", "w").write(g)
print("customized", name, code)

# ---- final check: fail the build loudly if any patch above did not take effect (string replaces are silent when they miss) ----
EXPECTED_ID = "io.github.zeyusss.nur"   # change this only together with capacitor.config.json when the package id is changed on purpose
def fail(msg):
    raise SystemExit("customize.py CHECK FAILED: " + msg)
g = open("android/app/build.gradle").read()
man = open(mp).read()
ids = re.findall(r'applicationId "([^"]+)"', g)
if ids != [EXPECTED_ID]: fail(f"applicationId is {ids}, expected [{EXPECTED_ID!r}]")
if json.load(open("capacitor.config.json"))["appId"] != EXPECTED_ID: fail("capacitor.config.json appId is not " + EXPECTED_ID)
if re.findall(r"versionCode (\d+)", g) != [str(code)]: fail(f"versionCode in build.gradle is not {code}")
if re.findall(r'versionName "([^"]*)"', g) != [name]: fail(f"versionName in build.gradle is not {name!r}")
for need in ("noorSign", "signingConfigs {", "signingConfig signingConfigs.noorRelease"):
    if need not in g: fail(f"build.gradle is missing the signing patch ({need!r})")
for need in ("AdhanReceiver", "AdhanService", "AdhanScreenActivity", "USE_FULL_SCREEN_INTENT", 'android:allowBackup="false"'):
    if need not in man: fail(f"AndroidManifest.xml is missing {need}")
# a release build must really be signed: CI sets NOOR_REQUIRE_SIGNING=1 and gives KEYSTORE_PATH
if os.environ.get("NOOR_REQUIRE_SIGNING") == "1":
    kp = os.environ.get("KEYSTORE_PATH", "")
    if not kp or not os.path.isfile(kp): fail("a signed release was required but KEYSTORE_PATH does not point to a file")
    for v in ("KEYSTORE_PASSWORD", "KEY_ALIAS", "KEY_PASSWORD"):
        if not os.environ.get(v): fail(f"a signed release was required but {v} is empty")
print("checks passed: id", EXPECTED_ID, "versionCode", code, "versionName", name)
