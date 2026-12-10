// Pure arithmetic behind the offline downloads, kept apart from the cache and the filesystem so it can be tested.
// The audio host sends no CORS headers, so a stored file's size cannot be read back: size is estimated from the file's
// length and the bitrate written in its URL.

/** Bitrate in kbps from a URL like .../audio-surah/128/ar.alafasy/2.mp3, 128 when the URL does not say. */
export const bitrateOf = (url: string) => Number(/\/(\d{2,3})\//.exec(url)?.[1] ?? 128);

/** Bytes for `seconds` of audio at the URL's bitrate. */
export const audioBytes = (seconds: number, url: string) => Math.round((seconds * bitrateOf(url) * 1000) / 8);

/** What one download covers: the Arabic text plus the chosen translation, unless there is no translation. */
export const textPathsFor = (surah: number, edition: string) => [`/surah/${surah}/quran-uthmani`, ...(edition === "none" ? [] : [`/surah/${surah}/${edition}`])];

/** The one id a download is stored under: kind, surah and edition, so a change of reciter never overwrites another. */
export const itemId = (surah: number, kind: string, edition: string) => `${kind}:${surah}:${edition}`;

/** The ayah audio addresses that actually exist, in order, for a per-ayah download. */
export const audioUrlsOf = (ayahs: readonly { audio?: string | null }[]) => ayahs.map((a) => a.audio).filter((u): u is string => !!u);

/** True when the size on the downloads list is worked out rather than read from the phone: the verse-by-verse audio always
 * (its files are stored as opaque responses), and the whole-surah file on the web. The Android app reads the file's real size. */
export const sizeIsEstimate = (kind: string, native: boolean) => kind === "audio" || (kind === "full" && !native);
