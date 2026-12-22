package id.sarama.infodesa.data

import android.content.Context
import android.util.Log
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.security.SecureRandom

class AppStateRepository(private val context: Context) {
    private val stateFile = File(context.filesDir, "state.json")
    private val previousStateFile = File(context.filesDir, "state.previous.json")
    private val tempStateFile = File(context.filesDir, "state.tmp")
    private val backupDir = File(context.filesDir, "backups")
    private val userAssetsDir = File(context.filesDir, "user-assets")
    private val pinRandom = SecureRandom()

    private val mediaStore = MediaAssetStore(context.filesDir, userAssetsDir)
    private val backupRestoreService = BackupRestoreService(
        filesDir = context.filesDir,
        backupDir = backupDir,
        mediaStore = mediaStore,
        stateReader = ::readStateObject,
        statePreparer = ::prepareRestoredStateObject,
        stateSaver = ::saveStateAtomic,
        calculatedStateJson = ::getCalculatedState,
        adminPanelStateJson = ::getAdminPanelState
    )
    private val bmkgSyncService = BmkgSyncService(
        lock = this,
        getCalculatedState = ::getCalculatedState,
        persist = ::persist
    )

    init {
        backupRestoreService.ensureDir()
        mediaStore.ensureDir()
        if (!stateFile.exists()) readStateObject()
    }

    @Synchronized
    fun getCalculatedState(): String {
        ensureStateExists()
        val json = readStateObject()
        var migrated = StateSanitizer.sanitizeBmkgRuntimeState(json)
        migrated = StateSanitizer.sanitizeObsoleteStateFields(json) || migrated
        migrated = StateSanitizer.sanitizeProfileStatsState(json) || migrated
        migrated = StateSanitizer.sanitizeLeaderPopupDefaultPosition(json) || migrated
        migrated = StateSanitizer.sanitizeIdentityLogoImage(json) || migrated
        migrated = StateSanitizer.sanitizeLeaderPopupPhotoUrl(json) || migrated
        migrated = StateSanitizer.sanitizeRelatedState(json) || migrated
        migrated = StateSanitizer.sanitizeSecurityState(json, pinRandom) || migrated
        ApbDesaCalculator.calculate(json)
        if (migrated) saveStateAtomic(json)
        return json.toString()
    }

    @Synchronized
    fun getPublicCalculatedState(): String {
        val json = JSONObject(getCalculatedState())
        StateSanitizer.stripSensitiveSystemFields(json)
        return json.toString()
    }

    @Synchronized
    fun getAdminPanelState(): String {
        val json = JSONObject(getCalculatedState())
        val system = json.optJSONObject("system") ?: JSONObject().also { json.put("system", it) }
        system.remove("adminPinHash")
        system.remove("adminPinSalt")
        system.put("adminPin", StateSanitizer.MASKED_PIN)
        system.put("adminPinProtected", true)
        return json.toString()
    }

    @Synchronized
    fun isPinChangeRequired(): Boolean {
        val json = JSONObject(getCalculatedState())
        return json.optJSONObject("system")?.optBoolean("mustChangePin", false) == true
    }

    @Synchronized
    fun verifyAdminPin(pin: String): Boolean {
        ensureStateExists()
        if (pin.isBlank()) return false
        val json = readStateObject()
        val system = json.optJSONObject("system") ?: JSONObject().also { json.put("system", it) }
        val salt = system.optString("adminPinSalt", "")
        val hash = system.optString("adminPinHash", "")
        if (salt.isNotBlank() && hash.isNotBlank()) {
            val valid = PinSecurity.verifyPin(pin, salt, hash)
            if (valid && PinSecurity.isLegacyHash(hash)) {
                PinSecurity.setPinHash(system, pin, pinRandom)
                saveStateAtomic(json)
            }
            return valid
        }

        val legacy = system.optString("adminPin", StateSanitizer.DEFAULT_PIN).ifBlank { StateSanitizer.DEFAULT_PIN }
        val ok = pin == legacy
        if (ok) {
            PinSecurity.setPinHash(system, pin, pinRandom)
            system.remove("adminPin")
            saveStateAtomic(json)
        }
        return ok
    }

