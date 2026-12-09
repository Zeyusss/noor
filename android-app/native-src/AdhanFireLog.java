package io.github.zeyusss.nur;

/**
 * The last few alerts that actually fired, and the time each one was due. Written on the phone only and never sent
 * anywhere: it exists so that "the adhan is sometimes late" becomes a number instead of an impression.
 *
 * One record per line, fields separated by a tab, newest first:
 *   due, fired, kind, prayer, deviceIdle (0/1), screenOn (0/1)
 *
 * Pure string work, so the rule can be tested without a phone.
 */
final class AdhanFireLog {
    private AdhanFireLog() { }

    /** How many alerts are kept. About 32 alerts a day (five prayers, five before, five after, an hourly dhikr reminder, two
     * daily messages), so this covers roughly a week: a reminder that never arrived has to still be visible days later,
     * otherwise the log answers "is the adhan late" and not "did the reminder ever come". */
    static final int KEEP = 240;
    static final String SEP = "\t";

    static String line(long due, long fired, String kind, String prayer, boolean deviceIdle, boolean screenOn) {
        return due + SEP + fired + SEP + (kind == null ? "" : kind) + SEP + (prayer == null ? "" : prayer)
                + SEP + (deviceIdle ? 1 : 0) + SEP + (screenOn ? 1 : 0);
    }

    /** The new list: the fresh line first, at most `keep` lines, and any line that is not one of ours dropped. */
    static String add(String existing, String fresh, int keep) {
        StringBuilder b = new StringBuilder(fresh);
        int kept = 1;
        if (existing != null && !existing.isEmpty()) {
            for (String l : existing.split("\n")) {
                if (l.isEmpty() || fields(l) == null) continue;
                if (kept >= keep) break;
                b.append('\n').append(l);
                kept++;
            }
        }
        return b.toString();
    }

    /** The six fields of a line, or null when the line is not a record this app wrote. */
    static String[] fields(String line) {
        if (line == null) return null;
        String[] f = line.split(SEP, -1);
        if (f.length != 6) return null;
        try { Long.parseLong(f[0]); Long.parseLong(f[1]); } catch (NumberFormatException e) { return null; }
        return f;
    }
}
