# The next version's list

Nothing here ships while 2.23.62 is the build Zeyad is testing. Note 9 is a week of real use on **2.23.62 exactly**, so any
new version number restarts that week from zero. That is why these are collected rather than released one at a time: when
the version moves, it moves once and carries everything below.

Ordered by what needs what.

## Waits on Zeyad, and the version cannot move without it

| # | Item | What it needs from him |
|---|------|------------------------|
| Note 8 | Adhan audio. The current voices are the ones testers said are not good. | The files he has the right to use, plus one choice: replace the current voices, or add his as a fourth option and keep the others. No app work has been done on this; nothing is half-built. |
| Note 9 | Adhkar reminders sometimes do not fire. The code side is closed: the scheduler was dropping any alert more than ten minutes late in Doze (fixed in 2.23.21), and a failed alert now posts a visible "التنبيه لم يعمل" notification (2.23.27). | A week of normal use on 2.23.62, then his word. This is the item that pins the version. |

## Waits on Zeyad, but does not pin the version

| # | Item | What it needs from him |
|---|------|------------------------|
| 11 | The prayer log keeps the last 60 days and says so on the screen. | Is 60 enough, or a longer history, and if longer, where should it live. |
| 12 | A saved setting that will not parse is thrown away and the app opens on its default; a banner in Settings says so. | The words of that banner. It is text every user can see, so it is his to approve: "إعداد محفوظ على الهاتف كان تالف، فرجع التطبيق للإعداد الافتراضي لوحده. مش حاجة عملتها." |
| 13 | The surah number inside the gold star is drawn from Latin numeral paths, so it looks Western beside Arabic-Indic counts. | Whether to draw 114 Arabic-Indic numeral paths (new artwork) or keep the shape and only fix the screen-reader name. |

## Ready, needs no decision, waits only for the version

| # | Item | What it is |
|---|------|------------|
| 15 | Two captions at 11px: "عدد الصفحات تقديري" on the khatma screen and "تذكير بعد الصلاة" on the home card. Raise them to 12-13px, the way the prayer-log line was raised in 2.23.59. Contrast is already fine (lowest measured 6.3:1), so this is size, not colour. The same row asks whether the five 11px tab-bar labels move too; that part is still a cosmetic call and can wait longer. |

## Recorded, not for this list

| # | Item |
|---|------|
| 14 | A refused write is only reported in Settings. My answer, already written in the backlog, is to keep the banner and change nothing: a refused write is rare, the banner names the fix, and a line at the moment of failure would appear when the person is least able to act on it. Recorded so the next person sees the reasoning, not as pending work. |
| 16 | Arabic money carries no thousands separator, by decision (2.23.62). Revisit only if the app's font changes. |
| 17 | The zakat money fields show Latin digits because they are free-text inputs typed on the phone's keyboard. Not a defect, not changing. |
