package id.sarama.infodesa.data

import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

internal class BackupRestoreService(
    private val filesDir: File,
    val backupDir: File,
    private val mediaStore: MediaAssetStore,
    private val stateReader: () -> JSONObject,
    private val statePreparer: (JSONObject) -> JSONObject,
    private val stateSaver: (JSONObject) -> Unit,
    private val calculatedStateJson: () -> String,
    private val adminPanelStateJson: () -> String
) {
    fun ensureDir() {
        if (!backupDir.exists()) backupDir.mkdirs()
    }

    fun backupFile(name: String): File? {
        if (name.isBlank() || name.contains("..") || name.contains('/') || name.contains('\\')) return null
        return File(backupDir, name).takeIf { it.canonicalPath.startsWith(backupDir.canonicalPath) }
    }

    fun createBackup(): File {
        ensureDir()
        mediaStore.ensureDir()
        val stamp = SimpleDateFormat("yyyyMMdd-HHmmss", Locale.US).format(Date())
        val file = File(backupDir, "desa-backup-$stamp.zip")
        ZipOutputStream(file.outputStream()).use { zip ->
            zip.putNextEntry(ZipEntry("state.json"))
            zip.write(JSONObject(calculatedStateJson()).toString(2).toByteArray(Charsets.UTF_8))
            zip.closeEntry()
            mediaStore.userAssetsDir.listFiles()?.filter { it.isFile }?.sortedBy { it.name }?.forEach { asset ->
                zip.putNextEntry(ZipEntry("user-assets/${asset.name}"))
                zip.write(asset.readBytes())
                zip.closeEntry()
            }
        }
        return file
    }

    fun restoreFromJson(rawJson: String): String {
        val trimmed = rawJson.trim()
        if (trimmed.startsWith("{")) {
            val wrapper = JSONObject(trimmed)
            val dataUrl = wrapper.optString("dataUrl", "")
            if (dataUrl.isNotBlank()) {
                return restoreFromBackupBytes(
                    ImageUploadDecoder.decodeDataUrlBytes(dataUrl),
                    wrapper.optString("fileName", "backup.zip"),
                    wrapper.optString("mime", "")
                )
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
            if (bytes.size > BackupRestoreValidator.RESTORE_STATE_JSON_MAX_BYTES) {
                throw IllegalArgumentException(
                    "Ukuran state JSON melebihi batas ${JsonAndTimeUtils.formatBytes(BackupRestoreValidator.RESTORE_STATE_JSON_MAX_BYTES)}"
                )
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
                    if (entryCount > BackupRestoreValidator.RESTORE_ZIP_MAX_ENTRIES) {
                        throw IllegalArgumentException(
                            "Jumlah entry backup melebihi batas ${BackupRestoreValidator.RESTORE_ZIP_MAX_ENTRIES}"
                        )
                    }

                    val name = BackupRestoreValidator.validateRestoreZipEntryName(entry.name, entry.isDirectory)
                    if (entry.isDirectory) continue

                    when {
                        name == "state.json" -> {
                            if (restoredState != null) throw IllegalArgumentException("Backup ZIP berisi state.json ganda")
                            val entryLimit = minOf(
                                BackupRestoreValidator.RESTORE_ENTRY_MAX_BYTES,
                                BackupRestoreValidator.RESTORE_STATE_JSON_MAX_BYTES
                            )
                            BackupRestoreValidator.ensureZipDeclaredSizeAllowed(entry, entryLimit, name)
                            val content = BackupRestoreValidator.readZipEntryBytesBounded(zip, name, entryLimit, totalBytes)
                            restoredState = JSONObject(String(content, Charsets.UTF_8))
                        }
                        name.startsWith("user-assets/") -> {
                            val fileNameOnly = BackupRestoreValidator.validateRestoreAssetName(name.removePrefix("user-assets/"))
                            if (!restoredAssetNames.add(fileNameOnly)) {
                                throw IllegalArgumentException("Backup ZIP berisi aset ganda: $fileNameOnly")
                            }
                            val entryLimit = minOf(
                                BackupRestoreValidator.RESTORE_ENTRY_MAX_BYTES,
                                BackupRestoreValidator.RESTORE_USER_ASSET_MAX_BYTES
                            )
                            BackupRestoreValidator.ensureZipDeclaredSizeAllowed(entry, entryLimit, name)
                            val content = BackupRestoreValidator.readZipEntryBytesBounded(zip, name, entryLimit, totalBytes)
                            BackupRestoreValidator.validateRestoreAssetMagic(fileNameOnly, content)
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
        val preparedState = statePreparer(state)
        val oldState = stateReader()
        val suffix = "${System.currentTimeMillis()}-${UUID.randomUUID().toString().replace("-", "").take(8)}"
        val tempAssetsDir = File(filesDir, "user-assets-restore-$suffix")
        val backupAssetsDir = File(filesDir, "user-assets-before-restore-$suffix")
        val userAssetsDir = mediaStore.userAssetsDir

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
                stateSaver(preparedState)
                mediaStore.cleanupUnused(preparedState)
                backupAssetsDir.deleteRecursively()
                return adminPanelStateJson()
            } catch (e: Exception) {
                stateSaver(oldState)
                userAssetsDir.deleteRecursively()
                if (backupAssetsDir.exists()) backupAssetsDir.renameTo(userAssetsDir)
                throw e
            }
        } catch (e: Exception) {
            tempAssetsDir.deleteRecursively()
            if (!userAssetsDir.exists() && backupAssetsDir.exists()) backupAssetsDir.renameTo(userAssetsDir)
            throw IllegalArgumentException("Restore backup gagal: ${BackupRestoreValidator.safeRestoreError(e)}", e)
        }
    }

    private fun restoreStateObject(state: JSONObject): String {
        val preparedState = statePreparer(state)
        stateSaver(preparedState)
        mediaStore.cleanupUnused(preparedState)
        return adminPanelStateJson()
    }
}
