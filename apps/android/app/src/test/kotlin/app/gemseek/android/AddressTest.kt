package app.gemseek.android

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class AddressTest {
    /** The cases are shared with the iOS app, so both accept and refuse the same addresses. */
    @Test
    fun readsEverySharedCase() {
        val cases = File(System.getProperty("gemseek.addressCases")!!).readLines().filterNot { it.startsWith("#") || it.isEmpty() }
        assertTrue(cases.size > 10)
        for (case in cases) {
            val (typed, open, remembered) = case.split('\t')
            val expected = if (open == "-") null else Address(open, remembered)
            assertEquals("typed: $typed", expected, Address.parse(typed))
        }
    }

    @Test
    fun originIgnoresTheStandardPortAndLetterCase() {
        assertEquals("https://laptop.example", Address.origin("https://Laptop.example:443/a?b#c"))
        assertNull(Address.origin("intent://laptop.example"))
        assertNull(Address.origin("about:blank"))
    }
}
