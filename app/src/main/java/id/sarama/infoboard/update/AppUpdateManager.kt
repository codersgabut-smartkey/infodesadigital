package id.sarama.infoboard.update

import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.Locale

internal class AppUpdateManager(private val context: Context) {
    private val packageName = context.packageName

    fun currentVersionInfo(): JSONObject {
        val info = installedPackageInfo()
        val versionCode = packageVersionCode(info)
        val versionName = info?.versionName ?: "unknown"
        val pendingFile = UpdateApkProvider.pendingApkFile(context)
        val pending = if (pendingFile.isFile) {
            val archive = archivePackageInfo(pendingFile)
            if (archive != null && archive.packageName == packageName) {
                JSONObject()
                    .put("exists", true)
                    .put("fileName", pendingFile.name)
                    .put("bytes", pendingFile.length())
                    .put("versionName", archive.versionName ?: "")
                    .put("versionCode", packageVersionCode(archive))
            } else {
                JSONObject().put("exists", false)
            }
        } else {
            JSONObject().put("exists", false)
        }

        val canInstall = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.packageManager.canRequestPackageInstalls()
        } else {
            true
        }

        return JSONObject()
            .put("ok", true)
            .put("packageName", packageName)
            .put("versionName", versionName)
            .put("versionCode", versionCode)
            .put("canRequestPackageInstalls", canInstall)
            .put("defaultManifestUrl", DEFAULT_GITHUB_RELEASE_URL)
            .put("pending", pending)
    }

    fun saveAndValidateUploadedApk(
        input: InputStream,
        contentLength: Long,
        expectedSha256: String = "",
        allowSameOrDowngrade: Boolean = false,
        launchNow: Boolean = true
    ): JSONObject {
        if (contentLength <= 0L) throw IllegalArgumentException("File APK kosong.")
        if (contentLength > MAX_APK_BYTES) {
            throw IllegalArgumentException("Ukuran file APK melebihi batas ${MAX_APK_BYTES / (1024L * 1024L)} MB.")
        }

        val updatesDir = UpdateApkProvider.updatesDir(context)
        val tempFile = File(updatesDir, "${UpdateApkProvider.PENDING_APK_NAME}.tmp")
        val targetFile = UpdateApkProvider.pendingApkFile(context)
        if (tempFile.exists()) tempFile.delete()

        val sha256 = copyBoundedAndHash(input, tempFile, contentLength)
        return finalizeAndOptionallyInstall(tempFile, targetFile, sha256, expectedSha256, allowSameOrDowngrade, launchNow)
    }

    fun checkOnlineUpdate(rawManifestUrl: String): JSONObject {
        val urlText = rawManifestUrl.trim().ifBlank { DEFAULT_GITHUB_RELEASE_URL }
        requireHttpsUrl(urlText, "URL cek update wajib menggunakan HTTPS.")

        val currentCode = packageVersionCode(installedPackageInfo())
        val currentName = installedPackageInfo()?.versionName ?: ""

        val parsed = if (isDirectGithubReleasesUrl(urlText)) {
            fetchGithubReleaseDirect(urlText)
        } else {
            val raw = httpGetString(urlText)
            val json = JSONObject(raw)
            if (json.has("tag_name") && json.has("assets")) {
                parseGithubReleaseManifest(json)
            } else {
                parseCustomJsonManifest(json)
            }
        }

        val remoteCode = parsed.optLong("versionCode", 0L)
        val remoteName = parsed.optString("versionName", "")
        val hasUpdate = if (remoteCode > 0L) {
            remoteCode > currentCode
        } else {
            remoteName.isNotBlank() && compareSemanticVersion(remoteName, currentName) > 0
        }

        return JSONObject()
            .put("ok", true)
            .put("currentVersionName", currentName)
            .put("currentVersionCode", currentCode)
            .put("hasUpdate", hasUpdate)
            .put("manifestUrl", urlText)
            .put("latest", parsed)
            .put(
                "message",
                if (hasUpdate) "Update tersedia: versi ${remoteName.ifBlank { remoteCode.toString() }}."
                else "Aplikasi sudah menggunakan versi terbaru ($currentName)."
            )
    }

    fun downloadAndInstallOnline(
        apkUrl: String,
        expectedSha256: String = "",
        allowSameOrDowngrade: Boolean = false
    ): JSONObject {
        val cleanUrl = apkUrl.trim()
        requireHttpsUrl(cleanUrl, "URL download APK wajib menggunakan HTTPS.")

        val updatesDir = UpdateApkProvider.updatesDir(context)
        val tempFile = File(updatesDir, "${UpdateApkProvider.PENDING_APK_NAME}.tmp")
        val targetFile = UpdateApkProvider.pendingApkFile(context)
        if (tempFile.exists()) tempFile.delete()

        val sha256 = downloadApkWithRedirects(cleanUrl, tempFile)
        return finalizeAndOptionallyInstall(tempFile, targetFile, sha256, expectedSha256, allowSameOrDowngrade, launchNow = true)
    }

    fun launchInstaller(): JSONObject {
        val apkFile = UpdateApkProvider.pendingApkFile(context)
        if (!apkFile.isFile || !apkFile.canRead()) {
            throw IllegalArgumentException("Belum ada file APK update yang siap dipasang.")
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !context.packageManager.canRequestPackageInstalls()) {
            val settingsIntent = Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:$packageName")
            ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            try {
                context.startActivity(settingsIntent)
            } catch (_: Exception) {
                // Keep returning clear instruction even if TV settings screen is restricted.
            }
            return JSONObject()
                .put("ok", false)
                .put("permissionRequired", true)
                .put(
                    "message",
                    "APK tersimpan, tetapi izin 'Install unknown apps' untuk Info Desa Digital belum aktif. Aktifkan di pengaturan TV lalu tekan Pasang Update."
                )
        }

        val apkUri = UpdateApkProvider.contentUri(context)
        val installIntent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(apkUri, UpdateApkProvider.APK_MIME_TYPE)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(installIntent)
        return JSONObject()
            .put("ok", true)
            .put("launched", true)
            .put("message", "Dialog instalasi update dibuka di layar TV. Pilih Install / Update untuk melanjutkan.")
    }

    private fun finalizeAndOptionallyInstall(
        tempFile: File,
        targetFile: File,
        sha256: String,
        expectedSha256: String,
        allowSameOrDowngrade: Boolean,
        launchNow: Boolean
    ): JSONObject {
        val expected = expectedSha256.trim().removePrefix("sha256:").lowercase(Locale.US)
        if (expected.isNotBlank() && sha256.lowercase(Locale.US) != expected) {
            tempFile.delete()
            throw IllegalArgumentException("Checksum SHA-256 APK tidak cocok. File ditolak demi keamanan.")
        }

        if (!hasZipMagic(tempFile)) {
            tempFile.delete()
            throw IllegalArgumentException("File bukan arsip APK/ZIP yang valid.")
        }

        val archiveInfo = archivePackageInfo(tempFile)
        if (archiveInfo == null) {
            tempFile.delete()
            throw IllegalArgumentException("Metadata APK tidak bisa dibaca. Pastikan file APK tidak rusak.")
        }

        if (archiveInfo.packageName != packageName) {
            tempFile.delete()
            throw IllegalArgumentException(
                "Package APK tidak cocok (${archiveInfo.packageName}). Hanya APK '$packageName' yang diizinkan."
            )
        }

        verifyMatchingSignature(archiveInfo)

        val currentCode = packageVersionCode(installedPackageInfo())
        val nextCode = packageVersionCode(archiveInfo)
        val nextName = archiveInfo.versionName ?: ""
        if (!allowSameOrDowngrade && nextCode < currentCode) {
            tempFile.delete()
            throw IllegalArgumentException(
                "Versi APK lebih lama (versionCode $nextCode < $currentCode). Aktifkan opsi paksa bila memang ingin downgrade."
            )
        }

        if (targetFile.exists() && !targetFile.delete()) {
            tempFile.delete()
            throw IllegalStateException("Gagal mengganti file APK update sebelumnya.")
        }
        if (!tempFile.renameTo(targetFile)) {
            tempFile.delete()
            throw IllegalStateException("Gagal menyimpan file APK update.")
        }

        val installResult = if (launchNow) launchInstaller() else JSONObject().put("ok", true).put("launched", false)
        return JSONObject()
            .put("ok", installResult.optBoolean("ok", true))
            .put("permissionRequired", installResult.optBoolean("permissionRequired", false))
            .put("launched", installResult.optBoolean("launched", false))
            .put("sha256", sha256)
            .put("bytes", targetFile.length())
            .put("nextVersionName", nextName)
            .put("nextVersionCode", nextCode)
            .put("currentVersionCode", currentCode)
            .put(
                "message",
                if (installResult.optBoolean("launched", false)) {
                    "APK v$nextName ($nextCode) valid. Dialog instalasi dibuka di layar TV."
                } else {
                    installResult.optString("message", "APK v$nextName ($nextCode) berhasil divalidasi dan disimpan.")
                }
            )
    }

    @Suppress("DEPRECATION")
    private fun verifyMatchingSignature(archiveInfo: PackageInfo) {
        val installed = installedPackageInfo() ?: return
        val installedSigs = installed.signatures ?: return
        val archiveSigs = archiveInfo.signatures
        if (installedSigs.isEmpty()) return
        if (archiveSigs == null || archiveSigs.isEmpty()) {
            throw IllegalArgumentException("File APK tidak memiliki tanda tangan (unsigned APK).")
        }
        val installedSet = installedSigs.map { it.toCharsString() }.toSet()
        val archiveSet = archiveSigs.map { it.toCharsString() }.toSet()
        if (installedSet != archiveSet) {
            throw IllegalArgumentException("Signature APK berbeda dengan aplikasi terpasang. Gunakan APK dengan keystore yang sama.")
        }
    }

    @Suppress("DEPRECATION")
    private fun installedPackageInfo(): PackageInfo? {
        return try {
            context.packageManager.getPackageInfo(packageName, PackageManager.GET_SIGNATURES)
        } catch (_: Exception) {
            null
        }
    }

    @Suppress("DEPRECATION")
    private fun archivePackageInfo(apkFile: File): PackageInfo? {
        return try {
            context.packageManager.getPackageArchiveInfo(apkFile.absolutePath, PackageManager.GET_SIGNATURES)
        } catch (_: Exception) {
            null
        }
    }

    @Suppress("DEPRECATION")
    private fun packageVersionCode(info: PackageInfo?): Long {
        if (info == null) return 0L
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) info.longVersionCode else info.versionCode.toLong()
    }

    private fun isDirectGithubReleasesUrl(urlText: String): Boolean {
        return try {
            val url = URL(urlText)
            url.host.equals("github.com", ignoreCase = true) &&
                url.path.contains("/releases", ignoreCase = true)
        } catch (_: Exception) {
            false
        }
    }

    private fun fetchGithubReleaseDirect(urlText: String): JSONObject {
        val cleanUrl = urlText.trimEnd('/')
        val resolvedTagUrl = resolveFinalUrl(cleanUrl)
        val tagMatch = Regex("""github\.com/([^/]+/[^/]+)/releases/tag/([^/?#]+)""", RegexOption.IGNORE_CASE)
            .find(resolvedTagUrl)
            ?: throw IllegalStateException("Tidak menemukan tag release terbaru dari GitHub Releases.")

        val repoPath = tagMatch.groupValues[1]
        val tag = tagMatch.groupValues[2]
        val cleanVersion = tag.removePrefix("v").removePrefix("V")

        // Fetch GitHub's public expanded_assets HTML (no API, no rate limit).
        val assetsUrl = "https://github.com/$repoPath/releases/expanded_assets/$tag"
        val assetsHtml = httpGetHtml(assetsUrl)
        val apkHrefMatch = Regex("""href="(/$repoPath/releases/download/[^"]+\.apk)"""", RegexOption.IGNORE_CASE)
            .find(assetsHtml)
            ?: throw IllegalStateException("File .apk tidak ditemukan pada release $tag.")

        val apkPath = apkHrefMatch.groupValues[1]
        val apkUrl = "https://github.com$apkPath"
        val apkName = apkPath.substringAfterLast('/')

        // Optional: extract SHA-256 checksum & versionCode from release page body if present.
        val releasePageHtml = try { httpGetHtml(resolvedTagUrl) } catch (_: Exception) { "" }
        val shaMatch = Regex("""SHA-256[^0-9a-fA-F]{0,30}([0-9a-fA-F]{64})""").find(releasePageHtml)
        val sha256 = shaMatch?.groupValues?.getOrNull(1)?.lowercase(Locale.US).orEmpty()
        val versionCodeMatch = Regex("""versionCode\s*[:= ]\s*(\d+)""", RegexOption.IGNORE_CASE).find(releasePageHtml)
        val versionCode = versionCodeMatch?.groupValues?.getOrNull(1)?.toLongOrNull() ?: 0L

        return JSONObject()
            .put("versionName", cleanVersion.ifBlank { tag })
            .put("versionCode", versionCode)
            .put("apkName", apkName)
            .put("apkUrl", apkUrl)
            .put("apkSize", 0L)
            .put("sha256", sha256)
            .put("changelog", "Release $tag dari GitHub Releases ($repoPath)")
            .put("publishedAt", "")
            .put("releaseUrl", resolvedTagUrl)
    }

    private fun resolveFinalUrl(urlText: String): String {
        var currentUrl = urlText
        repeat(5) {
            val connection = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
                requestMethod = "HEAD"
                connectTimeout = 10_000
                readTimeout = 12_000
                useCaches = false
                instanceFollowRedirects = false
                setRequestProperty("User-Agent", "InfoDesaDigital-Updater/1.0")
            }
            try {
                val code = connection.responseCode
                if (code in 300..399) {
                    val location = connection.getHeaderField("Location")
                    if (location.isNullOrBlank()) return currentUrl
                    currentUrl = URL(URL(currentUrl), location).toString()
                    requireHttpsUrl(currentUrl, "Redirect URL release wajib HTTPS.")
                    return@repeat
                }
                return currentUrl
            } finally {
                connection.disconnect()
            }
        }
        return currentUrl
    }

    private fun httpGetHtml(urlText: String): String {
        var currentUrl = urlText
        repeat(4) {
            val connection = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 10_000
                readTimeout = 15_000
                useCaches = false
                instanceFollowRedirects = false
                setRequestProperty("Accept", "text/html,application/xhtml+xml")
                setRequestProperty("User-Agent", "InfoDesaDigital-Updater/1.0")
            }
            try {
                val code = connection.responseCode
                if (code in 300..399) {
                    val location = connection.getHeaderField("Location")
                    if (location.isNullOrBlank()) throw IllegalStateException("Redirect tanpa Location.")
                    currentUrl = URL(URL(currentUrl), location).toString()
                    requireHttpsUrl(currentUrl, "Redirect URL update wajib HTTPS.")
                    return@repeat
                }
                val stream = if (code in 200..299) connection.inputStream else connection.errorStream
                val body = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
                if (code !in 200..299) throw IllegalStateException("Server GitHub HTTP $code.")
                return body
            } finally {
                connection.disconnect()
            }
        }
        throw IllegalStateException("Terlalu banyak redirect saat membaca GitHub Releases.")
    }

    private fun parseGithubReleaseManifest(json: JSONObject): JSONObject {
        val tag = json.optString("tag_name", "").trim()
        val cleanVersion = tag.removePrefix("v").removePrefix("V")
        val assets = json.optJSONArray("assets")
        var apkUrl = ""
        var apkName = ""
        var sha256 = ""
        var apkSize = 0L
        if (assets != null) {
            for (i in 0 until assets.length()) {
                val asset = assets.optJSONObject(i) ?: continue
                val name = asset.optString("name", "")
                if (name.endsWith(".apk", ignoreCase = true)) {
                    apkName = name
                    apkUrl = asset.optString("browser_download_url", "")
                    apkSize = asset.optLong("size", 0L)
                    sha256 = asset.optString("digest", "").removePrefix("sha256:")
                    break
                }
            }
        }
        return JSONObject()
            .put("versionName", cleanVersion.ifBlank { tag })
            .put("versionCode", json.optLong("versionCode", 0L))
            .put("apkName", apkName)
            .put("apkUrl", apkUrl)
            .put("apkSize", apkSize)
            .put("sha256", sha256)
            .put("changelog", json.optString("body", "").take(600))
            .put("publishedAt", json.optString("published_at", ""))
            .put("releaseUrl", json.optString("html_url", ""))
    }

    private fun parseCustomJsonManifest(json: JSONObject): JSONObject {
        return JSONObject()
            .put("versionName", json.optString("versionName", json.optString("version", "")).trim())
            .put("versionCode", json.optLong("versionCode", 0L))
            .put("apkName", json.optString("apkName", ""))
            .put("apkUrl", json.optString("apkUrl", json.optString("url", "")).trim())
            .put("apkSize", json.optLong("apkSize", json.optLong("size", 0L)))
            .put("sha256", json.optString("sha256", "").trim().removePrefix("sha256:"))
            .put("changelog", json.optString("changelog", json.optString("notes", "")).take(600))
            .put("publishedAt", json.optString("publishedAt", ""))
            .put("releaseUrl", json.optString("releaseUrl", ""))
    }

    private fun compareSemanticVersion(a: String, b: String): Int {
        val pa = a.removePrefix("v").removePrefix("V").split('.').map { it.takeWhile(Char::isDigit).toIntOrNull() ?: 0 }
        val pb = b.removePrefix("v").removePrefix("V").split('.').map { it.takeWhile(Char::isDigit).toIntOrNull() ?: 0 }
        val maxLen = maxOf(pa.size, pb.size)
        for (i in 0 until maxLen) {
            val va = pa.getOrElse(i) { 0 }
            val vb = pb.getOrElse(i) { 0 }
            if (va != vb) return va.compareTo(vb)
        }
        return 0
    }

    private fun copyBoundedAndHash(input: InputStream, target: File, expectedLength: Long): String {
        val digest = MessageDigest.getInstance("SHA-256")
        val buffer = ByteArray(32 * 1024)
        var total = 0L
        FileOutputStream(target, false).use { out ->
            while (total < expectedLength) {
                val toRead = minOf(buffer.size.toLong(), expectedLength - total).toInt()
                val read = input.read(buffer, 0, toRead)
                if (read < 0) break
                if (read == 0) continue
                out.write(buffer, 0, read)
                digest.update(buffer, 0, read)
                total += read.toLong()
            }
            out.fd.sync()
        }
        if (total != expectedLength) {
            target.delete()
            throw IllegalArgumentException("Upload APK tidak lengkap ($total / $expectedLength byte).")
        }
        return digest.digest().joinToString("") { "%02x".format(it) }
    }

    private fun hasZipMagic(file: File): Boolean {
        if (file.length() < 4L) return false
        file.inputStream().use { stream ->
            val header = ByteArray(4)
            if (stream.read(header) != 4) return false
            return header[0] == 0x50.toByte() &&
                header[1] == 0x4B.toByte() &&
                (header[2] == 0x03.toByte() || header[2] == 0x05.toByte()) &&
                (header[3] == 0x04.toByte() || header[3] == 0x06.toByte())
        }
    }

    private fun requireHttpsUrl(rawUrl: String, message: String) {
        val url = try {
            URL(rawUrl)
        } catch (_: Exception) {
            throw IllegalArgumentException("Format URL tidak valid.")
        }
        if (!url.protocol.equals("https", ignoreCase = true)) {
            throw IllegalArgumentException(message)
        }
    }

    private fun httpGetString(urlText: String): String {
        var currentUrl = urlText
        repeat(4) {
            val connection = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 10_000
                readTimeout = 15_000
                useCaches = false
                instanceFollowRedirects = false
                setRequestProperty("Accept", "application/json, application/vnd.github+json")
                setRequestProperty("User-Agent", "InfoDesaDigital-Updater/1.0")
            }
            try {
                val code = connection.responseCode
                if (code in 300..399) {
                    val location = connection.getHeaderField("Location")
                    if (location.isNullOrBlank()) throw IllegalStateException("Redirect tanpa Location.")
                    currentUrl = URL(URL(currentUrl), location).toString()
                    requireHttpsUrl(currentUrl, "Redirect URL update wajib HTTPS.")
                    return@repeat
                }
                val stream = if (code in 200..299) connection.inputStream else connection.errorStream
                val body = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
                if (code !in 200..299) throw IllegalStateException("Server update HTTP $code.")
                return body
            } finally {
                connection.disconnect()
            }
        }
        throw IllegalStateException("Terlalu banyak redirect saat mengecek update.")
    }

    private fun downloadApkWithRedirects(urlText: String, target: File): String {
        var currentUrl = urlText
        repeat(5) {
            val connection = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 12_000
                readTimeout = 60_000
                useCaches = false
                instanceFollowRedirects = false
                setRequestProperty("User-Agent", "InfoDesaDigital-Updater/1.0")
            }
            try {
                val code = connection.responseCode
                if (code in 300..399) {
                    val location = connection.getHeaderField("Location")
                    if (location.isNullOrBlank()) throw IllegalStateException("Redirect download APK tanpa Location.")
                    currentUrl = URL(URL(currentUrl), location).toString()
                    requireHttpsUrl(currentUrl, "Redirect download APK wajib HTTPS.")
                    return@repeat
                }
                if (code !in 200..299) throw IllegalStateException("Gagal download APK (HTTP $code).")
                val digest = MessageDigest.getInstance("SHA-256")
                val buffer = ByteArray(32 * 1024)
                var total = 0L
                connection.inputStream.use { input ->
                    FileOutputStream(target, false).use { out ->
                        while (true) {
                            val read = input.read(buffer)
                            if (read < 0) break
                            total += read.toLong()
                            if (total > MAX_APK_BYTES) {
                                throw IllegalArgumentException(
                                    "Ukuran APK yang diunduh melebihi batas ${MAX_APK_BYTES / (1024L * 1024L)} MB."
                                )
                            }
                            out.write(buffer, 0, read)
                            digest.update(buffer, 0, read)
                        }
                        out.fd.sync()
                    }
                }
                if (total <= 0L) throw IllegalStateException("File APK yang diunduh kosong.")
                return digest.digest().joinToString("") { "%02x".format(it) }
            } finally {
                connection.disconnect()
            }
        }
        throw IllegalStateException("Terlalu banyak redirect saat mengunduh APK.")
    }

    companion object {
        const val MAX_APK_BYTES = 120L * 1024L * 1024L
        const val DEFAULT_GITHUB_RELEASE_URL = "https://github.com/codersgabut-smartkey/infodesadigital/releases/latest"
    }
}
