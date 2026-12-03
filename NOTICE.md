# Notices and credits

The code and the original artwork in this repository (the lattice pattern, the
star emblem and the icons, which are SVG paths drawn for this project) are
All rights reserved, Copyright (c) 2026 Zeyad Mohamed. See `LICENSE`. Everything
below belongs to other people and keeps its own terms.

## Quran text, translations, tafsir and audio

The Quran text and the data below are stored inside the app (`src/data/quran/`) and are read without internet.
They were copied by script (`scripts/build-quran-data.mjs`) from the free
[Al Quran Cloud API](https://alquran.cloud/api) (`api.alquran.cloud`). No Quran text is typed or edited by hand in this
project, and the check `scripts/check-quran-data.mjs` fails the build if the data is incomplete.

- **Quran text (Uthmani script): Tanzil Project, <https://tanzil.net>.** Copyright (C) 2007-2021 Tanzil Project,
  Creative Commons Attribution 3.0. The text is copied verbatim and unchanged, as the Tanzil terms require. The full
  notice and terms are in `public/TANZIL-NOTICE.txt` and `src/data/quran/NOTICE.txt`, and the app's Sources screen
  credits Tanzil and links to tanzil.net.
- **Tajweed colours:** the rule markers come from the `quran-tajweed` edition of the same API. The text underneath is the
  same Tanzil text.
- **Tafsir al-Muyassar:** King Fahd Glorious Qur'an Printing Complex, bundled from the same API.
- **English translation (Saheeh International):** bundled from the same API. Each translation belongs to its translator.
- **Other translations and the lists of translations and reciters:** not bundled. They are requested from
  `api.alquran.cloud` only when you open a list, pick one or play audio.
- **Recitation audio:** streamed from the Islamic Network CDN (`cdn.islamic.network`), or downloaded by you for
  offline use. The recordings belong to their reciters. This project does not host or redistribute them.
- Please read the terms on those sites before you fork this project and send real traffic to their servers.

## Adhan sounds (Android app, files in `public/adhan/`)

All five adhan recordings come from Wikimedia Commons. They were cleaned and levelled as
described at the end of this list, and the files were compressed (Ogg Vorbis) to save space. The files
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
- `muezzin1-loud.ogg`, `muezzin3-loud.ogg`, `haram-loud.ogg`, `fajr-loud.ogg`: the same recordings as
  `muezzin1`, `muezzin3`, `haram` and `fajr` above, with the volume set a little higher by plain gain (no compressor, no
  EQ) and a gentle peak limiter that only acts on the highest peaks, made with ffmpeg. Nothing else was changed, so each
  file keeps the license and the credit of its source recording.
- All adhan files were re-made from the original Commons downloads on 2026-12-03 (mono, 44.1 kHz, Ogg Vorbis quality 4).
  Changes: dead air and room noise before the first and after the last word were cut (0.3 s kept before, 0.6 s after, short
  fades), a 40 Hz high-pass removes rumble and DC, a very light noise reduction (6 dB) was applied, and the volume was set by
  plain gain to -16 LUFS (normal) or -13 LUFS (loud), with a peak limiter that only touches the highest peaks. No compressor.
  In `fajr.ogg` and `fajr-loud.ogg` the start of the recording (a cough before the first takbir, 4.95 to 5.38 s of the
  source) was cut out. Earlier builds used 32 kHz, which cut the high frequencies. The recordings of the Great Mosque of Mecca
  and Malmö are 22 kHz at the source.

## Spoken dhikr (Android app, files in `public/adhan/dhikr/`)

`d1.ogg` to `d6.ogg` are the six spoken dhikr clips for the optional "Spoken dhikr" sound of the periodic reminder. **They are
AI-generated speech, not a recording of a person.** They were made with Google Gemini text-to-speech (voice "Algieba") from
the texts in `src/data/dhikrPool.json`, in the same order (d1 is the first text, d6 the last). They were only converted to mono
Ogg Vorbis and their volume was levelled by plain gain. The app labels this sound as an AI-generated voice.

## Spoken "10 minutes before the prayer" clips (Android app, files in `public/adhan/pre/`)

`fajr.ogg`, `dhuhr.ogg`, `asr.ogg`, `maghrib.ogg` and `isha.ogg` are short spoken announcements ("ten minutes left to the
prayer") for the optional reminder before each adhan. **They are AI-generated speech, not a recording of a person.** They were
made with Google Gemini text-to-speech (voice "Algieba"), generated via the assistant's speech tool, from texts written by
the app's author. They were only converted to mono Ogg Vorbis and levelled by plain gain.

## Adhkar and tasbih phrases

- The text comes from **Hisn al-Muslim**, taken from the public API at
  [hisnmuslim.com](https://hisnmuslim.com). A script downloaded it once and the
  result is bundled in `src/data/hisn.json`. Nothing was
  typed or changed by hand. I did not find a license statement for that data,
  so check the site's terms before you reuse it.

## Prayer times, qibla, names of Allah, city search

- **Prayer times:** calculated on the device with [adhan-js](https://github.com/batoulapps/adhan-js) (MIT, Batoul Apps).
  No request is made and the location never leaves the phone. The method ids follow AlAdhan's numbering.
- **Qibla direction:** calculated on the device.
- **The 99 names of Allah:** copied once from the [AlAdhan API](https://aladhan.com/) (Islamic Network) and bundled in
  `src/data/quran/asma.json`. The app does not call that API.
- **City search (outside Egypt):** [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api)
  (`geocoding-api.open-meteo.com`). Only the text you type is sent, and only while you search. City data is from
  [GeoNames](https://www.geonames.org/) (CC BY 4.0).
- **Hijri date:** the Umm al-Qura calendar of the device's `Intl`. It can differ by a day from the date announced in
  Egypt, so the app has a manual adjustment.
- The list of Egyptian cities in `src/data/egypt-cities.json` is a plain list of names and coordinates.

## Fonts (bundled)

- **Amiri Quran** and **Cairo**, from [Fontsource](https://fontsource.org),
  SIL Open Font License 1.1.
- **Noto Kufi Arabic** (ExtraBold, subset), Copyright The Noto Project Authors,
  SIL Open Font License 1.1. Used for titles.

The SIL Open Font License is at <https://openfontlicense.org>.

## Code libraries

React, React Router, Vite, Tailwind CSS, vite-plugin-pwa, adhan-js and Capacitor
(with its plugins), all under their own open-source licenses (MIT).

## Religious content

Please have the adhkar and the app's wording checked by someone with knowledge
before you rely on them or publish a fork. This is a free, personal project,
not a fatwa source. The zakat calculator and the prayer times are aids, so
check them with a scholar or your local authority when it matters.
