package io.github.zeyusss.nur;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** The firing log: newest first, capped, and never grows on junk. */
public class AdhanFireLogTest {
    private static final long T = 1_800_000_000_000L;
    private static final String SEP = AdhanFireLog.SEP;

    private static String rec(long due, long fired, String kind) {
        return AdhanFireLog.line(due, fired, kind, "fajr", false, true);
    }

    @Test
    public void aLineCarriesTheSixFields() {
        String[] f = AdhanFireLog.fields(AdhanFireLog.line(T, T + 60000, "adhan", "fajr", true, false));
        assertNotNull(f);
        assertEquals(String.valueOf(T), f[0]);
        assertEquals(String.valueOf(T + 60000), f[1]);
        assertEquals("adhan", f[2]);
        assertEquals("fajr", f[3]);
        assertEquals("1", f[4]);
        assertEquals("0", f[5]);
    }

    @Test
    public void theNewestOneIsFirst() {
        String log = AdhanFireLog.add(null, rec(T, T, "adhan"), 20);
        log = AdhanFireLog.add(log, rec(T + 1, T + 1, "dhikr"), 20);
        String[] lines = log.split("\n");
        assertEquals(2, lines.length);
        assertEquals("dhikr", AdhanFireLog.fields(lines[0])[2]);
        assertEquals("adhan", AdhanFireLog.fields(lines[1])[2]);
    }

    @Test
    public void itKeepsOnlyTheNewestOnesAndDropsTheRest() {
        int n = AdhanFireLog.KEEP + 10;
        String log = "";
        for (int i = 0; i < n; i++) log = AdhanFireLog.add(log, rec(T + i, T + i, "dhikr"), AdhanFireLog.KEEP);
        String[] lines = log.split("\n");
        assertEquals(AdhanFireLog.KEEP, lines.length);
        assertEquals(String.valueOf(T + n - 1), AdhanFireLog.fields(lines[0])[0]);
        // the oldest one kept is the first of the last KEEP, so ten records were dropped
        assertEquals(String.valueOf(T + 10), AdhanFireLog.fields(lines[AdhanFireLog.KEEP - 1])[0]);
    }

    @Test
    public void theLogCoversAWeekOfAlerts() {
        // five prayers, five before them, five after them, an hourly dhikr reminder and two daily messages
        assertTrue(AdhanFireLog.KEEP >= 7 * 32);
    }

    @Test
    public void aLineFromAnotherBuildIsDroppedInsteadOfBreakingTheList() {
        // the first line is not a record at all; the second one is a real one written by an older build
        String old = "something old" + "\n" + AdhanFireLog.line(T, T, "adhan", "fajr", false, true);
        String log = AdhanFireLog.add(old, rec(T + 5, T + 5, "dhikr"), 20);
        String[] lines = log.split("\n");
        assertEquals(2, lines.length);
        assertEquals("dhikr", AdhanFireLog.fields(lines[0])[2]);
        assertEquals("adhan", AdhanFireLog.fields(lines[1])[2]);
    }

    @Test
    public void anEmptyOrMissingLogIsFine() {
        assertEquals(1, AdhanFireLog.add("", rec(T, T, "adhan"), 20).split("\n").length);
        assertEquals(1, AdhanFireLog.add(null, rec(T, T, "adhan"), 20).split("\n").length);
        assertNull(AdhanFireLog.fields(""));
        assertNull(AdhanFireLog.fields(null));
        assertNull(AdhanFireLog.fields("a\tb\tc\td\te\tf"));
    }
}
