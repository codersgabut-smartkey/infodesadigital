package id.sarama.infodesa.data

import org.json.JSONArray
import org.json.JSONObject
import java.util.Locale

internal data class EarthquakeSource(
    val endpoint: String,
    val sourceKey: String,
    val dataSource: String,
    val priority: Int
)

internal object BmkgEarthquakeParser {
    fun normalizeEarthquakeMode(value: String): String {
        val cleaned = value.trim().lowercase(Locale.US).replace(Regex("[\\s_\\-]+"), "")
        return when (cleaned) {
            "felt", "dirasakan", "gempadirasakan" -> "felt"
            "m5", "m50", "m5plus", "terkini", "gempaterkini" -> "m5"
            "activity", "aktivitas", "webrealtime", "realtimeactivity", "aktivitasrealtime",
            "gempabumirealtime", "real200", "realtime200", "200realtime" -> "activity"
            else -> "realtime"
        }
    }

    fun earthquakeUrlForMode(mode: String): String {
        return when (normalizeEarthquakeMode(mode)) {
            "felt" -> BmkgHttpClient.BMKG_GEMPADIRASAKAN_URL
            "m5" -> BmkgHttpClient.BMKG_GEMPATERKINI_URL
            "activity" -> BmkgHttpClient.BMKG_REALTIME_ACTIVITY_URL
            else -> BmkgHttpClient.BMKG_AUTOGEMPA_URL
        }
    }

    fun earthquakeKeyFromUrl(url: String): String {
        val lower = url.lowercase(Locale.US)
        return when {
            lower.contains("gempabumi-realtime") -> "webrealtime"
            lower.contains("gempadirasakan") -> "gempadirasakan"
            lower.contains("gempaterkini") -> "gempaterkini"
            lower.contains("autogempa") -> "autogempa"
            else -> ""
        }
    }

    fun earthquakeSourceLabel(sourceKey: String): String {
        return when (sourceKey.lowercase(Locale.US)) {
            "webrealtime", "activity", "aktivitas", "gempabumirealtime" -> "BMKG Aktivitas Real-time"
            "gempadirasakan", "gempa_darasakan", "dirasakan", "felt" -> "BMKG Gempa Dirasakan"
            "gempaterkini", "terkini", "latest", "m5" -> "BMKG Gempa M5+"
            "custom" -> "BMKG Custom"
            else -> "BMKG Gempa Terbaru / AutoGempa"
        }
    }

    fun fetchBestBmkgEarthquake(bmkg: JSONObject): JSONObject {
        val earthquakeMode = normalizeEarthquakeMode(bmkg.optString("earthquakeMode", "realtime"))
        val sources = mutableListOf<EarthquakeSource>()
        when (earthquakeMode) {
            "activity" -> {
                val activity = fetchLatestBmkgRealtimeActivity()
                if (activity.length() > 0 && !isLegacyFakeEarthquake(activity)) return activity
                sources += EarthquakeSource(BmkgHttpClient.BMKG_AUTOGEMPA_URL, "autogempa", "BMKG Gempa Terbaru / AutoGempa", 80)
                sources += EarthquakeSource(BmkgHttpClient.BMKG_GEMPADIRASAKAN_URL, "gempadirasakan", "BMKG Gempa Dirasakan", 60)
                sources += EarthquakeSource(BmkgHttpClient.BMKG_GEMPATERKINI_URL, "gempaterkini", "BMKG Gempa M5+", 50)
            }
            "felt" -> {
                sources += EarthquakeSource(BmkgHttpClient.BMKG_GEMPADIRASAKAN_URL, "gempadirasakan", "BMKG Gempa Dirasakan", 100)
                sources += EarthquakeSource(BmkgHttpClient.BMKG_AUTOGEMPA_URL, "autogempa", "BMKG Gempa Terbaru / AutoGempa", 80)
                sources += EarthquakeSource(BmkgHttpClient.BMKG_GEMPATERKINI_URL, "gempaterkini", "BMKG Gempa M5+", 60)
            }
            "m5" -> {
                sources += EarthquakeSource(BmkgHttpClient.BMKG_GEMPATERKINI_URL, "gempaterkini", "BMKG Gempa M5+", 100)
                sources += EarthquakeSource(BmkgHttpClient.BMKG_AUTOGEMPA_URL, "autogempa", "BMKG Gempa Terbaru / AutoGempa", 80)
                sources += EarthquakeSource(BmkgHttpClient.BMKG_GEMPADIRASAKAN_URL, "gempadirasakan", "BMKG Gempa Dirasakan", 60)
            }
            else -> {
                sources += EarthquakeSource(BmkgHttpClient.BMKG_AUTOGEMPA_URL, "autogempa", "BMKG Gempa Terbaru / AutoGempa", 100)
                sources += EarthquakeSource(BmkgHttpClient.BMKG_GEMPADIRASAKAN_URL, "gempadirasakan", "BMKG Gempa Dirasakan", 70)
                sources += EarthquakeSource(BmkgHttpClient.BMKG_GEMPATERKINI_URL, "gempaterkini", "BMKG Gempa M5+", 60)
            }
        }

        val customEndpoint = bmkg.optString("earthquakeUrl", "").trim()
        if (customEndpoint.isNotBlank() &&
            customEndpoint != BmkgHttpClient.BMKG_GEMPADIRASAKAN_URL &&
            customEndpoint != BmkgHttpClient.BMKG_AUTOGEMPA_URL &&
            customEndpoint != BmkgHttpClient.BMKG_GEMPATERKINI_URL &&
            customEndpoint != BmkgHttpClient.BMKG_REALTIME_ACTIVITY_URL
        ) {
            sources.add(1.coerceAtMost(sources.size), EarthquakeSource(customEndpoint, "custom", "BMKG Custom", 90))
        }

        for (source in sources) {
            val latest = fetchLatestBmkgEarthquake(source.endpoint, source.sourceKey, source.dataSource, source.priority)
            if (latest.length() > 0 && !isLegacyFakeEarthquake(latest)) return latest
        }

        return JSONObject()
    }

