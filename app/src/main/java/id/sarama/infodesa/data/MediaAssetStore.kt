package id.sarama.infodesa.data

import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.util.Locale
import java.util.UUID

internal data class CleanupStats(val deletedCount: Int, val deletedBytes: Long)
internal data class AssetReferenceSnapshot(val referencedCount: Int, val unusedManagedCount: Int, val unusedManagedBytes: Long)

internal class MediaAssetStore(
    private val filesDir: File,
    val userAssetsDir: File
) {
    private val tag = "MediaAssetStore"

    fun ensureDir() {
        if (!userAssetsDir.exists()) userAssetsDir.mkdirs()
    }

    fun userAssetFile(name: String): File? {
        if (name.isBlank() || name.contains("..") || name.contains('/') || name.contains('\\')) return null
        return File(userAssetsDir, name).takeIf { it.canonicalPath.startsWith(userAssetsDir.canonicalPath) }
    }

    fun saveLogoImage(rawJson: String): JSONObject {
        ensureDir()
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
        val target = writeAtomic(uniqueName("logo", uploaded.extension), uploaded.bytes)
        val url = "/user-assets/${target.name}?v=${System.currentTimeMillis()}"
        return JSONObject()
            .put("ok", true)
            .put("url", url)
            .put("fileName", target.name)
            .put("bytes", uploaded.bytes.size)
    }

    fun saveNewsImage(rawJson: String): JSONObject {
        ensureDir()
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
        val target = writeAtomic(uniqueName("news", uploaded.extension), uploaded.bytes)
        val url = "/user-assets/${target.name}?v=${System.currentTimeMillis()}"
        return JSONObject()
            .put("ok", true)
            .put("url", url)
            .put("fileName", target.name)
            .put("bytes", uploaded.bytes.size)
    }

    fun saveLeaderPhoto(rawJson: String): JSONObject {
        ensureDir()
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
        val target = writeAtomic(uniqueName("leader", uploaded.extension), uploaded.bytes)
        val url = "/user-assets/${target.name}?v=${System.currentTimeMillis()}"
        return JSONObject()
            .put("ok", true)
            .put("url", url)
            .put("fileName", target.name)
            .put("bytes", uploaded.bytes.size)
    }

    fun saveOfficialPhoto(rawJson: String): JSONObject {
        ensureDir()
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
        val target = writeAtomic(uniqueName("official", uploaded.extension), uploaded.bytes)
        val url = "/user-assets/${target.name}?v=${System.currentTimeMillis()}"
        return JSONObject()
            .put("ok", true)
            .put("url", url)
            .put("fileName", target.name)
            .put("bytes", uploaded.bytes.size)
    }

    fun cleanupUnused(state: JSONObject, collectStats: Boolean = false): CleanupStats {
        if (!userAssetsDir.exists()) return CleanupStats(0, 0L)
        val keep = mutableSetOf<String>()
        collectReferences(state, keep)
        var deletedCount = 0
        var deletedBytes = 0L
        userAssetsDir.listFiles()?.filter { it.isFile }?.forEach { file ->
            if (file.name !in keep && isManagedAsset(file.name)) {
                val bytes = file.length()
                if (file.delete()) {
                    deletedCount += 1
                    deletedBytes += bytes
                } else if (collectStats) {
                    Log.w(tag, "Gagal menghapus asset tidak terpakai: ${file.name}")
                }
            }
        }
        return CleanupStats(deletedCount, deletedBytes)
    }

    fun referenceSnapshot(state: JSONObject, assetFiles: List<File>): AssetReferenceSnapshot {
        val keep = mutableSetOf<String>()
        collectReferences(state, keep)
        var unusedCount = 0
        var unusedBytes = 0L
        assetFiles.forEach { file ->
            if (file.name !in keep && isManagedAsset(file.name)) {
                unusedCount += 1
                unusedBytes += file.length()
            }
        }
        return AssetReferenceSnapshot(keep.size, unusedCount, unusedBytes)
    }

    fun cleanupTemporaryRestoreFolders(): Int {
        var deleted = 0
        filesDir.listFiles()?.filter { it.isDirectory }?.forEach { dir ->
            if (dir.name.startsWith("user-assets-restore-") || dir.name.startsWith("user-assets-before-restore-")) {
                if (dir.deleteRecursively()) deleted += 1
            }
        }
        return deleted
    }

    fun wipeAll() {
        if (!userAssetsDir.exists()) return
        userAssetsDir.listFiles()?.filter { it.isFile }?.forEach { file ->
            if (!file.delete()) Log.w(tag, "Gagal menghapus asset user saat reset: ${file.name}")
        }
    }

    private fun uniqueName(prefix: String, extension: String): String {
        val cleanPrefix = prefix.replace(Regex("[^A-Za-z0-9_-]"), "").ifBlank { "asset" }
        val cleanExtension = extension.lowercase(Locale.US).replace(Regex("[^a-z0-9]"), "").ifBlank { "bin" }
        val suffix = UUID.randomUUID().toString().replace("-", "").take(10)
        return "$cleanPrefix-${System.currentTimeMillis()}-$suffix.$cleanExtension"
    }

    private fun writeAtomic(fileName: String, bytes: ByteArray): File {
        ensureDir()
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

    private fun collectReferences(value: Any?, keep: MutableSet<String>) {
        when (value) {
            is JSONObject -> {
                val keys = value.keys()
                while (keys.hasNext()) collectReferences(value.opt(keys.next()), keep)
            }
            is JSONArray -> {
                for (i in 0 until value.length()) collectReferences(value.opt(i), keep)
            }
            is String -> extractFileName(value)?.let { keep.add(it) }
        }
    }

    private fun extractFileName(rawValue: String): String? {
        val value = rawValue.trim()
        if (!value.startsWith("/user-assets/")) return null
        val fileName = value.removePrefix("/user-assets/").substringBefore('?').substringBefore('#')
        if (fileName.isBlank()) return null
        if (fileName.contains("..") || fileName.contains('/') || fileName.contains('\\') || fileName.contains('\u0000')) return null
        return if (Regex("^[A-Za-z0-9._-]+$").matches(fileName)) fileName else null
    }

    private fun isManagedAsset(name: String): Boolean {
        return name.startsWith("news-") ||
            name.startsWith("logo-") ||
            name.startsWith("leader-") ||
            name.startsWith("official-") ||
            name.startsWith("logo-current.") ||
            name.startsWith("leader-current.") ||
            name.startsWith("official-current.")
    }

    companion object {
        const val MAX_LOGO_BYTES = 1536 * 1024
        const val LOGO_TARGET_MAX_WIDTH = 512
        const val LOGO_TARGET_MAX_HEIGHT = 512
        const val MAX_NEWS_IMAGE_BYTES = 3 * 1024 * 1024
        const val NEWS_IMAGE_TARGET_MAX_WIDTH = 1280
        const val NEWS_IMAGE_TARGET_MAX_HEIGHT = 720
        const val MAX_PERSON_PHOTO_SOURCE_BYTES = 8 * 1024 * 1024
        const val MAX_PERSON_PHOTO_OUTPUT_BYTES = 700 * 1024
        const val PERSON_PHOTO_TARGET_MAX_WIDTH = 640
        const val PERSON_PHOTO_TARGET_MAX_HEIGHT = 800
        const val PERSON_PHOTO_WEBP_QUALITY = 80
    }
}
