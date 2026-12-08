package io.github.zeyusss.nur;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

/** What counts as a missed alert: an adhan only within minutes, a reminder still an hour later. */
public class AdhanMissedTest {
    private static final long MIN = 60 * 1000L;
    private static final long NOW = 1_800_000_000_000L;
    private static final int ADHAN = 0, REMINDERS = 1, NEWEST = 2;

    private static int[] tally(long[] ats, String[] kinds) {
        int[] ids = new int[ats.length];
        for (int i = 0; i < ids.length; i++) ids[i] = i + 1;
        return AdhanMissed.tally(ats, ids, kinds, 0, 0, NOW);
    }

    @Test
    public void anAdhanTwentyMinutesLateWasMissed() {
        int[] t = tally(new long[]{NOW - 20 * MIN}, new String[]{"adhan"});
        assertEquals(1, t[ADHAN]);
        assertEquals(0, t[REMINDERS]);
        assertEquals(0, t[NEWEST]);
    }

    @Test
    public void anAdhanFiveMinutesLateIsStillWorthRinging() {
        assertEquals(0, tally(new long[]{NOW - 5 * MIN}, new String[]{"adhan"})[ADHAN]);
    }

    @Test
    public void aReminderInsideItsHourIsStillWorthRinging() {
        // a reminder keeps its hour: inside it the alarm may still fire late, so it is not called missed yet
        int[] t = tally(new long[]{NOW - 30 * MIN}, new String[]{"dhikr"});
        assertEquals(0, t[ADHAN]);
        assertEquals(0, t[REMINDERS]);
    }

    @Test
    public void aReminderTwoHoursLateWasMissed() {
        assertEquals(1, tally(new long[]{NOW - 120 * MIN}, new String[]{"daily"})[REMINDERS]);
    }

    @Test
    public void anAlertThatRangIsNotCountedAgain() {
        long at = NOW - 30 * MIN;
        int[] ids = {7};
        assertEquals(0, AdhanMissed.tally(new long[]{at}, ids, new String[]{"adhan"}, at, 7, NOW)[ADHAN]);
    }

    @Test
    public void adhansAndRemindersAreCountedApart() {
        long[] ats = {NOW - 40 * MIN, NOW - 20 * MIN, NOW - 90 * MIN};
        String[] kinds = {"adhan", "adhan", "kahf"};
        int[] t = tally(ats, kinds);
        assertEquals(2, t[ADHAN]);
        assertEquals(1, t[REMINDERS]);
        assertEquals(1, t[NEWEST]);
    }

    @Test
    public void theNewestMissedAdhanIsTheOneNamed() {
        long[] ats = {NOW - 50 * MIN, NOW - 20 * MIN, NOW - 35 * MIN};
        String[] kinds = {"adhan", "adhan", "adhan"};
        assertEquals(1, tally(ats, kinds)[NEWEST]);
    }

    @Test
    public void nothingDueIsNothingMissed() {
        int[] t = tally(new long[]{NOW + 60 * MIN}, new String[]{"adhan"});
        assertEquals(0, t[ADHAN]);
        assertEquals(-1, t[NEWEST]);
    }
}
