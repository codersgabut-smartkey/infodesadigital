package id.sarama.infodesa.data

import java.io.ByteArrayOutputStream
import java.io.File
import java.util.Locale
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream

internal data class RestoreAsset(val fileName: String, val bytes: ByteArray)

internal object BackupRestoreValidator {
    const val RESTORE_TOTAL_UNCOMPRESSED_MAX_BYTES = 50L * 1024L * 1024L
    const val RESTORE_ZIP_MAX_ENTRIES = 200
    const val RESTORE_ENTRY_MAX_BYTES = 10L * 1024L * 1024L
    const val RESTORE_STATE_JSON_MAX_BYTES = 2L * 1024L * 1024L
    const val RESTORE_USER_ASSET_MAX_BYTES = 5L * 1024L * 1024L
    private val RESTORE_ALLOWED_ASSET_EXTENSIONS = setOf("png", "jpg", "jpeg", "webp")

    fun validateRestoreZipEntryName(rawName: String, isDirectory: Boolean): String {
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

    fun validateRestoreAssetName(fileName: String): String {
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

    fun ensureZipDeclaredSizeAllowed(entry: ZipEntry, limit: Long, name: String) {
        if (entry.size > limit) {
            throw IllegalArgumentException("Entry backup $name melebihi batas ${JsonAndTimeUtils.formatBytes(limit)}")
        }
    }

    fun readZipEntryBytesBounded(
        zip: ZipInputStream,
        name: String,
        entryLimit: Long,
        totalBytes: LongArray
    ): ByteArray {
        val output = ByteArrayOutputStream()
        val buffer = ByteArray(16 * 1024)
        var entryBytes = 0L
        while (true) {
            val read = zip.read(buffer)
            if (read < 0) break
            entryBytes += read.toLong()
            totalBytes[0] += read.toLong()
            if (entryBytes > entryLimit) {
                throw IllegalArgumentException("Entry backup $name melebihi batas ${JsonAndTimeUtils.formatBytes(entryLimit)}")
            }
            if (totalBytes[0] > RESTORE_TOTAL_UNCOMPRESSED_MAX_BYTES) {
                throw IllegalArgumentException(
                    "Total ukuran backup hasil ekstraksi melebihi batas ${JsonAndTimeUtils.formatBytes(RESTORE_TOTAL_UNCOMPRESSED_MAX_BYTES)}"
                )
            }
            output.write(buffer, 0, read)
        }
        return output.toByteArray()
    }

    fun validateRestoreAssetMagic(fileName: String, bytes: ByteArray) {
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

    fun safeRestoreError(e: Exception): String {
        return e.message?.take(180)?.ifBlank { "backup tidak valid" } ?: "backup tidak valid"
    }
}
