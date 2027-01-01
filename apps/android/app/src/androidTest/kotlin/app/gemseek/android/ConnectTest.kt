package app.gemseek.android

import android.content.Intent
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import org.junit.Assert.assertNotNull
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

/** Runs on a device that reaches a real `gemseek web` at `http://localhost:3099`. */
@RunWith(AndroidJUnit4::class)
class ConnectTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val device = UiDevice.getInstance(instrumentation)

    @Before
    fun openTheApp() {
        val context = instrumentation.targetContext
        val intent = context.packageManager.getLaunchIntentForPackage(context.packageName)!!
        context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TASK or Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    private fun waitFor(text: String) =
        assertNotNull("\"$text\" is on the screen", device.wait(Until.findObject(By.textContains(text)), 60_000))

    /** Kept by CI, so that a person can look at the screens. */
    private fun picture(name: String) = device.executeShellCommand("screencap -p /data/local/tmp/$name.png")

    private fun connectTo(address: String) {
        waitFor("Connect to your computer")
        device.findObject(By.res(instrumentation.targetContext.packageName, "address")).text = address
        device.findObject(By.res(instrumentation.targetContext.packageName, "go")).click()
    }

    @Test
    fun refusesAnUnencryptedAddressThenShowsTheComputer() {
        connectTo("http://192.168.1.20:3080")
        waitFor("Enter an address that starts with https://")
        picture("refused")
        connectTo("http://localhost:3099")
        waitFor("Pair this device")
        picture("connected")
    }
}
