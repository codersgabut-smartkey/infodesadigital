package id.sarama.infodesa.data

import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.security.SecureRandom
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

internal object StateSanitizer {
    private const val TAG = "StateSanitizer"
    const val DEFAULT_PIN = "1234"
    const val MASKED_PIN = "••••"
    const val DEFAULT_LOGO_IMAGE = "/assets/logo-default.svg"
    const val DEFAULT_LEADER_PHOTO = "/assets/kades-default.webp"
    private const val MAX_LOCAL_IMAGE_PATH_CHARS = 240
    private const val BMKG_RUNTIME_PATCH_VERSION = 16
    private const val LEADER_POPUP_DEFAULT_POSITION_VERSION = 1

    fun sanitizeLeaderPopupDefaultPosition(state: JSONObject): Boolean {
        var changed = false
        val system = state.optJSONObject("system") ?: JSONObject().also { state.put("system", it) }
        val version = system.optInt("leaderPopupDefaultPositionVersion", 0)
        val popup = state.optJSONObject("leaderPopup") ?: JSONObject().also { state.put("leaderPopup", it) }
        if (version < LEADER_POPUP_DEFAULT_POSITION_VERSION) {
            val currentPosition = popup.optString("position", "").trim()
            if (currentPosition.isBlank() || currentPosition == "right") {
                popup.put("position", "left")
                changed = true
            }
            system.put("leaderPopupDefaultPositionVersion", LEADER_POPUP_DEFAULT_POSITION_VERSION)
            changed = true
        }
        return changed
    }

    fun sanitizeObsoleteStateFields(state: JSONObject): Boolean {
        var changed = false
        state.optJSONObject("clock")?.let { clock ->
            if (clock.has("syncTimeEnabled")) { clock.remove("syncTimeEnabled"); changed = true }
        }
        state.optJSONObject("display")?.let { display ->
            if (display.has("animation")) { display.remove("animation"); changed = true }
            if (display.has("forceLandscape")) { display.remove("forceLandscape"); changed = true }
            if (display.has("theme")) { display.remove("theme"); changed = true }
        }
        state.optJSONObject("system")?.let { system ->
            if (system.has("cacheModeText")) { system.remove("cacheModeText"); changed = true }
        }
        state.optJSONObject("bmkg")?.let { bmkg ->
            if (bmkg.has("weatherUrl")) { bmkg.remove("weatherUrl"); changed = true }
        }
        return changed
    }

    fun sanitizeProfileStatsState(state: JSONObject): Boolean {
        var changed = false
        val hasStats = state.has("profileStats") && state.optJSONArray("profileStats") != null
        if (!hasStats) {
            val legacy = state.optJSONArray("profile")
            state.put("profileStats", legacy ?: JSONArray())
            changed = true
        }
        if (state.has("profile")) {
            state.remove("profile")
            changed = true
        }
        return changed
    }

    fun sanitizeIdentityLogoImage(state: JSONObject): Boolean {
        val identity = state.optJSONObject("identity") ?: return false
        val original = identity.optString("logoImage", "")
        val normalized = normalizeIdentityLogoImageValue(original)
        if (original == normalized) return false
        identity.put("logoImage", normalized)
        Log.w(TAG, "identity.logoImage tidak valid atau tidak lokal; memakai nilai aman")
        return true
    }

    fun normalizeIdentityLogoImageValue(rawValue: String): String {
        return normalizeLocalAssetImageValue(rawValue, DEFAULT_LOGO_IMAGE, allowBlank = true)
    }

    fun sanitizeLeaderPopupPhotoUrl(state: JSONObject): Boolean {
        val popup = state.optJSONObject("leaderPopup") ?: return false
        val original = popup.optString("photoUrl", DEFAULT_LEADER_PHOTO)
        val normalized = normalizeLeaderPhotoUrlValue(original)
        if (original == normalized) return false
        popup.put("photoUrl", normalized)
        Log.w(TAG, "leaderPopup.photoUrl tidak valid atau tidak lokal; memakai nilai aman")
        return true
    }

