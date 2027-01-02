package app.gemseek.android

import java.net.URI
import java.net.URISyntaxException

/**
 * The address of the gemseek that runs on the person's computer.
 *
 * @property open the page to open now. It can hold a one-time sign-in token.
 * @property remembered the address to keep for next time, without the token.
 */
data class Address(val open: String, val remembered: String) {
    /** Scheme, host and port. Pages elsewhere open in the browser instead of the app. */
    val origin: String get() = origin(remembered)!!

    companion object {
        private val SCHEME = Regex("^[a-zA-Z][a-zA-Z0-9+.-]*:(?!\\d)")
        private val TOKEN = Regex("(?:^|&)(token=[^&]+)")

        /**
         * Read what the person typed or pasted.
         *
         * Only encrypted addresses are accepted, because whoever reads the sign-in can run commands on the
         * computer. `http://localhost` is the exception: it does not leave the device, and tests use it.
         *
         * @return the address, or null when it cannot be used.
         */
        fun parse(typed: String): Address? {
            val text = typed.trim()
            val uri = parseUri(if (SCHEME.containsMatchIn(text)) text else "https://$text") ?: return null
            val origin = origin(uri) ?: return null
            if (uri.rawUserInfo != null) return null
            if (!origin.startsWith("https://") && uri.host.lowercase() != "localhost") return null
            val page = origin + (uri.rawPath ?: "").trimEnd('/') + "/"
            val token = TOKEN.find(uri.rawQuery ?: "")?.groupValues?.get(1)
            return Address(open = if (token == null) page else "$page?$token", remembered = page)
        }

        /** @return scheme, host and port of a web address, or null for anything else. */
        fun origin(address: String): String? = parseUri(address)?.let(::origin)

        private fun origin(uri: URI): String? {
            val scheme = uri.scheme?.lowercase()
            val host = uri.host?.lowercase() ?: return null
            if (scheme != "https" && scheme != "http") return null
            val standard = if (scheme == "https") 443 else 80
            return "$scheme://$host" + if (uri.port == -1 || uri.port == standard) "" else ":${uri.port}"
        }

        private fun parseUri(text: String): URI? = try {
            URI(text)
        } catch (_: URISyntaxException) {
            null
        }
    }
}
