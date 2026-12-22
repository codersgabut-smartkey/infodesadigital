package id.sarama.infoboard.data

import org.json.JSONObject
import java.util.Locale
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

internal object BmkgEarthquakeHelpers {
    const val BMKG_AUTOGEMPA_URL = "https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json"
    const val BMKG_GEMPADIRASAKAN_URL = "https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json"
    const val BMKG_GEMPATERKINI_URL = "https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json"
    const val BMKG_REALTIME_ACTIVITY_URL = "https://www.bmkg.go.id/gempabumi/gempabumi-realtime"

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
            "felt" -> BMKG_GEMPADIRASAKAN_URL
            "m5" -> BMKG_GEMPATERKINI_URL
            "activity" -> BMKG_REALTIME_ACTIVITY_URL
            else -> BMKG_AUTOGEMPA_URL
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

    fun parseLatLon(raw: String): Pair<Double, Double>? {
        val parts = raw.split(',').map {
            it.trim().replace(',', '.').replace(Regex("[^0-9.\\-]"), "").toDoubleOrNull()
        }
        if (parts.size < 2 || parts[0] == null || parts[1] == null) return null
        return parts[0]!! to parts[1]!!
    }

    fun haversineKm(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Double {
        val r = 6371.0
        val dLat = Math.toRadians(lat2 - lat1)
        val dLon = Math.toRadians(lon2 - lon1)
        val a = sin(dLat / 2) * sin(dLat / 2) +
            cos(Math.toRadians(lat1)) * cos(Math.toRadians(lat2)) *
            sin(dLon / 2) * sin(dLon / 2)
        return r * 2 * atan2(sqrt(a), sqrt(1 - a))
    }

    fun earthquakeRegionKeywords(state: JSONObject): List<String> {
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
            .map { BmkgWeatherAlertHelpers.normalizeSearchText(it) }
            .filter { it.length >= 3 }
            .distinct()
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
        if (combined.contains("simulasi") ||
            combined.contains("dummy") ||
            combined.contains("mode uji") ||
            combined.contains("tes tampilan") ||
            combined.contains("pengujian tampilan") ||
            combined.contains("bukan informasi gempa sebenarnya")) return true
        if (mode.equals("test", ignoreCase = true)) return true
        if (source.equals("SIMULASI", ignoreCase = true)) return true
        return false
    }

    fun isEarthquakeInIndonesia(eq: JSONObject): Boolean {
        val coordRaw = eq.optString("Coordinates", eq.optString("coordinates", ""))
        val pos = parseLatLon(coordRaw) ?: return true
        return pos.first in -11.0..6.0 && pos.second in 95.0..141.0
    }

    fun withNoCacheQuery(endpoint: String): String {
        val separator = if (endpoint.contains('?')) "&" else "?"
        return endpoint + separator + "_=" + System.currentTimeMillis()
    }
}