    fun normalizeLeaderPhotoUrlValue(rawValue: String): String {
        return normalizeLocalAssetImageValue(rawValue, DEFAULT_LEADER_PHOTO, allowBlank = false)
    }

    fun sanitizeGenericPlaceholderDemoState(state: JSONObject): Boolean {
        val system = state.optJSONObject("system") ?: return false
        if (!system.optBoolean("placeholderDemoInitialState", false)) return false
        var changed = false
        val identity = state.optJSONObject("identity")
        changed = JsonAndTimeUtils.replaceExactValue(identity, "villageName", "Desa Sarimukti", "Nama Desa") || changed
        changed = JsonAndTimeUtils.replaceExactValue(identity, "district", "Kecamatan Pasirwangi", "Nama Kecamatan") || changed
        changed = JsonAndTimeUtils.replaceExactValue(identity, "regency", "Kabupaten Garut", "Nama Kabupaten/Kota") || changed
        changed = JsonAndTimeUtils.replaceExactValue(identity, "city", "Kabupaten Garut", "Nama Kabupaten/Kota") || changed
        changed = JsonAndTimeUtils.replaceExactValue(identity, "province", "Jawa Barat", "Nama Provinsi") || changed
        changed = JsonAndTimeUtils.replaceExactValue(identity, "logoText", "SARIMUKTI", "DESA") || changed
        changed = JsonAndTimeUtils.replaceExactValue(identity, "regionName", "Desa Sarimukti", "Nama Desa") || changed
        changed = JsonAndTimeUtils.replaceExactValue(identity, "officeAddress", "Jl. Raya Desa No. 1, Kecamatan Pasirwangi", "Alamat kantor desa") || changed
        changed = JsonAndTimeUtils.replaceExactValue(identity, "leaderName", "Ahmad Nurdin, S.Kom.", "") || changed
        changed = JsonAndTimeUtils.replaceExactValue(identity, "leaderTitle", "Kepala Desa", "Pimpinan Wilayah") || changed
        changed = JsonAndTimeUtils.replaceExactValue(identity, "subtitle", "Informasi Desa untuk Masyarakat", "Informasi wilayah untuk masyarakat") || changed

        val popup = state.optJSONObject("leaderPopup")
        changed = JsonAndTimeUtils.replaceExactValue(popup, "name", "Ahmad Nurdin, S.Kom.", "") || changed
        changed = JsonAndTimeUtils.replaceExactValue(popup, "title", "Kepala Desa", "Pimpinan Wilayah") || changed
        changed = JsonAndTimeUtils.replaceExactValue(
            popup,
            "message",
            "Pelayanan publik responsif, transparan, dan informasi wilayah diperbarui secara berkala.",
            "Informasi layanan publik ditampilkan secara berkala untuk masyarakat."
        ) || changed
        if (identity != null && identity.optString("leaderName", "").trim() == "Nama Pimpinan") {
            identity.put("leaderName", ""); changed = true
        }
        if (popup != null && popup.optString("name", "").trim() == "Nama Pimpinan") {
            popup.put("name", ""); changed = true
        }
        if (popup != null && !popup.has("enabled")) {
            popup.put("enabled", true); changed = true
        }

        val contact = state.optJSONObject("contact")
        changed = JsonAndTimeUtils.replaceExactValue(contact, "address", "Jl. Raya Desa No. 1", "Alamat kantor desa") || changed
        changed = JsonAndTimeUtils.replaceExactValue(contact, "mobile", "0812 3456 7890", "08xx xxxx xxxx") || changed
        changed = JsonAndTimeUtils.replaceExactValue(contact, "email", "info@desa.id", "info@domain-desa.id") || changed
        changed = JsonAndTimeUtils.replaceExactValue(contact, "website", "www.desa.id", "www.domain-desa.id") || changed
        changed = JsonAndTimeUtils.replaceExactValue(contact, "socialMedia", "@desaku", "@mediaresmi") || changed
        changed = JsonAndTimeUtils.replaceExactValue(contact, "qrValue", "www.desa.id", "www.domain-desa.id") || changed

        val stats = state.optJSONArray("profileStats")
        if (stats != null) {
            for (i in 0 until stats.length()) {
                val row = stats.optJSONObject(i) ?: continue
                changed = JsonAndTimeUtils.replaceExactValue(
                    row, "value", "Kecamatan Pasirwangi, Kabupaten Garut, Jawa Barat",
                    "Nama Kecamatan, Nama Kabupaten/Kota, Nama Provinsi"
                ) || changed
                changed = JsonAndTimeUtils.replaceExactValue(row, "value", "Jl. Raya Desa No. 1", "Alamat kantor desa") || changed
                changed = JsonAndTimeUtils.replaceExactValue(row, "placeholder", "Contoh: Jl. Raya Desa No. 1", "Contoh: alamat kantor desa") || changed
            }
        }

        val official = state.optJSONObject("officialPopup")
        changed = JsonAndTimeUtils.replaceExactValue(official, "title", "APARATUR DESA", "APARATUR / PETUGAS") || changed
        val jws = state.optJSONObject("jwsBroadcast")
        changed = JsonAndTimeUtils.replaceExactValue(
            jws, "message",
            "Contoh isi pengumuman broadcast desa yang tampil di layar TV masjid.",
            "Contoh isi pengumuman broadcast yang tampil di layar TV."
        ) || changed
        return changed
    }

