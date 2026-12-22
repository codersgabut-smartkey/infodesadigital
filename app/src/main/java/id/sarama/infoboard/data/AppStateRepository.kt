package id.sarama.infoboard.data

import android.content.Context
import android.util.Base64
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.SecureRandom
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID
import java.util.TimeZone
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream
import kotlin.math.roundToInt

class AppStateRepository(private val context: Context) {
    private val stateFile = File(context.filesDir, "state.json")
    private val previousStateFile = File(context.filesDir, "state.previous.json")
    private val tempStateFile = File(context.filesDir, "state.tmp")
    private val backupDir = File(context.filesDir, "backups")
    private val userAssetsDir = File(context.filesDir, "user-assets")
    private val pinRandom = SecureRandom()

    private data class CleanupStats(val deletedCount: Int, val deletedBytes: Long)
    private data class AssetReferenceSnapshot(val referencedCount: Int, val unusedManagedCount: Int, val unusedManagedBytes: Long)

    init {
        if (!backupDir.exists()) backupDir.mkdirs()
        if (!userAssetsDir.exists()) userAssetsDir.mkdirs()
        if (!stateFile.exists()) readStateObject()
    }

    @Synchronized
    fun getCalculatedState(): String {
        ensureStateExists()
        val json = readStateObject()
        var migrated = sanitizeBmkgRuntimeState(json)
        migrated = sanitizeObsoleteStateFields(json) || migrated
        migrated = sanitizeProfileStatsState(json) || migrated
        migrated = sanitizeLeaderPopupDefaultPosition(json) || migrated
        migrated = sanitizeIdentityLogoImage(json) || migrated
        migrated = sanitizeLeaderPopupPhotoUrl(json) || migrated
        migrated = sanitizeRelatedState(json) || migrated
        migrated = sanitizeSecurityState(json) || migrated
        ApbDesaCalculator.calculate(json)
        if (migrated) saveStateAtomic(json)
        return json.toString()
    }

    @Synchronized
    fun getPublicCalculatedState(): String {
        val json = JSONObject(getCalculatedState())
        stripSensitiveSystemFields(json)
        return json.toString()
    }

    @Synchronized
    fun getAdminPanelState(): String {
        val json = JSONObject(getCalculatedState())
        val system = json.optJSONObject("system") ?: JSONObject().also { json.put("system", it) }
        system.remove("adminPinHash")
        system.remove("adminPinSalt")
        system.put("adminPin", MASKED_PIN)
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
            val ok = PinSecurity.verifyPin(pin, salt, hash)
            if (ok && PinSecurity.isLegacyHash(hash)) {
                PinSecurity.setPinHash(system, pin, pinRandom)
                saveStateAtomic(json)
            }
            return ok
        }

