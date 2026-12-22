package id.sarama.infoboard.server

import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.Tasks
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import id.sarama.infoboard.JwsAdminActivity
import org.json.JSONArray
import org.json.JSONObject
import java.net.URLDecoder
import java.util.concurrent.TimeUnit

internal class JwsRoutes(private val context: Context) {

    fun openJwsAdmin(): Pair<Int, JSONObject> {
        return try {
            Handler(Looper.getMainLooper()).post {
                val intent = Intent(context, JwsAdminActivity::class.java).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
            }
            200 to JSONObject().put("ok", true).put("message", "Membuka form Admin JWS...")
        } catch (e: Exception) {
            500 to JSONObject().put("ok", false).put("error", e.message ?: "Gagal membuka activity")
        }
    }

    fun broadcastFirestore(payload: JSONObject): Pair<Int, JSONObject> {
        return try {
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
                return 400 to JSONObject().put("ok", false).put("error", "Target ID Masjid dan Link YouTube tidak boleh kosong")
            }

            val targetList = if (rawTargets.equals("ALL", ignoreCase = true)) {
                listOf("ALL")
            } else {
                rawTargets.split(',', ';', '|', '\n').map { it.trim() }.filter { it.isNotBlank() }
            }

            if (targetList.isEmpty()) {
                return 400 to JSONObject().put("ok", false).put("error", "Target ID Masjid tidak valid")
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

            200 to JSONObject().put(
                "ok",
                true
            ).put("message", "Pengaturan, rentang waktu & video berhasil dikirim ke ${targetList.size} target JWS!")
        } catch (e: Exception) {
            500 to JSONObject().put("ok", false).put("error", e.message ?: "Gagal menyimpan ke Firestore")
        }
    }

    fun checkStatus(path: String): Pair<Int, JSONObject> {
        return try {
            val query = path.substringAfter("?", "")
            val masjidId = query.split('&')
                .map { it.split('=') }
                .find { it.getOrNull(0) == "id" }
                ?.getOrNull(1)
                ?.let { URLDecoder.decode(it, "UTF-8") }
                ?.trim()
                ?: ""
            if (masjidId.isEmpty()) {
                return 400 to JSONObject().put("ok", false).put("error", "ID Masjid kosong")
            }
            val firestore = FirebaseFirestore.getInstance()
            val doc = Tasks.await(firestore.collection("jws").document(masjidId).get(), 5, TimeUnit.SECONDS)
            val exists = doc.exists()
            200 to JSONObject()
                .put("ok", true)
                .put("connected", exists)
                .put("statusText", if (exists) "Terhubung (Online)" else "Tidak Terhubung (Belum Terdaftar)")
        } catch (_: Exception) {
            200 to JSONObject()
                .put("ok", true)
                .put("connected", false)
                .put("statusText", "Tidak Terhubung (Offline)")
        }
    }

    fun listDevices(): Pair<Int, JSONObject> {
        return try {
            val firestore = FirebaseFirestore.getInstance()
            val snapshot = Tasks.await(firestore.collection("jws").get(), 5, TimeUnit.SECONDS)
            val jsonArray = JSONArray()
            for (doc in snapshot.documents) {
                jsonArray.put(
                    JSONObject()
                        .put("masjidId", doc.id)
                        .put("videoUrl", doc.getString("videoUrl") ?: "")
                        .put("connected", true)
                        .put("statusText", "Terhubung (Online)")
                )
            }
            200 to JSONObject().put("ok", true).put("devices", jsonArray)
        } catch (_: Exception) {
            200 to JSONObject().put("ok", true).put("devices", JSONArray())
        }
    }
}
