# Noor (نور)

A free, ad-free Quran and prayer-times web app (PWA). Arabic first, English available. No account, no tracking.

- Live: https://zeyusss.github.io/noor/
- Quran text: the Tanzil Quran Text (<https://tanzil.net>, CC BY 3.0, verbatim), bundled inside the app together with Tafsir al-Muyassar, the Saheeh International translation and the tajweed markers, so reading works offline. The bundled data was copied by script from [Al Quran Cloud](https://alquran.cloud/api). Other translations and the reciter lists load from api.alquran.cloud only when you use them. Recitation audio comes from cdn.islamic.network.
- Prayer times and qibla are calculated on the device with the `adhan` library (calculation method ids follow AlAdhan's numbering). The 99 names are bundled.
- Stack: Vite, React, TypeScript, Tailwind CSS v4, vite-plugin-pwa. Base path `/noor/`. The Android app uses Capacitor 8.

## Develop

```
npm install
npm run dev
npm run build
```

`npm run build` first runs `npm run check:data`, which fails if the bundled Quran data is not complete (114 surahs, 6236 ayahs, the right ayah count for every surah, in all 4 editions).

## Android build (APK)

The Android project is generated inside this repo, in `android-app/` (Capacitor 8, package id `io.github.zeyusss.nur`). Only its source is committed: `customize.py` applies the app settings (version, permissions, adhan service and receivers, icons, signing) and `native-src/` holds the native adhan code. The generated `android/` folder is not committed.

Needs: Node 22, JDK 21, the Android SDK (platform 36) and Python 3 with Pillow.

```
bash android-app/build.sh debug     # debug APK, signed with the standard Android debug key
bash android-app/build.sh           # release APK, signed only if a key is given (see below)
# result: android-app/android/app/build/outputs/apk/<debug|release>/
```

The version comes from `package.json` (versionCode = major*10000 + minor*100 + patch).

> **A test build cannot be upgraded to a release build.** The `-test` APKs on GitHub Releases are signed with the standard Android debug key, so they install fine over each other but **not** over an APK signed with the release key: Android refuses the update, and the only way across is to uninstall the test build first, which deletes everything the app kept on the phone (settings, prayer log, downloaded surahs). The release key is a different key with a different fingerprint (see Signing below). Anyone installing a test build needs to know this before they install it, and a release announcement has to say it up front, not at the end.

Text hygiene: the files under `src/data` carry the adhkar and the Quran, and they are not the same kind of text. In the adhkar, U+0640 (tatweel) is printer's line-stretching that came over with the text and is removed, and `tests/textHygiene.test.ts` fails if it or any hidden bidi character comes back. In `dailyPool.json`, `ruqyah.json` and `quran-uthmani.*` the same character sits inside the Uthmani spelling (يْـٔ), where it carries the dagger alef: it stays, and nothing in those files is rewritten by a rule. Two diacritics in a row are counted at 2,171 places in `src/data` (1,717 of them in `hisn.json`) and 38,932 in the Uthmani text, and none of them is a doubled haraka: each is the shadda with the vowel that belongs to it. The files differ only in the order the two are written in, shadda first in `hisn.json` (1,694 of 1,717) and vowel first in 15,916 of the 38,932 Uthmani pairs, which is a convention of the source and renders the same, so nothing is wrong on screen and no rule rewrites either. Counted over U+064B-U+065F, U+0670 and U+06D6-U+06ED. An earlier note here called these doubled diacritics and left them for a hand review; that count was wrong and the review is not needed.

Releases are created through the GitHub API, and two fields there are easy to get wrong: `target_commitish` must be the branch name (`main`), not a bare commit SHA, which the API rejects with a 422 that also blames `tag_name`; and the tag in `tag_name` must not exist yet. Upload the APK to `uploads.github.com`, then download the published asset back and compare its md5 with the file that was built: a release that says it uploaded is not proof that the right bytes are there.

Signing: a release is signed with a key from `android/keystore.properties` (local builds) or from the environment variables `KEYSTORE_PATH`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` and `KEY_PASSWORD` (GitHub Secrets, used by `.github/workflows/android-release.yml`). The keystore and its passwords are never committed to this repo. The Google Play key is separate and is not stored here.

Pushing to `main` deploys to GitHub Pages through the workflow in `.github/workflows`.

## License

All rights reserved, Copyright (c) 2026 Zeyad Mohamed. See `LICENSE`. Third-party credits are in `NOTICE.md`.
