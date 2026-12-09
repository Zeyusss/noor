package io.github.zeyusss.nur;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** Which alerts may arrive a few minutes late: the reminders, never the prayer times. */
public class AdhanWindowTest {

    @Test
    public void theRemindersAreAllowedToBeLate() {
        assertTrue(AdhanScheduler.isWindowKind("dhikr"));
        assertTrue(AdhanScheduler.isWindowKind("daily"));
        assertTrue(AdhanScheduler.isWindowKind("kahf"));
    }

    @Test
    public void theAdhanAndTheTwoAroundItStayExact() {
        assertFalse(AdhanScheduler.isWindowKind("adhan"));
        assertFalse(AdhanScheduler.isWindowKind("pre"));
        assertFalse(AdhanScheduler.isWindowKind("ask"));
    }

    @Test
    public void anUnknownKindIsTreatedAsAPrayerTime() {
        assertFalse(AdhanScheduler.isWindowKind(""));
        assertFalse(AdhanScheduler.isWindowKind("something-new"));
    }

    @Test
    public void theWindowIsAQuarterOfAnHour() {
        assertEquals(15L * 60 * 1000, AdhanScheduler.WINDOW_MS);
    }
}
