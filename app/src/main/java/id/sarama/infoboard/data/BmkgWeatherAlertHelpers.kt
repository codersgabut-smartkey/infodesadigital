package id.sarama.infoboard.data

import org.json.JSONObject
import java.util.Locale

internal object BmkgWeatherAlertHelpers {
    fun normalizeWarningMode(raw: String): String {
        return when (raw.lowercase(Locale.US).trim()) {
            "village", "desa", "kelurahan", "lokal_desa" -> "village"
            "province", "provinsi" -> "province"
            "national", "nasional", "indonesia" -> "national"
            "local", "kabupaten", "kota" -> "local"
            else -> "village"
        }
    }

    fun provinceWarningKeywords(state: JSONObject): List<String> {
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

    fun isActiveWeatherAlertItem(title: String, description: String): Boolean {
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

    fun normalizeSearchText(text: String): String {
        return text.lowercase(Locale("id", "ID"))
            .replace(Regex("&[a-z0-9#]+;"), " ")
            .replace(Regex("\\b(kabupaten|kab\\.|kota|kec\\.|kecamatan|provinsi|prov\\.|desa|kelurahan|nagari|gampong|kampung|pekon|lembang)\\b"), " ")
            .replace(Regex("[^a-z0-9\\s]"), " ")
            .replace(Regex("\\s+"), " ")
            .trim()
    }

    fun normalizeKeywords(text: String): List<String> {
        return text.split(',', ';', '|')
            .map { it.trim() }
            .filter { it.length >= 3 }
            .distinct()
    }

    fun defaultWarningKeywords(state: JSONObject): List<String> {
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

    fun getVillageDisplayName(state: JSONObject): String {
        val identity = state.optJSONObject("identity") ?: JSONObject()
        val loc = state.optJSONObject("weather")?.optJSONObject("location") ?: JSONObject()
        val regionType = identity.optString("regionType", "Desa").trim().ifBlank { "Desa" }
        val rawName = identity.optString("villageName", "")
            .ifBlank { identity.optString("regionName", "") }
            .ifBlank { identity.optString("villageManual", "") }
            .ifBlank { loc.optString("nama", "") }
            .ifBlank { loc.optString("desa", "") }
            .ifBlank { loc.optString("kelurahan", "") }
            .trim()
        if (rawName.isBlank()) return ""
        return if (rawName.lowercase(Locale.US).startsWith(regionType.lowercase(Locale.US))) {
            rawName
        } else {
            "$regionType $rawName"
        }
    }

    fun noWeatherAlertStatus(mode: String, state: JSONObject): String {
        val villageName = getVillageDisplayName(state)
        return when (normalizeWarningMode(mode)) {
            "national" -> "Nihil Peringatan Nasional"
            "province" -> "Nihil Peringatan Provinsi"
            "local" -> "Nihil Peringatan Kabupaten/Kota"
            else -> if (villageName.isNotBlank()) "Kondisi Aman - $villageName" else "Nihil Peringatan Cuaca Desa"
        }
    }

    fun noWeatherAlertMessage(mode: String, state: JSONObject): String {
        val villageName = getVillageDisplayName(state)
        return when (normalizeWarningMode(mode)) {
            "national" -> "Tidak ada peringatan dini cuaca aktif untuk seluruh Indonesia saat ini."
            "province" -> "Tidak ada peringatan dini BMKG untuk provinsi terpilih saat ini."
            "local" -> "Tidak ada peringatan dini BMKG untuk kabupaten/kota saat ini."
            else -> if (villageName.isNotBlank()) {
                "Kondisi aman. Tidak ada peringatan dini cuaca ekstrem BMKG untuk wilayah $villageName saat ini."
            } else {
                "Kondisi aman. Tidak ada peringatan dini cuaca ekstrem BMKG untuk wilayah Desa/Kelurahan Anda saat ini."
            }
        }
    }

    fun activeWeatherAlertStatus(mode: String, state: JSONObject): String {
        val villageName = getVillageDisplayName(state)
        return when (normalizeWarningMode(mode)) {
            "national" -> "Peringatan Dini Nasional"
            "province" -> "Peringatan Dini Provinsi"
            "local" -> "Peringatan Dini Kabupaten/Kota"
            else -> if (villageName.isNotBlank()) "Peringatan Dini Cuaca $villageName" else "Peringatan Dini Cuaca Desa"
        }
    }

    fun activeWeatherAlertMessage(mode: String, state: JSONObject): String {
        val villageName = getVillageDisplayName(state)
        return when (normalizeWarningMode(mode)) {
            "national" -> "Peringatan dini cuaca nasional BMKG aktif."
            "province" -> "Peringatan dini cuaca provinsi BMKG aktif."
            "local" -> "Peringatan dini cuaca kabupaten/kota BMKG aktif."
            else -> if (villageName.isNotBlank()) {
                "Ada peringatan dini cuaca ekstrem BMKG terdeteksi untuk wilayah $villageName!"
            } else {
                "Ada peringatan dini cuaca ekstrem BMKG terdeteksi untuk wilayah Desa/Kelurahan Anda!"
            }
        }
    }
}