    fun isValidPinChangePayload(rawJson: String): Boolean {
        return try {
            val payload = JSONObject(rawJson)
            val system = payload.optJSONObject("system") ?: return false
            val pin = system.optString("adminPin", "").trim()
            StateSanitizer.isValidNewAdminPin(pin)
        } catch (_: Exception) {
            false
        }
    }

    @Synchronized
    fun saveFullState(rawJson: String): String {
        ensureStateExists()
        val previous = readStateObject().optJSONObject("system") ?: JSONObject()
        val json = JSONObject(rawJson)
        val system = json.optJSONObject("system") ?: JSONObject().also { json.put("system", it) }
        StateSanitizer.normalizeSystemAuth(system, previous, pinRandom)
        StateSanitizer.sanitizeBmkgRuntimeState(json)
        StateSanitizer.sanitizeObsoleteStateFields(json)
        StateSanitizer.sanitizeProfileStatsState(json)
        StateSanitizer.sanitizeLeaderPopupDefaultPosition(json)
        StateSanitizer.sanitizeIdentityLogoImage(json)
        StateSanitizer.sanitizeLeaderPopupPhotoUrl(json)
        StateSanitizer.sanitizeRelatedState(json)
        ApbDesaCalculator.calculate(json)
        saveStateAtomic(json)
        mediaStore.cleanupUnused(json)
        return getAdminPanelState()
    }

    @Synchronized
    fun resetToDefault(): String {
        val json = loadStateFromAsset("reset_state.json")
        saveStateAtomic(json)
        replacePreviousStateWithCleanDefault(json)
        mediaStore.wipeAll()
        return getAdminPanelState()
    }

    @Synchronized
    fun healthSnapshot(): JSONObject {
        mediaStore.ensureDir()
        backupRestoreService.ensureDir()
        val assetFiles = userAssetsDir.listFiles()?.filter { it.isFile } ?: emptyList()
        val backupFiles = backupDir.listFiles()?.filter { it.isFile } ?: emptyList()
        val webpAssets = assetFiles.count { it.name.endsWith(".webp", ignoreCase = true) }
        val assetRefSnapshot = mediaStore.referenceSnapshot(readStateObject(), assetFiles)
        var assetBytes = 0L
        var backupBytes = 0L
        assetFiles.forEach { assetBytes += it.length() }
        backupFiles.forEach { backupBytes += it.length() }
        return JSONObject()
            .put("generatedAt", System.currentTimeMillis())
            .put("storage", JSONObject()
                .put("filesBytes", JsonAndTimeUtils.dirSize(context.filesDir))
                .put("usableBytes", context.filesDir.usableSpace)
                .put("totalBytes", context.filesDir.totalSpace))
            .put("userAssets", JSONObject()
                .put("count", assetFiles.size)
                .put("bytes", assetBytes)
                .put("webpCount", webpAssets)
                .put("referencedCount", assetRefSnapshot.referencedCount)
                .put("unusedManagedCount", assetRefSnapshot.unusedManagedCount)
                .put("unusedManagedBytes", assetRefSnapshot.unusedManagedBytes))
            .put("cache", JSONObject()
                .put("assetVersioning", true)
                .put("assetVersionSource", "package lastUpdateTime")
                .put("htmlNoCache", true)
                .put("jsCssAutoRefresh", true)
                .put("bmkgLastDataRetained", true)
                .put("webpRetainedUnlessUnused", true)
                .put("unusedPhotoCleanup", true))
            .put("backups", JSONObject()
                .put("count", backupFiles.size)
                .put("bytes", backupBytes)
                .put("format", "desa-backup-zip-v2"))
            .put("webp", JSONObject()
                .put("enabled", true)
                .put("leaderPhoto", true)
                .put("officialPhoto", true)
                .put("maxUploadBytes", MediaAssetStore.MAX_PERSON_PHOTO_SOURCE_BYTES)
                .put("targetMaxBytes", MediaAssetStore.MAX_PERSON_PHOTO_OUTPUT_BYTES))
    }

