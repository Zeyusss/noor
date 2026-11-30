# Notices and credits

The MIT license in `LICENSE` covers the code and the original artwork in this
repository: the lattice pattern, the star emblem and the icons are SVG paths
drawn for this project. Everything below belongs to other people and keeps its
own terms.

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

## Adhkar and tasbih phrases

- The text comes from **Hisn al-Muslim**, taken from the public API at
  [hisnmuslim.com](https://hisnmuslim.com). A script downloaded it once and the
  result is bundled in `src/data/hisn.json` (in `noor-src.zip`). Nothing was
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
