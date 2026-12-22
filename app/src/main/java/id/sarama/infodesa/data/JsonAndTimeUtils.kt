package id.sarama.infodesa.data

import org.json.JSONObject
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlin.math.abs

internal object JsonAndTimeUtils {
    fun parseJsonOrEmpty(raw: String): JSONObject {
        return try {
            if (raw.isBlank()) JSONObject() else JSONObject(raw)
        } catch (_: Exception) {
            JSONObject()
        }
    }

    fun replaceExactValue(json: JSONObject?, key: String, oldValue: String, newValue: String): Boolean {
        if (json == null) return false
        if (json.optString(key, "") != oldValue) return false
        json.put(key, newValue)
        return true
    }

    fun formatBytes(bytes: Long): String {
        val mb = bytes.toDouble() / (1024.0 * 1024.0)
        return if (bytes >= 1024L * 1024L) String.format(Locale.US, "%.1f MB", mb) else "$bytes bytes"
    }

    fun dirSize(file: File): Long {
        if (!file.exists()) return 0L
        if (file.isFile) return file.length()
        return file.listFiles()?.sumOf { dirSize(it) } ?: 0L
    }

    fun withNoCacheQuery(endpoint: String): String {
        val separator = if (endpoint.contains('?')) "&" else "?"
        return endpoint + separator + "_=" + System.currentTimeMillis()
    }

    fun utcForecastStamp(): String {
        return SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).apply {
            timeZone = TimeZone.getTimeZone("UTC")
        }.format(Date())
    }

    fun formatIsoDateTimeCompat(date: Date, timeZone: TimeZone): String {
        val base = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US).apply {
            this.timeZone = timeZone
        }.format(date)

        val offsetMs = timeZone.getOffset(date.time)
        val sign = if (offsetMs >= 0) "+" else "-"
        val absOffsetMs = abs(offsetMs)
        val hours = absOffsetMs / (60 * 60 * 1000)
        val minutes = (absOffsetMs / (60 * 1000)) % 60
        return "$base$sign%02d:%02d".format(Locale.US, hours, minutes)
    }

    fun parseIsoDateTimeCompat(rawValue: String): Long {
        val normalized = normalizeIsoDateTimeOffset(rawValue)
        if (!Regex("[+-]\\d{4}$").containsMatchIn(normalized)) return 0L

        val patterns = listOf(
            "yyyy-MM-dd'T'HH:mm:ss.SSSZ",
            "yyyy-MM-dd'T'HH:mm:ssZ"
        )
        for (pattern in patterns) {
            try {
                return SimpleDateFormat(pattern, Locale.US).apply {
                    timeZone = TimeZone.getTimeZone("UTC")
                }.parse(normalized)?.time ?: 0L
            } catch (_: Exception) { }
        }
        return 0L
    }

    private fun normalizeIsoDateTimeOffset(rawValue: String): String {
        val raw = rawValue.trim()
        if (raw.endsWith("Z", ignoreCase = true)) {
            return raw.dropLast(1) + "+0000"
        }

        val colonOffset = Regex("([+-]\\d{2}):(\\d{2})$")
        colonOffset.find(raw)?.let { match ->
            return raw.replaceRange(match.range, match.groupValues[1] + match.groupValues[2])
        }

        val hourOffset = Regex("[+-]\\d{2}$")
        if (hourOffset.containsMatchIn(raw)) {
            return raw + "00"
        }

        return raw
    }
}