    fun sanitizeRelatedState(state: JSONObject): Boolean {
        var changed = sanitizeGenericPlaceholderDemoState(state)
        val identity = state.optJSONObject("identity") ?: JSONObject().also { state.put("identity", it); changed = true }
        val popup = state.optJSONObject("leaderPopup") ?: JSONObject().also { state.put("leaderPopup", it); changed = true }
        val bmkg = state.optJSONObject("bmkg") ?: JSONObject().also { state.put("bmkg", it); changed = true }

        val leaderName = identity.optString("leaderName", "").trim()
        val leaderTitle = identity.optString("leaderTitle", "").trim()
            .ifBlank { if (leaderName.isNotBlank()) defaultLeaderTitleForRegionType(identity.optString("regionType", "")) else "" }

        if (identity.optString("leaderName", "") != leaderName) { identity.put("leaderName", leaderName); changed = true }
        if (identity.optString("leaderTitle", "") != leaderTitle) { identity.put("leaderTitle", leaderTitle); changed = true }
        if (popup.optString("name", "") != leaderName) { popup.put("name", leaderName); changed = true }
        if (popup.optString("title", "") != leaderTitle) { popup.put("title", leaderTitle); changed = true }

        val popupPhoto = normalizeLeaderPhotoUrlValue(
            popup.optString("photoUrl", identity.optString("leaderPhotoUrl", DEFAULT_LEADER_PHOTO))
        )
        if (popup.optString("photoUrl", "") != popupPhoto) { popup.put("photoUrl", popupPhoto); changed = true }
        if (identity.optString("leaderPhotoUrl", "") != popupPhoto) { identity.put("leaderPhotoUrl", popupPhoto); changed = true }

        val identityAdm4 = normalizeAdm4Code(
            identity.optString("villageCode", "").ifBlank { identity.optString("regionCode", "") }
        )
        if (identityAdm4 != "0" && bmkg.optString("adm4", "0") != identityAdm4) {
            bmkg.put("adm4", identityAdm4)
            changed = true
        } else if (identityAdm4 == "0") {
            val normalizedAdm4 = normalizeAdm4Code(bmkg.optString("adm4", "0"))
            if (bmkg.optString("adm4", "0") != normalizedAdm4) {
                bmkg.put("adm4", normalizedAdm4)
                changed = true
            }
        }

        return changed
    }

    fun defaultLeaderTitleForRegionType(regionType: String): String {
        return when (regionType.trim().lowercase(Locale.US)) {
            "kelurahan" -> "Lurah"
            "nagari" -> "Wali Nagari"
            "gampong" -> "Keuchik"
            "kampung" -> "Kepala Kampung"
            "pekon" -> "Kepala Pekon"
            "lembang" -> "Kepala Lembang"
            else -> "Kepala Desa"
        }
    }

