# Open items that need a decision from the app's owner

Nothing here is a bug waiting for a fix. Each one changes something a person sees or hears, so it waits for a decision
rather than being changed quietly. Items already shipped are listed at the bottom.

| # | Item | Where | The decision it needs |
|---|------|-------|-----------------------|
| 11 | The prayer log keeps only the last 60 days. The screen now says so and says how many older days it dropped, so the limit is not silent, but the days themselves are gone. | `src/features/prayer/log.ts` | Is 60 days enough, or is a longer history wanted, and if longer, where should it be kept? A retention decision, not a fault. |
| 12 | A saved setting that will not parse is thrown away and the app opens with its default, so the language, city or reciter can go back to default with no word. One banner in Settings now says it, with a reason switch, and settings, prayer times and city, favorites, memorized ayahs and the reading position all report. The verse-of-the-day choice still resets silently, and is left alone because it picks a new verse each day anyway. | `src/shared/lib/store.ts` (`makeStore`), `src/shared/lib/persist.ts`, `MoreSettings.tsx` | The line the banner shows is still a draft: "إعداد محفوظ على الهاتف كان تالف، فرجع التطبيق للإعداد الافتراضي لوحده. مش حاجة عملتها." Text every user can see, so it waits for the owner's words. |
| 13 | The surah number inside the gold star is drawn from Latin numeral paths (`digitPaths.ts`), so it looks Western beside Arabic-Indic counts on the same row, and its screen-reader name is "7". Fixing it means drawing 114 Arabic-Indic numeral paths - real design work and a new asset - so it is held for the cosmetic pass rather than done in front of the tester notes. `scripts/check-digits.mjs` cannot see it: it reads real text, and the badge is SVG paths, so a clean run of that script says nothing about the drawings. | `src/shared/components/OrnamentNumber.tsx`, `digitPaths.ts` | Draw the Arabic-Indic numeral shapes, or keep the shape and set the screen-reader name in Arabic. Either way it is artwork, so the owner's call. |

## Shipped since this list was written

- **#5, 2.23.50**: the Qibla screen draws the needle only when the phone reports an accuracy of 15 degrees or better and the last twelve readings sit inside a 20 degree arc; otherwise it says which of the three it is instead of claiming a direction. A phone that reports only a relative heading says so, in the owner's words.
- **#7, 2.23.18**: the saved UTC offset is compared too, so a daylight-saving change rebases the reminder list.
- **#8, 2.23.35**: the Khatma screen says when the reminder could not be set because the surah list is not on the device, or because notifications are off, instead of leaving the switch looking on. The rule that picks the notice is a pure function with four tests.
- **#9, 2.23.34**: the prayer screen no longer says it could not load the times or that there is no connection. The times are worked out on the phone, so a failure is a calculation failure, and the offline note is gone with the fetch that no longer happens.
- **#10, 2.23.35**: the adhkar chapter list speaks English on an English screen, with the names that are names kept in Latin letters, and the search matches either language. The Arabic of every dhikr is untouched.
