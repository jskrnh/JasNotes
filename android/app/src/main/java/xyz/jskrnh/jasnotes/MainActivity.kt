package xyz.jskrnh.jasnotes

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import java.io.File

/**
 * JasNotes for Android: the JasNotes site in a WebView, plus the one thing a browser can't give it,
 * the S-Pen side button.
 *
 * Browsers (Firefox for Android in particular) don't pass the stylus button to web pages, and some
 * Samsung builds send button-held strokes with their own action codes that a browser drops. Android
 * itself reports the button to an app, so this activity reads it here and hands it to the page through
 * window.jnPenButton(held). The approach follows xnotes-android's StylusButtons (MIT, Shardul Vikram Singh).
 */
class MainActivity : Activity() {

    private lateinit var root: FrameLayout
    private lateinit var web: WebView
    private var filePick: ValueCallback<Array<Uri>>? = null
    private val siteHost by lazy { Uri.parse(BuildConfig.SITE_URL).host }

    // ---------- S-Pen side button, from whichever route the pen uses ----------
    private var touchHeld = false // the touch stream's buttonState, or a Samsung button-held code
    private var hoverHeld = false // the hover stream, for pens that report the button only while hovering
    private var keyHeld = false   // a key event, for Bluetooth / USI pens
    private var sentHeld = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        root = FrameLayout(this)
        web = WebView(this)
        root.addView(web, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        setContentView(root)
        fitSystemBars()
        applyBars(isNight())

        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            setSupportZoom(false) // the canvas does its own pinch zoom
            builtInZoomControls = false
            userAgentString = "$userAgentString jasNotesAndroid/${BuildConfig.VERSION_NAME}"
            if (Build.VERSION.SDK_INT >= 33) isAlgorithmicDarkeningAllowed = false // the site has its own dark mode
        }
        CookieManager.getInstance().setAcceptCookie(true) // the site's own login cookie; no third-party cookies needed
        web.addJavascriptInterface(Bridge(), "JasAndroid")
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean {
                val u = req.url
                if (u.host == siteHost || u.scheme == "blob" || u.scheme == "data") return false
                try { startActivity(Intent(Intent.ACTION_VIEW, u)) } catch (_: ActivityNotFoundException) {}
                return true // other sites open in the browser
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, cb: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                filePick?.onReceiveValue(null)
                filePick = cb
                return try {
                    startActivityForResult(params.createIntent(), PICK_FILE); true
                } catch (_: ActivityNotFoundException) {
                    filePick = null; false
                }
            }
        }
        if (state != null) web.restoreState(state) else web.loadUrl(BuildConfig.SITE_URL)
    }

    // The canvas draws to the edges itself; keep it clear of the status bar, navigation bar and keyboard.
    private fun fitSystemBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false)
            root.setOnApplyWindowInsetsListener { v, ins ->
                val b = ins.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.ime() or WindowInsets.Type.displayCutout())
                v.setPadding(b.left, b.top, b.right, b.bottom)
                WindowInsets.CONSUMED
            }
        } else {
            root.fitsSystemWindows = true
        }
    }

    private fun isNight() =
        (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES

    /** Match the bars to the page: light icons on the dark theme, dark icons on the light one. */
    @Suppress("DEPRECATION")
    private fun applyBars(dark: Boolean, color: Int? = null) {
        val bg = color ?: getColor(if (dark) R.color.bg_dark else R.color.bg)
        root.setBackgroundColor(bg)
        window.statusBarColor = bg
        window.navigationBarColor = bg
        if (Build.VERSION.SDK_INT >= 30) {
            val light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
            window.insetsController?.setSystemBarsAppearance(if (dark) 0 else light, light)
        } else {
            var f = window.decorView.systemUiVisibility
            val light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or (if (Build.VERSION.SDK_INT >= 26) View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR else 0)
            f = if (dark) f and light.inv() else f or light
            window.decorView.systemUiVisibility = f
        }
    }

    // ---------- S-Pen ----------
    override fun dispatchTouchEvent(ev: MotionEvent): Boolean {
        if (ev.getToolType(0) != MotionEvent.TOOL_TYPE_STYLUS) return super.dispatchTouchEvent(ev)
        val samsung = samsungPenAction(ev.actionMasked)
        val bits = (ev.buttonState and BUTTON_MASK) != 0
        hoverHeld = false // touching: the touch stream knows the button now
        when {
            samsung == MotionEvent.ACTION_DOWN || samsung == MotionEvent.ACTION_MOVE -> touchHeld = true
            samsung == -1 && ev.actionMasked != MotionEvent.ACTION_UP && ev.actionMasked != MotionEvent.ACTION_CANCEL -> touchHeld = bits
            // on lift the button may still be down: the hover stream that follows says which
        }
        if (ev.actionMasked == MotionEvent.ACTION_DOWN || samsung == MotionEvent.ACTION_DOWN)
            log("pen down, buttons=${ev.buttonState}" + if (samsung >= 0) " (Samsung code ${ev.actionMasked})" else "")
        publish() // before the page sees the touch, so the stroke starts as the right tool
        if (samsung < 0 && !bits) return super.dispatchTouchEvent(ev)
        // A button-held stroke. The WebView would turn it into a context-menu gesture and drop the stroke,
        // and older Samsung builds tag it with their own action codes, which nothing understands. The page
        // already knows the button is down, so hand the WebView a plain pen stroke: standard action, no buttons.
        val action = if (samsung >= 0) samsung else ev.action
        var handled = false
        if ((action and MotionEvent.ACTION_MASK) == MotionEvent.ACTION_MOVE) {
            for (h in 0 until ev.historySize) { // keep every in-between point so lines stay smooth
                val e = plainPen(ev, MotionEvent.ACTION_MOVE, h)
                handled = super.dispatchTouchEvent(e) || handled
                e.recycle()
            }
        }
        val e = plainPen(ev, action, -1)
        try {
            return super.dispatchTouchEvent(e) || handled
        } finally {
            e.recycle()
        }
    }

    /** [ev] (or its historical sample [h]) as a touch with no buttons pressed. */
    private fun plainPen(ev: MotionEvent, action: Int, h: Int): MotionEvent {
        val n = ev.pointerCount
        val props = Array(n) { i -> MotionEvent.PointerProperties().also { ev.getPointerProperties(i, it) } }
        val coords = Array(n) { i ->
            MotionEvent.PointerCoords().also { if (h < 0) ev.getPointerCoords(i, it) else ev.getHistoricalPointerCoords(i, h, it) }
        }
        val time = if (h < 0) ev.eventTime else ev.getHistoricalEventTime(h)
        return MotionEvent.obtain(ev.downTime, time, action, n, props, coords, ev.metaState, 0,
            ev.xPrecision, ev.yPrecision, ev.deviceId, ev.edgeFlags, ev.source, ev.flags)
    }

    /** A line in the page's pen test log, when it's open. */
    private fun log(msg: String) =
        web.evaluateJavascript("window.jnNativeLog&&window.jnNativeLog(${org.json.JSONObject.quote(msg)})", null)

    override fun dispatchGenericMotionEvent(ev: MotionEvent): Boolean {
        // Hover exit says nothing about the button (it also fires as the pen touches down), so it's skipped:
        // reading it as "released" made every stroke flip the button up and down.
        if (ev.getToolType(0) == MotionEvent.TOOL_TYPE_STYLUS && ev.actionMasked != MotionEvent.ACTION_HOVER_EXIT) {
            touchHeld = false // hovering again: the hover stream knows the button now
            val was = hoverHeld
            hoverHeld = (ev.buttonState and BUTTON_MASK) != 0
            if (hoverHeld != was) log("hover, buttons=${ev.buttonState}")
            publish()
        }
        return super.dispatchGenericMotionEvent(ev)
    }

    override fun dispatchKeyEvent(e: KeyEvent): Boolean {
        if (isStylusKey(e.keyCode)) {
            if (e.repeatCount == 0) log("pen key ${e.keyCode} ${if (e.action == KeyEvent.ACTION_DOWN) "down" else "up"}")
            if (e.action == KeyEvent.ACTION_DOWN) keyHeld = true
            if (e.action == KeyEvent.ACTION_UP) keyHeld = false
            publish()
            return true // the pen's button, not a key for the page
        }
        return super.dispatchKeyEvent(e)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (!hasFocus) { keyHeld = false; publish() } // a key-up may never arrive once focus is gone
    }

    private fun publish() {
        val held = touchHeld || hoverHeld || keyHeld
        if (held == sentHeld) return
        sentHeld = held
        web.evaluateJavascript("window.jnPenButton&&window.jnPenButton($held)", null)
    }

    // ---------- files ----------
    // The activity result API needs androidx; this app has no dependencies.
    @Suppress("OVERRIDE_DEPRECATION", "DEPRECATION")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode == PICK_FILE) {
            filePick?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
            filePick = null
            return
        }
        super.onActivityResult(requestCode, resultCode, data)
    }

    /** Blob links don't download inside an app's WebView, so the page hands files over here. */
    private fun saveFile(name: String, mime: String, bytes: ByteArray) {
        val safe = name.replace(Regex("[\\\\/:*?\"<>|]"), "_").ifBlank { "JasNotes" }
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, safe)
                    put(MediaStore.Downloads.MIME_TYPE, mime)
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/JasNotes")
                }
                val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: error("no download folder")
                contentResolver.openOutputStream(uri)!!.use { it.write(bytes) }
                toast("Saved to Downloads/JasNotes")
            } else {
                val dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: filesDir
                File(dir, safe).writeBytes(bytes)
                toast("Saved to ${dir.absolutePath}")
            }
        } catch (e: Exception) {
            toast("Couldn't save $safe")
        }
    }

    private fun toast(msg: String) = Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()

    /** Screenshot from the page → a PNG on the system clipboard (paste into any app). */
    private fun copyImage(bytes: ByteArray): Boolean = try {
        val dir = File(cacheDir, "shots").apply { mkdirs() }
        dir.listFiles()?.forEach { it.delete() } // keep only the latest
        val f = File(dir, "JasNotes-${System.currentTimeMillis()}.png").apply { writeBytes(bytes) }
        val uri = Uri.parse("content://${ShotProvider.AUTHORITY}/${f.name}")
        (getSystemService(CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newUri(contentResolver, "JasNotes screenshot", uri))
        true
    } catch (e: Exception) { false }

    inner class Bridge {
        @JavascriptInterface
        fun saveFile(name: String, mime: String, base64: String) {
            val bytes = Base64.decode(base64, Base64.DEFAULT)
            runOnUiThread { this@MainActivity.saveFile(name, mime, bytes) }
        }

        @JavascriptInterface
        fun setDark(dark: Boolean) = runOnUiThread { applyBars(dark) }

        /** The page's bar colour too (pure black for the OLED theme). */
        @JavascriptInterface
        fun setBars(dark: Boolean, hex: String) {
            val color = try { android.graphics.Color.parseColor(hex) } catch (_: IllegalArgumentException) { null }
            runOnUiThread { applyBars(dark, color) }
        }

        @JavascriptInterface
        fun version(): String = BuildConfig.VERSION_NAME

        @JavascriptInterface
        fun copyImage(base64: String): Boolean = this@MainActivity.copyImage(Base64.decode(base64, Base64.DEFAULT))
    }

    // ---------- lifecycle ----------
    override fun onSaveInstanceState(out: Bundle) {
        super.onSaveInstanceState(out)
        web.saveState(out)
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush() // keep the login
    }

    // Back goes through the page's own history first (the page sorter, the notes page).
    @Suppress("OVERRIDE_DEPRECATION", "DEPRECATION")
    override fun onBackPressed() {
        if (web.canGoBack()) web.goBack() else super.onBackPressed()
    }

    companion object {
        private const val PICK_FILE = 1

        // Any side button counts, as in xnotes: pens differ in which bit they set.
        private const val BUTTON_MASK = MotionEvent.BUTTON_STYLUS_PRIMARY or MotionEvent.BUTTON_STYLUS_SECONDARY or
            MotionEvent.BUTTON_SECONDARY or MotionEvent.BUTTON_TERTIARY

        // Old One UI codes for a stroke made with the S-Pen button held.
        private fun samsungPenAction(action: Int) = when (action) {
            211 -> MotionEvent.ACTION_DOWN
            212 -> MotionEvent.ACTION_UP
            213 -> MotionEvent.ACTION_MOVE
            else -> -1
        }

        private fun isStylusKey(code: Int) =
            code == KeyEvent.KEYCODE_STYLUS_BUTTON_PRIMARY || code == KeyEvent.KEYCODE_STYLUS_BUTTON_SECONDARY ||
                code == KeyEvent.KEYCODE_STYLUS_BUTTON_TERTIARY || code == KeyEvent.KEYCODE_STYLUS_BUTTON_TAIL
    }
}
