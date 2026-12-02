# Noor (نور)

A free, ad-free Quran and prayer-times web app (PWA). Arabic first, English available. No account, no tracking.

- Live: https://zeyusss.github.io/noor/
- Quran text, translations, audio and surah data: [Al Quran Cloud](https://alquran.cloud/api) (api.alquran.cloud, cdn.islamic.network). Names of Allah: [AlAdhan](https://aladhan.com). Prayer times are calculated on the device with the `adhan` library (calculation method ids follow AlAdhan's numbering).
- Stack: Vite, React, TypeScript, Tailwind CSS v4, vite-plugin-pwa. Base path `/noor/`.

## Develop

```
npm install
npm run dev
npm run build
```

`npm run build` first runs `npm run check:data`, which fails if the bundled Quran data is not complete (114 surahs, 6236 ayahs, the right ayah count for every surah, in all 4 editions).

## Android build (APK)

The Android project (Capacitor 8, package id `io.github.zeyusss.nur`) is kept outside this repo, next to the web app. The steps:

```
# 1. build the web app for Capacitor (output goes to the Android project's www folder)
CAP=1 npx vite build --outDir /path/to/noor-android/www --emptyOutDir

# 2. in the Android project: copy the web build into the native project, then apply the app settings
npx cap sync android
python3 customize.py        # sets version, permissions, adhan service and receivers

# 3. build the APK
cd android && ./gradlew assembleRelease
# result: android/app/build/outputs/apk/release/app-release.apk
```

Signing: test builds are signed with one fixed key, so a new build installs over the old one. The keystore and its passwords live in `android/keystore.properties` inside the Android project, outside this repo. They are never committed. The Google Play key is separate and is not stored here.

Pushing to `main` deploys to GitHub Pages through the workflow in `.github/workflows`.

## License

All rights reserved, Copyright (c) 2026 Zeyad Mohamed. See `LICENSE`. Third-party credits are in `NOTICE.md`.