    fun earthquakeStableEventId(eq: JSONObject): String {
        val existing = eq.optString("eventId", "").trim()
        if (existing.isNotBlank() && !existing.startsWith("manual-") && !existing.startsWith("test-")) return existing
        val fingerprint = eq.optString("fingerprint", "").trim()
        if (fingerprint.isNotBlank()) return fingerprint
        return earthquakeFingerprint(eq)
    }

    fun earthquakeFingerprint(eq: JSONObject): String {
        return listOf(
            eq.optString("dateTime", eq.optString("DateTime", "")),
            eq.optString("magnitude", eq.optString("Magnitude", "")),
            eq.optString("region", eq.optString("Wilayah", "")),
            eq.optString("depth", eq.optString("Kedalaman", ""))
        ).joinToString("|").trim()
    }

    fun isLegacyFakeEarthquake(eq: JSONObject): Boolean {
        val source = eq.optString("source", "")
        val mode = eq.optString("mode", "")
        val region = eq.optString("region", eq.optString("Wilayah", ""))
        val potential = eq.optString("potential", eq.optString("Potensi", ""))
        val felt = eq.optString("felt", eq.optString("Dirasakan", ""))
        val status = eq.optString("status", "")
        val combined = listOf(source, mode, region, potential, felt, status).joinToString(" ").lowercase(Locale.US)
        if (combined.contains("simulasi") || combined.contains("dummy") || combined.contains("mode uji") ||
            combined.contains("tes tampilan") || combined.contains("pengujian tampilan") ||
            combined.contains("bukan informasi gempa sebenarnya")) return true
        if (mode.equals("test", ignoreCase = true)) return true
        if (source.equals("SIMULASI", ignoreCase = true)) return true
        return false
    }

    fun earthquakeEpochMillis(eq: JSONObject): Long {
        val raw = eq.optString("DateTime", eq.optString("dateTime", "")).trim()
        if (raw.isBlank()) return 0L
        return JsonAndTimeUtils.parseIsoDateTimeCompat(raw)
    }

    fun shouldShowEarthquakePopup(state: JSONObject, quake: JSONObject): Boolean {
        val popup = state.optJSONObject("earthquakePopup") ?: JSONObject()
        val maxAgeHours = popup.optLong("maxAgeHours", 6L).coerceAtLeast(1L)
        val epoch = earthquakeEpochMillis(quake)
        if (epoch > 0L && System.currentTimeMillis() - epoch > maxAgeHours * 60L * 60L * 1000L) return false
        val mag = quake.optString("magnitude", "0").replace(',', '.').replace(Regex("[^0-9.\\-]"), "").toDoubleOrNull() ?: 0.0
        if (mag >= popup.optDouble("minMagnitude", 5.0)) return true
        if (popup.optBoolean("showTsunami", true)) {
            val potential = quake.optString("potential", "").lowercase(Locale("id", "ID"))
            if (potential.contains("tsunami") && !potential.contains("tidak")) return true
        }
        val maxDistanceKm = popup.optDouble("maxDistanceKm", 500.0).coerceAtLeast(1.0)
        val loc = state.optJSONObject("weather")?.optJSONObject("location")
        val quakeCoord = parseLatLon(quake.optString("coordinates", ""))
        val villageCoord = parseLatLon(listOf(loc?.optString("lat", ""), loc?.optString("lon", "")).joinToString(","))
        if (quakeCoord != null && villageCoord != null &&
            haversineKm(villageCoord.first, villageCoord.second, quakeCoord.first, quakeCoord.second) <= maxDistanceKm) return true
        if (popup.optBoolean("showFelt", true)) {
            val text = listOf(quake.optString("felt", ""), quake.optString("region", "")).joinToString(" ").lowercase(Locale("id", "ID"))
            val keywords = earthquakeRegionKeywords(state)
            if (keywords.any { it.length >= 3 && text.contains(it) }) return true
        }
        return false
    }