    @Synchronized
    fun clearSafeCache(): JSONObject {
        ensureStateExists()
        mediaStore.ensureDir()
        val state = readStateObject()
        val before = mediaStore.referenceSnapshot(state, userAssetsDir.listFiles()?.filter { it.isFile } ?: emptyList())
        val cleanup = mediaStore.cleanupUnused(state, collectStats = true)
        val tempDeleted = mediaStore.cleanupTemporaryRestoreFolders()
        val afterFiles = userAssetsDir.listFiles()?.filter { it.isFile } ?: emptyList()
        val after = mediaStore.referenceSnapshot(state, afterFiles)
        return JSONObject()
            .put("ok", true)
            .put("message", "Cache aman dibersihkan. Data BMKG terakhir dan foto yang masih dipakai tetap disimpan.")
            .put("bmkgCacheRetained", true)
            .put("webpActiveAssetsRetained", true)
            .put("deletedUnusedAssets", cleanup.deletedCount)
            .put("deletedUnusedBytes", cleanup.deletedBytes)
            .put("deletedTemporaryFolders", tempDeleted)
            .put("before", JSONObject()
                .put("unusedManagedCount", before.unusedManagedCount)
                .put("unusedManagedBytes", before.unusedManagedBytes))
            .put("after", JSONObject()
                .put("assetCount", afterFiles.size)
                .put("unusedManagedCount", after.unusedManagedCount)
                .put("unusedManagedBytes", after.unusedManagedBytes))
            .put("health", healthSnapshot())
    }

    @Synchronized
    fun createBackup(): File {
        ensureStateExists()
        val file = backupRestoreService.createBackup()
        val json = readStateObject()
        val system = json.optJSONObject("system") ?: JSONObject().also { json.put("system", it) }
        system.put("lastBackupAt", System.currentTimeMillis())
        saveStateAtomic(json)
        return file
    }

    @Synchronized
    fun backupFile(name: String): File? = backupRestoreService.backupFile(name)

    @Synchronized
    fun userAssetFile(name: String): File? = mediaStore.userAssetFile(name)

    @Synchronized
    fun saveLogoImage(rawJson: String): JSONObject {
        val response = mediaStore.saveLogoImage(rawJson)
        val json = readStateObject()
        val identity = json.optJSONObject("identity") ?: JSONObject().also { json.put("identity", it) }
        identity.put("logoImage", StateSanitizer.normalizeIdentityLogoImageValue(response.getString("url")))
        saveStateAtomic(json)
        mediaStore.cleanupUnused(json)
        return response.put("state", JSONObject(getAdminPanelState()))
    }

    @Synchronized
    fun saveNewsImage(rawJson: String): JSONObject = mediaStore.saveNewsImage(rawJson)

    @Synchronized
    fun saveLeaderPhoto(rawJson: String): JSONObject {
        val response = mediaStore.saveLeaderPhoto(rawJson)
        val json = readStateObject()
        val safeUrl = StateSanitizer.normalizeLeaderPhotoUrlValue(response.getString("url"))
        val popup = json.optJSONObject("leaderPopup") ?: JSONObject().also { json.put("leaderPopup", it) }
        val identity = json.optJSONObject("identity") ?: JSONObject().also { json.put("identity", it) }
        popup.put("photoUrl", safeUrl)
        identity.put("leaderPhotoUrl", safeUrl)
        saveStateAtomic(json)
        mediaStore.cleanupUnused(json)
        return response.put("state", JSONObject(getAdminPanelState()))
    }

    @Synchronized
    fun saveOfficialPhoto(rawJson: String): JSONObject = mediaStore.saveOfficialPhoto(rawJson)

    @Synchronized
    fun restoreFromJson(rawJson: String): String = backupRestoreService.restoreFromJson(rawJson)

    @Synchronized
    fun updateWeatherCache(rawJson: String): String {
        val state = JSONObject(getCalculatedState())
        val weather = state.optJSONObject("weather") ?: JSONObject().also { state.put("weather", it) }
        val payload = if (rawJson.isBlank()) JSONObject() else JSONObject(rawJson)
        if (payload.has("temperature")) {
            weather.put("temperature", BmkgWeatherParser.normalizeTemperature(payload.opt("temperature")))
        }
        if (payload.has("condition")) weather.put("condition", payload.optString("condition"))
        if (payload.has("iconText")) weather.put("iconText", payload.optString("iconText"))
        weather.put("source", "cache")
        weather.put("lastSync", System.currentTimeMillis())
        weather.put("status", "Menggunakan Cache")
        saveStateAtomic(state)
        return state.toString()
    }

