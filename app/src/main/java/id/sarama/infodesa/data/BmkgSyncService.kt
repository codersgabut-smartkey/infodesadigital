package id.sarama.infodesa.data

import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

internal class BmkgSyncService(
    private val lock: Any,
    private val getCalculatedState: () -> String,
    private val persist: (JSONObject) -> Unit
) {
    private data class BmkgWeatherAlertRequest(
        val endpoint: String,
        val keyword: String,
        val mode: String,
        val stateSnapshot: JSONObject
    )

    fun autoSyncIfDue(online: Boolean) {
        val shouldSync = synchronized(lock) {
            val state = JSONObject(getCalculatedState())
            val bmkg = state.optJSONObject("bmkg") ?: return@synchronized false
            if (!bmkg.optBoolean("enabled", true)) return@synchronized false

            val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
            val intervalMs = bmkg.optLong("intervalMinutes", 1L).coerceAtLeast(1L) * 60_000L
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

        if (shouldSync) syncAll("{}", online)
    }

    fun syncAll(rawJson: String, online: Boolean): SyncResult {
        val messages = mutableListOf<String>()
        var ok = false

        val weather = syncWeather(rawJson, online)
        messages += weather.message
        ok = ok || weather.ok

        val alert = syncWeatherAlert(rawJson, online)
        messages += alert.message
        ok = ok || alert.ok

        val quake = syncEarthquake(rawJson, online)
        messages += quake.message
        ok = ok || quake.ok

        return synchronized(lock) {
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

    fun syncWeather(rawJson: String, online: Boolean): SyncResult {
        val payload = JsonAndTimeUtils.parseJsonOrEmpty(rawJson)
        val adm4 = synchronized(lock) {
            val state = JSONObject(getCalculatedState())
            val bmkg = state.optJSONObject("bmkg") ?: JSONObject().also { state.put("bmkg", it) }
            val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
            if (!bmkg.optBoolean("enabled", true) || !bmkg.optBoolean("weatherEnabled", true)) {
                markWeatherStatus(state, "cache", "Cuaca BMKG nonaktif. Cache lama tetap dipakai.")
                persist(state)
                return SyncResult(state.toString(), "Cuaca BMKG nonaktif.", false)
            }

            val normalizedAdm4 = StateSanitizer.normalizeAdm4Code(payload.optString("adm4", bmkg.optString("adm4", "0")))
            if (normalizedAdm4 == "0") {
                bmkg.put("adm4", "0")
                markWeatherStatus(state, "cache", "Kode ADM4 BMKG belum disetel. Isi kode desa/kelurahan di dashboard.")
                sync.put("bmkgLastError", "Kode ADM4 BMKG belum disetel")
                persist(state)
                return SyncResult(
                    state.toString(),
                    "Kode ADM4 BMKG belum disetel. Isi kode wilayah desa/kelurahan, contoh 32.05.08.2011.",
                    false
                )
            }

            if (!online) {
                markWeatherStatus(state, "cache", "Offline. Cuaca BMKG terakhir tetap dipakai.")
                persist(state)
                return SyncResult(state.toString(), "Offline. Cuaca BMKG terakhir tetap dipakai.", false)
            }

            normalizedAdm4
        }

        val endpoint = BmkgHttpClient.BMKG_WEATHER_URL_TEMPLATE.replace("{adm4}", adm4)
        return try {
            BmkgHttpClient.requireBmkgUrl(endpoint)
            val remote = JSONObject(BmkgHttpClient.httpGet(endpoint))
            val weatherData = BmkgWeatherParser.normalizeBmkgWeather(remote)

            synchronized(lock) {
                val state = JSONObject(getCalculatedState())
                val bmkg = state.optJSONObject("bmkg") ?: JSONObject().also { state.put("bmkg", it) }
                val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
                val weather = state.optJSONObject("weather") ?: JSONObject().also { state.put("weather", it) }
                weather.put("temperature", weatherData.optString("temperature", weather.optString("temperature", "--°C")))
                weather.put("condition", weatherData.optString("condition", weather.optString("condition", "Menggunakan Cache")))
                weather.put("humidity", weatherData.optString("humidity", ""))
                weather.put("wind", weatherData.optString("wind", ""))
                weatherData.optJSONObject("location")?.let { weather.put("location", it) }
                weather.put(
                    "iconText",
                    weatherData.optString("iconText", BmkgWeatherParser.mapWeatherIcon(weatherData.optString("condition")))
                )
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
            synchronized(lock) {
                val state = JSONObject(getCalculatedState())
                val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
                markWeatherStatus(state, "cache", "Gagal sinkron BMKG. Cuaca cache tetap dipakai.")
                sync.put("bmkgLastError", e.message ?: "Gagal sinkron cuaca BMKG")
                persist(state)
                SyncResult(state.toString(), "Gagal sinkron cuaca BMKG. Cache lama tetap dipakai.", false)
            }
        }
    }

    fun syncWeatherAlert(rawJson: String, online: Boolean): SyncResult {
        val request = synchronized(lock) {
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

            val endpoint = bmkg.optString("warningUrl", BmkgHttpClient.BMKG_NOWCAST_RSS_URL)
                .ifBlank { BmkgHttpClient.BMKG_NOWCAST_RSS_URL }
            BmkgWeatherAlertRequest(
                endpoint = endpoint,
                keyword = bmkg.optString("warningKeyword", ""),
                mode = BmkgWeatherParser.normalizeWarningMode(bmkg.optString("warningMode", "local")),
                stateSnapshot = JSONObject(state.toString())
            )
        }

        return try {
            BmkgHttpClient.requireBmkgUrl(request.endpoint)
            val xml = BmkgHttpClient.httpGetText(request.endpoint, "application/xml,text/xml,*/*")
            val item = BmkgWeatherParser.findMatchingNowcastItem(xml, request.keyword, request.mode, request.stateSnapshot)

            synchronized(lock) {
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
                    alert.put("status", BmkgWeatherParser.noWeatherAlertStatus(request.mode))
                    sync.put("bmkgStatus", "Peringatan dini BMKG dicek")
                    SyncResult(state.toString(), BmkgWeatherParser.noWeatherAlertMessage(request.mode), true)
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
                    alert.put("status", BmkgWeatherParser.activeWeatherAlertStatus(request.mode))
                    sync.put("bmkgStatus", "Peringatan dini BMKG aktif")
                    SyncResult(state.toString(), BmkgWeatherParser.activeWeatherAlertMessage(request.mode), true)
                }
                persist(state)
                result.copy(state = state.toString())
            }
        } catch (e: Exception) {
            synchronized(lock) {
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

    fun syncEarthquake(rawJson: String, online: Boolean): SyncResult {
        val bmkgSnapshot = synchronized(lock) {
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
            val selected = BmkgEarthquakeParser.fetchBestBmkgEarthquake(bmkgSnapshot)
            if (selected.length() == 0) throw IllegalStateException("Data gempa BMKG kosong")
            synchronized(lock) {
                val state = JSONObject(getCalculatedState())
                val quake = state.optJSONObject("earthquake") ?: JSONObject().also { state.put("earthquake", it) }
                val sync = state.optJSONObject("sync") ?: JSONObject().also { state.put("sync", it) }
                val previousFingerprint = quake.optString("fingerprint", "")
                BmkgEarthquakeParser.updateEarthquakeCache(state, selected)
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
            synchronized(lock) {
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

    fun syncEarthquakeNow(rawJson: String, online: Boolean): SyncResult {
        val syncResult = syncEarthquake(rawJson, online)
        if (!syncResult.ok) {
            val cachedPopup = armLatestEarthquakePopup(rawJson, allowCacheFallback = true)
            return if (cachedPopup.ok) cachedPopup else syncResult
        }
        return armLatestEarthquakePopup(rawJson, allowCacheFallback = false)
    }

    fun triggerWeatherAlertPopupTest(rawJson: String): SyncResult = synchronized(lock) {
        val state = JSONObject(getCalculatedState())
        val payload = JsonAndTimeUtils.parseJsonOrEmpty(rawJson)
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
        SyncResult(state.toString(), "Popup cuaca tes aktif sementara.", true)
    }

    fun triggerEarthquakePopupTest(rawJson: String): SyncResult = synchronized(lock) {
        val state = JSONObject(getCalculatedState())
        val payload = JsonAndTimeUtils.parseJsonOrEmpty(rawJson)
        val popup = state.optJSONObject("earthquakePopup") ?: JSONObject().also { state.put("earthquakePopup", it) }
        val quakeTest = JSONObject()
        val now = System.currentTimeMillis()
        quakeTest.put("mode", "test")
        quakeTest.put("source", "SIMULASI")
        quakeTest.put("date", SimpleDateFormat("dd MMM yyyy", Locale("id", "ID")).format(Date(now)))
        quakeTest.put("time", SimpleDateFormat("HH:mm:ss 'WIB'", Locale.US).format(Date(now)))
        quakeTest.put("dateTime", JsonAndTimeUtils.formatIsoDateTimeCompat(Date(now), TimeZone.getDefault()))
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
        SyncResult(state.toString(), "Popup gempa tes aktif sementara.", true)
    }

    fun clearEarthquakePopupTest(): SyncResult = synchronized(lock) {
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
        SyncResult(state.toString(), "Popup gempa sementara dimatikan.", true)
    }

    fun clearTemporaryPopups(): SyncResult = synchronized(lock) {
        val state = JSONObject(getCalculatedState())
        val alert = state.optJSONObject("weatherAlert") ?: JSONObject().also { state.put("weatherAlert", it) }
        val signature = alert.optString("popupSignature", "").ifBlank {
            weatherAlertSignature(
                alert.optString("title", ""),
                alert.optString("text", alert.optString("area", "")),
                alert.optString("validUntil", "")
            )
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
        SyncResult(state.toString(), "Popup sementara dimatikan.", true)
    }

    fun armLatestEarthquakePopup(rawJson: String = "{}", allowCacheFallback: Boolean = false): SyncResult = synchronized(lock) {
        val state = JSONObject(getCalculatedState())
        val quake = state.optJSONObject("earthquake") ?: JSONObject()

        val magnitudeText = quake.optString("magnitude", quake.optString("Magnitude", quake.optString("mag", ""))).trim()
        val regionText = quake.optString(
            "region",
            quake.optString("Wilayah", quake.optString("wilayah", quake.optString("location", "")))
        ).trim()

        if (magnitudeText.isBlank() && regionText.isBlank()) {
            return SyncResult(state.toString(), "Data gempa BMKG asli belum tersedia untuk popup.", false)
        }

        val payload = JsonAndTimeUtils.parseJsonOrEmpty(rawJson)
        val popupExisting = state.optJSONObject("earthquakePopup") ?: JSONObject()
        val defaultDurationMs = popupExisting.optLong("showMs", 30_000L).coerceIn(7_000L, 600_000L)
        val durationMs = payload.optLong("durationMs", defaultDurationMs).coerceIn(7_000L, 600_000L)
        val now = System.currentTimeMillis()

        val sourceKey = quake.optString("sourceKey", quake.optString("source", quake.optString("jenis", ""))).ifBlank {
            val fromUrl = BmkgEarthquakeParser.earthquakeKeyFromUrl(quake.optString("sourceUrl", ""))
            if (fromUrl.isNotBlank()) fromUrl else when {
                quake.optString("felt", quake.optString("dirasakan", "")).isNotBlank() -> "gempadirasakan"
                else -> "autogempa"
            }
        }

        val sourceLabel = BmkgEarthquakeParser.earthquakeSourceLabel(sourceKey)
        quake.put("source", sourceKey)
        quake.put("sourceLabel", sourceLabel)

        val popup = state.optJSONObject("earthquakePopup") ?: JSONObject().also { state.put("earthquakePopup", it) }
        popup.put("enabled", true)
        popup.put("source", "bmkg_realtime")
        popup.put("sourceKey", sourceKey)
        popup.put("sourceLabel", sourceLabel)
        popup.put("forceShow", true)
        popup.put("showReason", "manual_bmkg_realtime")
        val eventId = BmkgEarthquakeParser.earthquakeStableEventId(quake)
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
        popup.put(
            "time",
            quake.optString("time", quake.optString("Jam", quake.optString("dateTime", quake.optString("DateTime", ""))))
        )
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

        SyncResult(
            state.toString(),
            "Data gempa BMKG asli diambil dari $sourceLabel. Popup diaktifkan di layar utama.",
            true
        )
    }

    private fun weatherAlertSignature(title: String, text: String, validUntil: String): String {
        return listOf(title, text, validUntil)
            .joinToString("|") { it.trim().replace(Regex("\\s+"), " ") }
            .take(512)
    }

    private fun maybeActivateEarthquakePopup(state: JSONObject, previousFingerprint: String) {
        val popup = state.optJSONObject("earthquakePopup") ?: JSONObject().also { state.put("earthquakePopup", it) }
        if (!popup.optBoolean("enabled", true)) return
        val quake = state.optJSONObject("earthquake") ?: return
        val newEventId = BmkgEarthquakeParser.earthquakeStableEventId(quake)
        if (newEventId.isBlank() || newEventId == previousFingerprint) return
        if (newEventId == popup.optString("lastAutoEventId", "")) return
        if (!BmkgEarthquakeParser.shouldShowEarthquakePopup(state, quake)) return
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

    private fun markWeatherStatus(state: JSONObject, source: String, message: String) {
        val weather = state.optJSONObject("weather") ?: JSONObject().also { state.put("weather", it) }
        weather.put("source", source)
        weather.put("status", message)
    }

    companion object {
        private const val BMKG_FAILED_RETRY_MS = 60L * 1000L
        private const val BMKG_OFFLINE_RETRY_MS = 60L * 1000L
        private const val WEATHER_ALERT_POPUP_DURATION_MS = 2L * 60L * 1000L
    }
}