    fun updateEarthquakeCache(state: JSONObject, gempa: JSONObject) {
        val quake = state.optJSONObject("earthquake") ?: JSONObject().also { state.put("earthquake", it) }
        val sourceKey = gempa.optString("_sourceKey", earthquakeKeyFromUrl(gempa.optString("_sourceUrl", "")))
        quake.put("mode", "bmkg")
        quake.put("source", sourceKey.ifBlank { "BMKG" })
        quake.put("sourceKey", sourceKey)
        quake.put("sourceLabel", gempa.optString("_sourceLabel", earthquakeSourceLabel(sourceKey)))
        quake.put("sourceUrl", gempa.optString("_sourceUrl", ""))
        quake.put("dataSource", gempa.optString("_dataSource", quake.optString("sourceLabel", "BMKG")))
        quake.put("date", gempa.optString("Tanggal", gempa.optString("date", "")))
        quake.put("time", gempa.optString("Jam", gempa.optString("time", "")))
        quake.put("dateTime", gempa.optString("DateTime", gempa.optString("dateTime", "")))
        quake.put("magnitude", gempa.optString("Magnitude", gempa.optString("magnitude", "")))
        quake.put("depth", gempa.optString("Kedalaman", gempa.optString("depth", "")))
        quake.put("region", gempa.optString("Wilayah", gempa.optString("region", "")))
        quake.put("potential", gempa.optString("Potensi", gempa.optString("potential", "")))
        quake.put("felt", gempa.optString("Dirasakan", gempa.optString("felt", "")))
        quake.put("coordinates", gempa.optString("Coordinates", gempa.optString("coordinates", "")))
        quake.put("shakemap", gempa.optString("Shakemap", gempa.optString("shakemap", "")))
        quake.put("status", "Data gempa asli BMKG")
        quake.put("lastSync", System.currentTimeMillis())
        val eventId = earthquakeFingerprint(quake)
        quake.put("fingerprint", eventId)
        quake.put("eventId", eventId)
    }

    private fun fetchLatestBmkgRealtimeActivity(): JSONObject {
        return try {
            BmkgHttpClient.requireBmkgUrl(BmkgHttpClient.BMKG_REALTIME_ACTIVITY_URL)
            val html = BmkgHttpClient.httpGetText(
                JsonAndTimeUtils.withNoCacheQuery(BmkgHttpClient.BMKG_REALTIME_ACTIVITY_URL),
                "text/html,*/*"
            )
            val latest = parseBmkgRealtimeActivity(html)
            if (latest.length() == 0) JSONObject() else normalizeEarthquakeCandidate(
                latest,
                "webrealtime",
                "BMKG Aktivitas Real-time",
                100,
                BmkgHttpClient.BMKG_REALTIME_ACTIVITY_URL
            )
        } catch (_: Exception) {
            JSONObject()
        }
    }

    private fun parseBmkgRealtimeActivity(html: String): JSONObject {
        parseBmkgRealtimeActivityFromTable(html)?.let { return it }
        return parseBmkgRealtimeActivityFromPlainText(html) ?: JSONObject()
    }

    private fun parseBmkgRealtimeActivityFromTable(html: String): JSONObject? {
        val rowRegex = Regex("(?is)<tr[^>]*>(.*?)</tr>")
        val cellRegex = Regex("(?is)<t[dh][^>]*>(.*?)</t[dh]>")
        for (row in rowRegex.findAll(html)) {
            val cells = cellRegex.findAll(row.groupValues[1])
                .map { decodeHtmlText(it.groupValues[1]) }
                .map { it.replace(Regex("\\s+"), " ").trim() }
                .filter { it.isNotBlank() }
                .toList()
            parseBmkgRealtimeActivityCells(cells)?.let { return it }
        }
        return null
    }

