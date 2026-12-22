package id.sarama.infoboard.server

import java.io.OutputStream

object HttpHeaders {
    const val MIME_JSON = "application/json; charset=utf-8"
    const val MIME_TEXT = "text/plain; charset=utf-8"
    const val MIME_HTML = "text/html; charset=utf-8"
    const val MIME_JS = "application/javascript; charset=utf-8"
    const val MIME_CSS = "text/css; charset=utf-8"
    const val MIME_SVG = "image/svg+xml"
    const val MIME_PNG = "image/png"
    const val MIME_WEBP = "image/webp"

    fun cacheHeaderForAsset(path: String): String {
        return when {
            path.endsWith(".html", ignoreCase = true) -> "no-cache"
            path.endsWith(".js", ignoreCase = true) -> "no-cache"
            path.endsWith(".css", ignoreCase = true) -> "no-cache"
            else -> "public, max-age=86400"
        }
    }

    fun writeHeaders(
        output: OutputStream,
        status: Int,
        contentType: String,
        contentLength: Int,
        cacheControl: String = "no-cache"
    ) {
        output.write(
            (
                "HTTP/1.1 $status OK\r\n" +
                    "Content-Type: $contentType\r\n" +
                    "Content-Length: $contentLength\r\n" +
                    "Cache-Control: $cacheControl\r\n" +
                    "Connection: close\r\n\r\n"
            ).toByteArray(Charsets.UTF_8)
        )
    }
}
