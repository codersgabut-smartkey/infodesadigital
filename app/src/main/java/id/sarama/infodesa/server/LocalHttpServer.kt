package id.sarama.infodesa.server

import android.content.Context
import id.sarama.infodesa.data.AppStateRepository
import id.sarama.infodesa.net.DeviceNetwork
import id.sarama.infodesa.update.AppUpdateManager
import org.json.JSONArray
import org.json.JSONObject
import java.net.ServerSocket
import java.net.Socket
import java.net.SocketTimeoutException
import java.net.URLDecoder
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicLong

class LocalHttpServer(
    private val context: Context,
    private val repository: AppStateRepository,
    private val port: Int = 8080
) {
    private val running = AtomicBoolean(false)
    private var serverSocket: ServerSocket? = null
    private var acceptThread: Thread? = null
    private val executor: ExecutorService = Executors.newFixedThreadPool(MAX_CLIENT_THREADS)
    private val authManager = AuthSessionManager()
    private val downloadKeyManager = DownloadKeyManager()
    private val backupRoutes = BackupRoutes(repository, downloadKeyManager)
    private val bmkgRoutes = BmkgRoutes(context, repository)
    private val updateRoutes = UpdateRoutes(context)
    private val responseWriter = HttpResponseWriter(context, ::runtimeAssetVersion)
    private val bmkgAutoSync = BmkgAutoSyncManager(context, repository, executor) { message ->
        lastError = message
    }
    private val displayCommandSeq = AtomicLong(0L)

    @Volatile
    private var displayCommandAction: String = ""

    @Volatile
    var boundPort: Int = 0
        private set

    @Volatile
    var lastError: String = ""
        private set

    fun start() {
        if (running.getAndSet(true)) return
        try {
            serverSocket = bindServerSocket()
            boundPort = serverSocket?.localPort ?: 0
        } catch (e: Exception) {
            lastError = e.message ?: "Port server gagal dibuka"
            running.set(false)
            return
        }

        acceptThread = Thread {
            try {
                val socketServer = serverSocket ?: return@Thread
                while (running.get()) {
                    val socket = socketServer.accept()
                    socket.soTimeout = SOCKET_TIMEOUT_MS
                    executor.execute { handleClient(socket) }
                }
            } catch (e: Exception) {
                if (running.get()) lastError = e.message ?: "Server berhenti"
                running.set(false)
            }
        }.apply {
            name = "InfoDesaLocalHttpServer"
            isDaemon = true
            start()
        }
        bmkgAutoSync.startScheduler()
    }

    fun stop() {
        running.set(false)
        bmkgAutoSync.stopScheduler()
        try { serverSocket?.close() } catch (_: Exception) {}
        executor.shutdownNow()
        try { executor.awaitTermination(700, TimeUnit.MILLISECONDS) } catch (_: Exception) {}
    }

    private fun bindServerSocket(): ServerSocket {
        var last: Exception? = null
        for (candidate in port..(port + PORT_FALLBACK_RANGE)) {
            try {
                return ServerSocket(candidate).apply { reuseAddress = true }
            } catch (e: Exception) {
                last = e
            }
        }
        throw last ?: IllegalStateException("Tidak ada port lokal tersedia")
    }

    private fun handleClient(socket: Socket) {
        socket.use { client ->
            try {
                val input = client.getInputStream().buffered()
                val requestLine = HttpRequestReader.readAsciiLine(input) ?: return
                val parts = requestLine.split(" ")
                if (parts.size < 2) {
                    responseWriter.sendJson(client, 400, JSONObject().put("ok", false).put("error", "Bad request"))
                    return
                }

                val method = parts[0].uppercase(Locale.US)
                val rawTarget = parts[1]
                val path = URLDecoder.decode(rawTarget.substringBefore("?"), "UTF-8")
                val query = HttpRequestReader.parseQuery(rawTarget.substringAfter("?", ""))

                val headers = mutableMapOf<String, String>()
                while (true) {
                    val line = HttpRequestReader.readAsciiLine(input) ?: break
                    if (line.isEmpty()) break
                    val index = line.indexOf(':')
                    if (index > 0) {
                        headers[line.substring(0, index).lowercase(Locale.US)] = line.substring(index + 1).trim()
                    }
                }

                val declaredBodyBytes = HttpRequestReader.parseContentLength(headers)
                if (declaredBodyBytes == null) {
                    responseWriter.sendJson(client, 400, JSONObject().put("ok", false).put("error", "Content-Length tidak valid"))
                    return
                }

                val maxBodyBytes = maxBodyBytesForRoute(method, path)
                if (declaredBodyBytes > maxBodyBytes) {
                    responseWriter.sendJson(client, 413, JSONObject().put("ok", false).put("error", "Ukuran request terlalu besar"))
                    return
                }

                if (method == "OPTIONS") {
                    responseWriter.sendText(client, 204, "text/plain; charset=utf-8", "")
                    return
                }

                if (requiresAdminMutation(method, path) && !authManager.isAuthorized(headers)) {
                    responseWriter.sendUnauthorized(client)
                    return
                }

                client.soTimeout = socketTimeoutForBodyRoute(method, path)
                if (method == "POST" && path == "/api/upload-update-apk") {
                    if (repository.isPinChangeRequired()) {
                        responseWriter.sendPinChangeRequired(client)
                        return
                    }
                    responseWriter.sendJson(client, 200, updateRoutes.uploadApkStream(input, declaredBodyBytes, query))
                    return
                }
                val body = HttpRequestReader.readBody(input, declaredBodyBytes.toInt())
                route(client, method, path, query, headers, body)
            } catch (_: SocketTimeoutException) {
                try {
                    responseWriter.sendJson(
                        socket,
                        408,
                        JSONObject().put("ok", false).put("error", "Koneksi upload terlalu lambat atau terputus. Coba ulangi dengan file lebih kecil.")
                    )
                } catch (_: Exception) {}
            } catch (e: IllegalArgumentException) {
                try {
                    responseWriter.sendJson(socket, 400, JSONObject().put("ok", false).put("error", e.message ?: "Request tidak valid"))
                } catch (_: Exception) {}
            } catch (e: Exception) {
                try {
                    responseWriter.sendJson(socket, 500, JSONObject().put("ok", false).put("error", e.message ?: "Server error"))
                } catch (_: Exception) {}
            }
        }
    }

    private fun route(
        socket: Socket,
        method: String,
        path: String,
        query: Map<String, String>,
        headers: Map<String, String>,
        body: String
    ) {
        if (requiresAdminMutation(method, path)) {
            if (!authManager.isAuthorized(headers)) return responseWriter.sendUnauthorized(socket)
            if (repository.isPinChangeRequired() && !isAllowedPinChangeRequest(method, path, body)) {
                return responseWriter.sendPinChangeRequired(socket)
            }
        }

        when {
            method == "GET" && (path == "/" || path == "/dashboard" || path == "/dashboard.html") -> {
                responseWriter.sendAsset(socket, "web/dashboard.html", "text/html; charset=utf-8")
            }
            method == "GET" && (path == "/display" || path == "/display.html") -> {
                responseWriter.sendAsset(socket, "web/display.html", "text/html; charset=utf-8")
            }
            method == "GET" && path.startsWith("/assets/") -> {
                val assetName = StaticAssetHandler.safeAssetName(path.removePrefix("/assets/"))
                if (assetName == null) responseWriter.sendJson(socket, 400, JSONObject().put("ok", false).put("error", "Path asset tidak valid"))
                else responseWriter.sendAsset(socket, "web/$assetName", StaticAssetHandler.mimeType(assetName))
            }
            method == "GET" && path.startsWith("/fonts/") -> {
                val assetName = StaticAssetHandler.safeAssetName(path.removePrefix("/fonts/"))
                if (assetName == null) responseWriter.sendJson(socket, 400, JSONObject().put("ok", false).put("error", "Path font tidak valid"))
                else responseWriter.sendAsset(socket, "fonts/$assetName", StaticAssetHandler.mimeType(assetName))
            }
            method == "GET" && path.startsWith("/user-assets/") -> {
                val name = StaticAssetHandler.safeFileName(path.removePrefix("/user-assets/"))
                val file = if (name == null) null else repository.userAssetFile(name)
                if (file == null || !file.isFile || !file.canRead()) {
                    responseWriter.sendJson(socket, 404, JSONObject().put("ok", false).put("error", "Asset pengguna tidak ditemukan atau belum bisa dibaca"))
                } else {
                    responseWriter.sendBytes(socket, 200, StaticAssetHandler.mimeType(file.name), file.readBytes(), cacheControl = "no-cache, max-age=0")
                }
            }
            method == "POST" && path == "/api/login" -> handleLogin(socket, body)
            method == "POST" && path == "/api/logout" -> {
                authManager.revokeToken(headers)
                responseWriter.sendJson(socket, 200, JSONObject().put("ok", true).put("message", "Berhasil keluar."))
            }
            method == "GET" && path == "/api/state" -> {
                bmkgAutoSync.trigger()
                val state = JSONObject(repository.getPublicCalculatedState())
                state.put("displayControl", displayCommandPayload())
                responseWriter.sendJson(socket, 200, state)
            }
            method == "GET" && path == "/api/admin-state" -> {
                if (!authManager.isAuthorized(headers)) return responseWriter.sendUnauthorized(socket)
                responseWriter.sendJson(socket, 200, JSONObject(repository.getAdminPanelState()))
            }
            method == "GET" && path == "/api/status" -> handleStatus(socket)
            method == "POST" && path == "/api/upload-logo" -> responseWriter.sendRepositoryJson(socket) { repository.saveLogoImage(body) }
            method == "POST" && path == "/api/upload-news-image" -> responseWriter.sendRepositoryJson(socket) { repository.saveNewsImage(body) }
            method == "POST" && path == "/api/upload-leader-photo" -> responseWriter.sendRepositoryJson(socket) { repository.saveLeaderPhoto(body) }
            method == "POST" && path == "/api/upload-official-photo" -> responseWriter.sendRepositoryJson(socket) { repository.saveOfficialPhoto(body) }
            method == "POST" && path == "/api/save-all" -> {
                val state = repository.saveFullState(body)
                responseWriter.sendJson(socket, 200, JSONObject().put("ok", true).put("state", JSONObject(state)))
            }
            method == "POST" && path == "/api/jws-broadcast-send" -> {
                responseWriter.sendJson(socket, 200, JwsBroadcastClient.sendToAppsScript(body))
            }
            method == "POST" && path == "/api/reset-default" -> {
                val state = repository.resetToDefault()
                responseWriter.sendJson(socket, 200, JSONObject().put("ok", true).put("state", JSONObject(state)))
            }
            method == "POST" && path == "/api/refresh-display" -> {
                responseWriter.sendJson(socket, 200, publishDisplayCommand("refresh-view", "Perintah segarkan tampilan TV dikirim."))
            }
            method == "POST" && path == "/api/reload-display" -> {
                responseWriter.sendJson(socket, 200, publishDisplayCommand("reload-page", "Perintah muat ulang layar TV dikirim."))
            }
            method == "POST" && path == "/api/clear-cache" -> {
                val result = repository.clearSafeCache()
                result.put(
                    "displayControl",
                    publishDisplayCommand("reload-page", "Cache aman dibersihkan. Layar TV dimuat ulang.").optJSONObject("displayControl")
                )
                responseWriter.sendJson(socket, 200, result)
            }
            method == "POST" && path == "/api/sync-bmkg-weather" -> responseWriter.sendJson(socket, 200, bmkgRoutes.syncWeather(body))
            method == "POST" && path == "/api/sync-bmkg-alert" -> responseWriter.sendJson(socket, 200, bmkgRoutes.syncWeatherAlert(body))
            method == "POST" && path == "/api/sync-bmkg-earthquake" -> responseWriter.sendJson(socket, 200, bmkgRoutes.syncEarthquake(body))
            method == "POST" && path == "/api/sync-bmkg-earthquake-now" -> {
                responseWriter.sendJson(socket, 200, withDisplayRefreshCommand(bmkgRoutes.syncEarthquakeNow(body)))
            }
            method == "POST" && path == "/api/sync-bmkg-all" -> responseWriter.sendJson(socket, 200, bmkgRoutes.syncAll(body))
            method == "POST" && path == "/api/test-weather-alert-popup" -> {
                responseWriter.sendJson(socket, 200, withDisplayRefreshCommand(bmkgRoutes.testWeatherAlertPopup(body)))
            }
            method == "POST" && path == "/api/test-earthquake-popup" -> {
                responseWriter.sendJson(socket, 200, withDisplayRefreshCommand(bmkgRoutes.testEarthquakePopup(body)))
            }
            method == "POST" && path == "/api/clear-temporary-popups" -> {
                responseWriter.sendJson(socket, 200, withDisplayRefreshCommand(bmkgRoutes.clearTemporaryPopups()))
            }
            method == "POST" && path == "/api/clear-earthquake-test" -> {
                responseWriter.sendJson(socket, 200, withDisplayRefreshCommand(bmkgRoutes.clearEarthquakeTest()))
            }
            method == "POST" && path == "/api/backup" -> responseWriter.sendJson(socket, 200, backupRoutes.createBackupResponse())
            method == "GET" && path == "/api/download-backup" -> handleBackupDownload(socket, query)
            method == "POST" && path == "/api/restore" -> responseWriter.sendJson(socket, 200, backupRoutes.restoreResponse(body))
            method == "GET" && path == "/api/update-info" -> {
                if (!authManager.isAuthorized(headers)) return responseWriter.sendUnauthorized(socket)
                responseWriter.sendJson(socket, 200, updateRoutes.info())
            }
            method == "POST" && path == "/api/update-check-online" -> responseWriter.sendJson(socket, 200, updateRoutes.checkOnline(body))
            method == "POST" && path == "/api/update-install-online" -> responseWriter.sendJson(socket, 200, updateRoutes.installOnline(body))
            method == "POST" && path == "/api/update-install-pending" -> responseWriter.sendJson(socket, 200, updateRoutes.installPending())
            else -> responseWriter.sendJson(socket, 404, JSONObject().put("ok", false).put("error", "Route tidak ditemukan: $method $path"))
        }
    }

    private fun handleLogin(socket: Socket, body: String) {
        val clientKey = socket.inetAddress?.hostAddress ?: "unknown"
        val pin = HttpRequestReader.parseJsonOrEmpty(body).optString("pin")
        if (!authManager.canAttemptLogin(clientKey)) {
            responseWriter.sendJson(socket, 429, JSONObject().put("ok", false).put("error", "Terlalu banyak percobaan PIN salah. Coba lagi beberapa saat."))
        } else if (repository.verifyAdminPin(pin)) {
            authManager.recordLoginSuccess(clientKey)
            val token = authManager.createToken()
            responseWriter.sendJson(
                socket,
                200,
                JSONObject()
                    .put("ok", true)
                    .put("token", token)
                    .put("expiresMs", AuthSessionManager.DEFAULT_TOKEN_TTL_MS)
                    .put("mustChangePin", repository.isPinChangeRequired())
            )
        } else {
            authManager.recordLoginFailure(clientKey)
            responseWriter.sendJson(socket, 403, JSONObject().put("ok", false).put("error", "PIN salah"))
        }
    }

    private fun handleStatus(socket: Socket) {
        val network = DeviceNetwork.localNetworkStatus(context)
        val ip = network.preferredIp
        val online = network.online
        responseWriter.sendJson(
            socket,
            200,
            JSONObject()
                .put("ok", true)
                .put("server", if (running.get()) "running" else "stopped")
                .put("ip", ip)
                .put("dashboardUrl", "http://$ip:$boundPort")
                .put("port", boundPort)
                .put("online", online)
                .put("dataMode", if (online) "Online" else "Offline / Menggunakan Cache")
                .put("networkTransport", network.transport)
                .put("networkInterface", network.activeInterface)
                .put("networkIps", JSONArray(network.allIps))
                .put("networkStatus", networkStatusText(network, boundPort))
                .put("deviceEpochMs", System.currentTimeMillis())
                .put("deviceIso", deviceTimeIso())
                .put("timezone", TimeZone.getDefault().id)
                .put("deviceTimeStatus", "Mengikuti jam perangkat Android/TV")
                .put("fontManropeLocal", assetExists("fonts/manrope.ttf"))
                .put(
                    "fontManropeStatus",
                    if (assetExists("fonts/manrope.ttf")) "Aktif: /fonts/manrope.ttf tersedia lokal"
                    else "Belum aktif: app/src/main/assets/fonts/manrope.ttf tidak ditemukan"
                )
                .put(
                    "bmkgScheduler",
                    if (bmkgAutoSync.isSchedulerRunning()) "Aktif: cek otomatis setiap 60 detik. Interval BMKG bisa 1 menit." else "Tidak aktif"
                )
                .put("assetVersion", runtimeAssetVersion())
                .put("cachePolicy", "JS/CSS auto-refresh per update aplikasi; BMKG terakhir tetap disimpan; WebP aktif tidak dihapus.")
                .put("lastError", lastError)
                .put("health", repository.healthSnapshot())
        )
    }

    private fun handleBackupDownload(socket: Socket, query: Map<String, String>) {
        when (val result = backupRoutes.resolveBackupDownload(query)) {
            BackupDownloadResult.InvalidRequest -> responseWriter.sendPlainUnauthorizedNoPrompt(socket, "Link backup tidak lengkap.")
            BackupDownloadResult.Unauthorized -> responseWriter.sendPlainUnauthorizedNoPrompt(
                socket,
                "Link backup sudah kedaluwarsa atau tidak valid. Silakan tekan Backup Lokal lagi."
            )
            BackupDownloadResult.NotFound -> responseWriter.sendJson(socket, 404, JSONObject().put("ok", false).put("error", "File backup tidak ditemukan"))
            is BackupDownloadResult.FileContent -> responseWriter.sendBytes(
                socket,
                200,
                "application/zip",
                result.bytes,
                "attachment; filename=\"${result.fileName}\"",
                "no-store"
            )
        }
    }

    private fun publishDisplayCommand(action: String, message: String): JSONObject {
        displayCommandAction = action
        val seq = displayCommandSeq.incrementAndGet()
        return JSONObject()
            .put("ok", true)
            .put("message", message)
            .put("displayControl", JSONObject().put("seq", seq).put("action", action))
    }

    private fun displayCommandPayload(): JSONObject {
        return JSONObject()
            .put("seq", displayCommandSeq.get())
            .put("action", displayCommandAction)
    }

    private fun runtimeAssetVersion(): String {
        return try {
            val info = context.packageManager.getPackageInfo(context.packageName, 0)
            val name = (info.versionName ?: "app").replace(Regex("[^A-Za-z0-9._-]"), "_")
            "$name-${info.lastUpdateTime}"
        } catch (_: Exception) {
            "runtime-${System.currentTimeMillis() / 60000L}"
        }
    }

    private fun deviceTimeIso(): String {
        val format = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSSXXX", Locale.US)
        format.timeZone = TimeZone.getDefault()
        return format.format(Date())
    }

    private fun withDisplayRefreshCommand(response: JSONObject): JSONObject {
        displayCommandAction = "refresh-view"
        val seq = displayCommandSeq.incrementAndGet()
        response.put("displayControl", JSONObject().put("seq", seq).put("action", "refresh-view"))
        if (!response.has("displayMessage")) {
            response.put("displayMessage", "Perintah refresh layar utama dikirim.")
        }
        return response
    }

    private fun assetExists(assetPath: String): Boolean {
        return try {
            context.assets.open(assetPath).use { true }
        } catch (_: Exception) {
            false
        }
    }

    private fun requiresAdminMutation(method: String, path: String): Boolean {
        if (method != "POST") return false
        if (!path.startsWith("/api/")) return false
        return path != "/api/login" && path != "/api/logout"
    }

    private fun maxBodyBytesForRoute(method: String, path: String): Long {
        if (method == "GET" || method == "HEAD" || method == "OPTIONS") return NO_BODY_BYTES
        if (method != "POST") return DEFAULT_NON_POST_BODY_BYTES

        return when (path) {
            "/api/login" -> LOGIN_BODY_BYTES
            "/api/status", "/api/state", "/api/admin-state" -> NO_BODY_BYTES
            "/api/backup", "/api/reset-default", "/api/refresh-display",
            "/api/reload-display", "/api/clear-cache", "/api/jws-broadcast-send" -> SMALL_ACTION_BODY_BYTES
            "/api/save-all" -> STATE_SAVE_BODY_BYTES
            "/api/upload-logo" -> LOGO_UPLOAD_BODY_BYTES
            "/api/upload-news-image", "/api/upload-leader-photo", "/api/upload-official-photo" -> IMAGE_UPLOAD_BODY_BYTES
            "/api/restore" -> RESTORE_BODY_BYTES
            "/api/upload-update-apk" -> AppUpdateManager.MAX_APK_BYTES
            "/api/update-check-online",
            "/api/update-install-online",
            "/api/update-install-pending" -> SMALL_ACTION_BODY_BYTES
            "/api/sync-bmkg-weather",
            "/api/sync-bmkg-alert",
            "/api/sync-bmkg-earthquake",
            "/api/sync-bmkg-earthquake-now",
            "/api/sync-bmkg-all",
            "/api/test-weather-alert-popup",
            "/api/test-earthquake-popup",
            "/api/clear-temporary-popups",
            "/api/clear-earthquake-test" -> BMKG_ACTION_BODY_BYTES
            else -> DEFAULT_POST_BODY_BYTES
        }
    }

    private fun socketTimeoutForBodyRoute(method: String, path: String): Int {
        if (method != "POST") return SOCKET_TIMEOUT_MS
        return when (path) {
            "/api/upload-logo",
            "/api/upload-news-image",
            "/api/upload-leader-photo",
            "/api/upload-official-photo" -> UPLOAD_SOCKET_TIMEOUT_MS
            "/api/restore" -> RESTORE_SOCKET_TIMEOUT_MS
            "/api/upload-update-apk",
            "/api/update-install-online" -> UPDATE_SOCKET_TIMEOUT_MS
            else -> SOCKET_TIMEOUT_MS
        }
    }

    private fun isAllowedPinChangeRequest(method: String, path: String, body: String): Boolean {
        return method == "POST" && path == "/api/save-all" && repository.isValidPinChangePayload(body)
    }

    private fun networkStatusText(network: DeviceNetwork.LocalNetworkStatus, port: Int): String {
        if (network.preferredIp == "127.0.0.1") {
            return "IP LAN belum terbaca. Pastikan TV dan HP tersambung Wi-Fi/LAN yang sama, lalu matikan VPN/hotspot isolasi jika ada."
        }
        val extras = network.allIps.filter { it != network.preferredIp }
        val extraText = if (extras.isNotEmpty()) " · IP lain: ${extras.joinToString(", ")}" else ""
        return "Aktif ${network.transport} (${network.activeInterface}) · http://${network.preferredIp}:$port$extraText"
    }

    companion object {
        private const val SOCKET_TIMEOUT_MS = 7000
        private const val UPLOAD_SOCKET_TIMEOUT_MS = 30000
        private const val RESTORE_SOCKET_TIMEOUT_MS = 90000
        private const val UPDATE_SOCKET_TIMEOUT_MS = 180000
        private const val NO_BODY_BYTES = 0L
        private const val LOGIN_BODY_BYTES = 8L * 1024L
        private const val SMALL_ACTION_BODY_BYTES = 4L * 1024L
        private const val BMKG_ACTION_BODY_BYTES = 128L * 1024L
        private const val DEFAULT_NON_POST_BODY_BYTES = 8L * 1024L
        private const val DEFAULT_POST_BODY_BYTES = 64L * 1024L
        private const val STATE_SAVE_BODY_BYTES = 2L * 1024L * 1024L
        private const val LOGO_UPLOAD_BODY_BYTES = 3L * 1024L * 1024L
        private const val IMAGE_UPLOAD_BODY_BYTES = 12L * 1024L * 1024L
        private const val RESTORE_BODY_BYTES = 50L * 1024L * 1024L
        private const val MAX_CLIENT_THREADS = 8
        private const val PORT_FALLBACK_RANGE = 9
    }
}
