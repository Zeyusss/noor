# القرآن الكريم · Quran PWA

A free Quran app that runs in the browser and installs on a phone. Arabic first, English too. No ads, no account, works offline.

**Live:** https://zeyusss.github.io/quran-pwa/

## What it does
- Read all 114 surahs in Uthmani script, with a translation (118 editions to pick from) and 5 font sizes.
- Listen verse by verse with 15 reciters. Audio continues from ayah to ayah.
- Search the Quran by Arabic word or by translation.
- Download surahs (text and audio) for offline use. Downloads are kept per translation and reciter.
- Prayer times by location with a countdown to the next prayer (display only, no adhan).
- Memorize mode: repeat an ayah range, hide verses, mark ayahs as memorized and track progress.
- Qibla compass, favorites, last read position, Arabic and English interface.

## Where the data comes from
Quran text, surah names, translations and audio come from the [Al Quran Cloud API](https://alquran.cloud/api) and are cached on the device. Nothing in the Quran text is typed by hand. Prayer times come from the [Aladhan API](https://aladhan.com/prayer-times-api). When you use prayer times, your coordinates are sent to Aladhan and to BigDataCloud (for the city name), and saved on your phone only.

## Install
Open the live link on your phone. On Android Chrome use "Install app". On iPhone Safari use Share, then "Add to Home Screen".

## Build it yourself
Source is in `quran-pwa-src.zip`. Stack: Vite, React, TypeScript, React Router, Tailwind CSS v4, vite-plugin-pwa.

```
npm install
npm run dev      # local
npm run build    # output in dist/
```

The base path is set in `vite.config.ts` (`/quran-pwa/`). The files in this repository are the built site.

## Known limits
- Background audio and lock-screen playback depend on the browser, and iPhone may pause between ayahs with the screen off.
- The Hijri date can differ by a day from your local sighting.
- No recitation checking.

Contact: zeyad.dev911@gmail.com