    fun normalizeLocalAssetImageValue(rawValue: String, fallback: String, allowBlank: Boolean): String {
        val value = rawValue.trim()
        if (value.isBlank()) return if (allowBlank) "" else fallback
        if (value.length > MAX_LOCAL_IMAGE_PATH_CHARS) return fallback

        val lower = value.lowercase(Locale.US)
        if (lower.startsWith("http://") ||
            lower.startsWith("https://") ||
            value.startsWith("//") ||
            lower.startsWith("data:") ||
            lower.startsWith("javascript:") ||
            lower.startsWith("file:")) {
            return fallback
        }
        if (value.contains('\\') || value.contains('\u0000')) return fallback
        if (lower.contains("%2e") || lower.contains("%2f") || lower.contains("%5c")) return fallback

        val path = value.substringBefore('?').substringBefore('#')
        if (!(path.startsWith("/assets/") || path.startsWith("/user-assets/"))) return fallback
        if (path.contains("//") || path.contains("..")) return fallback

        val parts = path.removePrefix("/").split('/')
        if (parts.any { it.isBlank() || it == "." || it == ".." }) return fallback

        return value
    }

    fun stripSensitiveSystemFields(json: JSONObject) {
        val system = json.optJSONObject("system") ?: JSONObject().also { json.put("system", it) }
        system.remove("adminPin")
        system.remove("adminPinHash")
        system.remove("adminPinSalt")
        system.put("adminPinProtected", true)
    }

    fun sanitizeSecurityState(state: JSONObject, pinRandom: SecureRandom): Boolean {
        val system = state.optJSONObject("system") ?: JSONObject().also { state.put("system", it) }
        val hasHash = system.optString("adminPinHash", "").isNotBlank() && system.optString("adminPinSalt", "").isNotBlank()
        if (hasHash) {
            system.remove("adminPin")
            return false
        }
        val pin = system.optString("adminPin", DEFAULT_PIN).takeIf { it.isNotBlank() && it != MASKED_PIN } ?: DEFAULT_PIN
        PinSecurity.setPinHash(system, pin, pinRandom)
        system.put("mustChangePin", pin == DEFAULT_PIN)
        system.remove("adminPin")
        return true
    }

    fun normalizeSystemAuth(system: JSONObject, previous: JSONObject, pinRandom: SecureRandom) {
        val incomingPin = system.optString("adminPin", "").trim()
        val previousHash = previous.optString("adminPinHash", "")
        val previousSalt = previous.optString("adminPinSalt", "")
        if (incomingPin.isBlank() || incomingPin == MASKED_PIN) {
            if (previousHash.isNotBlank() && previousSalt.isNotBlank()) {
                system.put("adminPinHash", previousHash)
                system.put("adminPinSalt", previousSalt)
                system.put("mustChangePin", previous.optBoolean("mustChangePin", false))
            } else {
                PinSecurity.setPinHash(system, DEFAULT_PIN, pinRandom)
                system.put("mustChangePin", true)
            }
        } else {
            require(isValidNewAdminPin(incomingPin)) { "PIN baru minimal 6 digit angka dan tidak boleh 1234." }
            PinSecurity.setPinHash(system, incomingPin, pinRandom)
            system.put("mustChangePin", false)
        }
        system.remove("adminPin")
    }

    fun isValidNewAdminPin(pin: String): Boolean {
        return pin.length >= 6 && pin.all { it.isDigit() } && pin != DEFAULT_PIN
    }

