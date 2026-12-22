package id.sarama.infoboard.data

import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.util.Locale

internal object StateNormalizer {
    private const val TAG = "StateNormalizer"
    private const val LEADER_POPUP_DEFAULT_POSITION_VERSION = 2
    private const val DEFAULT_LOGO_IMAGE = "/assets/logo-default.svg"
    private const val DEFAULT_LEADER_PHOTO = "/assets/kades-default.webp"
    private const val MAX_LOCAL_IMAGE_PATH_CHARS = 240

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

    fun replaceExactValue(json: JSONObject?, key: String, oldValue: String, newValue: String): Boolean {
        if (json == null) return false
        if (json.optString(key, "") != oldValue) return false
        json.put(key, newValue)
        return true
    }

    fun sanitizeGenericPlaceholderDemoState(state: JSONObject): Boolean {
        val system = state.optJSONObject("system") ?: return false
        if (!system.optBoolean("placeholderDemoInitialState", false)) return false
        var changed = false
        val identity = state.optJSONObject("identity")
        val popup = state.optJSONObject("leaderPopup")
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
        changed = replaceExactValue(contact, "address", "Jl. Raya Desa No. 1", "Alamat kantor desa") || changed
        changed = replaceExactValue(contact, "mobile", "0812 3456 7890", "08xx xxxx xxxx") || changed
        changed = replaceExactValue(contact, "email", "info@desa.id", "info@domain-desa.id") || changed
        changed = replaceExactValue(contact, "website", "www.desa.id", "www.domain-desa.id") || changed
        changed = replaceExactValue(contact, "socialMedia", "@desaku", "@mediaresmi") || changed
        changed = replaceExactValue(contact, "qrValue", "www.desa.id", "www.domain-desa.id") || changed

        val stats = state.optJSONArray("profileStats")
        if (stats != null) {
            for (i in 0 until stats.length()) {
                val row = stats.optJSONObject(i) ?: continue
                changed = replaceExactValue(row, "value", "Kecamatan Pasirwangi, Kabupaten Garut, Jawa Barat", "Nama Kecamatan, Nama Kabupaten/Kota, Nama Provinsi") || changed
                changed = replaceExactValue(row, "value", "Jl. Raya Desa No. 1", "Alamat kantor desa") || changed
                changed = replaceExactValue(row, "placeholder", "Contoh: Jl. Raya Desa No. 1", "Contoh: alamat kantor desa") || changed
            }
        }

        val jws = state.optJSONObject("jwsBroadcast")
        changed = replaceExactValue(jws, "message", "Contoh isi pengumuman broadcast desa yang tampil di layar TV masjid.", "Contoh isi pengumuman broadcast yang tampil di layar TV.") || changed
        return changed
    }

