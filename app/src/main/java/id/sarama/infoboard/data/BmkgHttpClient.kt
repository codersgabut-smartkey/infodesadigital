package id.sarama.infoboard.data

import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale

internal object BmkgHttpClient {
    private const val HTTP_TIMEOUT_MS = 10_000

    fun requireBmkgUrl(endpoint: String) {
        val url = try {
            URL(endpoint)
        } catch (_: Exception) {
            throw IllegalArgumentException("Endpoint BMKG tidak valid")
        }
        val protocol = url.protocol.lowercase(Locale.US)
        if (protocol != "https") throw IllegalArgumentException("Endpoint BMKG wajib menggunakan HTTPS")
        val host = url.host.trim().trimEnd('.').lowercase(Locale.US)
        val isOfficialBmkgHost = host == "bmkg.go.id" || host.endsWith(".bmkg.go.id")
        if (!isOfficialBmkgHost) throw IllegalArgumentException("Endpoint harus domain resmi BMKG")
    }

    fun httpGet(endpoint: String): String {
        return httpGetText(endpoint, "application/json")
    }

    fun httpGetText(endpoint: String, accept: String): String {
        val connection = (URL(endpoint).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = HTTP_TIMEOUT_MS
            readTimeout = HTTP_TIMEOUT_MS
            useCaches = false
            setRequestProperty("Accept", accept)
            setRequestProperty("Cache-Control", "no-cache, no-store, max-age=0")
            setRequestProperty("Pragma", "no-cache")
            setRequestProperty("User-Agent", "DesaInfoDigital/1.0 BMKG")
        }
        return readConnection(connection)
    }

    fun readConnection(connection: HttpURLConnection): String {
        val code = connection.responseCode
        val stream = if (code in 200..299) connection.inputStream else connection.errorStream
        val body = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: ""
        if (code !in 200..299) throw IllegalStateException("HTTP $code: $body")
        return body
    }
}
