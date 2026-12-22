package id.sarama.infodesa.data

import org.json.JSONObject
import java.util.Locale
import kotlin.math.roundToInt

internal object BmkgWeatherParser {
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

    fun normalizeBmkgWeather(remote: JSONObject): JSONObject {
        val result = JSONObject()
        val data = remote.optJSONArray("data")
        val firstLocation = data?.optJSONObject(0)
        val days = firstLocation?.optJSONArray("cuaca")
        val forecasts = mutableListOf<JSONObject>()
        if (days != null) {
            for (i in 0 until days.length()) {
                val day = days.optJSONArray(i) ?: continue
                for (j in 0 until day.length()) {
                    day.optJSONObject(j)?.let { forecasts.add(it) }
                }
            }
        }
        if (forecasts.isEmpty()) throw IllegalStateException("Struktur data prakiraan BMKG tidak ditemukan")
        val nowUtc = JsonAndTimeUtils.utcForecastStamp()
        val selected = forecasts.firstOrNull { forecast ->
            forecast.optString("utc_datetime", "").replace('T', ' ').take(19) >= nowUtc
        } ?: forecasts.first()

        val condition = selected.optString("weather_desc", selected.optString("weather_desc_en", "Cerah Berawan"))
        result.put("temperature", normalizeTemperature(selected.opt("t")))
        result.put("condition", condition)
        result.put("iconText", mapWeatherIcon(condition))
        result.put("humidity", selected.optString("hu").takeIf { it.isNotBlank() }?.let { "$it%" } ?: "")
        result.put("wind", buildString {
            val ws = selected.optString("ws", "").trim()
            val wd = selected.optString("wd", "").trim()
            if (ws.isNotBlank()) append("$ws km/jam")
            if (wd.isNotBlank()) {
                if (isNotEmpty()) append(" ")
                append(wd)
            }
        })
        result.put("visibility", selected.optString("vs_text", ""))
        result.put("localDatetime", selected.optString("local_datetime", ""))
        val lokasi = remote.optJSONObject("lokasi") ?: firstLocation?.optJSONObject("lokasi")
        if (lokasi != null) {
            result.put("location", JSONObject()
                .put("adm4", lokasi.optString("adm4", ""))
                .put("nama", lokasi.optString("desa", lokasi.optString("kelurahan", lokasi.optString("nama", ""))))
                .put("kecamatan", lokasi.optString("kecamatan", ""))
                .put("kabupaten", lokasi.optString("kotkab", lokasi.optString("kabupaten", lokasi.optString("kota", ""))))
                .put("provinsi", lokasi.optString("provinsi", ""))
                .put("lat", lokasi.optString("lat", lokasi.optString("latitude", "")))
                .put("lon", lokasi.optString("lon", lokasi.optString("longitude", ""))))
        }
        return result
    }

    fun findMatchingNowcastItem(xml: String, keywordText: String, modeText: String, state: JSONObject): JSONObject? {
        val mode = normalizeWarningMode(modeText)
        val keywords = warningKeywordsForMode(mode, keywordText, state)
        val matches = mutableListOf<JSONObject>()
        val items = Regex("<item>(.*?)</item>", RegexOption.DOT_MATCHES_ALL).findAll(xml)
        for (match in items) {
            val rawItem = match.groupValues[1]
            val title = xmlTag(rawItem, "title")
            val description = xmlTag(rawItem, "description")
            val link = xmlTag(rawItem, "link")
            val pubDate = xmlTag(rawItem, "pubDate")
            if (!isActiveWeatherAlertItem(title, description)) continue
            val combined = normalizeSearchText("$title $description")
            val matched = when (mode) {
                "national" -> true
                else -> keywords.any { it.length >= 3 && combined.contains(normalizeSearchText(it)) }
            }
            if (matched) {
                matches += JSONObject()
                    .put("title", title.ifBlank { "Peringatan Dini Cuaca" })
                    .put("description", description)
                    .put("link", link)
                    .put("pubDate", pubDate)
            }
        }
        return aggregateWeatherAlertMatches(matches, mode)
    }

    fun normalizeWarningMode(raw: String): String {
        return when (raw.lowercase(Locale.US).trim()) {
            "province", "provinsi" -> "province"
            "national", "nasional", "indonesia" -> "national"
            else -> "local"
        }
    }

    fun noWeatherAlertStatus(mode: String): String {
        return when (normalizeWarningMode(mode)) {
            "national" -> "Tidak ada peringatan dini aktif nasional dari BMKG"
            "province" -> "Tidak ada peringatan dini aktif untuk provinsi terpilih"
            else -> "Tidak ada peringatan dini aktif untuk wilayah lokal"
        }
    }

    fun noWeatherAlertMessage(mode: String): String {
        return when (normalizeWarningMode(mode)) {
            "national" -> "Tidak ada peringatan dini cuaca aktif untuk seluruh Indonesia saat ini."
            "province" -> "Tidak ada peringatan dini BMKG untuk provinsi terpilih saat ini."
            else -> "Tidak ada peringatan dini BMKG untuk wilayah lokal saat ini."
        }
    }

    fun activeWeatherAlertStatus(mode: String): String {
        return when (normalizeWarningMode(mode)) {
            "national" -> "Peringatan dini nasional aktif"
            "province" -> "Peringatan dini provinsi aktif"
            else -> "Peringatan dini lokal aktif"
        }
    }

