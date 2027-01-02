package app.gemseek.android

import android.Manifest.permission.RECORD_AUDIO
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager.PERMISSION_GRANTED
import android.net.Uri
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.WindowInsets
import android.view.inputmethod.InputMethodManager
import android.webkit.CookieManager
import android.webkit.PermissionRequest
import android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE
import android.webkit.SslErrorHandler
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.PopupMenu
import android.widget.TextView
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher

/**
 * Asks for the address of the person's computer, then shows the gemseek that runs there.
 *
 * The app holds no keys or code. It keeps the address and the computer's sign-in cookie.
 */
class MainActivity : Activity() {
    private val saved by lazy { getSharedPreferences("connection", MODE_PRIVATE) }
    private var web: WebView? = null
    private var address: Address? = null
    private var fileAnswer: ValueCallback<Array<Uri>>? = null
    private var microphoneRequest: PermissionRequest? = null
    private var backCallback: Any? = null

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        setContentView(R.layout.main)
        keepClearOfSystemBars()
        findViewById<View>(R.id.go).setOnClickListener { connectToTyped() }
        findViewById<View>(R.id.help).setOnClickListener { openOutside(HELP) }
        findViewById<View>(R.id.menu).setOnClickListener(::showMenu)
        findViewById<EditText>(R.id.address).setOnEditorActionListener { _, _, _ -> connectToTyped(); true }
        saved.getString(ADDRESS, null)?.let(Address::parse)?.let(::connect)
    }

    override fun onDestroy() {
        closePage()
        super.onDestroy()
    }

    private fun keepClearOfSystemBars() {
        findViewById<View>(R.id.root).setOnApplyWindowInsetsListener { view, insets ->
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val covered = insets.getInsets(
                    WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime(),
                )
                view.setPadding(covered.left, covered.top, covered.right, covered.bottom)
                WindowInsets.CONSUMED
            } else {
                view.onApplyWindowInsets(insets)
            }
        }
    }

    private fun connectToTyped() {
        val typed = Address.parse(findViewById<EditText>(R.id.address).text.toString())
        if (typed == null) showConnect(getString(R.string.address_refused)) else connect(typed)
    }

    private fun connect(to: Address) {
        address = to
        saved.edit().putString(ADDRESS, to.remembered).apply()
        findViewById<TextView>(R.id.computer).text = to.origin.substringAfter("://")
        findViewById<EditText>(R.id.address).let { field ->
            field.setText(to.remembered)
            getSystemService(InputMethodManager::class.java).hideSoftInputFromWindow(field.windowToken, 0)
        }
        findViewById<View>(R.id.connect).visibility = View.GONE
        findViewById<View>(R.id.session).visibility = View.VISIBLE
        openPage().loadUrl(to.open)
    }

    private fun showConnect(problem: String? = null) {
        closePage()
        findViewById<View>(R.id.session).visibility = View.GONE
        findViewById<View>(R.id.connect).visibility = View.VISIBLE
        findViewById<TextView>(R.id.problem).apply {
            text = problem
            visibility = if (problem == null) View.GONE else View.VISIBLE
        }
    }

    private fun forget() {
        saved.edit().clear().apply()
        CookieManager.getInstance().removeAllCookies(null)
        WebStorage.getInstance().deleteAllData()
        findViewById<EditText>(R.id.address).setText("")
        showConnect()
    }

    private fun showMenu(anchor: View) {
        PopupMenu(this, anchor).apply {
            menu.add(R.string.reload).setOnMenuItemClickListener { web?.reload(); true }
            menu.add(R.string.change_computer).setOnMenuItemClickListener { forget(); true }
            show()
        }
    }

    // The page is the harness's own app, which needs JavaScript. It has no bridge to this app.
    @android.annotation.SuppressLint("SetJavaScriptEnabled")
    private fun openPage(): WebView {
        closePage()
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        return WebView(this).also { view ->
            web = view
            view.settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                allowFileAccess = false
                allowContentAccess = false
            }
            view.setBackgroundColor(getColor(R.color.page))
            view.webViewClient = Pages()
            view.webChromeClient = Requests()
            findViewById<FrameLayout>(R.id.page).addView(view, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
        }
    }

    private fun closePage() {
        web?.let { view ->
            findViewById<FrameLayout>(R.id.page).removeView(view)
            view.destroy()
        }
        web = null
        microphoneRequest = null
        takeBack(false)
    }

    /** Use the system's back gesture for the page's history only while there is some. */
    private fun takeBack(take: Boolean) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || take == (backCallback != null)) return
        backCallback = if (take) {
            OnBackInvokedCallback { web?.goBack() }
                .also { onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, it) }
        } else {
            onBackInvokedDispatcher.unregisterOnBackInvokedCallback(backCallback as OnBackInvokedCallback)
            null
        }
    }

    @Deprecated("Called on Android 12 and earlier. Later versions call the back callback.")
    @Suppress("DEPRECATION")
    @android.annotation.SuppressLint("GestureBackNavigation")
    override fun onBackPressed() {
        if (web?.canGoBack() == true) web?.goBack() else super.onBackPressed()
    }

    private fun openOutside(url: String) {
        if (Address.origin(url) == null) return
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        } catch (_: ActivityNotFoundException) {
            // The phone has no browser, so there is nothing to open the link with.
        }
    }

    @Deprecated("The replacement needs a library that the app does not otherwise use.")
    override fun onActivityResult(request: Int, result: Int, data: Intent?) {
        if (request != CHOOSE_FILES) return
        fileAnswer?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data))
        fileAnswer = null
    }

    override fun onRequestPermissionsResult(request: Int, permissions: Array<out String>, results: IntArray) {
        if (request != ASK_MICROPHONE) return
        microphoneRequest?.let { if (results.firstOrNull() == PERMISSION_GRANTED) it.grant(MICROPHONE) else it.deny() }
        microphoneRequest = null
    }

    private inner class Pages : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val url = request.url.toString()
            if (Address.origin(url) == address?.origin) return false
            if (request.isForMainFrame) openOutside(url)
            return true
        }

        override fun doUpdateVisitedHistory(view: WebView, url: String, isReload: Boolean) = takeBack(view.canGoBack())

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (request.isForMainFrame) showConnect(getString(R.string.address_unreachable, request.url.host))
        }

        override fun onReceivedSslError(view: WebView, handler: SslErrorHandler, error: SslError) {
            handler.cancel()
            showConnect(getString(R.string.certificate_refused, Uri.parse(error.url).host))
        }
    }

    /** What the page asks the phone for: files to attach, and the microphone for dictation. */
    private inner class Requests : WebChromeClient() {
        override fun onShowFileChooser(view: WebView, answer: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
            fileAnswer?.onReceiveValue(null)
            fileAnswer = answer
            return try {
                @Suppress("DEPRECATION")
                startActivityForResult(params.createIntent(), CHOOSE_FILES)
                true
            } catch (_: ActivityNotFoundException) {
                fileAnswer = null
                false
            }
        }

        override fun onPermissionRequest(request: PermissionRequest) {
            val ours = Address.origin(request.origin.toString()) == address?.origin
            when {
                !ours || !request.resources.contentEquals(MICROPHONE) -> request.deny()
                checkSelfPermission(RECORD_AUDIO) == PERMISSION_GRANTED -> request.grant(MICROPHONE)
                else -> {
                    microphoneRequest?.deny()
                    microphoneRequest = request
                    requestPermissions(arrayOf(RECORD_AUDIO), ASK_MICROPHONE)
                }
            }
        }

        override fun onPermissionRequestCanceled(request: PermissionRequest) {
            if (microphoneRequest == request) microphoneRequest = null
        }
    }

    private companion object {
        const val ADDRESS = "address"
        const val CHOOSE_FILES = 1
        const val ASK_MICROPHONE = 2
        val MICROPHONE = arrayOf(RESOURCE_AUDIO_CAPTURE)
        const val HELP = "https://github.com/onyxtide/gemseek/blob/main/docs/phone.md"
    }
}
