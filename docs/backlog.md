# Open items that need a decision from the app's owner

Nothing here is a bug waiting for a fix. Each one changes something a person sees or hears, so it waits for a decision
rather than being changed quietly. Items already shipped are in the release notes on GitHub.

| # | Item | Where | The decision it needs |
|---|------|-------|-----------------------|
| 5 | The Qibla compass accepts the first heading it receives and never says how reliable it is. A sensor that needs calibrating, or metal nearby, gives a confident wrong direction. It also says "your device has no compass sensor" when the sensor exists but only reports relative headings. | `src/features/prayer/useCompass.ts`, `Qibla.tsx` | Use the platform's accuracy value and ask for a figure-8 calibration when the heading looks unreliable, and reword the "no sensor" message. Changes what the compass says and shows. |
| 7 | After a daylight-saving change the dhikr and daily reminders keep the absolute time they were saved with, so they arrive an hour off until the app is next opened. The rebase only runs when the time zone *id* changes, not its offset. | `android-app/native-src/AdhanScheduler.java` (`rebaseWallClock`, `scheduleNext`) | Store the UTC offset as well and rebase when it differs. Changes when reminders arrive. |
| 8 | The khatma reminder is silently not scheduled when the surah list has not loaded yet (the permission half is fixed in 2.23.11). | `src/features/more/KhatmaTracker.tsx`, `lib/khatmaReminder.ts` | Say on the Khatma screen that the reminder could not be set. New text on screen. |
| 9 | The prayer screen still carries "could not load the times" and "no connection" states from when times came from a network API. They are computed on the phone now, so the wording is wrong. | `Prayer.tsx`, `shared/i18n` (`prayerFailed`, `prayerOfflineNote`) | Replace the wording. Text every user reads. |
| 10 | The adhkar category list stays in Arabic inside an otherwise English screen ("أذكار النوم" next to "Morning adhkar"). | `src/features/adhkar/Adhkar.tsx` | Translate the category titles fully, or keep them Arabic on purpose because the dhikr itself is Arabic? People answer this differently. |
| 11 | The prayer log keeps only the last 60 days; older days are dropped without a word. | `src/features/prayer/log.ts` | Is 60 days enough, or is a longer history wanted, and if longer, where should it be kept? A retention decision, not a fault. |
