package id.sarama.infodesa.server

import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.net.URLDecoder

internal object HttpRequestReader {
    private const val MAX_HEADER_LINE_BYTES = 8192

    fun readAsciiLine(input: InputStream): String? {
        val buffer = ByteArrayOutputStream()
        var previous = -1
        while (true) {
            val current = input.read()
            if (current == -1) return if (buffer.size() == 0) null else buffer.toString("ISO-8859-1")
            if (previous == '\r'.code && current == '\n'.code) {
                val bytes = buffer.toByteArray()
                val length = if (bytes.isNotEmpty() && bytes.last() == '\r'.code.toByte()) bytes.size - 1 else bytes.size
                return String(bytes, 0, length, Charsets.ISO_8859_1)
            }
            buffer.write(current)
            if (buffer.size() > MAX_HEADER_LINE_BYTES) return null
            previous = current
        }
    }

    fun readBody(input: InputStream, contentLength: Int): String {
        if (contentLength <= 0) return ""
        val bytes = ByteArray(contentLength)
        var offset = 0
        while (offset < contentLength) {
            val read = input.read(bytes, offset, contentLength - offset)
            if (read < 0) break
            if (read == 0) continue
            offset += read
        }
        if (offset != contentLength) throw IllegalArgumentException("Body request tidak lengkap")
        return String(bytes, 0, offset, Charsets.UTF_8)
    }

    fun parseContentLength(headers: Map<String, String>): Long? {
        val raw = headers["content-length"] ?: return 0L
        val value = raw.toLongOrNull() ?: return null
        return value.takeIf { it >= 0L }
    }

    fun parseQuery(raw: String): Map<String, String> {
        if (raw.isBlank()) return emptyMap()
        return raw.split('&').mapNotNull { part ->
            if (part.isBlank()) return@mapNotNull null
            val key = URLDecoder.decode(part.substringBefore('='), "UTF-8")
            val value = URLDecoder.decode(part.substringAfter('=', ""), "UTF-8")
            key to value
        }.toMap()
    }

    fun parseJsonOrEmpty(raw: String): JSONObject {
        return try {
            if (raw.isBlank()) JSONObject() else JSONObject(raw)
        } catch (_: Exception) {
            JSONObject()
        }
    }
}