    private fun parseBmkgRealtimeActivityCells(cells: List<String>): JSONObject? {
        if (cells.size < 5) return null
        val cleaned = cells.map { it.trim() }
            .filter { it.isNotBlank() && !it.equals("Lihat", ignoreCase = true) && !it.equals("Detail", ignoreCase = true) && it != "#" }
            .toMutableList()
        if (cleaned.isNotEmpty() && cleaned.first().matches(Regex("\\d{1,3}"))) cleaned.removeAt(0)
        return parseBmkgRealtimeActivityText(cleaned.joinToString(" "))
    }

    private fun parseBmkgRealtimeActivityFromPlainText(html: String): JSONObject? {
        val plain = decodeHtmlText(
            html.replace(Regex("(?is)<script[^>]*>.*?</script>"), " ")
                .replace(Regex("(?is)<style[^>]*>.*?</style>"), " ")
                .replace(Regex("(?is)</t[dh]>"), "\n")
                .replace(Regex("(?is)</tr>"), "\n")
                .replace(Regex("(?is)<br\\s*/?>"), "\n")
                .replace(Regex("(?is)<[^>]+>"), " ")
        )
        val lines = plain.lines()
            .map { it.replace(Regex("\\s+"), " ").trim() }
            .filter { it.isNotBlank() }
        val start = lines.indexOfFirst { it.contains("200 Gempa Bumi Real-time", ignoreCase = true) }
        val safeStart = if (start >= 0) start else 0
        var i = safeStart
        while (i < lines.size) {
            if (lines[i].matches(Regex("\\d{1,3}"))) {
                val chunk = mutableListOf<String>()
                var j = i + 1
                while (j < lines.size && !lines[j].matches(Regex("\\d{1,3}")) && chunk.size < 12) {
                    chunk += lines[j]
                    j++
                }
                parseBmkgRealtimeActivityText(chunk.joinToString(" "))?.let { return it }
                i = j
            } else {
                i++
            }
        }
        return parseBmkgRealtimeActivityText(plain)
    }

    private fun parseBmkgRealtimeActivityText(text: String): JSONObject? {
        val normalized = text.replace(Regex("\\s+"), " ").trim()
        if (normalized.isBlank()) return null
        val pattern = Regex(
            "(\\d{1,2}\\s+[A-Za-zÀ-ÿ]+\\s+\\d{4})\\s+" +
                "(\\d{2}[.:]\\d{2}[.:]\\d{2}\\s*WIB)\\s+" +
                "([0-9]+(?:[,.][0-9]+)?)\\s+" +
                "([0-9]+(?:[,.][0-9]+)?\\s*[Kk]m)\\s+" +
                "([0-9]+(?:[,.][0-9]+)?\\s*(?:LS|LU)\\s*[-–]\\s*[0-9]+(?:[,.][0-9]+)?\\s*(?:BT|BB))\\s+" +
                "(.+?)(?:\\s+[–-]\\s+|\\s+Lihat\\b|$)",
            setOf(RegexOption.IGNORE_CASE, RegexOption.DOT_MATCHES_ALL)
        )
        val match = pattern.find(normalized) ?: return null
        val date = match.groupValues[1].trim()
        val time = match.groupValues[2].trim().replace('.', ':')
        val magnitude = match.groupValues[3].trim().replace(',', '.')
        val depth = match.groupValues[4].trim().replace("km", "Km", ignoreCase = true)
        val rawCoordinate = match.groupValues[5].trim().replace(Regex("\\s*[-–]\\s*"), "-")
        val region = match.groupValues[6]
            .replace(Regex("\\s+Lihat.*$", RegexOption.IGNORE_CASE), "")
            .replace(Regex("\\s+[–-]\\s*$"), "")
            .trim()
        if (date.isBlank() || time.isBlank() || magnitude.isBlank() || region.isBlank()) return null
        return JSONObject()
            .put("Tanggal", date)
            .put("Jam", time)
            .put("DateTime", bmkgRealtimeDateTimeIso(date, time))
            .put("Magnitude", magnitude)
            .put("Kedalaman", depth)
            .put("Coordinates", bmkgCoordinateToDecimal(rawCoordinate).ifBlank { rawCoordinate })
            .put("Koordinat", rawCoordinate)
            .put("Wilayah", region)
            .put("Potensi", "Aktivitas gempa real-time BMKG. Parameter awal dapat berubah setelah analisis seismologi.")
            .put("Dirasakan", "")
            .put("Shakemap", "")
    }