    fun sanitizeRelatedState(state: JSONObject): Boolean {
        var changed = sanitizeGenericPlaceholderDemoState(state)
        val identity = state.optJSONObject("identity") ?: JSONObject().also { state.put("identity", it); changed = true }
        val popup = state.optJSONObject("leaderPopup") ?: JSONObject().also { state.put("leaderPopup", it); changed = true }
        val bmkg = state.optJSONObject("bmkg") ?: JSONObject().also { state.put("bmkg", it); changed = true }

        val regionType = identity.optString("regionType", "Desa").trim()
        val leaderName = identity.optString("leaderName", "").trim()
        var leaderTitle = identity.optString("leaderTitle", "").trim()
        if (leaderTitle.isBlank() || isDefaultOrGenericLeaderTitle(leaderTitle)) {
            leaderTitle = defaultLeaderTitleForRegionType(regionType)
        }

        if (identity.optString("leaderName", "") != leaderName) { identity.put("leaderName", leaderName); changed = true }
        if (identity.optString("leaderTitle", "") != leaderTitle) { identity.put("leaderTitle", leaderTitle); changed = true }
        if (popup.optString("name", "") != leaderName) { popup.put("name", leaderName); changed = true }
        if (popup.optString("title", "") != leaderTitle) { popup.put("title", leaderTitle); changed = true }

        val official = state.optJSONObject("officialPopup")
        if (official != null) {
            val currentOfficialTitle = official.optString("title", "").trim()
            if (currentOfficialTitle.isBlank() || isDefaultOrGenericOfficialTitle(currentOfficialTitle)) {
                val expectedOfficialTitle = defaultOfficialTitleForRegionType(regionType)
                if (official.optString("title", "") != expectedOfficialTitle) {
                    official.put("title", expectedOfficialTitle)
                    changed = true
                }
            }
        }

        val popupPhoto = normalizeLeaderPhotoUrlValue(popup.optString("photoUrl", identity.optString("leaderPhotoUrl", DEFAULT_LEADER_PHOTO)))
        if (popup.optString("photoUrl", "") != popupPhoto) { popup.put("photoUrl", popupPhoto); changed = true }
        if (identity.optString("leaderPhotoUrl", "") != popupPhoto) { identity.put("leaderPhotoUrl", popupPhoto); changed = true }

        val identityAdm4 = BmkgTextParsers.normalizeAdm4Code(
            identity.optString("villageCode", "").ifBlank { identity.optString("regionCode", "") }
        )
        if (identityAdm4 != "0" && bmkg.optString("adm4", "0") != identityAdm4) {
            bmkg.put("adm4", identityAdm4)
            changed = true
        } else if (identityAdm4 == "0") {
            val normalizedAdm4 = BmkgTextParsers.normalizeAdm4Code(bmkg.optString("adm4", "0"))
            if (bmkg.optString("adm4", "0") != normalizedAdm4) {
                bmkg.put("adm4", normalizedAdm4)
                changed = true
            }
        }

        return changed
    }

    fun isDefaultOrGenericLeaderTitle(title: String): Boolean {
        val lower = title.trim().lowercase(Locale.US)
        if (lower.isBlank()) return true
        val defaults = listOf(
            "lurah", "kepala desa", "wali nagari", "keuchik", "kepala kampung",
            "kepala pekon", "kepala lembang", "pimpinan wilayah", "jabatan pimpinan",
            "contoh jabatan pimpinan", "pilih jabatan"
        )
        return lower in defaults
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

    fun isDefaultOrGenericOfficialTitle(title: String): Boolean {
        val lower = title.trim().lowercase(Locale.US)
        if (lower.isBlank()) return true
        val defaults = listOf(
            "aparatur desa", "aparatur kelurahan", "aparatur nagari", "aparatur gampong", "aparatur kampung", "aparatur pekon", "aparatur lembang", "aparatur / petugas",
            "perangkat desa", "perangkat kelurahan", "perangkat nagari", "perangkat gampong", "perangkat kampung", "perangkat pekon", "perangkat lembang",
            "pemerintah desa", "pemerintah kelurahan", "pemerintah nagari", "pemerintah gampong", "pemerintah kampung", "pemerintah pekon", "pemerintah lembang",
            "staf desa", "staf kelurahan", "staf nagari", "staf gampong", "staf kampung", "staf pekon", "staf lembang",
            "pelayanan desa", "pelayanan kelurahan", "pelayanan nagari", "pelayanan gampong", "pelayanan kampung", "pelayanan pekon", "pelayanan lembang"
        )
        return lower in defaults
    }

    fun defaultOfficialTitleForRegionType(regionType: String): String {
        return when (regionType.trim().lowercase(Locale.US)) {
            "kelurahan" -> "APARATUR KELURAHAN"
            "nagari" -> "APARATUR NAGARI"
            "gampong" -> "APARATUR GAMPONG"
            "kampung" -> "APARATUR KAMPUNG"
            "pekon" -> "APARATUR PEKON"
            "lembang" -> "APARATUR LEMBANG"
            else -> "APARATUR DESA"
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
}