    fun normalizeDefaultDates(state: JSONObject) {
        val now = Date()
        val iso = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now)
        val display = SimpleDateFormat("dd MMMM yyyy", Locale("id", "ID")).format(now)
        state.optJSONObject("apbdesa")?.put("year", SimpleDateFormat("yyyy", Locale.US).format(now))
        state.optJSONArray("news")?.let { arr ->
            for (i in 0 until arr.length()) arr.optJSONObject(i)?.apply {
                put("dateIso", iso)
                put("date", display)
            }
        }
        state.optJSONArray("announcements")?.let { arr ->
            for (i in 0 until arr.length()) arr.optJSONObject(i)?.apply {
                put("dateIso", iso)
                put("day", SimpleDateFormat("dd", Locale.US).format(now))
                put("month", SimpleDateFormat("MMMM", Locale("id", "ID")).format(now).uppercase(Locale("id", "ID")))
                put("year", SimpleDateFormat("yyyy", Locale.US).format(now))
            }
        }
    }

    fun normalizeAdm4Code(input: String): String {
        val text = input.trim()
        if (text.isBlank() || text == "0") return "0"
        val fromUrl = Regex("""[?&]adm4=([0-9]{2}\.[0-9]{2}\.[0-9]{2}\.[0-9]{4})""", RegexOption.IGNORE_CASE)
            .find(text)?.groupValues?.getOrNull(1)
        if (!fromUrl.isNullOrBlank()) return fromUrl
        val code = Regex("""\b[0-9]{2}\.[0-9]{2}\.[0-9]{2}\.[0-9]{4}\b""").find(text)?.value
        return code ?: "0"
    }

    fun normalizeNewsArray(input: JSONArray): JSONArray {
        val output = JSONArray()
        for (i in 0 until input.length()) {
            val item = input.optJSONObject(i) ?: continue
            output.put(
                JSONObject()
                    .put("title", item.optString("title", item.optString("judul", "Berita Desa")))
                    .put("text", item.optString("text", item.optString("description", item.optString("isi", ""))))
                    .put("date", item.optString("date", item.optString("tanggal", "")))
                    .put("dateIso", item.optString("dateIso", item.optString("tanggalIso", "")))
                    .put("imageLabel", item.optString("imageLabel", item.optString("category", "Berita")))
                    .put("imageUrl", item.optString("imageUrl", item.optString("image", item.optString("thumbnail", ""))))
            )
        }
        return output
    }

    fun sanitizeDefaultAdm4(state: JSONObject): Boolean {
        val bmkg = state.optJSONObject("bmkg") ?: JSONObject().also { state.put("bmkg", it) }
        val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
        val weather = state.optJSONObject("weather") ?: JSONObject().also { state.put("weather", it) }

        val adm4 = bmkg.optString("adm4", "").trim()
        if (adm4 != "32.05.08.2011") return false

        bmkg.put("adm4", "0")
        sync.put("bmkgStatus", "Kode ADM4 BMKG belum disetel. Isi kode desa/kelurahan di dashboard.")
        sync.put("bmkgLastError", "")
        sync.put("bmkgLastAttempt", 0L)
        sync.put("bmkgLastAutoSync", 0L)

        weather.put("temperature", "")
        weather.put("condition", "Masukkan kode ADM4 BMKG")
        weather.put("iconText", "")
        weather.put("lastSync", 0L)
        weather.put("status", "Menunggu kode ADM4 desa/kelurahan")
        weather.put("humidity", "")
        weather.put("wind", "")
        weather.put("bmkgLocalDatetime", "")

        return true
    }

    fun sanitizeBmkgRuntimeState(state: JSONObject): Boolean {
        var changed = false
        val system = state.optJSONObject("system") ?: JSONObject().also { state.put("system", it) }
        val version = system.optInt("bmkgRuntimePatchVersion", 0)
        if (version < BMKG_RUNTIME_PATCH_VERSION) {
            if (sanitizeDefaultAdm4(state)) changed = true
            clearEarthquakeRuntime(state, clearCache = true)
            system.put("bmkgRuntimePatchVersion", BMKG_RUNTIME_PATCH_VERSION)
            changed = true
        }
        val bmkg = state.optJSONObject("bmkg") ?: JSONObject().also { state.put("bmkg", it) }
        val currentIntervalMinutes = bmkg.optLong("intervalMinutes", 0L)
        if (version < 16 && currentIntervalMinutes != 1L) {
            bmkg.put("intervalMinutes", 1L)
            changed = true
        } else if (currentIntervalMinutes < 1L) {
            bmkg.put("intervalMinutes", 1L)
            changed = true
        }
        val mode = BmkgWeatherParser.normalizeWarningMode(bmkg.optString("warningMode", "local"))
        if (bmkg.optString("warningMode", "") != mode) {
            bmkg.put("warningMode", mode)
            changed = true
        }
        val earthquakeMode = BmkgEarthquakeParser.normalizeEarthquakeMode(bmkg.optString("earthquakeMode", "realtime"))
        if (bmkg.optString("earthquakeMode", "") != earthquakeMode) {
            bmkg.put("earthquakeMode", earthquakeMode)
            changed = true
        }
        val expectedEarthquakeUrl = BmkgEarthquakeParser.earthquakeUrlForMode(earthquakeMode)
        val currentEarthquakeUrl = bmkg.optString("earthquakeUrl", "").trim()
        if (currentEarthquakeUrl.isBlank() ||
            currentEarthquakeUrl == BmkgHttpClient.BMKG_GEMPADIRASAKAN_URL ||
            currentEarthquakeUrl == BmkgHttpClient.BMKG_AUTOGEMPA_URL ||
            currentEarthquakeUrl == BmkgHttpClient.BMKG_GEMPATERKINI_URL) {
            if (currentEarthquakeUrl != expectedEarthquakeUrl) {
                bmkg.put("earthquakeUrl", expectedEarthquakeUrl)
                changed = true
            }
        }
        val popup = state.optJSONObject("earthquakePopup") ?: JSONObject().also { state.put("earthquakePopup", it) }
        if (!popup.has("showMs") || popup.optLong("showMs", 0L) == 14_000L || popup.optLong("showMs", 0L) == 120_000L) {
            popup.put("showMs", 30_000L)
            changed = true
        }
        if (!popup.has("maxDistanceKm")) { popup.put("maxDistanceKm", 500); changed = true }
        if (!popup.has("showFelt")) { popup.put("showFelt", true); changed = true }
        if (popup.has("intervalMs")) { popup.remove("intervalMs"); changed = true }
        if (!popup.has("lastAutoEventId")) { popup.put("lastAutoEventId", ""); changed = true }
        if (!popup.has("manualRequestId")) { popup.put("manualRequestId", 0L); changed = true }
        val quake = state.optJSONObject("earthquake")
        if (quake != null && BmkgEarthquakeParser.isLegacyFakeEarthquake(quake)) {
            clearEarthquakeRuntime(state, clearCache = true)
            changed = true
        }
        return changed
    }

    fun clearEarthquakeRuntime(state: JSONObject, clearCache: Boolean) {
        val popup = state.optJSONObject("earthquakePopup") ?: JSONObject().also { state.put("earthquakePopup", it) }
        popup.put("testUntil", 0L)
        popup.put("manualUntil", 0L)
        popup.put("popupUntil", 0L)
        popup.put("forceUntil", 0L)
        popup.put("activeUntil", 0L)
        popup.put("forceShow", false)
        popup.put("active", false)
        popup.put("visible", false)
        popup.put("manualRequestId", 0L)
        if (clearCache) popup.put("lastAutoEventId", "")
        popup.remove("data")
        state.remove("earthquakeTest")
        if (clearCache) {
            val quake = state.optJSONObject("earthquake") ?: JSONObject().also { state.put("earthquake", it) }
            listOf(
                "mode", "dataSource", "sourceKey", "sourceLabel", "sourceUrl", "date", "time", "dateTime",
                "magnitude", "depth", "region", "potential", "felt", "coordinates", "shakemap", "fingerprint", "eventId"
            ).forEach { quake.put(it, "") }
            quake.put("source", "BMKG")
            quake.put("lastSync", 0L)
            quake.put("status", "Menunggu data gempa asli BMKG")
        }
    }
}
