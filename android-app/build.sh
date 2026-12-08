#!/usr/bin/env bash
# Builds the Noor Android APK from this repo alone. Needs: Node 22, JDK 21, Android SDK (platform 36), Python 3 with Pillow.
#   android-app/build.sh            release APK (signed if a key is given, see customize.py)
#   android-app/build.sh debug      debug APK (signed with the standard Android debug key)
# Result: android-app/android/app/build/outputs/apk/<release|debug>/
set -euo pipefail
MODE="${1:-release}"
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(dirname "$HERE")"
cd "$ROOT"; npm ci
node scripts/check-tajweed-colours.mjs   # two tajweed colours a reader cannot tell apart must fail the build, not a review
rm -rf "$HERE/www"; CAP=1 npx vite build --outDir "$HERE/www" --emptyOutDir
cd "$HERE"; npm ci
[ -d android ] || npx cap add android
npx cap sync android
python3 customize.py
cd android
if [ -n "${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}" ] && [ ! -f local.properties ]; then echo "sdk.dir=${ANDROID_SDK_ROOT:-$ANDROID_HOME}" > local.properties; fi
GRADLE_OPTS_EXTRA="-Dorg.gradle.jvmargs=-Xmx${GRADLE_HEAP:-1536m}"
# the native helpers that decide what the user is told are tested on the JVM, so a silent failure cannot ship
if [ "$MODE" = debug ]; then ./gradlew "$GRADLE_OPTS_EXTRA" testDebugUnitTest assembleDebug; else ./gradlew "$GRADLE_OPTS_EXTRA" assembleRelease; fi