    @Synchronized
    fun updateNewsCache(rawJson: String): String {
        val state = JSONObject(getCalculatedState())
        val payload = if (rawJson.isBlank()) JSONObject() else JSONObject(rawJson)
        if (payload.has("news")) state.put("news", StateSanitizer.normalizeNewsArray(payload.getJSONArray("news")))
        val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
        sync.put("newsLastSync", System.currentTimeMillis())
        sync.put("newsStatus", "Menggunakan Cache")
        persist(state)
        return state.toString()
    }

    fun autoSyncBmkgIfDue(online: Boolean) = bmkgSyncService.autoSyncIfDue(online)
    fun syncBmkgAll(rawJson: String, online: Boolean): SyncResult = bmkgSyncService.syncAll(rawJson, online)
    fun syncBmkgWeather(rawJson: String, online: Boolean): SyncResult = bmkgSyncService.syncWeather(rawJson, online)
    fun syncBmkgWeatherAlert(rawJson: String, online: Boolean): SyncResult = bmkgSyncService.syncWeatherAlert(rawJson, online)
    fun syncBmkgEarthquake(rawJson: String, online: Boolean): SyncResult = bmkgSyncService.syncEarthquake(rawJson, online)
    fun syncBmkgEarthquakeNow(rawJson: String, online: Boolean): SyncResult = bmkgSyncService.syncEarthquakeNow(rawJson, online)
    fun triggerWeatherAlertPopupTest(rawJson: String): SyncResult = bmkgSyncService.triggerWeatherAlertPopupTest(rawJson)
    fun triggerEarthquakePopupTest(rawJson: String): SyncResult = bmkgSyncService.triggerEarthquakePopupTest(rawJson)
    fun clearEarthquakePopupTest(): SyncResult = bmkgSyncService.clearEarthquakePopupTest()
    fun clearTemporaryPopups(): SyncResult = bmkgSyncService.clearTemporaryPopups()
    fun armLatestBmkgEarthquakePopup(rawJson: String = "{}", allowCacheFallback: Boolean = false): SyncResult =
        bmkgSyncService.armLatestEarthquakePopup(rawJson, allowCacheFallback)

    private fun prepareRestoredStateObject(state: JSONObject): JSONObject {
        ensureStateExists()
        val previous = readStateObject().optJSONObject("system") ?: JSONObject()
        if (!state.has("system")) state.put("system", JSONObject())
        StateSanitizer.normalizeSystemAuth(state.getJSONObject("system"), previous, pinRandom)
        StateSanitizer.sanitizeBmkgRuntimeState(state)
        StateSanitizer.sanitizeIdentityLogoImage(state)
        StateSanitizer.sanitizeLeaderPopupPhotoUrl(state)
        ApbDesaCalculator.calculate(state)
        return state
    }

    private fun replacePreviousStateWithCleanDefault(json: JSONObject) {
        try {
            savePreviousState(json.toString(2))
        } catch (e: Exception) {
            Log.w(TAG, "Gagal menyamakan state.previous.json saat reset: ${e.javaClass.simpleName}")
        }
    }

    private fun ensureStateExists() {
        if (!stateFile.exists()) readStateObject()
    }

    private fun persist(json: JSONObject) {
        StateSanitizer.sanitizeProfileStatsState(json)
        StateSanitizer.sanitizeIdentityLogoImage(json)
        StateSanitizer.sanitizeLeaderPopupPhotoUrl(json)
        StateSanitizer.sanitizeRelatedState(json)
        ApbDesaCalculator.calculate(json)
        saveStateAtomic(json)
    }

    private fun readStateObject(): JSONObject {
        if (stateFile.exists()) {
            parseStateFileOrNull(stateFile, "state.json")?.let { return it }
            Log.w(TAG, "state.json tidak valid, mencoba state.previous.json")
        }
        if (previousStateFile.exists()) {
            parseStateFileOrNull(previousStateFile, "state.previous.json")?.let { recovered ->
                Log.w(TAG, "Memulihkan state dari state.previous.json")
                saveStateAtomic(recovered)
                return recovered
            }
            Log.w(TAG, "state.previous.json tidak valid, memakai default_state.json")
        }
        val fallback = loadStateFromAsset("default_state.json")
        Log.w(TAG, "Memulihkan state dari default_state.json")
        saveStateAtomic(fallback)
        return fallback
    }

