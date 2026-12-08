package io.github.zeyusss.nur;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** A failed alert must never be silent: what the user is told is decided here, so it can be checked without a phone. */
public class AdhanFailureTest {

    @Test
    public void adhanWithAPrayerNameSaysWhichPrayer() {
        assertEquals("أذان الفجر لم يعمل. افتح التطبيق لتراه.", AdhanFailure.text("adhan", "الفجر"));
    }

    @Test
    public void adhanWithNoPrayerNameStillReadsProperly() {
        String plain = "الأذان لم يعمل. افتح التطبيق لتراه.";
        assertEquals(plain, AdhanFailure.text("adhan", null));
        assertEquals(plain, AdhanFailure.text("adhan", ""));
        assertEquals(plain, AdhanFailure.text("adhan", "   "));
        assertFalse(AdhanFailure.text("adhan", null).contains("null"));
        assertFalse(AdhanFailure.text("adhan", null).contains("  "));
    }

    @Test
    public void anUnknownKindIsTreatedAsTheAdhan() {
        assertEquals(AdhanFailure.text("adhan", "العصر"), AdhanFailure.text("something-new", "العصر"));
    }

    @Test
    public void remindersSayTheyAreAReminder() {
        String reminder = "تذكير نور لم يعمل. افتح التطبيق لتراه.";
        for (String kind : new String[]{"dhikr", "remind", "kahf", "daily", "pre", "ask"}) {
            assertTrue(kind, AdhanFailure.isReminder(kind));
            assertEquals(kind, reminder, AdhanFailure.text(kind, "المغرب"));
        }
    }

    @Test
    public void theAdhanItselfIsNotAReminder() {
        assertFalse(AdhanFailure.isReminder("adhan"));
        assertFalse(AdhanFailure.isReminder(null));
    }

    @Test
    public void theTextIsNeverEmpty() {
        for (String kind : new String[]{"adhan", "dhikr", null, ""}) {
            assertFalse(AdhanFailure.text(kind, null).trim().isEmpty());
        }
    }
}
