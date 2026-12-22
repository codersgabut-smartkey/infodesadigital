package id.sarama.infoboard.server

import id.sarama.infoboard.data.AppStateRepository
import org.json.JSONObject

class BackupRoutes(
    private val repository: AppStateRepository,
    private val downloadKeyManager: DownloadKeyManager
) {
    fun createBackupResponse(): JSONObject {
        val file = repository.createBackup()
        val downloadKey = downloadKeyManager.createDownloadKey(file.name)
        return JSONObject()
            .put("ok", true)
            .put("fileName", file.name)
            .put("downloadUrl", "/api/download-backup?file=${urlEncode(file.name)}&key=${urlEncode(downloadKey)}")
            .put("message", "Backup lokal ZIP dibuat dan siap diunduh.")
    }

    fun resolveBackupDownload(query: Map<String, String>): BackupDownloadResult {
        val name = query["file"] ?: ""
        val key = query["key"] ?: ""

        if (name.isBlank() || key.isBlank()) return BackupDownloadResult.InvalidRequest
        if (!downloadKeyManager.isValidDownloadKey(key, name)) return BackupDownloadResult.Unauthorized

        val file = repository.backupFile(name)
        if (file == null || !file.exists()) return BackupDownloadResult.NotFound

        val bytes = file.readBytes()
        downloadKeyManager.consumeDownloadKey(key)

        return BackupDownloadResult.FileContent(
            fileName = file.name,
            bytes = bytes
        )
    }

    fun restoreResponse(body: String): JSONObject {
        val state = repository.restoreFromJson(body)
        return JSONObject()
            .put("ok", true)
            .put("state", JSONObject(state))
    }

    private fun urlEncode(value: String): String {
        return java.net.URLEncoder.encode(value, "UTF-8")
    }
}

sealed class BackupDownloadResult {
    object InvalidRequest : BackupDownloadResult()
    object Unauthorized : BackupDownloadResult()
    object NotFound : BackupDownloadResult()

    class FileContent(
        val fileName: String,
        val bytes: ByteArray
    ) : BackupDownloadResult()
}
