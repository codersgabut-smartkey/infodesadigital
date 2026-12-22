package id.sarama.infoboard.data

import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlin.math.abs
import kotlin.math.roundToInt

internal object BmkgTextParsers {
    fun xmlTag(raw: String, tag: String): String {
        val match = Regex("<$tag(?:\\s[^>]*)?>(.*?)</$tag>", RegexOption.DOT_MATCHES_ALL).find(raw) ?: return ""
        return decodeXml(match.groupValues[1].trim().removePrefix("<![CDATA[").removeSuffix("]]>").trim())
    }

    fun decodeXml(text: String): String {
        return text
            .replace("&amp;", "&")
            .replace("&lt;", "<")
            .replace("&gt;", ">")
            .replace("&quot;", "\"")
            .replace("&#39;", "'")
            .replace(Regex("<[^>]+>"), " ")
            .replace(Regex("\\s+"), " ")
            .trim()
    }

    fun decodeHtmlText(text: String): String {
        var output = text
            .replace("&nbsp;", " ")
            .replace("&amp;", "&")
            .replace("&lt;", "<")
            .replace("&gt;", ">")
            .replace("&quot;", "\"")
            .replace("&#39;", "'")
            .replace("&apos;", "'")
            .replace("&bull;", "•")
            .replace("&middot;", "•")
            .replace("&ndash;", "–")
            .replace("&mdash;", "—")
        output = Regex("&#(x?[0-9a-fA-F]+);").replace(output) { m ->
            val raw = m.groupValues[1]
            val code = if (raw.startsWith("x", ignoreCase = true)) raw.drop(1).toIntOrNull(16) else raw.toIntOrNull()
            if (code != null) String(Character.toChars(code)) else m.value
        }
        return output.replace(Regex("(?is)<[^>]+>"), " ").replace(Regex("\\s+"), " ").trim()
    }

    fun bmkgRealtimeDateTimeIso(date: String, time: String): String {
        val match = Regex("(\\d{1,2})\\s+([A-Za-zÀ-ÿ]+)\\s+(\\d{4})", RegexOption.IGNORE_CASE).find(date) ?: return "$date $time"
        val day = match.groupValues[1].padStart(2, '0')
        val month = bmkgMonthNumber(match.groupValues[2]) ?: return "$date $time"
        val year = match.groupValues[3]
        val normalizedTime = time.replace("WIB", "", ignoreCase = true).trim().replace('.', ':')
        return "$year-${month.toString().padStart(2, '0')}-$day" + "T" + normalizedTime + "+07:00"
    }

    fun bmkgMonthNumber(raw: String): Int? {
        val key = raw.lowercase(Locale("id", "ID")).take(3)
        return when (key) {
            "jan" -> 1
            "feb" -> 2
            "mar" -> 3
            "apr" -> 4
            "mei", "may" -> 5
            "jun" -> 6
            "jul" -> 7
            "agu", "aug" -> 8
            "sep" -> 9
            "okt", "oct" -> 10
            "nov" -> 11
            "des", "dec" -> 12
            else -> null
        }
    }

    fun bmkgCoordinateToDecimal(raw: String): String {
        val match = Regex(
            "([0-9]+(?:[,.][0-9]+)?)\\s*(LS|LU)\\s*[-–]\\s*([0-9]+(?:[,.][0-9]+)?)\\s*(BT|BB)",
            RegexOption.IGNORE_CASE
        ).find(raw) ?: return ""
        val latAbs = match.groupValues[1].replace(',', '.').toDoubleOrNull() ?: return ""
        val lat = if (match.groupValues[2].equals("LS", ignoreCase = true)) -latAbs else latAbs
        val lonAbs = match.groupValues[3].replace(',', '.').toDoubleOrNull() ?: return ""
        val lon = if (match.groupValues[4].equals("BB", ignoreCase = true)) -lonAbs else lonAbs
        return String.format(Locale.US, "%.4f,%.4f", lat, lon)
    }

    fun normalizeAdm4Code(input: String): String {
        val text = input.trim()
        if (text.isBlank() || text == "0") return "0"
        val fromUrl = Regex("""[?&]adm4=([0-9]{2}\.[0-9]{2}\.[0-9]{2}\.[0-9]{4})""", RegexOption.IGNORE_CASE).find(text)?.groupValues?.getOrNull(1)
        if (!fromUrl.isNullOrBlank()) return fromUrl
        val code = Regex("""\b[0-9]{2}\.[0-9]{2}\.[0-9]{2}\.[0-9]{4}\b""").find(text)?.value
        return code ?: "0"
    }

    fun normalizeTemperature(value: Any?): String {
        if (value == null) return "--°C"
        val raw = value.toString().trim()
        if (raw.isBlank()) return "--°C"
        if (raw.contains("°")) return raw
        val number = raw.toDoubleOrNull()
        return if (number != null) "${number.roundToInt()}°C" else raw
    }

    fun mapWeatherIcon(condition: String): String {
        val text = condition.lowercase(Locale.US)
        return when {
            text.contains("hujan") || text.contains("rain") -> "🌧"
            text.contains("badai") || text.contains("storm") -> "⛈"
            text.contains("awan") || text.contains("cloud") -> "☁"
            text.contains("cerah") || text.contains("clear") || text.contains("sun") -> "☀"
            else -> "☁"
        }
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

    fun normalizeIsoDateTimeOffset(rawValue: String): String {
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
