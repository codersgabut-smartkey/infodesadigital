package id.sarama.infoboard.server

import android.content.Context
import id.sarama.infoboard.update.AppUpdateManager
import org.json.JSONObject
import java.io.InputStream

internal class UpdateRoutes(context: Context) {
    private val updateManager = AppUpdateManager(context)

    fun info(): JSONObject = updateManager.currentVersionInfo()

    fun checkOnline(rawBody: String): JSONObject {
        val payload = parseJsonOrEmpty(rawBody)
        val manifestUrl = payload.optString("manifestUrl", "")
        return try {
            updateManager.checkOnlineUpdate(manifestUrl)
        } catch (e: Exception) {
            JSONObject().put("ok", false).put("error", e.message ?: "Gagal mengecek update online.")
        }
    }

    fun installOnline(rawBody: String): JSONObject {
        val payload = parseJsonOrEmpty(rawBody)
        val apkUrl = payload.optString("apkUrl", "").trim()
        val sha256 = payload.optString("sha256", "").trim()
        val allowDowngrade = payload.optBoolean("allowDowngrade", false)
        return try {
            updateManager.downloadAndInstallOnline(apkUrl, sha256, allowDowngrade)
        } catch (e: Exception) {
            JSONObject().put("ok", false).put("error", e.message ?: "Gagal mengunduh/memasang APK update.")
        }
    }

    fun installPending(): JSONObject {
        return try {
            updateManager.launchInstaller()
        } catch (e: Exception) {
            JSONObject().put("ok", false).put("error", e.message ?: "Gagal membuka installer APK.")
        }
    }

    fun uploadApkStream(input: InputStream, contentLength: Long, query: Map<String, String>): JSONObject {
        val expectedSha256 = query["sha256"].orEmpty()
        val allowDowngrade = query["allowDowngrade"] == "1" || query["allowDowngrade"].equals("true", ignoreCase = true)
        return try {
            updateManager.saveAndValidateUploadedApk(
                input = input,
                contentLength = contentLength,
                expectedSha256 = expectedSha256,
                allowSameOrDowngrade = allowDowngrade,
                launchNow = true
            )
        } catch (e: Exception) {
            JSONObject().put("ok", false).put("error", e.message ?: "Gagal memvalidasi/menyimpan APK update.")
        }
    }

    private fun parseJsonOrEmpty(raw: String): JSONObject {
        return try {
            if (raw.isBlank()) JSONObject() else JSONObject(raw)
        } catch (_: Exception) {
            JSONObject()
        }
    }
}