    private fun bmkgRealtimeDateTimeIso(date: String, time: String): String {
        val match = Regex("(\\d{1,2})\\s+([A-Za-zÀ-ÿ]+)\\s+(\\d{4})", RegexOption.IGNORE_CASE).find(date) ?: return "$date $time"
        val day = match.groupValues[1].padStart(2, '0')
        val month = bmkgMonthNumber(match.groupValues[2]) ?: return "$date $time"
        val year = match.groupValues[3]
        val normalizedTime = time.replace("WIB", "", ignoreCase = true).trim().replace('.', ':')
        return "$year-${month.toString().padStart(2, '0')}-$day" + "T" + normalizedTime + "+07:00"
    }

    private fun bmkgMonthNumber(raw: String): Int? {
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

    private fun bmkgCoordinateToDecimal(raw: String): String {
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

    private fun decodeHtmlText(text: String): String {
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

    private fun fetchLatestBmkgEarthquake(endpoint: String, sourceKey: String, dataSource: String, sourcePriority: Int): JSONObject {
        return try {
            BmkgHttpClient.requireBmkgUrl(endpoint)
            val remote = JSONObject(BmkgHttpClient.httpGet(JsonAndTimeUtils.withNoCacheQuery(endpoint)))
            val info = remote.optJSONObject("Infogempa") ?: return JSONObject()
            val gempaAny = info.opt("gempa") ?: return JSONObject()
            val latest = when (gempaAny) {
                is JSONObject -> gempaAny
                is JSONArray -> gempaAny.optJSONObject(0) ?: JSONObject()
                else -> JSONObject()
            }
            if (latest.length() == 0) JSONObject() else normalizeEarthquakeCandidate(latest, sourceKey, dataSource, sourcePriority, endpoint)
        } catch (_: Exception) {
            JSONObject()
        }
    }

    private fun normalizeEarthquakeCandidate(
        gempa: JSONObject,
        sourceKey: String,
        dataSource: String,
        sourcePriority: Int,
        sourceUrl: String
    ): JSONObject {
        return JSONObject(gempa.toString()).apply {
            put("_sourceKey", sourceKey)
            put("_dataSource", dataSource)
            put("_sourceLabel", earthquakeSourceLabel(sourceKey))
            put("_sourcePriority", sourcePriority)
            put("_sourceUrl", sourceUrl)
        }
    }

    private fun parseLatLon(raw: String): Pair<Double, Double>? {
        val parts = raw.split(',').map { it.trim().replace(',', '.').replace(Regex("[^0-9.\\-]"), "").toDoubleOrNull() }
        if (parts.size < 2 || parts[0] == null || parts[1] == null) return null
        return parts[0]!! to parts[1]!!
    }

    private fun haversineKm(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Double {
        val r = 6371.0
        val dLat = Math.toRadians(lat2 - lat1)
        val dLon = Math.toRadians(lon2 - lon1)
        val a = kotlin.math.sin(dLat / 2) * kotlin.math.sin(dLat / 2) +
            kotlin.math.cos(Math.toRadians(lat1)) * kotlin.math.cos(Math.toRadians(lat2)) *
            kotlin.math.sin(dLon / 2) * kotlin.math.sin(dLon / 2)
        return r * 2 * kotlin.math.atan2(kotlin.math.sqrt(a), kotlin.math.sqrt(1 - a))
    }

    private fun earthquakeRegionKeywords(state: JSONObject): List<String> {
        val identity = state.optJSONObject("identity") ?: JSONObject()
        val bmkg = state.optJSONObject("bmkg") ?: JSONObject()
        val loc = state.optJSONObject("weather")?.optJSONObject("location") ?: JSONObject()
        return listOf(
            loc.optString("nama", ""), loc.optString("kecamatan", ""),
            loc.optString("kabupaten", ""), loc.optString("provinsi", ""),
            identity.optString("regionName", ""), identity.optString("villageName", ""),
            identity.optString("regionType", ""), identity.optString("district", ""),
            identity.optString("regency", ""), identity.optString("province", ""),
            identity.optString("postalCode", ""), bmkg.optString("warningKeyword", "")
        ).flatMap { it.split(',', ';', '|') }
            .map {
                it.lowercase(Locale("id", "ID"))
                    .replace(Regex("\\b(kabupaten|kab\\.|kota|kec\\.|kecamatan|provinsi|prov\\.|desa|kelurahan|nagari|gampong|kampung|pekon|lembang)\\b"), " ")
                    .replace(Regex("[^a-z0-9\\s]"), " ")
                    .replace(Regex("\\s+"), " ")
                    .trim()
            }
            .filter { it.length >= 3 }
            .distinct()
    }
}
