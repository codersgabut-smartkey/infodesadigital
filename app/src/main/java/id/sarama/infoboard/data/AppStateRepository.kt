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

    private fun normalizeEarthquakeMode(value: String): String {
        val cleaned = value.trim().lowercase(Locale.US).replace(Regex("[\\s_\\-]+"), "")
        return when (cleaned) {
            "felt", "dirasakan", "gempadirasakan" -> "felt"
            "m5", "m50", "m5plus", "terkini", "gempaterkini" -> "m5"
            "activity", "aktivitas", "webrealtime", "realtimeactivity", "aktivitasrealtime", "gempabumirealtime", "real200", "realtime200", "200realtime" -> "activity"
            else -> "realtime"
        }
    }

    private fun earthquakeUrlForMode(mode: String): String {
        return when (normalizeEarthquakeMode(mode)) {
            "felt" -> BMKG_GEMPADIRASAKAN_URL
            "m5" -> BMKG_GEMPATERKINI_URL
            "activity" -> BMKG_REALTIME_ACTIVITY_URL
            else -> BMKG_AUTOGEMPA_URL
        }
    }

    private fun earthquakeKeyFromUrl(url: String): String {
        val lower = url.lowercase(Locale.US)
        return when {
            lower.contains("gempabumi-realtime") -> "webrealtime"
            lower.contains("gempadirasakan") -> "gempadirasakan"
            lower.contains("gempaterkini") -> "gempaterkini"
            lower.contains("autogempa") -> "autogempa"
            else -> ""
        }
    }

    private fun earthquakeSourceLabel(sourceKey: String): String {
        return when (sourceKey.lowercase(Locale.US)) {
            "webrealtime", "activity", "aktivitas", "gempabumirealtime" -> "BMKG Aktivitas Real-time"
            "gempadirasakan", "gempa_darasakan", "dirasakan", "felt" -> "BMKG Gempa Dirasakan"
            "gempaterkini", "terkini", "latest", "m5" -> "BMKG Gempa M5+"
            "custom" -> "BMKG Custom"
            else -> "BMKG Gempa Terbaru / AutoGempa"
        }
    }

    private fun validateRestoreZipEntryName(rawName: String, isDirectory: Boolean): String {
        val name = rawName.trim()
        if (name.isBlank()) throw IllegalArgumentException("Backup ZIP berisi nama entry kosong")
        if (name.contains('\u0000')) throw IllegalArgumentException("Backup ZIP berisi nama entry tidak valid")
        if (name.contains('\\')) throw IllegalArgumentException("Backup ZIP berisi backslash path yang tidak diizinkan")
        if (name.startsWith("/") || File(name).isAbsolute) throw IllegalArgumentException("Backup ZIP berisi absolute path yang tidak diizinkan")
        if (name.contains(Regex("(^|/)\\.\\.(/|$)"))) throw IllegalArgumentException("Backup ZIP berisi path traversal yang tidak diizinkan")
        if (name.contains(Regex("(^|/)\\.(/|$)"))) throw IllegalArgumentException("Backup ZIP berisi path relatif yang tidak diizinkan")

        if (isDirectory) {
            if (name == "user-assets/" || name == "user-assets") return name
            throw IllegalArgumentException("Backup ZIP berisi folder tidak didukung: $name")
        }

        if (name == "state.json") return name
        if (name.startsWith("user-assets/")) {
            val assetName = name.removePrefix("user-assets/")
            validateRestoreAssetName(assetName)
            return name
        }
        throw IllegalArgumentException("Backup ZIP berisi entry tidak didukung: $name")
    }

    private fun validateRestoreAssetName(fileName: String): String {
        if (fileName.isBlank()) throw IllegalArgumentException("Backup ZIP berisi nama aset kosong")
        if (fileName.contains('/') || fileName.contains('\\') || fileName.contains("..")) {
            throw IllegalArgumentException("Backup ZIP berisi nama aset tidak valid")
        }
        if (!fileName.matches(Regex("^[A-Za-z0-9._-]+$"))) {
            throw IllegalArgumentException("Backup ZIP berisi nama aset dengan karakter tidak valid")
        }
        val ext = fileName.substringAfterLast('.', "").lowercase(Locale.US)
        if (ext !in RESTORE_ALLOWED_ASSET_EXTENSIONS) {
            throw IllegalArgumentException("Format aset backup tidak didukung: .$ext")
        }
        return fileName
    }

    private fun ensureZipDeclaredSizeAllowed(entry: ZipEntry, limit: Long, name: String) {
        if (entry.size > limit) {
            throw IllegalArgumentException("Entry backup $name melebihi batas ${formatBytes(limit)}")
        }
    }

    private fun readZipEntryBytesBounded(zip: ZipInputStream, name: String, entryLimit: Long, totalBytes: LongArray): ByteArray {
        val output = ByteArrayOutputStream()
        val buffer = ByteArray(16 * 1024)
        var entryBytes = 0L
        while (true) {
            val read = zip.read(buffer)
            if (read < 0) break
            entryBytes += read.toLong()
            totalBytes[0] += read.toLong()
            if (entryBytes > entryLimit) {
                throw IllegalArgumentException("Entry backup $name melebihi batas ${formatBytes(entryLimit)}")
            }
            if (totalBytes[0] > RESTORE_TOTAL_UNCOMPRESSED_MAX_BYTES) {
                throw IllegalArgumentException("Total ukuran backup hasil ekstraksi melebihi batas ${formatBytes(RESTORE_TOTAL_UNCOMPRESSED_MAX_BYTES)}")
            }
            output.write(buffer, 0, read)
        }
        return output.toByteArray()
    }

    private fun validateRestoreAssetMagic(fileName: String, bytes: ByteArray) {
        if (bytes.isEmpty()) throw IllegalArgumentException("Aset backup kosong: $fileName")
        val ext = fileName.substringAfterLast('.', "").lowercase(Locale.US)
        val valid = when (ext) {
            "png" -> bytes.size >= 8 &&
                bytes[0] == 0x89.toByte() && bytes[1] == 0x50.toByte() && bytes[2] == 0x4E.toByte() && bytes[3] == 0x47.toByte() &&
                bytes[4] == 0x0D.toByte() && bytes[5] == 0x0A.toByte() && bytes[6] == 0x1A.toByte() && bytes[7] == 0x0A.toByte()
            "jpg", "jpeg" -> bytes.size >= 3 && bytes[0] == 0xFF.toByte() && bytes[1] == 0xD8.toByte() && bytes[2] == 0xFF.toByte()
            "webp" -> bytes.size >= 12 &&
                bytes[0] == 0x52.toByte() && bytes[1] == 0x49.toByte() && bytes[2] == 0x46.toByte() && bytes[3] == 0x46.toByte() &&
                bytes[8] == 0x57.toByte() && bytes[9] == 0x45.toByte() && bytes[10] == 0x42.toByte() && bytes[11] == 0x50.toByte()
            else -> false
        }
        if (!valid) throw IllegalArgumentException("Magic bytes aset backup tidak sesuai: $fileName")
    }

    private fun safeRestoreError(e: Exception): String {
        return e.message?.take(180)?.ifBlank { "backup tidak valid" } ?: "backup tidak valid"
    }

    private fun formatBytes(bytes: Long): String {
        val mb = bytes.toDouble() / (1024.0 * 1024.0)
        return if (bytes >= 1024L * 1024L) String.format(Locale.US, "%.1f MB", mb) else "$bytes bytes"
    }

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

    private fun sanitizeLeaderPopupDefaultPosition(state: JSONObject): Boolean {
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

    private fun sanitizeObsoleteStateFields(state: JSONObject): Boolean {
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

    
    private fun sanitizeProfileStatsState(state: JSONObject): Boolean {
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

    private fun sanitizeIdentityLogoImage(state: JSONObject): Boolean {
        val identity = state.optJSONObject("identity") ?: return false
        val original = identity.optString("logoImage", "")
        val normalized = normalizeIdentityLogoImageValue(original)
        if (original == normalized) return false
        identity.put("logoImage", normalized)
        Log.w(TAG, "identity.logoImage tidak valid atau tidak lokal; memakai nilai aman")
        return true
    }

    private fun normalizeIdentityLogoImageValue(rawValue: String): String {
        return normalizeLocalAssetImageValue(rawValue, DEFAULT_LOGO_IMAGE, allowBlank = true)
    }

    private fun sanitizeLeaderPopupPhotoUrl(state: JSONObject): Boolean {
        val popup = state.optJSONObject("leaderPopup") ?: return false
        val original = popup.optString("photoUrl", DEFAULT_LEADER_PHOTO)
        val normalized = normalizeLeaderPhotoUrlValue(original)
        if (original == normalized) return false
        popup.put("photoUrl", normalized)
        Log.w(TAG, "leaderPopup.photoUrl tidak valid atau tidak lokal; memakai nilai aman")
        return true
    }

    private fun normalizeLeaderPhotoUrlValue(rawValue: String): String {
        return normalizeLocalAssetImageValue(rawValue, DEFAULT_LEADER_PHOTO, allowBlank = false)
    }


    private fun replaceExactValue(json: JSONObject?, key: String, oldValue: String, newValue: String): Boolean {
        if (json == null) return false
        if (json.optString(key, "") != oldValue) return false
        json.put(key, newValue)
        return true
    }

    private fun sanitizeGenericPlaceholderDemoState(state: JSONObject): Boolean {
        val system = state.optJSONObject("system") ?: return false
        if (!system.optBoolean("placeholderDemoInitialState", false)) return false
        var changed = false
        val identity = state.optJSONObject("identity")
        
        val popup = state.optJSONObject("leaderPopup")
        if (identity != null && identity.optString("leaderName", "").trim() == "Nama Pimpinan") { identity.put("leaderName", ""); changed = true }
        if (popup != null && popup.optString("name", "").trim() == "Nama Pimpinan") { popup.put("name", ""); changed = true }
        if (popup != null && !popup.has("enabled")) { popup.put("enabled", true); changed = true }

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

    private fun sanitizeRelatedState(state: JSONObject): Boolean {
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

    private fun isDefaultOrGenericLeaderTitle(title: String): Boolean {
        val lower = title.trim().lowercase(Locale.US)
        if (lower.isBlank()) return true
        val defaults = listOf(
            "lurah",
            "kepala desa",
            "wali nagari",
            "keuchik",
            "kepala kampung",
            "kepala pekon",
            "kepala lembang",
            "pimpinan wilayah",
            "jabatan pimpinan",
            "contoh jabatan pimpinan",
            "pilih jabatan"
        )
        return lower in defaults
    }

    private fun defaultLeaderTitleForRegionType(regionType: String): String {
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

    private fun isDefaultOrGenericOfficialTitle(title: String): Boolean {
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

    private fun defaultOfficialTitleForRegionType(regionType: String): String {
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

    private fun normalizeLocalAssetImageValue(rawValue: String, fallback: String, allowBlank: Boolean): String {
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

    private fun stripSensitiveSystemFields(json: JSONObject) {
        val system = json.optJSONObject("system") ?: JSONObject().also { json.put("system", it) }
        system.remove("adminPin")
        system.remove("adminPinHash")
        system.remove("adminPinSalt")
        system.put("adminPinProtected", true)
    }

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

    private fun parseLatLon(raw: String): Pair<Double, Double>? {
        val parts = raw.split(',').map { it.trim().replace(',', '.').replace(Regex("[^0-9.\\-]"), "").toDoubleOrNull() }
        if (parts.size < 2 || parts[0] == null || parts[1] == null) return null
        return parts[0]!! to parts[1]!!
    }

    private fun haversineKm(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Double {
        val r = 6371.0
        val dLat = Math.toRadians(lat2 - lat1)
        val dLon = Math.toRadians(lon2 - lon1)
        val a = kotlin.math.sin(dLat / 2) * kotlin.math.sin(dLat / 2) + kotlin.math.cos(Math.toRadians(lat1)) * kotlin.math.cos(Math.toRadians(lat2)) * kotlin.math.sin(dLon / 2) * kotlin.math.sin(dLon / 2)
        return r * 2 * kotlin.math.atan2(kotlin.math.sqrt(a), kotlin.math.sqrt(1 - a))
    }

    private fun earthquakeRegionKeywords(state: JSONObject): List<String> {
        val identity = state.optJSONObject("identity") ?: JSONObject()
        val bmkg = state.optJSONObject("bmkg") ?: JSONObject()
        val loc = state.optJSONObject("weather")?.optJSONObject("location") ?: JSONObject()
        return listOf(
            loc.optString("nama", ""), loc.optString("kecamatan", ""), loc.optString("kabupaten", ""), loc.optString("provinsi", ""),
            identity.optString("regionName", ""), identity.optString("villageName", ""), identity.optString("regionType", ""), identity.optString("district", ""), identity.optString("regency", ""), identity.optString("province", ""), identity.optString("postalCode", ""),
            bmkg.optString("warningKeyword", "")
        ).flatMap { it.split(',', ';', '|') }.map { it.lowercase(Locale("id", "ID")).replace(Regex("\\b(kabupaten|kab\\.|kota|kec\\.|kecamatan|provinsi|prov\\.|desa|kelurahan|nagari|gampong|kampung|pekon|lembang)\\b"), " ").replace(Regex("[^a-z0-9\\s]"), " ").replace(Regex("\\s+"), " ").trim() }.filter { it.length >= 3 }.distinct()
    }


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

    private fun earthquakeStableEventId(eq: JSONObject): String {
        val existing = eq.optString("eventId", "").trim()
        if (existing.isNotBlank() && !existing.startsWith("manual-") && !existing.startsWith("test-")) return existing
        val fingerprint = eq.optString("fingerprint", "").trim()
        if (fingerprint.isNotBlank()) return fingerprint
        return earthquakeFingerprint(eq)
    }

    private fun earthquakeFingerprint(eq: JSONObject): String {
        return listOf(
            eq.optString("dateTime", eq.optString("DateTime", "")),
            eq.optString("magnitude", eq.optString("Magnitude", "")),
            eq.optString("region", eq.optString("Wilayah", "")),
            eq.optString("depth", eq.optString("Kedalaman", ""))
        ).joinToString("|").trim()
    }

    private fun isLegacyFakeEarthquake(eq: JSONObject): Boolean {
        val source = eq.optString("source", "")
        val mode = eq.optString("mode", "")
        val region = eq.optString("region", eq.optString("Wilayah", ""))
        val potential = eq.optString("potential", eq.optString("Potensi", ""))
        val felt = eq.optString("felt", eq.optString("Dirasakan", ""))
        val status = eq.optString("status", "")
        val combined = listOf(source, mode, region, potential, felt, status).joinToString(" ").lowercase(Locale.US)
        if (combined.contains("simulasi") || combined.contains("dummy") || combined.contains("mode uji") || combined.contains("tes tampilan") || combined.contains("pengujian tampilan") || combined.contains("bukan informasi gempa sebenarnya")) return true
        if (mode.equals("test", ignoreCase = true)) return true
        if (source.equals("SIMULASI", ignoreCase = true)) return true
        return false
    }

    private fun isEarthquakeInIndonesia(eq: JSONObject): Boolean {
        val coordRaw = eq.optString("Coordinates", eq.optString("coordinates", ""))
        val pos = parseLatLon(coordRaw) ?: return true // Loloskan jika koordinat kosong/invalid agar tetap tampil data BMKG-nya
        val lat = pos.first
        val lon = pos.second
        // Bounding Box Indonesia: Lat [-11, 6], Lon [95, 141]
        return lat in -11.0..6.0 && lon in 95.0..141.0
    }

    private fun withNoCacheQuery(endpoint: String): String {
        val separator = if (endpoint.contains('?')) "&" else "?"
        return endpoint + separator + "_=" + System.currentTimeMillis()
    }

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

    private fun normalizeBmkgWeather(remote: JSONObject): JSONObject {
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

    private fun utcForecastStamp(): String {
        return SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).apply {
            timeZone = TimeZone.getTimeZone("UTC")
        }.format(Date())
    }

    private fun findMatchingNowcastItem(xml: String, keywordText: String, modeText: String, state: JSONObject): JSONObject? {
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

    private fun villageWarningKeywords(state: JSONObject): List<String> {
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
        }.map { normalizeSearchText(it) }.filter { it.length >= 3 }.distinct()
    }

    private fun warningKeywordsForMode(modeText: String, keywordText: String, state: JSONObject): List<String> {
        val mode = normalizeWarningMode(modeText)
        val manual = normalizeKeywords(keywordText)
        return when (mode) {
            "national" -> emptyList()
            "province" -> provinceWarningKeywords(state).ifEmpty { manual }.ifEmpty { defaultWarningKeywords(state) }
            "local" -> defaultWarningKeywords(state).ifEmpty { manual }
            else -> villageWarningKeywords(state).ifEmpty { manual }.ifEmpty { defaultWarningKeywords(state) }
        }.map { normalizeSearchText(it) }.filter { it.length >= 3 }.distinct()
    }

    private fun normalizeWarningMode(raw: String): String {
        return when (raw.lowercase(Locale.US).trim()) {
            "village", "desa", "kelurahan", "lokal_desa" -> "village"
            "province", "provinsi" -> "province"
            "national", "nasional", "indonesia" -> "national"
            "local", "kabupaten", "kota" -> "local"
            else -> "village"
        }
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
        if (noWarningPhrases.any { text.contains(it) }) return false
        return true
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

    private fun getVillageDisplayName(state: JSONObject): String {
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

    private fun noWeatherAlertStatus(mode: String, state: JSONObject): String {
        val villageName = getVillageDisplayName(state)
        return when (normalizeWarningMode(mode)) {
            "national" -> "Nihil Peringatan Nasional"
            "province" -> "Nihil Peringatan Provinsi"
            "local" -> "Nihil Peringatan Kabupaten/Kota"
            else -> if (villageName.isNotBlank()) "Kondisi Aman - $villageName" else "Nihil Peringatan Cuaca Desa"
        }
    }

    private fun noWeatherAlertMessage(mode: String, state: JSONObject): String {
        val villageName = getVillageDisplayName(state)
        return when (normalizeWarningMode(mode)) {
            "national" -> "Tidak ada peringatan dini cuaca aktif untuk seluruh Indonesia saat ini."
            "province" -> "Tidak ada peringatan dini BMKG untuk provinsi terpilih saat ini."
            "local" -> "Tidak ada peringatan dini BMKG untuk kabupaten/kota saat ini."
            else -> if (villageName.isNotBlank()) "Kondisi aman. Tidak ada peringatan dini cuaca ekstrem BMKG untuk wilayah $villageName saat ini." else "Kondisi aman. Tidak ada peringatan dini cuaca ekstrem BMKG untuk wilayah Desa/Kelurahan Anda saat ini."
        }
    }

    private fun activeWeatherAlertStatus(mode: String, state: JSONObject): String {
        val villageName = getVillageDisplayName(state)
        return when (normalizeWarningMode(mode)) {
            "national" -> "Peringatan Dini Nasional"
            "province" -> "Peringatan Dini Provinsi"
            "local" -> "Peringatan Dini Kabupaten/Kota"
            else -> if (villageName.isNotBlank()) "Peringatan Dini Cuaca $villageName" else "Peringatan Dini Cuaca Desa"
        }
    }

    private fun activeWeatherAlertMessage(mode: String, state: JSONObject): String {
        val villageName = getVillageDisplayName(state)
        return when (normalizeWarningMode(mode)) {
            "national" -> "Peringatan dini cuaca nasional BMKG aktif."
            "province" -> "Peringatan dini cuaca provinsi BMKG aktif."
            "local" -> "Peringatan dini cuaca kabupaten/kota BMKG aktif."
            else -> if (villageName.isNotBlank()) "Ada peringatan dini cuaca ekstrem BMKG terdeteksi untuk wilayah $villageName!" else "Ada peringatan dini cuaca ekstrem BMKG terdeteksi untuk wilayah Desa/Kelurahan Anda!"
        }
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
        val joined = cleaned.joinToString(" ")
        return parseBmkgRealtimeActivityText(joined)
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

    private fun formatIsoDateTimeCompat(date: Date, timeZone: TimeZone): String {
        val base = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US).apply {
            this.timeZone = timeZone
        }.format(date)

        val offsetMs = timeZone.getOffset(date.time)
        val sign = if (offsetMs >= 0) "+" else "-"
        val absOffsetMs = kotlin.math.abs(offsetMs)
        val hours = absOffsetMs / (60 * 60 * 1000)
        val minutes = (absOffsetMs / (60 * 1000)) % 60
        return "$base$sign%02d:%02d".format(Locale.US, hours, minutes)
    }

    private fun parseIsoDateTimeCompat(rawValue: String): Long {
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

    private fun normalizeIsoDateTimeOffset(rawValue: String): String {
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

    private fun normalizeAdm4Code(input: String): String {
        val text = input.trim()
        if (text.isBlank() || text == "0") return "0"
        val fromUrl = Regex("""[?&]adm4=([0-9]{2}\.[0-9]{2}\.[0-9]{2}\.[0-9]{4})""", RegexOption.IGNORE_CASE).find(text)?.groupValues?.getOrNull(1)
        if (!fromUrl.isNullOrBlank()) return fromUrl
        val code = Regex("""\b[0-9]{2}\.[0-9]{2}\.[0-9]{2}\.[0-9]{4}\b""").find(text)?.value
        return code ?: "0"
    }

    private fun requireBmkgUrl(endpoint: String) {
        val url = try {
            URL(endpoint)
        } catch (_: Exception) {
            throw IllegalArgumentException("Endpoint BMKG tidak valid")
        }
        val protocol = url.protocol.lowercase(Locale.US)
        if (protocol != "https") throw IllegalArgumentException("Endpoint BMKG wajib menggunakan HTTPS")
        val host = url.host.trim().trimEnd('.').lowercase(Locale.US)
        val isOfficialBmkgHost = host == "bmkg.go.id" || host.endsWith(".bmkg.go.id")
        if (!isOfficialBmkgHost) throw IllegalArgumentException("Endpoint harus domain resmi BMKG")
    }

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

    private fun normalizeTemperature(value: Any?): String {
        if (value == null) return "--°C"
        val raw = value.toString().trim()
        if (raw.isBlank()) return "--°C"
        if (raw.contains("°")) return raw
        val number = raw.toDoubleOrNull()
        return if (number != null) "${number.roundToInt()}°C" else raw
    }

    private fun mapWeatherIcon(condition: String): String {
        val text = condition.lowercase(Locale.US)
        return when {
            text.contains("hujan") || text.contains("rain") -> "🌧"
            text.contains("badai") || text.contains("storm") -> "⛈"
            text.contains("awan") || text.contains("cloud") -> "☁"
            text.contains("cerah") || text.contains("clear") || text.contains("sun") -> "☀"
            else -> "☁"
        }
    }

    private fun httpGet(endpoint: String): String {
        return httpGetText(endpoint, "application/json")
    }

    private fun httpGetText(endpoint: String, accept: String): String {
        val connection = (URL(endpoint).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = HTTP_TIMEOUT_MS
            readTimeout = HTTP_TIMEOUT_MS
            useCaches = false
            setRequestProperty("Accept", accept)
            setRequestProperty("Cache-Control", "no-cache, no-store, max-age=0")
            setRequestProperty("Pragma", "no-cache")
            setRequestProperty("User-Agent", "DesaInfoDigital/1.0 BMKG")
        }
        return readConnection(connection)
    }

    private fun readConnection(connection: HttpURLConnection): String {
        val code = connection.responseCode
        val stream = if (code in 200..299) connection.inputStream else connection.errorStream
        val body = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: ""
        if (code !in 200..299) throw IllegalStateException("HTTP $code: $body")
        return body
    }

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
