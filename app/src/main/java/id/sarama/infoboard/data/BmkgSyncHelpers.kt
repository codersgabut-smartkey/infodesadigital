package id.sarama.infoboard.data

import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

internal object BmkgSyncHelpers {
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
        val nowUtc = utcForecastStamp()
        val selected = forecasts.firstOrNull { forecast ->
            forecast.optString("utc_datetime", "").replace('T', ' ').take(19) >= nowUtc
        } ?: forecasts.first()

        val condition = selected.optString("weather_desc", selected.optString("weather_desc_en", "Cerah Berawan"))
        result.put("temperature", BmkgTextParsers.normalizeTemperature(selected.opt("t")))
        result.put("condition", condition)
        result.put("iconText", BmkgTextParsers.mapWeatherIcon(condition))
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
            result.put(
                "location",
                JSONObject()
                    .put("adm4", lokasi.optString("adm4", ""))
                    .put("nama", lokasi.optString("desa", lokasi.optString("kelurahan", lokasi.optString("nama", ""))))
                    .put("kecamatan", lokasi.optString("kecamatan", ""))
                    .put("kabupaten", lokasi.optString("kotkab", lokasi.optString("kabupaten", lokasi.optString("kota", ""))))
                    .put("provinsi", lokasi.optString("provinsi", ""))
                    .put("lat", lokasi.optString("lat", lokasi.optString("latitude", "")))
                    .put("lon", lokasi.optString("lon", lokasi.optString("longitude", "")))
            )
        }
        return result
    }

    fun utcForecastStamp(): String {
        return SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).apply {
            timeZone = TimeZone.getTimeZone("UTC")
        }.format(Date())
    }

    fun findMatchingNowcastItem(xml: String, keywordText: String, modeText: String, state: JSONObject): JSONObject? {
        val mode = BmkgWeatherAlertHelpers.normalizeWarningMode(modeText)
        val keywords = warningKeywordsForMode(mode, keywordText, state)
        val matches = mutableListOf<JSONObject>()
        val items = Regex("<item>(.*?)</item>", RegexOption.DOT_MATCHES_ALL).findAll(xml)
        for (match in items) {
            val rawItem = match.groupValues[1]
            val title = BmkgTextParsers.xmlTag(rawItem, "title")
            val description = BmkgTextParsers.xmlTag(rawItem, "description")
            val link = BmkgTextParsers.xmlTag(rawItem, "link")
            val pubDate = BmkgTextParsers.xmlTag(rawItem, "pubDate")
            if (!BmkgWeatherAlertHelpers.isActiveWeatherAlertItem(title, description)) continue
            val combined = BmkgWeatherAlertHelpers.normalizeSearchText("$title $description")
            val matched = when (mode) {
                "national" -> true
                else -> keywords.any { it.length >= 3 && combined.contains(BmkgWeatherAlertHelpers.normalizeSearchText(it)) }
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

    fun aggregateWeatherAlertMatches(matches: List<JSONObject>, mode: String): JSONObject? {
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
            "local" -> "Peringatan Dini Cuaca Kabupaten/Kota"
            else -> "Peringatan Dini Cuaca Desa / Kelurahan"
        }
        val description = matches.take(5).joinToString(" • ") { item ->
            val itemTitle = item.optString("title", "").replace(Regex("^Peringatan Dini Cuaca\\s*", RegexOption.IGNORE_CASE), "").trim()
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

    fun villageWarningKeywords(state: JSONObject): List<String> {
        val identity = state.optJSONObject("identity") ?: JSONObject()
        val loc = state.optJSONObject("weather")?.optJSONObject("location") ?: JSONObject()
        return listOf(
            identity.optString("villageName", ""),
            identity.optString("regionName", ""),
            identity.optString("villageManual", ""),
            loc.optString("nama", ""),
            loc.optString("desa", ""),
            loc.optString("kelurahan", ""),
            identity.optString("district", ""),
            loc.optString("kecamatan", ""),
            identity.optString("regency", ""),
            loc.optString("kabupaten", "")
        ).flatMap { value ->
            value.split(',', '-', ';', '|').map { it.trim() }
        }.map { BmkgWeatherAlertHelpers.normalizeSearchText(it) }.filter { it.length >= 3 }.distinct()
    }

    fun warningKeywordsForMode(modeText: String, keywordText: String, state: JSONObject): List<String> {
        val mode = BmkgWeatherAlertHelpers.normalizeWarningMode(modeText)
        val manual = BmkgWeatherAlertHelpers.normalizeKeywords(keywordText)
        return when (mode) {
            "national" -> emptyList()
            "province" -> BmkgWeatherAlertHelpers.provinceWarningKeywords(state)
                .ifEmpty { manual }
                .ifEmpty { BmkgWeatherAlertHelpers.defaultWarningKeywords(state) }
            "local" -> BmkgWeatherAlertHelpers.defaultWarningKeywords(state).ifEmpty { manual }
            else -> villageWarningKeywords(state)
                .ifEmpty { manual }
                .ifEmpty { BmkgWeatherAlertHelpers.defaultWarningKeywords(state) }
        }.map { BmkgWeatherAlertHelpers.normalizeSearchText(it) }.filter { it.length >= 3 }.distinct()
    }
}