        val legacy = system.optString("adminPin", DEFAULT_PIN).ifBlank { DEFAULT_PIN }
        val ok = pin == legacy
        if (ok) {
            PinSecurity.setPinHash(system, pin, pinRandom)
            system.remove("adminPin")
            saveStateAtomic(json)
        }
        return ok
    }

    @Synchronized
    fun saveFullState(rawJson: String): String {
        ensureStateExists()
        val previous = readStateObject().optJSONObject("system") ?: JSONObject()
        val json = JSONObject(rawJson)
        val system = json.optJSONObject("system") ?: JSONObject().also { json.put("system", it) }
        normalizeSystemAuth(system, previous)
        sanitizeBmkgRuntimeState(json)
        sanitizeObsoleteStateFields(json)
        sanitizeProfileStatsState(json)
        sanitizeLeaderPopupDefaultPosition(json)
        sanitizeIdentityLogoImage(json)
        sanitizeLeaderPopupPhotoUrl(json)
        sanitizeRelatedState(json)
        ApbDesaCalculator.calculate(json)
        saveStateAtomic(json)
        cleanupUnusedUserAssets(json)
        return getAdminPanelState()
    }

    @Synchronized
    fun resetToDefault(): String {
        val currentState = try { readStateObject() } catch (_: Exception) { null }
        val preservedServices = currentState?.optJSONArray("services")
        
        val json = loadResetStateObject()
        if (preservedServices != null && preservedServices.length() > 0) {
            json.put("services", preservedServices)
        }
        
        saveStateAtomic(json)
        replacePreviousStateWithCleanDefault(json)
        wipeUserAssetsAfterReset()
        return getAdminPanelState()
    }


    @Synchronized
    fun healthSnapshot(): JSONObject {
        if (!userAssetsDir.exists()) userAssetsDir.mkdirs()
        if (!backupDir.exists()) backupDir.mkdirs()
        val assetFiles = userAssetsDir.listFiles()?.filter { it.isFile } ?: emptyList()
        val backupFiles = backupDir.listFiles()?.filter { it.isFile } ?: emptyList()
        val webpAssets = assetFiles.count { it.name.endsWith(".webp", ignoreCase = true) }
        val assetRefSnapshot = userAssetReferenceSnapshot(readStateObject(), assetFiles)
        var assetBytes = 0L
        var backupBytes = 0L
        assetFiles.forEach { assetBytes += it.length() }
        backupFiles.forEach { backupBytes += it.length() }
        return JSONObject()
            .put("generatedAt", System.currentTimeMillis())
            .put("storage", JSONObject()
                .put("filesBytes", dirSize(context.filesDir))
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
                .put("maxUploadBytes", 8 * 1024 * 1024)
                .put("targetMaxBytes", 700 * 1024))
    }

    @Synchronized
    fun clearSafeCache(): JSONObject {
        ensureStateExists()
        if (!userAssetsDir.exists()) userAssetsDir.mkdirs()
        val state = readStateObject()
        val before = userAssetReferenceSnapshot(state, userAssetsDir.listFiles()?.filter { it.isFile } ?: emptyList())
        val cleanup = cleanupUnusedUserAssets(state, collectStats = true)
        val tempDeleted = cleanupTemporaryRestoreFolders()
        val afterFiles = userAssetsDir.listFiles()?.filter { it.isFile } ?: emptyList()
        val after = userAssetReferenceSnapshot(state, afterFiles)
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

    private fun dirSize(file: File): Long {
        if (!file.exists()) return 0L
        if (file.isFile) return file.length()
        var total = 0L
        file.listFiles()?.forEach { total += dirSize(it) }
        return total
    }

    @Synchronized
    fun createBackup(): File {
        ensureStateExists()
        if (!backupDir.exists()) backupDir.mkdirs()
        if (!userAssetsDir.exists()) userAssetsDir.mkdirs()
        val stamp = SimpleDateFormat("yyyyMMdd-HHmmss", Locale.US).format(Date())
        val file = File(backupDir, "desa-backup-$stamp.zip")
        ZipOutputStream(file.outputStream()).use { zip ->
            zip.putNextEntry(ZipEntry("state.json"))
            zip.write(JSONObject(getCalculatedState()).toString(2).toByteArray(Charsets.UTF_8))
            zip.closeEntry()
            userAssetsDir.listFiles()?.filter { it.isFile }?.sortedBy { it.name }?.forEach { asset ->
                zip.putNextEntry(ZipEntry("user-assets/${asset.name}"))
                zip.write(asset.readBytes())
                zip.closeEntry()
            }
        }
        return file
    }

    @Synchronized
    fun backupFile(name: String): File? {
        if (name.isBlank() || name.contains("..") || name.contains('/') || name.contains('\\')) return null
        return File(backupDir, name).takeIf { it.canonicalPath.startsWith(backupDir.canonicalPath) }
    }

    @Synchronized
    fun userAssetFile(name: String): File? {
        if (name.isBlank() || name.contains("..") || name.contains('/') || name.contains('\\')) return null
        return File(userAssetsDir, name).takeIf { it.canonicalPath.startsWith(userAssetsDir.canonicalPath) }
    }

    private fun uniqueUserAssetName(prefix: String, extension: String): String {
        val cleanPrefix = prefix.replace(Regex("[^A-Za-z0-9_-]"), "").ifBlank { "asset" }
        val cleanExtension = extension.lowercase(Locale.US).replace(Regex("[^a-z0-9]"), "").ifBlank { "bin" }
        val suffix = UUID.randomUUID().toString().replace("-", "").take(10)
        return "$cleanPrefix-${System.currentTimeMillis()}-$suffix.$cleanExtension"
    }

    private fun writeUserAssetAtomic(fileName: String, bytes: ByteArray): File {
        if (!userAssetsDir.exists()) userAssetsDir.mkdirs()
        val target = File(userAssetsDir, fileName)
        val temp = File(userAssetsDir, "$fileName.tmp")
        if (temp.exists() && !temp.delete()) throw IllegalStateException("Gagal membersihkan file upload sementara")
        FileOutputStream(temp, false).use { stream ->
            stream.write(bytes)
            stream.fd.sync()
        }
        if (target.exists() && !target.delete()) {
            temp.delete()
            throw IllegalStateException("Gagal mengganti file upload lama")
        }
        if (!temp.renameTo(target)) {
            temp.delete()
            throw IllegalStateException("Gagal menyimpan file upload")
        }
        if (!target.isFile || !target.canRead() || target.length() != bytes.size.toLong()) {
            target.delete()
            throw IllegalStateException("File upload tersimpan tetapi tidak bisa dibaca ulang")
        }
        return target
    }

    @Synchronized
    fun saveLogoImage(rawJson: String): JSONObject {
        if (!userAssetsDir.exists()) userAssetsDir.mkdirs()
        val uploaded = ImageUploadDecoder.decode(
            rawJson = rawJson,
            fallbackName = "logo",
            maxBytes = MAX_LOGO_BYTES,
            allowSvg = false,
            emptyMessage = "Data logo kosong",
            invalidMessage = "Data logo tidak valid",
            tooLargeMessage = "Ukuran logo maksimal 1.5 MB",
            formatMessage = "Format logo tidak didukung. Gunakan PNG, JPG, atau WEBP.",
            targetMaxWidth = LOGO_TARGET_MAX_WIDTH,
            targetMaxHeight = LOGO_TARGET_MAX_HEIGHT,
            outputQuality = 90
        )

        val target = writeUserAssetAtomic(uniqueUserAssetName("logo", uploaded.extension), uploaded.bytes)
        val url = "/user-assets/${target.name}?v=${System.currentTimeMillis()}"
        persistUploadedLogoUrl(url)
        return JSONObject()
            .put("ok", true)
            .put("url", url)
            .put("fileName", target.name)
            .put("bytes", uploaded.bytes.size)
            .put("state", JSONObject(getAdminPanelState()))
    }

    @Synchronized
    fun saveNewsImage(rawJson: String): JSONObject {
        if (!userAssetsDir.exists()) userAssetsDir.mkdirs()
        val uploaded = ImageUploadDecoder.decode(
            rawJson = rawJson,
            fallbackName = "berita",
            maxBytes = MAX_NEWS_IMAGE_BYTES,
            allowSvg = false,
            emptyMessage = "Data foto berita kosong",
            invalidMessage = "Data foto berita tidak valid",
            tooLargeMessage = "Ukuran foto berita maksimal 3 MB",
            formatMessage = "Format foto berita tidak didukung. Gunakan PNG, JPG, atau WEBP.",
            targetMaxWidth = NEWS_IMAGE_TARGET_MAX_WIDTH,
            targetMaxHeight = NEWS_IMAGE_TARGET_MAX_HEIGHT,
            forceOutputExtension = "jpg",
            outputQuality = 84
        )

        val target = writeUserAssetAtomic(uniqueUserAssetName("news", uploaded.extension), uploaded.bytes)
        val url = "/user-assets/${target.name}?v=${System.currentTimeMillis()}"
        return JSONObject()
            .put("ok", true)
            .put("url", url)
            .put("fileName", target.name)
            .put("bytes", uploaded.bytes.size)
    }

    @Synchronized
    fun saveLeaderPhoto(rawJson: String): JSONObject {
        if (!userAssetsDir.exists()) userAssetsDir.mkdirs()
        val uploaded = ImageUploadDecoder.decode(
            rawJson = rawJson,
            fallbackName = "kepala-desa",
            maxBytes = MAX_PERSON_PHOTO_SOURCE_BYTES,
            allowSvg = false,
            emptyMessage = "Data foto kepala desa kosong",
            invalidMessage = "Data foto kepala desa tidak valid",
            tooLargeMessage = "Ukuran foto kepala desa maksimal 8 MB dan hasil kompres maksimal 700 KB",
            formatMessage = "Format foto kepala desa tidak didukung. Gunakan PNG, JPG, atau WEBP.",
            targetMaxWidth = PERSON_PHOTO_TARGET_MAX_WIDTH,
            targetMaxHeight = PERSON_PHOTO_TARGET_MAX_HEIGHT,
            forceOutputExtension = "webp",
            outputQuality = PERSON_PHOTO_WEBP_QUALITY,
            maxOutputBytes = MAX_PERSON_PHOTO_OUTPUT_BYTES
        )

        val target = writeUserAssetAtomic(uniqueUserAssetName("leader", uploaded.extension), uploaded.bytes)
        val url = "/user-assets/${target.name}?v=${System.currentTimeMillis()}"
        persistUploadedLeaderPhotoUrl(url)
        return JSONObject()
            .put("ok", true)
            .put("url", url)
            .put("fileName", target.name)
            .put("bytes", uploaded.bytes.size)
            .put("state", JSONObject(getAdminPanelState()))
    }


    @Synchronized
    fun saveOfficialPhoto(rawJson: String): JSONObject {
        if (!userAssetsDir.exists()) userAssetsDir.mkdirs()
        val uploaded = ImageUploadDecoder.decode(
            rawJson = rawJson,
            fallbackName = "aparatur",
            maxBytes = MAX_PERSON_PHOTO_SOURCE_BYTES,
            allowSvg = false,
            emptyMessage = "Data foto aparatur/pegawai kosong",
            invalidMessage = "Data foto aparatur/pegawai tidak valid",
            tooLargeMessage = "Ukuran foto aparatur/pegawai maksimal 8 MB dan hasil kompres maksimal 700 KB",
            formatMessage = "Format foto aparatur/pegawai tidak didukung. Gunakan PNG, JPG, atau WEBP.",
            targetMaxWidth = PERSON_PHOTO_TARGET_MAX_WIDTH,
            targetMaxHeight = PERSON_PHOTO_TARGET_MAX_HEIGHT,
            forceOutputExtension = "webp",
            outputQuality = PERSON_PHOTO_WEBP_QUALITY,
            maxOutputBytes = MAX_PERSON_PHOTO_OUTPUT_BYTES
        )

        val target = writeUserAssetAtomic(uniqueUserAssetName("official", uploaded.extension), uploaded.bytes)
        val url = "/user-assets/${target.name}?v=${System.currentTimeMillis()}"
        return JSONObject()
            .put("ok", true)
            .put("url", url)
            .put("fileName", target.name)
            .put("bytes", uploaded.bytes.size)
    }

    @Synchronized
    fun saveVideoAsset(rawJson: String): JSONObject {
        if (!userAssetsDir.exists()) userAssetsDir.mkdirs()
        val payload = JSONObject(rawJson)
        val dataUrl = payload.optString("dataUrl", "").trim()
        val base64 = payload.optString("base64", "").trim()
        val fileName = payload.optString("fileName", "video.mp4").trim().ifBlank { "video.mp4" }

        val encoded = when {
            dataUrl.contains(",") -> dataUrl.substringAfter(',')
            base64.isNotBlank() -> base64
            else -> throw IllegalArgumentException("Data file video kosong")
        }

        val maxVideoBytes = 100 * 1024 * 1024
        val bytes = try {
            Base64.decode(encoded, Base64.DEFAULT)
        } catch (_: Exception) {
            ByteArray(0)
        }

        if (bytes.size == 0) throw IllegalArgumentException("Data file video tidak valid atau kosong")
        if (bytes.size > maxVideoBytes) {
            throw IllegalArgumentException("Ukuran file video terlalu besar. Maksimal 100 MB.")
        }

        val ext = if (fileName.endsWith(".webm", ignoreCase = true)) "webm" else "mp4"
        val target = writeUserAssetAtomic(uniqueUserAssetName("video", ext), bytes)
        val url = "/user-assets/${target.name}?v=${System.currentTimeMillis()}"

        val json = readStateObject()
        val videoPromo = json.optJSONObject("videoPromo") ?: JSONObject().also { json.put("videoPromo", it) }
        videoPromo.put("videoUrl", url)
        videoPromo.put("enabled", true)
        saveStateAtomic(json)

        val result = JSONObject()
        result.put("ok", true)
        result.put("url", url)
        result.put("fileName", target.name)
        result.put("bytes", bytes.size)
        result.put("state", JSONObject(getAdminPanelState()))
        return result
    }

    @Synchronized
    fun saveVideoFileStream(tempFile: File, fileName: String): JSONObject {
        if (!userAssetsDir.exists()) userAssetsDir.mkdirs()
        if (!tempFile.exists() || tempFile.length() == 0L) {
            tempFile.delete()
            throw IllegalArgumentException("Data file video kosong atau terputus")
        }

        val maxVideoBytes = 500L * 1024L * 1024L
        if (tempFile.length() > maxVideoBytes) {
            tempFile.delete()
            throw IllegalArgumentException("Ukuran file video terlalu besar. Maksimal 500 MB.")
        }

        val ext = if (fileName.endsWith(".webm", ignoreCase = true)) "webm" else "mp4"
        val target = File(userAssetsDir, uniqueUserAssetName("video", ext))
        if (target.exists()) target.delete()

        if (!tempFile.renameTo(target)) {
            tempFile.copyTo(target, overwrite = true)
            tempFile.delete()
        }

        val url = "/user-assets/${target.name}?v=${System.currentTimeMillis()}"

        val json = readStateObject()
        val videoPromo = json.optJSONObject("videoPromo") ?: JSONObject().also { json.put("videoPromo", it) }
        videoPromo.put("videoUrl", url)
        videoPromo.put("enabled", true)
        saveStateAtomic(json)
        cleanupUnusedUserAssets(json)

        val result = JSONObject()
        result.put("ok", true)
        result.put("url", url)
        result.put("fileName", target.name)
        result.put("bytes", target.length())
        result.put("state", JSONObject(getAdminPanelState()))
        return result
    }

    @Synchronized
    fun updateVideoPromoUrl(youtubeUrl: String): JSONObject {
        val json = readStateObject()
        val videoPromo = json.optJSONObject("videoPromo") ?: JSONObject().also { json.put("videoPromo", it) }
        videoPromo.put("videoUrl", youtubeUrl)
        videoPromo.put("enabled", true)
        saveStateAtomic(json)
        val result = JSONObject()
        result.put("ok", true)
        result.put("url", youtubeUrl)
        result.put("state", JSONObject(getAdminPanelState()))
        return result
    }

    private fun persistUploadedLogoUrl(url: String) {
        val json = readStateObject()
        val identity = json.optJSONObject("identity") ?: JSONObject().also { json.put("identity", it) }
        identity.put("logoImage", normalizeIdentityLogoImageValue(url))
        saveStateAtomic(json)
        cleanupUnusedUserAssets(json)
    }

    private fun persistUploadedLeaderPhotoUrl(url: String) {
        val json = readStateObject()
        val safeUrl = normalizeLeaderPhotoUrlValue(url)
        val popup = json.optJSONObject("leaderPopup") ?: JSONObject().also { json.put("leaderPopup", it) }
        val identity = json.optJSONObject("identity") ?: JSONObject().also { json.put("identity", it) }
        popup.put("photoUrl", safeUrl)
        identity.put("leaderPhotoUrl", safeUrl)
        saveStateAtomic(json)
        cleanupUnusedUserAssets(json)
    }

    @Synchronized
    fun restoreFromJson(rawJson: String): String {
        val trimmed = rawJson.trim()
        if (trimmed.startsWith("{")) {
            val wrapper = JSONObject(trimmed)
            val dataUrl = wrapper.optString("dataUrl", "")
            if (dataUrl.isNotBlank()) {
                return restoreFromBackupBytes(ImageUploadDecoder.decodeDataUrlBytes(dataUrl), wrapper.optString("fileName", "backup.zip"), wrapper.optString("mime", ""))
            }
            val state = when {
                wrapper.has("state") && wrapper.optJSONObject("state") != null -> wrapper.getJSONObject("state")
                else -> wrapper
            }
            return restoreStateObject(state)
        }
        return restoreStateObject(JSONObject(trimmed))
    }

    private fun restoreFromBackupBytes(bytes: ByteArray, fileName: String, mime: String): String {
        val isZip = fileName.endsWith(".zip", ignoreCase = true) || mime.contains("zip", ignoreCase = true)
        if (!isZip) {
            if (bytes.size > RESTORE_STATE_JSON_MAX_BYTES) {
                throw IllegalArgumentException("Ukuran state JSON melebihi batas ${formatBytes(RESTORE_STATE_JSON_MAX_BYTES)}")
            }
            return restoreStateObject(JSONObject(String(bytes, Charsets.UTF_8)))
        }

        var restoredState: JSONObject? = null
        val restoredAssets = mutableListOf<RestoreAsset>()
        val restoredAssetNames = mutableSetOf<String>()
        val totalBytes = LongArray(1)
        var entryCount = 0

        ZipInputStream(ByteArrayInputStream(bytes)).use { zip ->
            while (true) {
                val entry = zip.nextEntry ?: break
                try {
                    entryCount += 1
                    if (entryCount > RESTORE_ZIP_MAX_ENTRIES) {
                        throw IllegalArgumentException("Jumlah entry backup melebihi batas $RESTORE_ZIP_MAX_ENTRIES")
                    }

                    val name = validateRestoreZipEntryName(entry.name, entry.isDirectory)
                    if (entry.isDirectory) continue

                    when {
                        name == "state.json" -> {
                            if (restoredState != null) throw IllegalArgumentException("Backup ZIP berisi state.json ganda")
                            val entryLimit = minOf(RESTORE_ENTRY_MAX_BYTES, RESTORE_STATE_JSON_MAX_BYTES)
                            ensureZipDeclaredSizeAllowed(entry, entryLimit, name)
                            val content = readZipEntryBytesBounded(zip, name, entryLimit, totalBytes)
                            restoredState = JSONObject(String(content, Charsets.UTF_8))
                        }
                        name.startsWith("user-assets/") -> {
                            val fileNameOnly = validateRestoreAssetName(name.removePrefix("user-assets/"))
                            if (!restoredAssetNames.add(fileNameOnly)) throw IllegalArgumentException("Backup ZIP berisi aset ganda: $fileNameOnly")
                            val entryLimit = minOf(RESTORE_ENTRY_MAX_BYTES, RESTORE_USER_ASSET_MAX_BYTES)
                            ensureZipDeclaredSizeAllowed(entry, entryLimit, name)
                            val content = readZipEntryBytesBounded(zip, name, entryLimit, totalBytes)
                            validateRestoreAssetMagic(fileNameOnly, content)
                            restoredAssets += RestoreAsset(fileNameOnly, content)
                        }
                        else -> throw IllegalArgumentException("Backup ZIP berisi lokasi tidak didukung: $name")
                    }
                } finally {
                    zip.closeEntry()
                }
            }
        }

        val state = restoredState ?: throw IllegalArgumentException("Backup ZIP tidak berisi state.json")
        return restoreZipStateAndAssets(state, restoredAssets)
    }

    private fun restoreZipStateAndAssets(state: JSONObject, assets: List<RestoreAsset>): String {
        val preparedState = prepareRestoredStateObject(state)
        val oldState = readStateObject()
        val suffix = "${System.currentTimeMillis()}-${UUID.randomUUID().toString().replace("-", "").take(8)}"
        val tempAssetsDir = File(context.filesDir, "user-assets-restore-$suffix")
        val backupAssetsDir = File(context.filesDir, "user-assets-before-restore-$suffix")

        try {
            if (!tempAssetsDir.mkdirs()) throw IllegalStateException("Gagal menyiapkan folder restore sementara")
            assets.forEach { asset ->
                val target = File(tempAssetsDir, asset.fileName)
                if (!target.canonicalPath.startsWith(tempAssetsDir.canonicalPath + File.separator)) {
                    throw IllegalArgumentException("Nama aset restore tidak valid")
                }
                target.writeBytes(asset.bytes)
            }

            if (userAssetsDir.exists() && !userAssetsDir.renameTo(backupAssetsDir)) {
                throw IllegalStateException("Gagal menyiapkan penggantian aset lama")
            }
            if (!tempAssetsDir.renameTo(userAssetsDir)) {
                if (backupAssetsDir.exists()) backupAssetsDir.renameTo(userAssetsDir)
                throw IllegalStateException("Gagal mengaktifkan aset restore")
            }

            try {
                saveStateAtomic(preparedState)
                cleanupUnusedUserAssets(preparedState)
                backupAssetsDir.deleteRecursively()
                return getAdminPanelState()
            } catch (e: Exception) {
                saveStateAtomic(oldState)
                userAssetsDir.deleteRecursively()
                if (backupAssetsDir.exists()) backupAssetsDir.renameTo(userAssetsDir)
                throw e
            }
        } catch (e: Exception) {
            tempAssetsDir.deleteRecursively()
            if (!userAssetsDir.exists() && backupAssetsDir.exists()) backupAssetsDir.renameTo(userAssetsDir)
            throw IllegalArgumentException("Restore backup gagal: ${safeRestoreError(e)}", e)
        }
    }

    private fun restoreStateObject(state: JSONObject): String {
        val preparedState = prepareRestoredStateObject(state)
        saveStateAtomic(preparedState)
        cleanupUnusedUserAssets(preparedState)
        return getAdminPanelState()
    }

    private fun prepareRestoredStateObject(state: JSONObject): JSONObject {
        ensureStateExists()
        val previous = readStateObject().optJSONObject("system") ?: JSONObject()
        if (!state.has("system")) state.put("system", JSONObject())
        normalizeSystemAuth(state.getJSONObject("system"), previous)
        sanitizeBmkgRuntimeState(state)
        sanitizeIdentityLogoImage(state)
        sanitizeLeaderPopupPhotoUrl(state)
        ApbDesaCalculator.calculate(state)
        return state
    }

    private fun normalizeEarthquakeMode(value: String): String = BmkgEarthquakeHelpers.normalizeEarthquakeMode(value)

    private fun earthquakeUrlForMode(mode: String): String = BmkgEarthquakeHelpers.earthquakeUrlForMode(mode)

    private fun earthquakeKeyFromUrl(url: String): String = BmkgEarthquakeHelpers.earthquakeKeyFromUrl(url)

    private fun earthquakeSourceLabel(sourceKey: String): String = BmkgEarthquakeHelpers.earthquakeSourceLabel(sourceKey)

    private fun validateRestoreZipEntryName(rawName: String, isDirectory: Boolean): String =
        BackupArchiveValidator.validateZipEntryName(rawName, isDirectory)

    private fun validateRestoreAssetName(fileName: String): String =
        BackupArchiveValidator.validateAssetName(fileName)

    private fun ensureZipDeclaredSizeAllowed(entry: ZipEntry, limit: Long, name: String) =
        BackupArchiveValidator.ensureDeclaredSizeAllowed(entry, limit, name)

    private fun readZipEntryBytesBounded(zip: ZipInputStream, name: String, entryLimit: Long, totalBytes: LongArray): ByteArray =
        BackupArchiveValidator.readEntryBytesBounded(zip, name, entryLimit, totalBytes)

    private fun validateRestoreAssetMagic(fileName: String, bytes: ByteArray) =
        BackupArchiveValidator.validateAssetMagic(fileName, bytes)

    private fun safeRestoreError(e: Exception): String =
        BackupArchiveValidator.safeRestoreError(e)

    private fun formatBytes(bytes: Long): String =
        BackupArchiveValidator.formatBytes(bytes)

    @Synchronized
    fun updateWeatherCache(rawJson: String): String {
        val state = JSONObject(getCalculatedState())
        val weather = state.optJSONObject("weather") ?: JSONObject().also { state.put("weather", it) }
        val payload = if (rawJson.isBlank()) JSONObject() else JSONObject(rawJson)

        if (payload.has("temperature")) weather.put("temperature", normalizeTemperature(payload.opt("temperature")))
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
        if (payload.has("news")) state.put("news", normalizeNewsArray(payload.getJSONArray("news")))
        val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
        sync.put("newsLastSync", System.currentTimeMillis())
        sync.put("newsStatus", "Menggunakan Cache")
        persist(state)
        return state.toString()
    }

    fun autoSyncBmkgIfDue(online: Boolean) {
        val shouldSync = synchronized(this) {
            val state = JSONObject(getCalculatedState())
            val bmkg = state.optJSONObject("bmkg") ?: return@synchronized false
            if (!bmkg.optBoolean("enabled", true)) return@synchronized false

            val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
            val intervalMs = 30_000L
            val retryMs = if (online) BMKG_FAILED_RETRY_MS else BMKG_OFFLINE_RETRY_MS
            val now = System.currentTimeMillis()
            if (now - sync.optLong("bmkgLastAutoSync", 0L) < intervalMs) return@synchronized false
            if (now - sync.optLong("bmkgLastAttempt", 0L) < retryMs) return@synchronized false

            sync.put("bmkgLastAttempt", now)
            if (!online) {
                sync.put("bmkgStatus", "Offline. Data BMKG terakhir dari cache tetap dipakai.")
                persist(state)
                return@synchronized false
            }

            sync.put("bmkgStatus", "Sinkron BMKG berjalan")
            persist(state)
            true
        }

        if (shouldSync) syncBmkgAll("{}", online)
    }

    fun syncBmkgAll(rawJson: String, online: Boolean): SyncResult {
        val messages = mutableListOf<String>()
        var ok = false

        val weather = syncBmkgWeather(rawJson, online)
        messages += weather.message
        ok = ok || weather.ok

        val alert = syncBmkgWeatherAlert(rawJson, online)
        messages += alert.message
        ok = ok || alert.ok

        val quake = syncBmkgEarthquake(rawJson, online)
        messages += quake.message
        ok = ok || quake.ok

        return synchronized(this) {
            val state = JSONObject(getCalculatedState())
            val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
            val now = System.currentTimeMillis()
            sync.put("bmkgLastAttempt", now)
            if (ok) sync.put("bmkgLastAutoSync", now)
            sync.put("bmkgStatus", if (ok) "BMKG / Cache diperbarui" else "BMKG gagal. Cache lama tetap dipakai.")
            persist(state)
            SyncResult(state.toString(), messages.joinToString(" "), ok)
        }
    }

    fun syncBmkgWeather(rawJson: String, online: Boolean): SyncResult {
        val payload = parseJsonOrEmpty(rawJson)
        val adm4 = synchronized(this) {
            val state = JSONObject(getCalculatedState())
            val bmkg = state.optJSONObject("bmkg") ?: JSONObject().also { state.put("bmkg", it) }
            val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
            if (!bmkg.optBoolean("enabled", true) || !bmkg.optBoolean("weatherEnabled", true)) {
                markWeatherStatus(state, "cache", "Cuaca BMKG nonaktif. Cache lama tetap dipakai.")
                persist(state)
                return SyncResult(state.toString(), "Cuaca BMKG nonaktif.", false)
            }

            val normalizedAdm4 = normalizeAdm4Code(payload.optString("adm4", bmkg.optString("adm4", "0")))
            if (normalizedAdm4 == "0") {
                bmkg.put("adm4", "0")
                markWeatherStatus(state, "cache", "Kode ADM4 BMKG belum disetel. Isi kode desa/kelurahan di dashboard.")
                sync.put("bmkgLastError", "Kode ADM4 BMKG belum disetel")
                persist(state)
                return SyncResult(state.toString(), "Kode ADM4 BMKG belum disetel. Isi kode wilayah desa/kelurahan, contoh 32.05.08.2011.", false)
            }

            if (!online) {
                markWeatherStatus(state, "cache", "Offline. Cuaca BMKG terakhir tetap dipakai.")
                persist(state)
                return SyncResult(state.toString(), "Offline. Cuaca BMKG terakhir tetap dipakai.", false)
            }

            normalizedAdm4
        }

        val endpoint = BMKG_WEATHER_URL_TEMPLATE.replace("{adm4}", adm4)
        return try {
            requireBmkgUrl(endpoint)
            val remote = JSONObject(httpGet(endpoint))
            val weatherData = normalizeBmkgWeather(remote)

            synchronized(this) {
                val state = JSONObject(getCalculatedState())
                val bmkg = state.optJSONObject("bmkg") ?: JSONObject().also { state.put("bmkg", it) }
                val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
                val weather = state.optJSONObject("weather") ?: JSONObject().also { state.put("weather", it) }
                weather.put("temperature", weatherData.optString("temperature", weather.optString("temperature", "--°C")))
                weather.put("condition", weatherData.optString("condition", weather.optString("condition", "Menggunakan Cache")))
                weather.put("humidity", weatherData.optString("humidity", ""))
                weather.put("wind", weatherData.optString("wind", ""))
                weatherData.optJSONObject("location")?.let { weather.put("location", it) }
                weather.put("iconText", weatherData.optString("iconText", mapWeatherIcon(weatherData.optString("condition"))))
                weather.put("bmkgLocalDatetime", weatherData.optString("localDatetime", ""))
                weather.put("source", "BMKG")
                weather.put("sourceLabel", "Sumber: BMKG")
                weather.put("lastSync", System.currentTimeMillis())
                weather.put("status", "BMKG / Cache diperbarui")
                bmkg.put("adm4", adm4)
                val now = System.currentTimeMillis()
                sync.put("bmkgLastAttempt", now)
                sync.put("bmkgLastAutoSync", now)
                sync.put("bmkgStatus", "Cuaca BMKG diperbarui")
                sync.put("bmkgLastError", "")
                persist(state)
                SyncResult(state.toString(), "Cuaca BMKG resmi berhasil disimpan ke cache.", true)
            }
        } catch (e: Exception) {
            synchronized(this) {
                val state = JSONObject(getCalculatedState())
                val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
                markWeatherStatus(state, "cache", "Gagal sinkron BMKG. Cuaca cache tetap dipakai.")
                sync.put("bmkgLastError", e.message ?: "Gagal sinkron cuaca BMKG")
                persist(state)
                SyncResult(state.toString(), "Gagal sinkron cuaca BMKG. Cache lama tetap dipakai.", false)
            }
        }
    }

    fun syncBmkgWeatherAlert(rawJson: String, online: Boolean): SyncResult {
        val request = synchronized(this) {
            val state = JSONObject(getCalculatedState())
            val bmkg = state.optJSONObject("bmkg") ?: JSONObject().also { state.put("bmkg", it) }
            val alert = state.optJSONObject("weatherAlert") ?: JSONObject().also { state.put("weatherAlert", it) }
            if (!bmkg.optBoolean("enabled", true) || !bmkg.optBoolean("warningEnabled", true)) {
                alert.put("enabled", false)
                alert.put("active", false)
                alert.put("popupUntil", 0L)
                alert.put("popupSignature", "")
                alert.put("dismissedSignature", "")
                alert.put("status", "Peringatan dini BMKG nonaktif")
                persist(state)
                return SyncResult(state.toString(), "Peringatan dini BMKG nonaktif.", false)
            }
            if (!online) {
                alert.put("status", "Offline. Peringatan dini terakhir dari cache tetap dipakai.")
                persist(state)
                return SyncResult(state.toString(), "Offline. Peringatan dini terakhir tetap dipakai.", false)
            }

            val endpoint = bmkg.optString("warningUrl", BMKG_NOWCAST_RSS_URL).ifBlank { BMKG_NOWCAST_RSS_URL }
            BmkgWeatherAlertRequest(
                endpoint = endpoint,
                keyword = bmkg.optString("warningKeyword", ""),
                mode = normalizeWarningMode(bmkg.optString("warningMode", "local")),
                stateSnapshot = JSONObject(state.toString())
            )
        }

        return try {
            requireBmkgUrl(request.endpoint)
            val xml = httpGetText(request.endpoint, "application/xml,text/xml,*/*")
            val item = findMatchingNowcastItem(xml, request.keyword, request.mode, request.stateSnapshot)

            synchronized(this) {
                val state = JSONObject(getCalculatedState())
                val alert = state.optJSONObject("weatherAlert") ?: JSONObject().also { state.put("weatherAlert", it) }
                val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
                alert.put("enabled", true)
                alert.put("testMode", false)
                alert.put("testUntil", 0L)
                alert.put("source", "BMKG")
                alert.put("lastSync", System.currentTimeMillis())
                val result = if (item == null) {
                    alert.put("active", false)
                    alert.put("title", "")
                    alert.put("text", "")
                    alert.put("area", "")
                    alert.put("validUntil", "")
                    alert.put("popupUntil", 0L)
                    alert.put("popupSignature", "")
                    alert.put("dismissedSignature", "")
                    alert.put("filterMode", request.mode)
                    alert.put("status", noWeatherAlertStatus(request.mode, state))
                    sync.put("bmkgStatus", "Peringatan dini BMKG dicek")
                    SyncResult(state.toString(), noWeatherAlertMessage(request.mode, state), true)
                } else {
                    val now = System.currentTimeMillis()
                    val title = item.optString("title", "Peringatan Dini Cuaca")
                    val description = item.optString("description", "")
                    val pubDate = item.optString("pubDate", "")
                    val signature = weatherAlertSignature(title, description, pubDate)
                    val previousSignature = alert.optString("popupSignature", "")
                    val dismissedSignature = alert.optString("dismissedSignature", "")
                    alert.put("active", true)
                    alert.put("filterMode", request.mode)
                    alert.put("title", title)
                    alert.put("text", description)
                    alert.put("area", description)
                    alert.put("validUntil", pubDate)
                    alert.put("popupSignature", signature)
                    if (signature != previousSignature) {
                        alert.put("dismissedSignature", "")
                        alert.put("popupUntil", now + WEATHER_ALERT_POPUP_DURATION_MS)
                    } else if (dismissedSignature == signature) {
                        alert.put("popupUntil", 0L)
                    } else if (alert.optLong("popupUntil", 0L) < now) {
                        alert.put("popupUntil", 0L)
                    }
                    alert.put("status", activeWeatherAlertStatus(request.mode, state))
                    sync.put("bmkgStatus", "Peringatan dini BMKG aktif")
                    SyncResult(state.toString(), activeWeatherAlertMessage(request.mode, state), true)
                }
                persist(state)
                result.copy(state = state.toString())
            }
        } catch (e: Exception) {
            synchronized(this) {
                val state = JSONObject(getCalculatedState())
                val alert = state.optJSONObject("weatherAlert") ?: JSONObject().also { state.put("weatherAlert", it) }
                val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
                alert.put("status", "Gagal sinkron peringatan dini. Cache lama tetap dipakai.")
                sync.put("bmkgLastError", e.message ?: "Gagal sinkron peringatan dini BMKG")
                persist(state)
                SyncResult(state.toString(), "Gagal sinkron peringatan dini BMKG. Cache lama tetap dipakai.", false)
            }
        }
    }

    fun syncBmkgEarthquake(rawJson: String, online: Boolean): SyncResult {
        val bmkgSnapshot = synchronized(this) {
            val state = JSONObject(getCalculatedState())
            val bmkg = state.optJSONObject("bmkg") ?: JSONObject().also { state.put("bmkg", it) }
            val quake = state.optJSONObject("earthquake") ?: JSONObject().also { state.put("earthquake", it) }
            if (!bmkg.optBoolean("enabled", true)) {
                quake.put("status", "BMKG nonaktif")
                persist(state)
                return SyncResult(state.toString(), "BMKG nonaktif.", false)
            }
            if (!online) {
                quake.put("status", "Offline. Info gempa terakhir dari cache tetap dipakai.")
                persist(state)
                return SyncResult(state.toString(), "Offline. Info gempa terakhir tetap dipakai.", false)
            }
            JSONObject(bmkg.toString())
        }

        return try {
            val selected = fetchBestBmkgEarthquake(bmkgSnapshot)
            if (selected.length() == 0) throw IllegalStateException("Data gempa BMKG kosong")
            synchronized(this) {
                val state = JSONObject(getCalculatedState())
                val quake = state.optJSONObject("earthquake") ?: JSONObject().also { state.put("earthquake", it) }
                val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
                val previousFingerprint = quake.optString("fingerprint", "")
                updateEarthquakeCache(state, selected)
                val dataSource = selected.optString("_dataSource", "BMKG")
                quake.put("status", "Data gempa $dataSource diperbarui")
                quake.put("lastSync", System.currentTimeMillis())
                maybeActivateEarthquakePopup(state, previousFingerprint)
                sync.put("bmkgStatus", "Info gempa BMKG diperbarui")
                sync.put("bmkgLastError", "")
                persist(state)
                SyncResult(state.toString(), "Info gempa BMKG berhasil diambil dari $dataSource.", true)
            }
        } catch (e: Exception) {
            synchronized(this) {
                val state = JSONObject(getCalculatedState())
                val quake = state.optJSONObject("earthquake") ?: JSONObject().also { state.put("earthquake", it) }
                val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
                quake.put("status", "Gagal sinkron gempa. Cache lama tetap dipakai.")
                sync.put("bmkgLastError", e.message ?: "Gagal sinkron gempa BMKG")
                persist(state)
                SyncResult(state.toString(), "Gagal sinkron gempa BMKG. Cache lama tetap dipakai.", false)
            }
        }
    }

    fun syncBmkgEarthquakeNow(rawJson: String, online: Boolean): SyncResult {
        // Satu jalur saja: ambil data BMKG, simpan cache, lalu aktifkan popup real.
        // Jalur lama ganda dihapus karena bisa membuat state popup test/manual saling menimpa.
        val syncResult = syncBmkgEarthquake(rawJson, online)
        if (!syncResult.ok) {
            val cachedPopup = armLatestBmkgEarthquakePopup(rawJson, allowCacheFallback = true)
            return if (cachedPopup.ok) cachedPopup else syncResult
        }
        return armLatestBmkgEarthquakePopup(rawJson, allowCacheFallback = false)
    }

    private fun weatherAlertSignature(title: String, text: String, validUntil: String): String {
        return listOf(title, text, validUntil)
            .joinToString("|") { it.trim().replace(Regex("\\s+"), " ") }
            .take(512)
    }

    private data class BmkgWeatherAlertRequest(
        val endpoint: String,
        val keyword: String,
        val mode: String,
        val stateSnapshot: JSONObject
    )

    @Synchronized
    fun triggerWeatherAlertPopupTest(rawJson: String): SyncResult {
        val state = JSONObject(getCalculatedState())
        val payload = parseJsonOrEmpty(rawJson)
        val alert = state.optJSONObject("weatherAlert") ?: JSONObject().also { state.put("weatherAlert", it) }
        val durationMs = payload.optLong("durationMs", 30_000L).coerceIn(7_000L, 600_000L)
        val now = System.currentTimeMillis()
        alert.put("enabled", true)
        alert.put("active", true)
        alert.put("testMode", true)
        alert.put("testUntil", now + durationMs)
        alert.put("title", "Simulasi Peringatan Dini Cuaca")
        alert.put("text", "Potensi hujan sedang-lebat disertai petir dan angin kencang. Ini hanya tes tampilan, bukan data BMKG asli.")
        alert.put("area", "Wilayah desa dan sekitarnya")
        alert.put("validUntil", SimpleDateFormat("HH:mm 'WIB'", Locale.US).format(Date(now + durationMs)))
        alert.put("source", "BMKG")
        alert.put("status", "Tes popup cuaca aktif sementara")
        persist(state)
        return SyncResult(state.toString(), "Popup cuaca tes aktif sementara.", true)
    }

    @Synchronized
    fun triggerEarthquakePopupTest(rawJson: String): SyncResult {
        val state = JSONObject(getCalculatedState())
        val payload = parseJsonOrEmpty(rawJson)
        val popup = state.optJSONObject("earthquakePopup") ?: JSONObject().also { state.put("earthquakePopup", it) }
        val quakeTest = JSONObject()
        val now = System.currentTimeMillis()
        quakeTest.put("mode", "test")
        quakeTest.put("source", "SIMULASI")
        quakeTest.put("date", SimpleDateFormat("dd MMM yyyy", Locale("id", "ID")).format(Date(now)))
        quakeTest.put("time", SimpleDateFormat("HH:mm:ss 'WIB'", Locale.US).format(Date(now)))
        quakeTest.put("dateTime", formatIsoDateTimeCompat(Date(now), TimeZone.getDefault()))
        quakeTest.put("magnitude", "5.5")
        quakeTest.put("depth", "10 km")
        quakeTest.put("region", "Simulasi popup gempa untuk pengujian tampilan")
        quakeTest.put("potential", "Tes tampilan. Bukan informasi gempa sebenarnya.")
        quakeTest.put("felt", "Mode uji")
        quakeTest.put("coordinates", "")
        quakeTest.put("shakemap", "")
        state.put("earthquakeTest", quakeTest)
        popup.put("enabled", true)
        val until = now + payload.optLong("durationMs", 30_000L).coerceIn(7_000L, 600_000L)
        popup.put("testUntil", until)
        popup.put("activeUntil", until)
        popup.put("eventId", "test-$now")
        popup.put("manualRequestId", 0L)
        popup.put("manualUntil", 0L)
        popup.put("forceShow", false)
        popup.put("showReason", "test")
        popup.put("active", true)
        popup.put("visible", true)
        persist(state)
        return SyncResult(state.toString(), "Popup gempa tes aktif sementara.", true)
    }

    @Synchronized
    fun clearEarthquakePopupTest(): SyncResult {
        val state = JSONObject(getCalculatedState())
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
        state.remove("earthquakeTest")
        persist(state)
        return SyncResult(state.toString(), "Popup gempa sementara dimatikan.", true)
    }

    @Synchronized
    fun clearTemporaryPopups(): SyncResult {
        val state = JSONObject(getCalculatedState())
        val alert = state.optJSONObject("weatherAlert") ?: JSONObject().also { state.put("weatherAlert", it) }
        val signature = alert.optString("popupSignature", "").ifBlank {
            weatherAlertSignature(alert.optString("title", ""), alert.optString("text", alert.optString("area", "")), alert.optString("validUntil", ""))
        }
        if (alert.optBoolean("testMode", false)) {
            alert.put("active", false)
            alert.put("title", "")
            alert.put("text", "")
            alert.put("area", "")
            alert.put("validUntil", "")
            alert.put("status", "Tes popup cuaca dimatikan")
        } else if (alert.optBoolean("active", false)) {
            if (signature.isNotBlank()) alert.put("dismissedSignature", signature)
            alert.put("status", "Popup cuaca dimatikan sementara; data peringatan tetap tersimpan")
        }
        alert.put("testMode", false)
        alert.put("testUntil", 0L)
        alert.put("popupUntil", 0L)

        val popup = state.optJSONObject("earthquakePopup") ?: JSONObject().also { state.put("earthquakePopup", it) }
        popup.put("testUntil", 0L)
        popup.put("manualUntil", 0L)
        popup.put("popupUntil", 0L)
        popup.put("forceUntil", 0L)
        popup.put("activeUntil", 0L)
        popup.put("forceShow", false)
        popup.put("active", false)
        popup.put("visible", false)
        state.remove("earthquakeTest")
        persist(state)
        return SyncResult(state.toString(), "Popup sementara dimatikan.", true)
    }

    private fun sanitizeLeaderPopupDefaultPosition(state: JSONObject): Boolean =
        StateNormalizer.sanitizeLeaderPopupDefaultPosition(state)

    private fun sanitizeObsoleteStateFields(state: JSONObject): Boolean =
        StateNormalizer.sanitizeObsoleteStateFields(state)

    private fun sanitizeProfileStatsState(state: JSONObject): Boolean =
        StateNormalizer.sanitizeProfileStatsState(state)

    private fun sanitizeIdentityLogoImage(state: JSONObject): Boolean =
        StateNormalizer.sanitizeIdentityLogoImage(state)

    private fun normalizeIdentityLogoImageValue(rawValue: String): String =
        StateNormalizer.normalizeIdentityLogoImageValue(rawValue)

    private fun sanitizeLeaderPopupPhotoUrl(state: JSONObject): Boolean =
        StateNormalizer.sanitizeLeaderPopupPhotoUrl(state)

    private fun normalizeLeaderPhotoUrlValue(rawValue: String): String =
        StateNormalizer.normalizeLeaderPhotoUrlValue(rawValue)

    private fun replaceExactValue(json: JSONObject?, key: String, oldValue: String, newValue: String): Boolean =
        StateNormalizer.replaceExactValue(json, key, oldValue, newValue)

    private fun sanitizeGenericPlaceholderDemoState(state: JSONObject): Boolean =
        StateNormalizer.sanitizeGenericPlaceholderDemoState(state)

    private fun sanitizeRelatedState(state: JSONObject): Boolean =
        StateNormalizer.sanitizeRelatedState(state)

    private fun isDefaultOrGenericLeaderTitle(title: String): Boolean =
        StateNormalizer.isDefaultOrGenericLeaderTitle(title)

    private fun defaultLeaderTitleForRegionType(regionType: String): String =
        StateNormalizer.defaultLeaderTitleForRegionType(regionType)

    private fun isDefaultOrGenericOfficialTitle(title: String): Boolean =
        StateNormalizer.isDefaultOrGenericOfficialTitle(title)

    private fun defaultOfficialTitleForRegionType(regionType: String): String =
        StateNormalizer.defaultOfficialTitleForRegionType(regionType)

    private fun normalizeLocalAssetImageValue(rawValue: String, fallback: String, allowBlank: Boolean): String =
        StateNormalizer.normalizeLocalAssetImageValue(rawValue, fallback, allowBlank)

    private fun stripSensitiveSystemFields(json: JSONObject) = StateNormalizer.stripSensitiveSystemFields(json)

    private fun sanitizeSecurityState(state: JSONObject): Boolean {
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

    private fun normalizeSystemAuth(system: JSONObject, previous: JSONObject) {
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

    fun isValidPinChangePayload(rawJson: String): Boolean {
        return try {
            val payload = JSONObject(rawJson)
            val system = payload.optJSONObject("system") ?: return false
            val pin = system.optString("adminPin", "").trim()
            isValidNewAdminPin(pin)
        } catch (_: Exception) {
            false
        }
    }

    private fun isValidNewAdminPin(pin: String): Boolean {
        return pin.length >= 6 && pin.all { it.isDigit() } && pin != DEFAULT_PIN
    }

    private fun normalizeDefaultDates(state: JSONObject) {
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

    private fun cleanupUnusedUserAssets(state: JSONObject): CleanupStats {
        return cleanupUnusedUserAssets(state, collectStats = false)
    }

    private fun cleanupUnusedUserAssets(state: JSONObject, collectStats: Boolean): CleanupStats {
        if (!userAssetsDir.exists()) return CleanupStats(0, 0L)
        val keep = mutableSetOf<String>()
        collectUserAssetReferences(state, keep)
        var deletedCount = 0
        var deletedBytes = 0L
        userAssetsDir.listFiles()?.filter { it.isFile }?.forEach { file ->
            if (file.name !in keep && isManagedUserAsset(file.name)) {
                val bytes = file.length()
                if (file.delete()) {
                    deletedCount += 1
                    deletedBytes += bytes
                } else if (collectStats) {
                    Log.w(TAG, "Gagal menghapus asset tidak terpakai: ${file.name}")
                }
            }
        }
        return CleanupStats(deletedCount, deletedBytes)
    }

    private fun userAssetReferenceSnapshot(state: JSONObject, assetFiles: List<File>): AssetReferenceSnapshot {
        val keep = mutableSetOf<String>()
        collectUserAssetReferences(state, keep)
        var unusedCount = 0
        var unusedBytes = 0L
        assetFiles.forEach { file ->
            if (file.name !in keep && isManagedUserAsset(file.name)) {
                unusedCount += 1
                unusedBytes += file.length()
            }
        }
        return AssetReferenceSnapshot(keep.size, unusedCount, unusedBytes)
    }

    private fun cleanupTemporaryRestoreFolders(): Int {
        var deleted = 0
        context.filesDir.listFiles()?.filter { it.isDirectory }?.forEach { dir ->
            if (dir.name.startsWith("user-assets-restore-") || dir.name.startsWith("user-assets-before-restore-")) {
                if (dir.deleteRecursively()) deleted += 1
            }
        }
        return deleted
    }

    private fun wipeUserAssetsAfterReset() {
        if (!userAssetsDir.exists()) return
        userAssetsDir.listFiles()?.filter { it.isFile }?.forEach { file ->
            if (!file.delete()) {
                Log.w(TAG, "Gagal menghapus asset user saat reset: ${file.name}")
            }
        }
    }

    private fun replacePreviousStateWithCleanDefault(json: JSONObject) {
        try {
            savePreviousState(json.toString(2))
        } catch (e: Exception) {
            Log.w(TAG, "Gagal menyamakan state.previous.json saat reset: ${e.javaClass.simpleName}")
        }
    }

    private fun collectUserAssetReferences(value: Any?, keep: MutableSet<String>) {
        when (value) {
            is JSONObject -> {
                val keys = value.keys()
                while (keys.hasNext()) {
                    collectUserAssetReferences(value.opt(keys.next()), keep)
                }
            }
            is JSONArray -> {
                for (i in 0 until value.length()) {
                    collectUserAssetReferences(value.opt(i), keep)
                }
            }
            is String -> {
                extractUserAssetFileName(value)?.let { keep.add(it) }
            }
        }
    }

    private fun extractUserAssetFileName(rawValue: String): String? {
        val value = rawValue.trim()
        if (!value.startsWith("/user-assets/")) return null
        val fileName = value.removePrefix("/user-assets/").substringBefore('?').substringBefore('#')
        if (fileName.isBlank()) return null
        if (fileName.contains("..") || fileName.contains('/') || fileName.contains('\\') || fileName.contains('\u0000')) return null
        return if (Regex("^[A-Za-z0-9._-]+$").matches(fileName)) fileName else null
    }

    private fun isManagedUserAsset(name: String): Boolean {
        return name.startsWith("news-") ||
            name.startsWith("logo-") ||
            name.startsWith("leader-") ||
            name.startsWith("official-") ||
            name.startsWith("video-") ||
            name.startsWith("logo-current.") ||
            name.startsWith("leader-current.") ||
            name.startsWith("official-current.")
    }

    private fun maybeActivateEarthquakePopup(state: JSONObject, previousFingerprint: String) {
        val popup = state.optJSONObject("earthquakePopup") ?: JSONObject().also { state.put("earthquakePopup", it) }
        if (!popup.optBoolean("enabled", true)) return
        val quake = state.optJSONObject("earthquake") ?: return
        val newEventId = earthquakeStableEventId(quake)
        if (newEventId.isBlank()) return
        if (newEventId == previousFingerprint) return
        if (newEventId == popup.optString("lastAutoEventId", "")) return
        if (!shouldShowEarthquakePopup(state, quake)) return
        val showMs = popup.optLong("showMs", 30_000L).coerceIn(7_000L, 600_000L)
        val until = System.currentTimeMillis() + showMs
        popup.put("enabled", true)
        popup.put("source", "bmkg_realtime")
        popup.put("sourceLabel", quake.optString("sourceLabel", quake.optString("dataSource", "BMKG")))
        popup.put("data", quake)
        popup.put("eventId", newEventId)
        popup.put("lastAutoEventId", newEventId)
        popup.put("manualRequestId", 0L)
        popup.put("forceShow", false)
        popup.put("active", true)
        popup.put("visible", true)
        popup.put("showReason", "auto_new_event")
        popup.put("activeUntil", until)
        popup.put("testUntil", 0L)
        popup.put("manualUntil", 0L)
        popup.put("popupUntil", 0L)
        popup.put("forceUntil", 0L)
    }

    private fun shouldShowEarthquakePopup(state: JSONObject, quake: JSONObject): Boolean {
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
        if (quakeCoord != null && villageCoord != null && haversineKm(villageCoord.first, villageCoord.second, quakeCoord.first, quakeCoord.second) <= maxDistanceKm) return true
        if (popup.optBoolean("showFelt", true)) {
            val text = listOf(quake.optString("felt", ""), quake.optString("region", "")).joinToString(" ").lowercase(Locale("id", "ID"))
            val keywords = earthquakeRegionKeywords(state)
            if (keywords.any { it.length >= 3 && text.contains(it) }) return true
        }
        return false
    }

    private fun parseLatLon(raw: String): Pair<Double, Double>? = BmkgEarthquakeHelpers.parseLatLon(raw)

    private fun haversineKm(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Double =
        BmkgEarthquakeHelpers.haversineKm(lat1, lon1, lat2, lon2)

    private fun earthquakeRegionKeywords(state: JSONObject): List<String> =
        BmkgEarthquakeHelpers.earthquakeRegionKeywords(state)


    private fun sanitizeDefaultAdm4(state: JSONObject): Boolean {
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

    private fun sanitizeBmkgRuntimeState(state: JSONObject): Boolean {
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
        val mode = normalizeWarningMode(bmkg.optString("warningMode", "local"))
        if (bmkg.optString("warningMode", "") != mode) {
            bmkg.put("warningMode", mode)
            changed = true
        }
        val earthquakeMode = normalizeEarthquakeMode(bmkg.optString("earthquakeMode", "realtime"))
        if (bmkg.optString("earthquakeMode", "") != earthquakeMode) {
            bmkg.put("earthquakeMode", earthquakeMode)
            changed = true
        }
        val expectedEarthquakeUrl = earthquakeUrlForMode(earthquakeMode)
        val currentEarthquakeUrl = bmkg.optString("earthquakeUrl", "").trim()
        if (currentEarthquakeUrl.isBlank() || currentEarthquakeUrl == BMKG_GEMPADIRASAKAN_URL || currentEarthquakeUrl == BMKG_AUTOGEMPA_URL || currentEarthquakeUrl == BMKG_GEMPATERKINI_URL) {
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
        if (!popup.has("maxDistanceKm")) {
            popup.put("maxDistanceKm", 500)
            changed = true
        }
        if (!popup.has("showFelt")) {
            popup.put("showFelt", true)
            changed = true
        }
        if (popup.has("intervalMs")) {
            popup.remove("intervalMs")
            changed = true
        }
        if (!popup.has("lastAutoEventId")) {
            popup.put("lastAutoEventId", "")
            changed = true
        }
        if (!popup.has("manualRequestId")) {
            popup.put("manualRequestId", 0L)
            changed = true
        }
        val quake = state.optJSONObject("earthquake")
        if (quake != null && isLegacyFakeEarthquake(quake)) {
            clearEarthquakeRuntime(state, clearCache = true)
            changed = true
        }
        return changed
    }

    private fun clearEarthquakeRuntime(state: JSONObject, clearCache: Boolean) {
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
            listOf("mode", "dataSource", "sourceKey", "sourceLabel", "sourceUrl", "date", "time", "dateTime", "magnitude", "depth", "region", "potential", "felt", "coordinates", "shakemap", "fingerprint", "eventId").forEach { quake.put(it, "") }
            quake.put("source", "BMKG")
            quake.put("lastSync", 0L)
            quake.put("status", "Menunggu data gempa asli BMKG")
        }
    }

    private fun earthquakeStableEventId(eq: JSONObject): String = BmkgEarthquakeHelpers.earthquakeStableEventId(eq)

    private fun earthquakeFingerprint(eq: JSONObject): String = BmkgEarthquakeHelpers.earthquakeFingerprint(eq)

    private fun isLegacyFakeEarthquake(eq: JSONObject): Boolean = BmkgEarthquakeHelpers.isLegacyFakeEarthquake(eq)

    private fun isEarthquakeInIndonesia(eq: JSONObject): Boolean = BmkgEarthquakeHelpers.isEarthquakeInIndonesia(eq)

    private fun withNoCacheQuery(endpoint: String): String = BmkgEarthquakeHelpers.withNoCacheQuery(endpoint)

    private fun ensureStateExists() {
        if (!stateFile.exists()) readStateObject()
    }

    private fun persist(json: JSONObject) {
        sanitizeProfileStatsState(json)
        sanitizeIdentityLogoImage(json)
        sanitizeLeaderPopupPhotoUrl(json)
        sanitizeRelatedState(json)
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

        val fallback = loadDefaultStateObject()
        Log.w(TAG, "Memulihkan state dari default_state.json")
        saveStateAtomic(fallback)
        return fallback
    }

    private fun parseStateFileOrNull(file: File, label: String): JSONObject? {
        return try {
            val raw = file.readText(Charsets.UTF_8)
            if (raw.isBlank()) throw IllegalArgumentException("kosong")
            JSONObject(raw).also {
                sanitizeProfileStatsState(it)
                sanitizeIdentityLogoImage(it)
                sanitizeLeaderPopupPhotoUrl(it)
                sanitizeRelatedState(it)
            }
        } catch (e: Exception) {
            Log.w(TAG, "Gagal membaca $label: ${e.javaClass.simpleName}")
            null
        }
    }

    private fun loadDefaultStateObject(): JSONObject {
        val defaultJson = context.assets.open("default_state.json").bufferedReader().use { it.readText() }
        val json = JSONObject(defaultJson)
        normalizeDefaultDates(json)
        sanitizeBmkgRuntimeState(json)
        sanitizeObsoleteStateFields(json)
        sanitizeProfileStatsState(json)
        sanitizeLeaderPopupDefaultPosition(json)
        sanitizeIdentityLogoImage(json)
        sanitizeLeaderPopupPhotoUrl(json)
        sanitizeRelatedState(json)
        sanitizeSecurityState(json)
        ApbDesaCalculator.calculate(json)
        return json
    }


    private fun loadResetStateObject(): JSONObject {
        val resetJson = context.assets.open("reset_state.json").bufferedReader().use { it.readText() }
        val json = JSONObject(resetJson)
        normalizeDefaultDates(json)
        sanitizeBmkgRuntimeState(json)
        sanitizeObsoleteStateFields(json)
        sanitizeProfileStatsState(json)
        sanitizeLeaderPopupDefaultPosition(json)
        sanitizeIdentityLogoImage(json)
        sanitizeLeaderPopupPhotoUrl(json)
        sanitizeRelatedState(json)
        sanitizeSecurityState(json)
        ApbDesaCalculator.calculate(json)
        return json
    }

    private fun saveStateAtomic(json: JSONObject) {
        sanitizeProfileStatsState(json)
        sanitizeIdentityLogoImage(json)
        sanitizeLeaderPopupPhotoUrl(json)
        sanitizeRelatedState(json)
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

    private fun parseJsonOrEmpty(raw: String): JSONObject {
        return try {
            if (raw.isBlank()) JSONObject() else JSONObject(raw)
        } catch (_: Exception) {
            JSONObject()
        }
    }

    private fun markWeatherStatus(state: JSONObject, source: String, message: String) {
        val weather = state.optJSONObject("weather") ?: JSONObject().also { state.put("weather", it) }
        weather.put("source", source)
        weather.put("status", message)
    }

    private fun normalizeBmkgWeather(remote: JSONObject): JSONObject = BmkgSyncHelpers.normalizeBmkgWeather(remote)

    private fun utcForecastStamp(): String = BmkgSyncHelpers.utcForecastStamp()

    private fun findMatchingNowcastItem(xml: String, keywordText: String, modeText: String, state: JSONObject): JSONObject? =
        BmkgSyncHelpers.findMatchingNowcastItem(xml, keywordText, modeText, state)

    private fun aggregateWeatherAlertMatches(matches: List<JSONObject>, mode: String): JSONObject? =
        BmkgSyncHelpers.aggregateWeatherAlertMatches(matches, mode)

    private fun villageWarningKeywords(state: JSONObject): List<String> = BmkgSyncHelpers.villageWarningKeywords(state)

    private fun warningKeywordsForMode(modeText: String, keywordText: String, state: JSONObject): List<String> =
        BmkgSyncHelpers.warningKeywordsForMode(modeText, keywordText, state)

    private fun normalizeWarningMode(raw: String): String = BmkgWeatherAlertHelpers.normalizeWarningMode(raw)

    private fun provinceWarningKeywords(state: JSONObject): List<String> =
        BmkgWeatherAlertHelpers.provinceWarningKeywords(state)

    private fun isActiveWeatherAlertItem(title: String, description: String): Boolean =
        BmkgWeatherAlertHelpers.isActiveWeatherAlertItem(title, description)

    private fun normalizeSearchText(text: String): String = BmkgWeatherAlertHelpers.normalizeSearchText(text)

    private fun normalizeKeywords(text: String): List<String> = BmkgWeatherAlertHelpers.normalizeKeywords(text)

    private fun defaultWarningKeywords(state: JSONObject): List<String> =
        BmkgWeatherAlertHelpers.defaultWarningKeywords(state)

    private fun getVillageDisplayName(state: JSONObject): String =
        BmkgWeatherAlertHelpers.getVillageDisplayName(state)

    private fun noWeatherAlertStatus(mode: String, state: JSONObject): String =
        BmkgWeatherAlertHelpers.noWeatherAlertStatus(mode, state)

    private fun noWeatherAlertMessage(mode: String, state: JSONObject): String =
        BmkgWeatherAlertHelpers.noWeatherAlertMessage(mode, state)

    private fun activeWeatherAlertStatus(mode: String, state: JSONObject): String =
        BmkgWeatherAlertHelpers.activeWeatherAlertStatus(mode, state)

    private fun activeWeatherAlertMessage(mode: String, state: JSONObject): String =
        BmkgWeatherAlertHelpers.activeWeatherAlertMessage(mode, state)

    private fun xmlTag(raw: String, tag: String): String = BmkgTextParsers.xmlTag(raw, tag)

    private fun decodeXml(text: String): String = BmkgTextParsers.decodeXml(text)

    private data class EarthquakeSource(
        val endpoint: String,
        val sourceKey: String,
        val dataSource: String,
        val priority: Int
    )

    private fun fetchBestBmkgEarthquake(bmkg: JSONObject): JSONObject {
        // Mode default jualan: Gempa Terbaru / AutoGempa resmi BMKG.
        // Jangan memilih gempa berdasarkan magnitudo terbesar. Ambil item indeks 0 dari sumber BMKG terpilih.
        val earthquakeMode = normalizeEarthquakeMode(bmkg.optString("earthquakeMode", "realtime"))
        val sources = mutableListOf<EarthquakeSource>()
        when (earthquakeMode) {
            "activity" -> {
                val activity = fetchLatestBmkgRealtimeActivity()
                if (activity.length() > 0 && !isLegacyFakeEarthquake(activity) && isEarthquakeInIndonesia(activity)) return activity
                sources += EarthquakeSource(BMKG_AUTOGEMPA_URL, "autogempa", "BMKG Gempa Terbaru / AutoGempa", 80)
                sources += EarthquakeSource(BMKG_GEMPADIRASAKAN_URL, "gempadirasakan", "BMKG Gempa Dirasakan", 60)
                sources += EarthquakeSource(BMKG_GEMPATERKINI_URL, "gempaterkini", "BMKG Gempa M5+", 50)
            }
            "felt" -> {
                sources += EarthquakeSource(BMKG_GEMPADIRASAKAN_URL, "gempadirasakan", "BMKG Gempa Dirasakan", 100)
                sources += EarthquakeSource(BMKG_AUTOGEMPA_URL, "autogempa", "BMKG Gempa Terbaru / AutoGempa", 80)
                sources += EarthquakeSource(BMKG_GEMPATERKINI_URL, "gempaterkini", "BMKG Gempa M5+", 60)
            }
            "m5" -> {
                sources += EarthquakeSource(BMKG_GEMPATERKINI_URL, "gempaterkini", "BMKG Gempa M5+", 100)
                sources += EarthquakeSource(BMKG_AUTOGEMPA_URL, "autogempa", "BMKG Gempa Terbaru / AutoGempa", 80)
                sources += EarthquakeSource(BMKG_GEMPADIRASAKAN_URL, "gempadirasakan", "BMKG Gempa Dirasakan", 60)
            }
            else -> {
                sources += EarthquakeSource(BMKG_AUTOGEMPA_URL, "autogempa", "BMKG Gempa Terbaru / AutoGempa", 100)
                sources += EarthquakeSource(BMKG_GEMPADIRASAKAN_URL, "gempadirasakan", "BMKG Gempa Dirasakan", 70)
                sources += EarthquakeSource(BMKG_GEMPATERKINI_URL, "gempaterkini", "BMKG Gempa M5+", 60)
            }
        }

        val customEndpoint = bmkg.optString("earthquakeUrl", "").trim()
        if (customEndpoint.isNotBlank() &&
            customEndpoint != BMKG_GEMPADIRASAKAN_URL &&
            customEndpoint != BMKG_AUTOGEMPA_URL &&
            customEndpoint != BMKG_GEMPATERKINI_URL &&
            customEndpoint != BMKG_REALTIME_ACTIVITY_URL
        ) {
            sources.add(1.coerceAtMost(sources.size), EarthquakeSource(customEndpoint, "custom", "BMKG Custom", 90))
        }

        for (source in sources) {
            val latest = fetchLatestBmkgEarthquake(source.endpoint, source.sourceKey, source.dataSource, source.priority)
            if (latest.length() > 0 && !isLegacyFakeEarthquake(latest) && isEarthquakeInIndonesia(latest)) return latest
        }

        return JSONObject()
    }

    private fun fetchLatestBmkgRealtimeActivity(): JSONObject {
        return try {
            requireBmkgUrl(BMKG_REALTIME_ACTIVITY_URL)
            val html = httpGetText(withNoCacheQuery(BMKG_REALTIME_ACTIVITY_URL), "text/html,*/*")
            val latest = parseBmkgRealtimeActivity(html)
            if (latest.length() == 0) JSONObject() else normalizeEarthquakeCandidate(
                latest,
                "webrealtime",
                "BMKG Aktivitas Real-time",
                100,
                BMKG_REALTIME_ACTIVITY_URL
            )
        } catch (_: Exception) {
            JSONObject()
        }
    }

    private fun parseBmkgRealtimeActivity(html: String): JSONObject = BmkgRealtimeParser.parse(html)

    private fun bmkgRealtimeDateTimeIso(date: String, time: String): String =
        BmkgTextParsers.bmkgRealtimeDateTimeIso(date, time)

    private fun bmkgMonthNumber(raw: String): Int? = BmkgTextParsers.bmkgMonthNumber(raw)

    private fun bmkgCoordinateToDecimal(raw: String): String = BmkgTextParsers.bmkgCoordinateToDecimal(raw)

    private fun decodeHtmlText(text: String): String = BmkgTextParsers.decodeHtmlText(text)

    private fun fetchLatestBmkgEarthquake(endpoint: String, sourceKey: String, dataSource: String, sourcePriority: Int): JSONObject {
        return try {
            requireBmkgUrl(endpoint)
            val remote = JSONObject(httpGet(withNoCacheQuery(endpoint)))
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

    private fun normalizeEarthquakeCandidate(gempa: JSONObject, sourceKey: String, dataSource: String, sourcePriority: Int, sourceUrl: String): JSONObject {
        return JSONObject(gempa.toString()).apply {
            put("_sourceKey", sourceKey)
            put("_dataSource", dataSource)
            put("_sourceLabel", earthquakeSourceLabel(sourceKey))
            put("_sourcePriority", sourcePriority)
            put("_sourceUrl", sourceUrl)
        }
    }

    private fun earthquakeEpochMillis(eq: JSONObject): Long {
        val raw = eq.optString("DateTime", eq.optString("dateTime", "")).trim()
        if (raw.isBlank()) return 0L
        return parseIsoDateTimeCompat(raw)
    }

    private fun formatIsoDateTimeCompat(date: Date, timeZone: TimeZone): String =
        BmkgTextParsers.formatIsoDateTimeCompat(date, timeZone)

    private fun parseIsoDateTimeCompat(rawValue: String): Long =
        BmkgTextParsers.parseIsoDateTimeCompat(rawValue)

    private fun normalizeIsoDateTimeOffset(rawValue: String): String =
        BmkgTextParsers.normalizeIsoDateTimeOffset(rawValue)

    private fun updateEarthquakeCache(state: JSONObject, gempa: JSONObject) {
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

    private fun normalizeAdm4Code(input: String): String = BmkgTextParsers.normalizeAdm4Code(input)

    private fun requireBmkgUrl(endpoint: String) = BmkgHttpClient.requireBmkgUrl(endpoint)

    private fun normalizeNewsArray(input: JSONArray): JSONArray {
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

    private fun normalizeTemperature(value: Any?): String = BmkgTextParsers.normalizeTemperature(value)

    private fun mapWeatherIcon(condition: String): String = BmkgTextParsers.mapWeatherIcon(condition)

    private fun httpGet(endpoint: String): String = BmkgHttpClient.httpGet(endpoint)

    private fun httpGetText(endpoint: String, accept: String): String = BmkgHttpClient.httpGetText(endpoint, accept)

    private fun readConnection(connection: HttpURLConnection): String = BmkgHttpClient.readConnection(connection)

    private data class RestoreAsset(val fileName: String, val bytes: ByteArray)

    companion object {
        private const val TAG = "AppStateRepository"
        private const val DEFAULT_PIN = "1234"
        private const val MASKED_PIN = "••••"
        private const val HTTP_TIMEOUT_MS = 10_000
        private const val MAX_LOGO_BYTES = 1536 * 1024
        private const val LOGO_TARGET_MAX_WIDTH = 512
        private const val LOGO_TARGET_MAX_HEIGHT = 512
        private const val MAX_NEWS_IMAGE_BYTES = 3 * 1024 * 1024
        private const val NEWS_IMAGE_TARGET_MAX_WIDTH = 1280
        private const val NEWS_IMAGE_TARGET_MAX_HEIGHT = 720
        private const val BMKG_FAILED_RETRY_MS = 60L * 1000L
        private const val BMKG_OFFLINE_RETRY_MS = 60L * 1000L
        private const val WEATHER_ALERT_POPUP_DURATION_MS = 2L * 60L * 1000L
        private const val MAX_PERSON_PHOTO_SOURCE_BYTES = 8 * 1024 * 1024
        private const val MAX_PERSON_PHOTO_OUTPUT_BYTES = 700 * 1024
        private const val PERSON_PHOTO_TARGET_MAX_WIDTH = 640
        private const val PERSON_PHOTO_TARGET_MAX_HEIGHT = 800
        private const val PERSON_PHOTO_WEBP_QUALITY = 80
        private const val DEFAULT_LOGO_IMAGE = "/assets/logo-default.svg"
        private const val DEFAULT_LEADER_PHOTO = "/assets/kades-default.webp"
        private const val MAX_LOCAL_IMAGE_PATH_CHARS = 240
        private const val RESTORE_TOTAL_UNCOMPRESSED_MAX_BYTES = 50L * 1024L * 1024L
        private const val RESTORE_ZIP_MAX_ENTRIES = 200
        private const val RESTORE_ENTRY_MAX_BYTES = 10L * 1024L * 1024L
        private const val RESTORE_STATE_JSON_MAX_BYTES = 2L * 1024L * 1024L
        private const val RESTORE_USER_ASSET_MAX_BYTES = 5L * 1024L * 1024L
        private val RESTORE_ALLOWED_ASSET_EXTENSIONS = setOf("png", "jpg", "jpeg", "webp")
        private const val BMKG_RUNTIME_PATCH_VERSION = 16
        private const val LEADER_POPUP_DEFAULT_POSITION_VERSION = 1
        private const val BMKG_WEATHER_URL_TEMPLATE = "https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4={adm4}"
        private const val BMKG_NOWCAST_RSS_URL = "https://www.bmkg.go.id/alerts/nowcast/id"
        private const val BMKG_AUTOGEMPA_URL = "https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json"
        private const val BMKG_GEMPADIRASAKAN_URL = "https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json"
        private const val BMKG_GEMPATERKINI_URL = "https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json"
        private const val BMKG_REALTIME_ACTIVITY_URL = "https://www.bmkg.go.id/gempabumi/gempabumi-realtime"
    }

    @Synchronized
    fun armLatestBmkgEarthquakePopup(rawJson: String = "{}", allowCacheFallback: Boolean = false): SyncResult {
        val state = JSONObject(getCalculatedState())
        val quake = state.optJSONObject("earthquake") ?: JSONObject()

        val magnitudeText = quake.optString("magnitude",
            quake.optString("Magnitude",
                quake.optString("mag", "")
            )
        ).trim()

        val regionText = quake.optString("region",
            quake.optString("Wilayah",
                quake.optString("wilayah",
                    quake.optString("location", "")
                )
            )
        ).trim()

        if (magnitudeText.isBlank() && regionText.isBlank()) {
            return SyncResult(
                state.toString(),
                "Data gempa BMKG asli belum tersedia untuk popup.",
                false
            )
        }

        val payload = parseJsonOrEmpty(rawJson)
        val popupExisting = state.optJSONObject("earthquakePopup") ?: JSONObject()
        val defaultDurationMs = popupExisting.optLong("showMs", 30_000L).coerceIn(7_000L, 600_000L)
        val durationMs = payload.optLong("durationMs", defaultDurationMs).coerceIn(7_000L, 600_000L)
        val now = System.currentTimeMillis()

        val sourceKey = quake.optString("sourceKey",
            quake.optString("source",
                quake.optString("jenis", "")
            )
        ).ifBlank {
            val fromUrl = earthquakeKeyFromUrl(quake.optString("sourceUrl", ""))
            if (fromUrl.isNotBlank()) fromUrl else when {
                quake.optString("felt", quake.optString("dirasakan", "")).isNotBlank() -> "gempadirasakan"
                else -> "autogempa"
            }
        }

        val sourceLabel = earthquakeSourceLabel(sourceKey)

        quake.put("source", sourceKey)
        quake.put("sourceLabel", sourceLabel)

        val popup = state.optJSONObject("earthquakePopup") ?: JSONObject().also { state.put("earthquakePopup", it) }
        popup.put("enabled", true)
        popup.put("source", "bmkg_realtime")
        popup.put("sourceKey", sourceKey)
        popup.put("sourceLabel", sourceLabel)
        popup.put("forceShow", true)
        popup.put("showReason", "manual_bmkg_realtime")
        val eventId = earthquakeStableEventId(quake)
        popup.put("createdAt", now)
        popup.put("eventId", eventId)
        popup.put("manualRequestId", now)
        popup.put("active", true)
        popup.put("visible", true)
        popup.put("activeUntil", now + durationMs)
        popup.put("testUntil", 0L)
        popup.put("manualUntil", now + durationMs)
        popup.put("popupUntil", 0L)
        popup.put("forceUntil", 0L)
        popup.put("magnitude", magnitudeText)
        popup.put("region", regionText.ifBlank { "Gempa BMKG" })
        popup.put("location", regionText.ifBlank { "Gempa BMKG" })
        popup.put("date", quake.optString("date", quake.optString("Tanggal", "")))
        popup.put("dateTime", quake.optString("dateTime", quake.optString("DateTime", "")))
        popup.put("time", quake.optString("time",
            quake.optString("Jam",
                quake.optString("dateTime",
                    quake.optString("DateTime", "")
                )
            )
        ))
        popup.put("depth", quake.optString("depth", quake.optString("Kedalaman", "")))
        popup.put("felt", quake.optString("felt", quake.optString("Dirasakan", "")))
        popup.put("potential", quake.optString("potential", quake.optString("Potensi", "")))
        popup.put("tsunami", quake.optString("potential", quake.optString("Potensi", "")))
        popup.put("coordinates", quake.optString("coordinates", quake.optString("Coordinates", "")))
        popup.put("dataSource", sourceLabel)
        popup.put("data", quake)

        val bmkg = state.optJSONObject("bmkg") ?: JSONObject().also { state.put("bmkg", it) }
        bmkg.put("earthquakeSource", sourceLabel)
        bmkg.put("earthquakePopupStatus", "Popup gempa BMKG asli aktif")
        bmkg.put("earthquakePopupEventId", eventId)
        bmkg.put("earthquakePopup", popup)

        state.put("earthquake", quake)
        state.remove("earthquakeTest")
        persist(state)

        return SyncResult(
            state.toString(),
            "Data gempa BMKG asli diambil dari $sourceLabel. Popup diaktifkan di layar utama.",
            true
        )
    }

}

data class SyncResult(
    val state: String,
    val message: String,
    val ok: Boolean
)
