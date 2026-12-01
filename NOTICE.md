# Notices and credits

The code and the original artwork in this repository (the lattice pattern, the
star emblem and the icons, which are SVG paths drawn for this project) are
All rights reserved, Copyright (c) 2026 Zeyad Mohamed. See `LICENSE`. Everything
below belongs to other people and keeps its own terms.

## Quran text, translations, tafsir and audio (loaded at run time)

None of this is stored in the repository. The app asks for it when you read.

- **Quran text, translations and tafsir (Tafsir al-Muyassar):** the free
  [Al Quran Cloud API](https://alquran.cloud/api) (`api.alquran.cloud`). No
  Quran text is typed or edited by hand in this project.
- **Recitation audio:** streamed from the Islamic Network CDN
  (`cdn.islamic.network`). The recordings belong to their reciters. This
  project does not host or redistribute them.
- Please read the terms on those sites before you fork this project and send
  real traffic to their servers.

## Adhan sounds (Android app, files in `public/adhan/`)

All five adhan recordings come from Wikimedia Commons. Only the loudness was
levelled and the files were compressed (Ogg Vorbis) to save space. The files
keep the license of their source; for CC BY and CC BY-SA that means the
credit below must stay, and the CC BY-SA recordings stay under CC BY-SA.

- `muezzin1.ogg`: "Beautiful adhan", by Adam-synagda. CC0.
  <https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg>
- `muezzin2.ogg`: "Azan", by Andrewler. CC BY-SA 4.0.
  <https://commons.wikimedia.org/wiki/File:Azan.ogg>
- `muezzin3.ogg`: "The Adhan - Muslim Call to Prayer - Aaqib Azeez", uploaded by
  Atcovi. CC BY-SA 4.0.
  <https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3>
- `haram.ogg`: "Adhan, Great Mosque of Mecca - Jan 21, 2013", uploaded by Seyfula
  Islam. CC BY 3.0. It is a re-upload from YouTube and the rights of the
  original recording are not verified.
  <https://commons.wikimedia.org/wiki/File:Adhan,_Great_Mosque_of_Mecca_-_Jan_21,_2013.webm>
- `fajr.ogg`: "Eid al-Fitr Fajr azan at Malmö Mosque - 19 August 2012", by the
  Islamic Center Malmö (Besim Azemi). CC BY 3.0.
  <https://commons.wikimedia.org/wiki/File:Eid_al-Fitr_Fajr_azan_at_Malm%C3%B6_Mosque_-_19_August_2012.webm>
- `chime.ogg`: a short tone made for this project.

## Adhkar and tasbih phrases

- The text comes from **Hisn al-Muslim**, taken from the public API at
  [hisnmuslim.com](https://hisnmuslim.com). A script downloaded it once and the
  result is bundled in `src/data/hisn.json`. Nothing was
  typed or changed by hand. I did not find a license statement for that data,
  so check the site's terms before you reuse it.

## Prayer times, qibla, names of Allah, city search

- **Prayer times, Qibla bearing and the 99 names:** [Aladhan API](https://aladhan.com/prayer-times-api)
  (`api.aladhan.com`). Your city's coordinates are sent there to get the times.
- **City search:** [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api)
  (`geocoding-api.open-meteo.com`). Only the text you type is sent.
- **City name from your location (optional, only if you tap "use my location"):**
  [BigDataCloud](https://www.bigdatacloud.com) (`api.bigdatacloud.net`).
- **Hijri date:** the browser's built-in `Intl` Umm al-Qura calendar. It can
  differ by a day from the date announced in Egypt, so the app has a manual
  adjustment.
- The list of Egyptian cities in `src/data/egypt-cities.json` is a plain list of
  names and coordinates.

## Fonts (bundled)

- **Amiri Quran** and **Cairo**, from [Fontsource](https://fontsource.org),
  SIL Open Font License 1.1.
- **Noto Kufi Arabic** (ExtraBold, subset), Copyright The Noto Project Authors,
  SIL Open Font License 1.1. Used for titles.

The SIL Open Font License is at <https://openfontlicense.org>.

## Code libraries

React, React Router, Vite, Tailwind CSS and vite-plugin-pwa, all under their
own open-source licenses (MIT).

## Religious content

Please have the adhkar and the app's wording checked by someone with knowledge
before you rely on them or publish a fork. This is a free, personal project,
not a fatwa source. The zakat calculator and the prayer times are aids, so
check them with a scholar or your local authority when it matters.
