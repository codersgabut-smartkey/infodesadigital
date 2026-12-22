package id.sarama.infodesa.server

import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale

internal object JwsBroadcastClient {
    fun sendToAppsScript(rawBody: String): JSONObject {
        val payload = HttpRequestReader.parseJsonOrEmpty(rawBody)
        val urlText = payload.optString("url", "").trim()
        val token = payload.optString("token", "").trim()
        if (!(urlText.startsWith("https://") || urlText.startsWith("http://"))) {
            throw IllegalArgumentException("URL Apps Script tidak valid")
        }
        if (token.isBlank()) throw IllegalArgumentException("Token kirim wajib diisi")

        val active = payload.optBoolean("active", true)
        val outgoing = JSONObject()
            .put("token", token)
            .put("active", active)
            .put("id", payload.optString("id", if (active) "desa-${System.currentTimeMillis()}" else "off-${System.currentTimeMillis()}"))
            .put("title", payload.optString("title", "PENGUMUMAN DESA"))
            .put("message", if (active) payload.optString("message", "") else "")
            .put("footer", payload.optString("footer", "Pemerintah Desa"))
            .put(
                "leaderName",
                payload.optString("leaderName", payload.optString("kepalaDesa", payload.optString("namaKades", payload.optString("pimpinan", ""))))
            )
            .put(
                "leaderTitle",
                payload.optString("leaderTitle", payload.optString("jabatanPimpinan", payload.optString("jabatanKades", "")))
            )
            .put("kepalaDesa", payload.optString("kepalaDesa", payload.optString("leaderName", "")))
            .put("namaKades", payload.optString("namaKades", payload.optString("leaderName", "")))
            .put("pimpinan", payload.optString("pimpinan", payload.optString("leaderName", "")))
            .put("jabatanPimpinan", payload.optString("jabatanPimpinan", payload.optString("leaderTitle", "")))
            .put("level", normalizeLevel(payload.optString("level", "important")))
            .put("targets", normalizeTargets(payload.opt("targets")))
            .put("startsAt", payload.optString("startsAt", ""))
            .put("expiresAt", payload.optString("expiresAt", ""))
            .put("durationSeconds", payload.optInt("durationSeconds", 45).coerceIn(10, 300))
            .put("imageUrl", normalizeImageUrl(payload.optString("imageUrl", "")))

        val rawResponse = postJsonFollowRedirects(urlText, outgoing.toString())
        val responseJson = try {
            JSONObject(rawResponse)
        } catch (_: Exception) {
            JSONObject().put("ok", true).put("raw", rawResponse.take(500))
        }
        if (responseJson.has("ok") && !responseJson.optBoolean("ok", false)) {
            return JSONObject()
                .put("ok", false)
                .put("error", responseJson.optString("error", "Apps Script menolak broadcast"))
                .put("appsScript", responseJson)
        }
        return JSONObject()
            .put("ok", true)
            .put("message", if (active) "Broadcast terkirim ke server Apps Script." else "Perintah matikan broadcast terkirim.")
            .put("sent", outgoing)
            .put("appsScript", responseJson)
    }

    private fun normalizeImageUrl(raw: String): String {
        val url = raw.trim()
        if (url.isBlank()) return ""
        return if (url.startsWith("https://") || url.startsWith("http://")) url else ""
    }

    private fun normalizeLevel(raw: String): String {
        return when (raw.lowercase(Locale.US)) {
            "urgent" -> "urgent"
            "important" -> "important"
            else -> "info"
        }
    }

    private fun normalizeTargets(value: Any?): JSONArray {
        val arr = JSONArray()
        when (value) {
            is JSONArray -> {
                for (i in 0 until value.length()) {
                    val item = value.optString(i).trim()
                    if (item.isNotBlank()) arr.put(item)
                }
            }
            else -> (value ?: "ALL").toString()
                .split(',', ';', '|', '\n')
                .map { it.trim() }
                .filter { it.isNotBlank() }
                .forEach { arr.put(it) }
        }
        if (arr.length() == 0) arr.put("ALL")
        return arr
    }

    private fun postJsonFollowRedirects(urlText: String, json: String): String {
        var currentUrl = urlText
        var bodyToSend: String? = json
        repeat(4) {
            val connection = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
                requestMethod = if (bodyToSend != null) "POST" else "GET"
                connectTimeout = 9000
                readTimeout = 12000
                useCaches = false
                instanceFollowRedirects = false
                setRequestProperty("Accept", "application/json")
                if (bodyToSend != null) {
                    doOutput = true
                    setRequestProperty("Content-Type", "application/json; charset=utf-8")
                    outputStream.use { it.write(bodyToSend!!.toByteArray(Charsets.UTF_8)) }
                }
            }
            try {
                val code = connection.responseCode
                if (code in 300..399) {
                    val location = connection.getHeaderField("Location")
                    if (location.isNullOrBlank()) throw IllegalStateException("Redirect Apps Script tanpa Location")
                    currentUrl = URL(URL(currentUrl), location).toString()
                    bodyToSend = null
                    return@repeat
                }
                val stream = if (code in 200..299) connection.inputStream else connection.errorStream
                val response = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
                if (code !in 200..299) throw IllegalStateException("Apps Script HTTP $code: ${response.take(300)}")
                return response
            } finally {
                connection.disconnect()
            }
        }
        throw IllegalStateException("Redirect Apps Script terlalu banyak")
    }
}
