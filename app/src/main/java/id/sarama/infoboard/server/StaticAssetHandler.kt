package id.sarama.infoboard.server

import java.net.URLDecoder
import java.util.Locale

object StaticAssetHandler {
    fun safeAssetName(name: String): String? {
        val decoded = URLDecoder.decode(name, "UTF-8").trim()
        if (decoded.isBlank()) return null
        if (decoded.startsWith("/") || decoded.contains("..") || decoded.contains('\\') || decoded.contains('\u0000')) return null
        val allowed = Regex("^[A-Za-z0-9._/-]+$")
        return if (allowed.matches(decoded)) decoded else null
    }

    fun safeFileName(name: String): String? {
        val decoded = URLDecoder.decode(name.substringBefore('?'), "UTF-8").trim()
        if (decoded.isBlank() || decoded.contains("..") || decoded.contains('/') || decoded.contains('\\') || decoded.contains('\u0000')) return null
        val allowed = Regex("^[A-Za-z0-9._-]+$")
        return if (allowed.matches(decoded)) decoded else null
    }

    fun mimeType(name: String): String {
        return when (name.substringAfterLast('.', "").lowercase(Locale.US)) {
            "html" -> "text/html; charset=utf-8"
            "css" -> "text/css; charset=utf-8"
            "js" -> "application/javascript; charset=utf-8"
            "json" -> "application/json; charset=utf-8"
            "svg" -> "image/svg+xml"
            "png" -> "image/png"
            "jpg", "jpeg" -> "image/jpeg"
            "webp" -> "image/webp"
            "woff2" -> "font/woff2"
            "ttf" -> "font/ttf"
            "otf" -> "font/otf"
            else -> "application/octet-stream"
        }
    }

    fun cacheControlForAsset(path: String): String {
        return when {
            path.endsWith(".html", ignoreCase = true) -> "no-cache, max-age=0"
            path.endsWith(".js", ignoreCase = true) || path.endsWith(".css", ignoreCase = true) -> "no-cache, max-age=0"
            else -> "public, max-age=86400"
        }
    }
}