    private fun parseStateFileOrNull(file: File, label: String): JSONObject? {
        return try {
            val raw = file.readText(Charsets.UTF_8)
            if (raw.isBlank()) throw IllegalArgumentException("kosong")
            JSONObject(raw).also {
                StateSanitizer.sanitizeProfileStatsState(it)
                StateSanitizer.sanitizeIdentityLogoImage(it)
                StateSanitizer.sanitizeLeaderPopupPhotoUrl(it)
                StateSanitizer.sanitizeRelatedState(it)
            }
        } catch (e: Exception) {
            Log.w(TAG, "Gagal membaca $label: ${e.javaClass.simpleName}")
            null
        }
    }

    private fun loadStateFromAsset(assetName: String): JSONObject {
        val rawJson = context.assets.open(assetName).bufferedReader().use { it.readText() }
        val json = JSONObject(rawJson)
        StateSanitizer.normalizeDefaultDates(json)
        StateSanitizer.sanitizeBmkgRuntimeState(json)
        StateSanitizer.sanitizeObsoleteStateFields(json)
        StateSanitizer.sanitizeProfileStatsState(json)
        StateSanitizer.sanitizeLeaderPopupDefaultPosition(json)
        StateSanitizer.sanitizeIdentityLogoImage(json)
        StateSanitizer.sanitizeLeaderPopupPhotoUrl(json)
        StateSanitizer.sanitizeRelatedState(json)
        StateSanitizer.sanitizeSecurityState(json, pinRandom)
        ApbDesaCalculator.calculate(json)
        return json
    }

    private fun saveStateAtomic(json: JSONObject) {
        StateSanitizer.sanitizeProfileStatsState(json)
        StateSanitizer.sanitizeIdentityLogoImage(json)
        StateSanitizer.sanitizeLeaderPopupPhotoUrl(json)
        StateSanitizer.sanitizeRelatedState(json)
        val newText = json.toString(2)
        try {
            JSONObject(newText)
        } catch (e: Exception) {
            throw IllegalArgumentException("State JSON baru tidak valid", e)
        }

        if (!context.filesDir.exists()) context.filesDir.mkdirs()
        writeTextSynced(tempStateFile, newText)

        val oldText = if (stateFile.exists()) {
            try {
                stateFile.readText(Charsets.UTF_8)
            } catch (e: Exception) {
                Log.w(TAG, "Gagal membaca state lama sebelum save atomic: ${e.javaClass.simpleName}")
                null
            }
        } else null

        if (!oldText.isNullOrBlank()) {
            try {
                JSONObject(oldText)
                savePreviousState(oldText)
            } catch (_: Exception) {
                Log.w(TAG, "state.json lama tidak valid; state.previous.json tidak ditimpa")
            }
        }

        if (!tempStateFile.renameTo(stateFile)) {
            if (stateFile.exists() && !stateFile.delete()) {
                tempStateFile.delete()
                throw IllegalStateException("Gagal mengganti state.json")
            }
            if (!tempStateFile.renameTo(stateFile)) {
                tempStateFile.delete()
                if (!oldText.isNullOrBlank()) {
                    try {
                        JSONObject(oldText)
                        writeTextSynced(stateFile, oldText)
                    } catch (restoreError: Exception) {
                        Log.w(TAG, "Gagal mengembalikan state lama: ${restoreError.javaClass.simpleName}")
                    }
                }
                throw IllegalStateException("Gagal mengaktifkan state.json baru")
            }
        }
    }

    private fun savePreviousState(text: String) {
        val tempPrevious = File(context.filesDir, "state.previous.tmp")
        writeTextSynced(tempPrevious, text)
        if (!tempPrevious.renameTo(previousStateFile)) {
            if (previousStateFile.exists() && !previousStateFile.delete()) {
                tempPrevious.delete()
                throw IllegalStateException("Gagal mengganti state.previous.json")
            }
            if (!tempPrevious.renameTo(previousStateFile)) {
                tempPrevious.delete()
                throw IllegalStateException("Gagal menyimpan state.previous.json")
            }
        }
    }

    private fun writeTextSynced(file: File, text: String) {
        FileOutputStream(file, false).use { stream ->
            val bytes = text.toByteArray(Charsets.UTF_8)
            stream.write(bytes)
            stream.fd.sync()
        }
    }

    companion object {
        private const val TAG = "AppStateRepository"
    }
}

data class SyncResult(
    val state: String,
    val message: String,
    val ok: Boolean
)
