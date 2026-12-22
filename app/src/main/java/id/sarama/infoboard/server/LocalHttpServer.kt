package id.sarama.infoboard.server

import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.util.Log
import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.Tasks
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import id.sarama.infoboard.JwsAdminActivity
import id.sarama.infoboard.data.AppStateRepository
import id.sarama.infoboard.net.DeviceNetwork
import id.sarama.infoboard.update.AppUpdateManager
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedOutputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileNotFoundException
import java.io.FileOutputStream
import java.io.InputStream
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
    private val bmkgAutoSync = BmkgAutoSyncManager(context, repository, executor) { message ->
        lastError = message
    }
    private val displayCommandSeq = AtomicLong(System.currentTimeMillis())

    @Volatile
    private var displayCommandAction: String = ""

    @Volatile
    var boundPort: Int = 0
        private set

    @Volatile
    var lastError: String = ""
        private set

    val isRunning: Boolean get() = running.get()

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
                client.soTimeout = 180000
                val input = client.getInputStream().buffered(128 * 1024)
                val requestLine = readAsciiLine(input) ?: return
                val parts = requestLine.split(" ")
                if (parts.size < 2) {
                    sendJson(client, 400, JSONObject().put("ok", false).put("error", "Bad request"))
                    return
                }

                val method = parts[0].uppercase(Locale.US)
                val rawTarget = parts[1]
                val rawPath = rawTarget.substringBefore("?")
                val path = URLDecoder.decode(rawPath, "UTF-8")
                val query = parseQuery(rawTarget.substringAfter("?", ""))

                val headers = mutableMapOf<String, String>()
                while (true) {
                    val line = readAsciiLine(input) ?: break
                    if (line.isEmpty()) break
                    val index = line.indexOf(':')
                    if (index > 0) {
                        headers[line.substring(0, index).lowercase(Locale.US)] = line.substring(index + 1).trim()
                    }
                }

                val declaredBodyBytes = parseContentLength(headers)
                if (declaredBodyBytes == null) {
                    sendJson(client, 400, JSONObject().put("ok", false).put("error", "Content-Length tidak valid"))
                    return
                }

                val maxBodyBytes = maxBodyBytesForRoute(method, path)
                if (declaredBodyBytes > maxBodyBytes) {
                    drainInputStream(input, declaredBodyBytes)
                    sendJson(client, 413, JSONObject().put("ok", false).put("error", "Ukuran request terlalu besar"))
                    return
                }

                if (method == "OPTIONS") {
                    sendText(client, 204, "text/plain; charset=utf-8", "")
                    return
                }

                if (requiresAdminMutation(method, path) && !authManager.isAuthorized(headers)) {
                    drainInputStream(input, declaredBodyBytes)
                    sendUnauthorized(client)
                    return
                }

                client.soTimeout = socketTimeoutForBodyRoute(method, path)

                if (method == "POST" && path == "/api/upload-video") {
                    handleVideoUploadStream(client, input, query, declaredBodyBytes)
                    return
                }
                if (method == "POST" && path == "/api/upload-update-apk") {
                    if (repository.isPinChangeRequired()) {
                        sendPinChangeRequired(client)
                        return
                    }
                    sendJson(client, 200, updateRoutes.uploadApkStream(input, declaredBodyBytes, query))
                    return
                }

                val body = readBody(input, declaredBodyBytes.toInt())
                route(client, method, path, query, headers, body)
            } catch (e: SocketTimeoutException) {
                try {
                    sendJson(socket, 408, JSONObject().put("ok", false).put("error", "Koneksi upload terlalu lambat atau terputus. Coba ulangi dengan file lebih kecil."))
                } catch (_: Exception) {}
            } catch (e: IllegalArgumentException) {
                try {
                    sendJson(socket, 400, JSONObject().put("ok", false).put("error", e.message ?: "Request tidak valid"))
                } catch (_: Exception) {}
            } catch (e: Exception) {
                try {
                    sendJson(socket, 500, JSONObject().put("ok", false).put("error", e.message ?: "Server error"))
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
            if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
            if (repository.isPinChangeRequired() && !isAllowedPinChangeRequest(method, path, body)) {
                return sendPinChangeRequired(socket)
            }
        }

        when {
            method == "POST" && path == "/api/open-jws-admin" -> {
                try {
                    Handler(Looper.getMainLooper()).post {
                        val intent = Intent(context, JwsAdminActivity::class.java).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        context.startActivity(intent)
                    }
                    sendJson(socket, 200, JSONObject().put("ok", true).put("message", "Membuka form Admin JWS..."))
                } catch (e: Exception) {
                    sendJson(socket, 500, JSONObject().put("ok", false).put("error", e.message ?: "Gagal membuka activity"))
                }
            }
            method == "POST" && path == "/api/jws-firestore-broadcast" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                try {
                    val payload = parseJsonOrEmpty(body)
                    val rawTargets = payload.optString("targets", "ALL").trim()
                    val youtubeUrl = payload.optString("youtubeUrl").trim()
                    val durationSeconds = payload.optInt("durationSeconds", 45)
                    val popupDelay = payload.optInt("popupDelay", 60)
                    val timeRangesJson = payload.optJSONArray("timeRanges")
                    val timeRangesList = mutableListOf<Map<String, String>>()
                    if (timeRangesJson != null) {
                        for (i in 0 until timeRangesJson.length()) {
                            val obj = timeRangesJson.optJSONObject(i)
                            if (obj != null) {
                                val start = obj.optString("startTime", "").trim()
                                val end = obj.optString("endTime", "").trim()
                                if (start.isNotEmpty() && end.isNotEmpty()) {
                                    timeRangesList.add(mapOf("startTime" to start, "endTime" to end))
                                }
                            }
                        }
                    }

                    if (rawTargets.isEmpty() || youtubeUrl.isEmpty()) {
                        sendJson(socket, 400, JSONObject().put("ok", false).put("error", "Target ID Masjid dan Link YouTube tidak boleh kosong"))
                        return
                    }

                    val targetList = if (rawTargets.equals("ALL", ignoreCase = true)) {
                        listOf("ALL")
                    } else {
                        rawTargets.split(',', ';', '|', '\n').map { it.trim() }.filter { it.isNotBlank() }
                    }

                    if (targetList.isEmpty()) {
                        sendJson(socket, 400, JSONObject().put("ok", false).put("error", "Target ID Masjid tidak valid"))
                        return
                    }

                    val firestoreData = mutableMapOf<String, Any>(
                        "videoUrl" to youtubeUrl,
                        "durationSeconds" to durationSeconds,
                        "displayDuration" to durationSeconds,
                        "popupDelay" to popupDelay,
                        "popupDelaySeconds" to popupDelay,
                        "lastSeen" to System.currentTimeMillis(),
                        "online" to true
                    )
                    if (timeRangesList.isNotEmpty()) {
                        firestoreData["timeRanges"] = timeRangesList
                    }

                    val firestore = FirebaseFirestore.getInstance()
                    val tasks = mutableListOf<Task<Void>>()
                    for (targetId in targetList) {
                        val task = firestore.collection("jws")
                            .document(targetId)
                            .set(firestoreData, SetOptions.merge())
                        tasks.add(task)
                    }
                    Tasks.await(Tasks.whenAll(tasks), 10, TimeUnit.SECONDS)

                    sendJson(socket, 200, JSONObject().put("ok", true).put("message", "Pengaturan, rentang waktu & video berhasil dikirim ke ${targetList.size} target JWS!"))
                } catch (e: Exception) {
                    sendJson(socket, 500, JSONObject().put("ok", false).put("error", e.message ?: "Gagal menyimpan ke Firestore"))
                }
            }
            method == "GET" && path.startsWith("/api/jws-check-status") -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                try {
                    val query = path.substringAfter("?", "")
                    val masjidId = query.split('&').map { it.split('=') }.find { it.getOrNull(0) == "id" }?.getOrNull(1)?.let { URLDecoder.decode(it, "UTF-8") }?.trim() ?: ""
                    if (masjidId.isEmpty()) {
                        sendJson(socket, 400, JSONObject().put("ok", false).put("error", "ID Masjid kosong"))
                        return
                    }
                    val firestore = FirebaseFirestore.getInstance()
                    val docTask = firestore.collection("jws").document(masjidId).get()
                    val doc = Tasks.await(docTask, 5, TimeUnit.SECONDS)
                    val exists = doc.exists()

                    val resp = JSONObject()
                        .put("ok", true)
                        .put("connected", exists)
                        .put("statusText", if (exists) "Terhubung (Online)" else "Tidak Terhubung (Belum Terdaftar)")
                    sendJson(socket, 200, resp)
                } catch (e: Exception) {
                    val resp = JSONObject()
                        .put("ok", true)
                        .put("connected", false)
                        .put("statusText", "Tidak Terhubung (Offline)")
                    sendJson(socket, 200, resp)
                }
            }
            method == "GET" && path.startsWith("/api/jws-list-devices") -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                try {
                    val firestore = FirebaseFirestore.getInstance()
                    val queryTask = firestore.collection("jws").get()
                    val snapshot = Tasks.await(queryTask, 5, TimeUnit.SECONDS)
                    val jsonArray = JSONArray()
                    for (doc in snapshot.documents) {
                        val obj = JSONObject()
                            .put("masjidId", doc.id)
                            .put("videoUrl", doc.getString("videoUrl") ?: "")
                            .put("connected", true)
                            .put("statusText", "Terhubung (Online)")
                        jsonArray.put(obj)
                    }
                    val resp = JSONObject()
                        .put("ok", true)
                        .put("devices", jsonArray)
                    sendJson(socket, 200, resp)
                } catch (e: Exception) {
                    sendJson(socket, 200, JSONObject().put("ok", true).put("devices", JSONArray()))
                }
            }
            method == "GET" && (path == "/" || path == "/dashboard" || path == "/dashboard.html") -> {
                sendAsset(socket, "web/dashboard.html", "text/html; charset=utf-8")
            }
            method == "GET" && (path == "/display" || path == "/display.html") -> {
                sendAsset(socket, "web/display.html", "text/html; charset=utf-8")
            }
            method == "GET" && path.startsWith("/assets/") -> {
                val assetName = StaticAssetHandler.safeAssetName(path.removePrefix("/assets/"))
                if (assetName == null) sendJson(socket, 400, JSONObject().put("ok", false).put("error", "Path asset tidak valid"))
                else sendAsset(socket, "web/$assetName", StaticAssetHandler.mimeType(assetName))
            }
            method == "GET" && path.startsWith("/fonts/") -> {
                val assetName = StaticAssetHandler.safeAssetName(path.removePrefix("/fonts/"))
                if (assetName == null) sendJson(socket, 400, JSONObject().put("ok", false).put("error", "Path font tidak valid"))
                else sendAsset(socket, "fonts/$assetName", StaticAssetHandler.mimeType(assetName))
            }
            method == "GET" && path.startsWith("/user-assets/") -> {
                val name = StaticAssetHandler.safeFileName(path.removePrefix("/user-assets/"))
                val file = if (name == null) null else repository.userAssetFile(name)
                if (file == null || !file.isFile || !file.canRead()) {
                    sendJson(socket, 404, JSONObject().put("ok", false).put("error", "Asset pengguna tidak ditemukan atau belum bisa dibaca"))
                } else {
                    sendBytes(socket, 200, StaticAssetHandler.mimeType(file.name), file.readBytes(), cacheControl = "no-cache, max-age=0")
                }
            }
            method == "POST" && path == "/api/login" -> {
                val payload = parseJsonOrEmpty(body)
                val pin = payload.optString("pin")
                if (!authManager.canAttemptLogin()) {
                    sendJson(socket, 429, JSONObject().put("ok", false).put("error", "Terlalu banyak percobaan PIN salah. Coba lagi beberapa saat."))
                } else if (repository.verifyAdminPin(pin)) {
                    authManager.recordLoginSuccess()
                    val token = authManager.createToken()
                    sendJson(
                        socket,
                        200,
                        JSONObject()
                            .put("ok", true)
                            .put("token", token)
                            .put("expiresMs", AuthSessionManager.DEFAULT_TOKEN_TTL_MS)
                            .put("mustChangePin", repository.isPinChangeRequired())
                    )
                } else {
                    authManager.recordLoginFailure()
                    sendJson(socket, 403, JSONObject().put("ok", false).put("error", "PIN salah"))
                }
            }
            method == "GET" && path == "/api/state" -> {
                bmkgAutoSync.trigger()
                val state = JSONObject(repository.getPublicCalculatedState())
                state.put("displayControl", displayCommandPayload())
                sendJson(socket, 200, state)
            }
            method == "GET" && path == "/api/admin-state" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, JSONObject(repository.getAdminPanelState()))
            }
            method == "GET" && path == "/api/status" -> {
                val network = DeviceNetwork.localNetworkStatus(context)
                val ip = network.preferredIp
                val online = network.online
                sendJson(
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
                        .put("fontManropeStatus", if (assetExists("fonts/manrope.ttf")) "Aktif: /fonts/manrope.ttf tersedia lokal" else "Belum aktif: app/src/main/assets/fonts/manrope.ttf tidak ditemukan")
                        .put("bmkgScheduler", if (bmkgAutoSync.isSchedulerRunning()) "Aktif: cek otomatis setiap 60 detik. Interval BMKG bisa 1 menit." else "Tidak aktif")
                        .put("assetVersion", runtimeAssetVersion())
                        .put("cachePolicy", "JS/CSS auto-refresh per update aplikasi; BMKG terakhir tetap disimpan; WebP aktif tidak dihapus.")
                        .put("lastError", lastError)
                        .put("health", repository.healthSnapshot())
                )
            }
            method == "POST" && path == "/api/upload-logo" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendRepositoryJson(socket) { repository.saveLogoImage(body) }
            }
            method == "POST" && path == "/api/upload-news-image" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendRepositoryJson(socket) { repository.saveNewsImage(body) }
            }
            method == "POST" && path == "/api/upload-leader-photo" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendRepositoryJson(socket) { repository.saveLeaderPhoto(body) }
            }
            method == "POST" && path == "/api/upload-official-photo" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendRepositoryJson(socket) { repository.saveOfficialPhoto(body) }
            }
            method == "POST" && path == "/api/upload-video" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendRepositoryJson(socket) { repository.saveVideoAsset(body) }
            }
            method == "POST" && path == "/api/save-all" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                val state = repository.saveFullState(body)
                sendJson(socket, 200, withDisplayRefreshCommand(JSONObject().put("ok", true).put("state", JSONObject(state))))
            }
            method == "POST" && path == "/api/reset-default" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                val state = repository.resetToDefault()
                sendJson(socket, 200, JSONObject().put("ok", true).put("state", JSONObject(state)))
            }
            method == "POST" && path == "/api/refresh-display" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, publishDisplayCommand("refresh-view", "Perintah segarkan tampilan TV dikirim."))
            }
            method == "POST" && path == "/api/reload-display" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, publishDisplayCommand("reload-page", "Perintah muat ulang layar TV dikirim."))
            }
            method == "POST" && path == "/api/clear-cache" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                val result = repository.clearSafeCache()
                result.put("displayControl", publishDisplayCommand("reload-page", "Cache aman dibersihkan. Layar TV dimuat ulang.").optJSONObject("displayControl"))
                sendJson(socket, 200, result)
            }
            method == "POST" && path == "/api/sync-bmkg-weather" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, bmkgRoutes.syncWeather(body))
            }
            method == "POST" && path == "/api/sync-bmkg-alert" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, bmkgRoutes.syncWeatherAlert(body))
            }
            method == "POST" && path == "/api/sync-bmkg-earthquake" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, bmkgRoutes.syncEarthquake(body))
            }
            method == "POST" && path == "/api/sync-bmkg-earthquake-now" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, withDisplayRefreshCommand(bmkgRoutes.syncEarthquakeNow(body)))
            }
            method == "POST" && path == "/api/sync-bmkg-all" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, bmkgRoutes.syncAll(body))
            }
            method == "POST" && path == "/api/test-weather-alert-popup" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, withDisplayRefreshCommand(bmkgRoutes.testWeatherAlertPopup(body)))
            }
            method == "POST" && path == "/api/test-earthquake-popup" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, withDisplayRefreshCommand(bmkgRoutes.testEarthquakePopup(body)))
            }
            method == "POST" && path == "/api/clear-temporary-popups" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, withDisplayRefreshCommand(bmkgRoutes.clearTemporaryPopups()))
            }
            method == "POST" && path == "/api/clear-earthquake-test" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, withDisplayRefreshCommand(bmkgRoutes.clearEarthquakeTest()))
            }
            method == "POST" && path == "/api/backup" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, backupRoutes.createBackupResponse())
            }
            method == "GET" && path == "/api/download-backup" -> {
                when (val result = backupRoutes.resolveBackupDownload(query)) {
                    BackupDownloadResult.InvalidRequest -> sendPlainUnauthorizedNoPrompt(socket, "Link backup tidak lengkap.")
                    BackupDownloadResult.Unauthorized -> sendPlainUnauthorizedNoPrompt(socket, "Link backup sudah kedaluwarsa atau tidak valid. Silakan tekan Backup Lokal lagi.")
                    BackupDownloadResult.NotFound -> sendJson(socket, 404, JSONObject().put("ok", false).put("error", "File backup tidak ditemukan"))
                    is BackupDownloadResult.FileContent -> sendBytes(
                        socket,
                        200,
                        "application/zip",
                        result.bytes,
                        "attachment; filename=\"${result.fileName}\"",
                        "no-store"
                    )
                }
            }
            method == "POST" && path == "/api/restore" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, backupRoutes.restoreResponse(body))
            }
            method == "GET" && path == "/api/update-info" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, updateRoutes.info())
            }
            method == "POST" && path == "/api/update-check-online" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, updateRoutes.checkOnline(body))
            }
            method == "POST" && path == "/api/update-install-online" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, updateRoutes.installOnline(body))
            }
            method == "POST" && path == "/api/update-install-pending" -> {
                if (!authManager.isAuthorized(headers)) return sendUnauthorized(socket)
                sendJson(socket, 200, updateRoutes.installPending())
            }
            else -> sendJson(socket, 404, JSONObject().put("ok", false).put("error", "Route tidak ditemukan: $method $path"))
        }
    }

    private fun handleVideoUploadStream(
        socket: Socket,
        input: InputStream,
        query: Map<String, String>,
        contentLength: Long
    ) {
        val fileName = query["fileName"] ?: query["name"] ?: "video.mp4"
        val tempFile = File(context.filesDir, "video_upload_${System.currentTimeMillis()}.tmp")
        val maxVideoBytes = 500L * 1024L * 1024L

        if (contentLength <= 0L) {
            sendJson(socket, 400, JSONObject().put("ok", false).put("error", "File video kosong atau Content-Length 0."))
            return
        }

        if (contentLength > maxVideoBytes) {
            drainInputStream(input, contentLength)
            if (tempFile.exists()) tempFile.delete()
            sendJson(socket, 413, JSONObject().put("ok", false).put("error", "Ukuran file video terlalu besar. Maksimal 500 MB."))
            return
        }

        try {
            val buffer = ByteArray(128 * 1024)
            var totalRead = 0L
            BufferedOutputStream(FileOutputStream(tempFile), 128 * 1024).use { out ->
                while (totalRead < contentLength) {
                    val toRead = minOf(buffer.size.toLong(), contentLength - totalRead).toInt()
                    val read = input.read(buffer, 0, toRead)
                    if (read <= 0) break
                    out.write(buffer, 0, read)
                    totalRead += read
                }
                out.flush()
            }

            if (totalRead < contentLength) {
                if (tempFile.exists()) tempFile.delete()
                sendJson(socket, 400, JSONObject().put("ok", false).put("error", "Pengunggahan video terputus sebelum selesai."))
                return
            }

            val result = repository.saveVideoFileStream(tempFile, fileName)
            sendJson(socket, 200, withDisplayRefreshCommand(result))
        } catch (e: Exception) {
            Log.e("LocalHttpServer", "Error video upload stream", e)
            drainInputStream(input, contentLength - tempFile.length())
            if (tempFile.exists()) tempFile.delete()
            sendJson(socket, 500, JSONObject().put("ok", false).put("error", e.message ?: "Gagal memproses file video."))
        }
    }

    private fun drainInputStream(input: InputStream, bytesToDrain: Long) {
        if (bytesToDrain <= 0L) return
        try {
            val buffer = ByteArray(64 * 1024)
            var drained = 0L
            while (drained < bytesToDrain) {
                val toRead = minOf(buffer.size.toLong(), bytesToDrain - drained).toInt()
                val read = input.read(buffer, 0, toRead)
                if (read <= 0) break
                drained += read
            }
        } catch (_: Exception) {}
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
        val format = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSSZ", Locale.US)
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
        return path != "/api/login"
    }

    private fun parseContentLength(headers: Map<String, String>): Long? {
        val raw = headers["content-length"] ?: return 0L
        val value = raw.toLongOrNull() ?: return null
        return value.takeIf { it >= 0L }
    }

    private fun maxBodyBytesForRoute(method: String, path: String): Long {
        if (method == "GET" || method == "HEAD" || method == "OPTIONS") return NO_BODY_BYTES
        if (method != "POST") return DEFAULT_NON_POST_BODY_BYTES

        return when (path) {
            "/api/login" -> LOGIN_BODY_BYTES
            "/api/status", "/api/state", "/api/admin-state" -> NO_BODY_BYTES
            "/api/backup", "/api/reset-default", "/api/refresh-display", "/api/reload-display", "/api/clear-cache", "/api/jws-broadcast-send", "/api/open-jws-admin", "/api/jws-firestore-broadcast" -> SMALL_ACTION_BODY_BYTES
            "/api/save-all" -> STATE_SAVE_BODY_BYTES
            "/api/upload-logo" -> LOGO_UPLOAD_BODY_BYTES
            "/api/upload-news-image", "/api/upload-leader-photo", "/api/upload-official-photo" -> IMAGE_UPLOAD_BODY_BYTES
            "/api/upload-video" -> VIDEO_UPLOAD_BODY_BYTES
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
            "/api/upload-official-photo",
            "/api/upload-video" -> UPLOAD_SOCKET_TIMEOUT_MS
            "/api/restore" -> RESTORE_SOCKET_TIMEOUT_MS
            "/api/upload-update-apk",
            "/api/update-install-online" -> UPDATE_SOCKET_TIMEOUT_MS
            else -> SOCKET_TIMEOUT_MS
        }
    }

    private fun isAllowedPinChangeRequest(method: String, path: String, body: String): Boolean {
        return method == "POST" && path == "/api/save-all" && repository.isValidPinChangePayload(body)
    }

    private fun sendPinChangeRequired(socket: Socket) {
        sendJson(
            socket,
            403,
            JSONObject()
                .put("ok", false)
                .put("error", "PIN default masih aktif. Ganti PIN admin minimal 6 digit sebelum mengubah data dashboard.")
        )
    }

    private fun readAsciiLine(input: InputStream): String? {
        val buffer = ByteArrayOutputStream()
        var previous = -1
        while (true) {
            val current = input.read()
            if (current == -1) return if (buffer.size() == 0) null else buffer.toString("ISO-8859-1")
            if (previous == '\r'.code && current == '\n'.code) {
                val bytes = buffer.toByteArray()
                val length = if (bytes.isNotEmpty() && bytes.last() == '\r'.code.toByte()) bytes.size - 1 else bytes.size
                return String(bytes, 0, length, Charsets.ISO_8859_1)
            }
            buffer.write(current)
            if (buffer.size() > MAX_HEADER_LINE_BYTES) return null
            previous = current
        }
    }

    private fun readBody(input: InputStream, contentLength: Int): String {
        if (contentLength <= 0) return ""
        val bytes = ByteArray(contentLength)
        var offset = 0
        while (offset < contentLength) {
            val read = input.read(bytes, offset, contentLength - offset)
            if (read < 0) break
            if (read == 0) continue
            offset += read
        }
        if (offset != contentLength) throw IllegalArgumentException("Body request tidak lengkap")
        return String(bytes, 0, offset, Charsets.UTF_8)
    }

    private fun parseQuery(raw: String): Map<String, String> {
        if (raw.isBlank()) return emptyMap()
        return raw.split('&').mapNotNull { part ->
            if (part.isBlank()) return@mapNotNull null
            val key = URLDecoder.decode(part.substringBefore('='), "UTF-8")
            val value = URLDecoder.decode(part.substringAfter('=', ""), "UTF-8")
            key to value
        }.toMap()
    }

    private fun parseJsonOrEmpty(raw: String): JSONObject {
        return try {
            if (raw.isBlank()) JSONObject() else JSONObject(raw)
        } catch (_: Exception) {
            JSONObject()
        }
    }


    private fun sendPlainUnauthorizedNoPrompt(socket: Socket, message: String) {
        sendBytes(
            socket,
            403,
            "text/plain; charset=utf-8",
            message.toByteArray(Charsets.UTF_8),
            null,
            "no-store"
        )
    }

    private fun sendUnauthorized(socket: Socket) {
        val body = JSONObject()
            .put("ok", false)
            .put("error", "Unauthorized")
            .toString()
            .toByteArray(Charsets.UTF_8)

        sendBytes(
            socket,
            403,
            "application/json; charset=utf-8",
            body,
            null,
            "no-store"
        )
    }

    private fun sendAsset(socket: Socket, path: String, contentType: String) {
        try {
            val rawBytes = context.assets.open(path).use { it.readBytes() }
            val bytes = if (path.endsWith(".html", ignoreCase = true)) {
                String(rawBytes, Charsets.UTF_8)
                    .replace("__ASSET_VERSION__", runtimeAssetVersion())
                    .toByteArray(Charsets.UTF_8)
            } else {
                rawBytes
            }
            val cacheControl = StaticAssetHandler.cacheControlForAsset(path)
            sendBytes(socket, 200, contentType, bytes, cacheControl = cacheControl)
        } catch (_: FileNotFoundException) {
            sendJson(socket, 404, JSONObject().put("ok", false).put("error", "Asset tidak ditemukan: $path"))
        }
    }

    private fun networkStatusText(network: DeviceNetwork.LocalNetworkStatus, port: Int): String {
        if (network.preferredIp == "127.0.0.1") {
            return "IP LAN belum terbaca. Pastikan TV dan HP tersambung Wi-Fi/LAN yang sama, lalu matikan VPN/hotspot isolasi jika ada."
        }
        val extras = network.allIps.filter { it != network.preferredIp }
        val extraText = if (extras.isNotEmpty()) " · IP lain: ${extras.joinToString(", ")}" else ""
        return "Aktif ${network.transport} (${network.activeInterface}) · http://${network.preferredIp}:$port$extraText"
    }

    private fun sendRepositoryJson(socket: Socket, block: () -> JSONObject) {
        try {
            sendJson(socket, 200, block())
        } catch (e: IllegalArgumentException) {
            sendJson(socket, 400, JSONObject().put("ok", false).put("error", e.message ?: "Data upload tidak valid"))
        }
    }

    private fun sendJson(socket: Socket, code: Int, json: JSONObject) {
        sendBytes(socket, code, "application/json; charset=utf-8", json.toString().toByteArray(Charsets.UTF_8))
    }

    private fun sendText(socket: Socket, code: Int, contentType: String, text: String) {
        sendBytes(socket, code, contentType, text.toByteArray(Charsets.UTF_8))
    }

    private fun sendBytes(socket: Socket, code: Int, contentType: String, body: ByteArray, disposition: String? = null, cacheControl: String = "no-store") {
        val status = when (code) {
            200 -> "OK"
            204 -> "No Content"
            400 -> "Bad Request"
            401 -> "Unauthorized"
            403 -> "Forbidden"
            404 -> "Not Found"
            408 -> "Request Timeout"
            413 -> "Payload Too Large"
            429 -> "Too Many Requests"
            500 -> "Internal Server Error"
            else -> "OK"
        }
        val header = buildString {
            append("HTTP/1.1 $code $status\r\n")
            append("Content-Type: $contentType\r\n")
            append("Content-Length: ${body.size}\r\n")
            append("Cache-Control: $cacheControl\r\n")
            append("X-Content-Type-Options: nosniff\r\n")
            append("Access-Control-Allow-Origin: *\r\n")
            append("Access-Control-Allow-Methods: GET, POST, OPTIONS, PUT, DELETE\r\n")
            append("Access-Control-Allow-Headers: Content-Type, Authorization, X-Admin-Token, X-Desa-Token, *\r\n")
            if (disposition != null) append("Content-Disposition: $disposition\r\n")
            append("Connection: close\r\n")
            append("\r\n")
        }
        socket.getOutputStream().use { output ->
            output.write(header.toByteArray(Charsets.UTF_8))
            output.write(body)
            output.flush()
        }
    }

    companion object {
        private const val SOCKET_TIMEOUT_MS = 7000
        private const val UPLOAD_SOCKET_TIMEOUT_MS = 120000
        private const val RESTORE_SOCKET_TIMEOUT_MS = 120000
        private const val UPDATE_SOCKET_TIMEOUT_MS = 180000
        private const val MAX_HEADER_LINE_BYTES = 8192
        private const val NO_BODY_BYTES = 0L
        private const val LOGIN_BODY_BYTES = 8L * 1024L
        private const val SMALL_ACTION_BODY_BYTES = 4L * 1024L
        private const val BMKG_ACTION_BODY_BYTES = 128L * 1024L
        private const val DEFAULT_NON_POST_BODY_BYTES = 8L * 1024L
        private const val DEFAULT_POST_BODY_BYTES = 64L * 1024L
        private const val STATE_SAVE_BODY_BYTES = 2L * 1024L * 1024L
        private const val LOGO_UPLOAD_BODY_BYTES = 3L * 1024L * 1024L
        private const val IMAGE_UPLOAD_BODY_BYTES = 12L * 1024L * 1024L
        private const val VIDEO_UPLOAD_BODY_BYTES = 140L * 1024L * 1024L
        private const val RESTORE_BODY_BYTES = 50L * 1024L * 1024L
        private const val MAX_CLIENT_THREADS = 8
        private const val PORT_FALLBACK_RANGE = 9
    }
}