    fun activeWeatherAlertMessage(mode: String): String {
        return when (normalizeWarningMode(mode)) {
            "national" -> "Peringatan dini cuaca nasional BMKG aktif dan disimpan ke cache."
            "province" -> "Peringatan dini cuaca provinsi BMKG aktif dan disimpan ke cache."
            else -> "Peringatan dini cuaca lokal BMKG aktif dan disimpan ke cache."
        }
    }

    private fun aggregateWeatherAlertMatches(matches: List<JSONObject>, mode: String): JSONObject? {
        if (matches.isEmpty()) return null
        if (matches.size == 1) {
            val one = matches.first()
            return JSONObject()
                .put("title", one.optString("title", "Peringatan Dini Cuaca"))
                .put("description", one.optString("description", "").take(520))
                .put("link", one.optString("link", ""))
                .put("pubDate", one.optString("pubDate", ""))
        }
        val title = when (mode) {
            "national" -> "Peringatan Dini Cuaca Nasional"
            "province" -> "Peringatan Dini Cuaca Provinsi"
            else -> "Peringatan Dini Cuaca Lokal"
        }
        val description = matches.take(5).joinToString(" • ") { item ->
            val itemTitle = item.optString("title", "")
                .replace(Regex("^Peringatan Dini Cuaca\\s*", RegexOption.IGNORE_CASE), "").trim()
            val itemText = item.optString("description", "").replace(Regex("\\s+"), " ").trim()
            listOf(itemTitle, itemText).filter { it.isNotBlank() }.joinToString(": ")
        }.take(900)
        return JSONObject()
            .put("title", title)
            .put("description", description)
            .put("link", matches.first().optString("link", ""))
            .put("pubDate", matches.first().optString("pubDate", ""))
            .put("count", matches.size)
    }

    private fun warningKeywordsForMode(modeText: String, keywordText: String, state: JSONObject): List<String> {
        val mode = normalizeWarningMode(modeText)
        val manual = normalizeKeywords(keywordText)
        return when (mode) {
            "national" -> emptyList()
            "province" -> provinceWarningKeywords(state).ifEmpty { manual }.ifEmpty { defaultWarningKeywords(state) }
            else -> manual.ifEmpty { defaultWarningKeywords(state) }
        }.map { normalizeSearchText(it) }.filter { it.length >= 3 }.distinct()
    }

    private fun provinceWarningKeywords(state: JSONObject): List<String> {
        val identity = state.optJSONObject("identity") ?: JSONObject()
        val loc = state.optJSONObject("weather")?.optJSONObject("location") ?: JSONObject()
        return listOf(
            identity.optString("province", ""),
            loc.optString("provinsi", "")
        ).flatMap { it.split(',', ';', '|') }
            .map { normalizeSearchText(it) }
            .filter { it.length >= 3 }
            .distinct()
    }

    private fun isActiveWeatherAlertItem(title: String, description: String): Boolean {
        val text = normalizeSearchText("$title $description")
        if (text.isBlank()) return false
        val noWarningPhrases = listOf(
            "tidak ada peringatan",
            "nihil peringatan",
            "tidak terdapat peringatan",
            "no warning",
            "no weather warning"
        )
        return noWarningPhrases.none { text.contains(it) }
    }

    private fun normalizeSearchText(text: String): String {
        return text.lowercase(Locale("id", "ID"))
            .replace(Regex("&[a-z0-9#]+;"), " ")
            .replace(Regex("\\b(kabupaten|kab\\.|kota|kec\\.|kecamatan|provinsi|prov\\.|desa|kelurahan|nagari|gampong|kampung|pekon|lembang)\\b"), " ")
            .replace(Regex("[^a-z0-9\\s]"), " ")
            .replace(Regex("\\s+"), " ")
            .trim()
    }

    private fun normalizeKeywords(text: String): List<String> {
        return text.split(',', ';', '|')
            .map { it.trim() }
            .filter { it.length >= 3 }
            .distinct()
    }

    private fun defaultWarningKeywords(state: JSONObject): List<String> {
        val identity = state.optJSONObject("identity") ?: JSONObject()
        val loc = state.optJSONObject("weather")?.optJSONObject("location") ?: JSONObject()
        return listOf(
            identity.optString("regionName", ""),
            identity.optString("villageName", ""),
            identity.optString("district", ""),
            identity.optString("regency", ""),
            identity.optString("province", ""),
            identity.optString("postalCode", ""),
            loc.optString("nama", ""),
            loc.optString("kecamatan", ""),
            loc.optString("kabupaten", ""),
            loc.optString("provinsi", "")
        ).flatMap { value ->
            value.split(',', '-', ';', '|').map { it.trim() }
        }.map { normalizeSearchText(it) }.filter { it.length >= 3 }.distinct()
    }

    private fun xmlTag(raw: String, tag: String): String {
        val match = Regex("<$tag(?:\\s[^>]*)?>(.*?)</$tag>", RegexOption.DOT_MATCHES_ALL).find(raw) ?: return ""
        return decodeXml(match.groupValues[1].trim().removePrefix("<![CDATA[").removeSuffix("]]>").trim())
    }

    private fun decodeXml(text: String): String {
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
}
