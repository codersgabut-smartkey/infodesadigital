package id.sarama.infoboard

import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.Tasks
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions

class JwsAdminActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    JwsAdminScreen(
                        onBack = { finish() },
                        onShowToast = { message ->
                            Toast.makeText(this@JwsAdminActivity, message, Toast.LENGTH_SHORT).show()
                        }
                    )
                }
            }
        }
    }
}

class TimeRangeItem(startTime: String, endTime: String) {
    var startTime by mutableStateOf(startTime)
    var endTime by mutableStateOf(endTime)
}

class MasjidDeviceItem(id: String) {
    var masjidId by mutableStateOf(id)
    var isConnected by mutableStateOf(false)
    var statusText by mutableStateOf("Belum Dicek")
    var isChecking by mutableStateOf(false)
}

fun extractYouTubeVideoId(url: String): String {
    val trimmed = url.trim()
    if (trimmed.isEmpty()) return ""
    val regex = "^.*(youtu.be/|v/|u/\\w/|embed/|shorts/|watch\\?v=|&v=)([^#&?]*).*".toRegex()
    val matchResult = regex.find(trimmed)
    val id = matchResult?.groupValues?.getOrNull(2) ?: ""
    return if (id.length == 11) id else ""
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun JwsAdminScreen(
    onBack: () -> Unit,
    onShowToast: (String) -> Unit
) {
    val masjidDevices = remember {
        mutableStateListOf(MasjidDeviceItem("masjid_sukajaya"))
    }
    var youtubeUrl by remember { mutableStateOf("") }
    var popupDelay by remember { mutableStateOf("60") }
    val timeRanges = remember {
        mutableStateListOf(
            TimeRangeItem("04:30", "06:00"),
            TimeRangeItem("11:30", "13:00")
        )
    }
    var isLoading by remember { mutableStateOf(false) }

    fun checkDeviceConnection(item: MasjidDeviceItem) {
        val id = item.masjidId.trim()
        if (id.isEmpty()) {
            onShowToast("ID Masjid tidak boleh kosong!")
            return
        }
        item.isChecking = true
        item.statusText = "Memeriksa..."
        FirebaseFirestore.getInstance()
            .collection("jws")
            .document(id)
            .get()
            .addOnSuccessListener { doc ->
                item.isChecking = false
                if (doc.exists()) {
                    val lastSeen = doc.getLong("lastSeen") ?: doc.getLong("timestamp") ?: 0L
                    val now = System.currentTimeMillis()
                    val isOnline = (lastSeen > 0L && (now - lastSeen < 15 * 60 * 1000)) || doc.contains("videoUrl")
                    if (isOnline) {
                        item.isConnected = true
                        item.statusText = "Terhubung (Online)"
                    } else {
                        item.isConnected = false
                        item.statusText = "Tidak Terhubung (Offline)"
                    }
                } else {
                    item.isConnected = false
                    item.statusText = "Belum Terdaftar / Offline"
                }
            }
            .addOnFailureListener { e ->
                item.isChecking = false
                item.isConnected = false
                item.statusText = "Gagal: ${e.message}"
            }
    }

    fun fetchFirebaseJwsDevices() {
        isLoading = true
        FirebaseFirestore.getInstance()
            .collection("jws")
            .get()
            .addOnSuccessListener { snapshot ->
                isLoading = false
                if (!snapshot.isEmpty) {
                    masjidDevices.clear()
                    for (doc in snapshot.documents) {
                        val item = MasjidDeviceItem(doc.id)
                        item.isConnected = true
                        item.statusText = "Terhubung (Online)"
                        masjidDevices.add(item)
                    }
                    onShowToast("Berhasil menyinkronkan ${snapshot.size()} perangkat JWS dari Firebase.")
                } else {
                    onShowToast("Belum ada perangkat JWS terdaftar di Firebase.")
                }
            }
            .addOnFailureListener { e ->
                isLoading = false
                onShowToast("Gagal memuat dari Firebase: ${e.message}")
            }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        "Admin JWS YouTube & Pengaturan JWS",
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                    )
                },
                navigationIcon = {
                    TextButton(onClick = onBack) {
                        Text("← Kembali")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.surfaceVariant
                )
            )
        }
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .padding(horizontal = 14.dp, vertical = 12.dp)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Card 1: Perangkat JWS Masjid
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
            ) {
                Column(
                    modifier = Modifier.padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "📡 Perangkat JWS Masjid (${masjidDevices.size})",
                                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold)
                            )
                            Text(
                                text = "ID Perangkat penerima broadcast video & jadwal",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            OutlinedButton(
                                onClick = { fetchFirebaseJwsDevices() },
                                modifier = Modifier.height(34.dp),
                                contentPadding = PaddingValues(horizontal = 8.dp)
                            ) {
                                Text("🔄 Sync", fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                            }
                            Button(
                                onClick = { masjidDevices.add(MasjidDeviceItem("")) },
                                modifier = Modifier.height(34.dp),
                                contentPadding = PaddingValues(horizontal = 8.dp)
                            ) {
                                Text("+ Tambah", fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }

                    masjidDevices.forEachIndexed { index, device ->
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(
                                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                                    shape = RoundedCornerShape(8.dp)
                                )
                                .border(
                                    width = 1.dp,
                                    color = MaterialTheme.colorScheme.outlineVariant,
                                    shape = RoundedCornerShape(8.dp)
                                )
                                .padding(8.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "#${index + 1}",
                                    style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                                OutlinedTextField(
                                    value = device.masjidId,
                                    onValueChange = { device.masjidId = it },
                                    placeholder = { Text("cth: masjid_sukajaya", fontSize = 12.sp) },
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(48.dp),
                                    singleLine = true,
                                    textStyle = MaterialTheme.typography.bodySmall.copy(
                                        fontFamily = FontFamily.Monospace,
                                        fontWeight = FontWeight.SemiBold
                                    )
                                )
                                OutlinedButton(
                                    onClick = { checkDeviceConnection(device) },
                                    enabled = !device.isChecking,
                                    modifier = Modifier.height(36.dp),
                                    contentPadding = PaddingValues(horizontal = 8.dp)
                                ) {
                                    Text(if (device.isChecking) "Cek..." else "Cek", fontSize = 11.sp)
                                }
                                FilledTonalButton(
                                    onClick = {
                                        if (masjidDevices.size > 1) {
                                            masjidDevices.removeAt(index)
                                        } else {
                                            onShowToast("Minimal harus ada 1 perangkat!")
                                        }
                                    },
                                    modifier = Modifier.height(36.dp),
                                    contentPadding = PaddingValues(horizontal = 8.dp),
                                    colors = ButtonDefaults.filledTonalButtonColors(
                                        containerColor = MaterialTheme.colorScheme.errorContainer,
                                        contentColor = MaterialTheme.colorScheme.onErrorContainer
                                    )
                                ) {
                                    Text("✕", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                }
                            }
                            // Status Badge
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                val statusBg = when {
                                    device.isChecking -> Color(0xFFDBEAFE)
                                    device.isConnected -> Color(0xFFD1FAE5)
                                    else -> Color(0xFFFEE2E2)
                                }
                                val statusColor = when {
                                    device.isChecking -> Color(0xFF1D4ED8)
                                    device.isConnected -> Color(0xFF047857)
                                    else -> Color(0xFFB91C1C)
                                }
                                val dot = when {
                                    device.isChecking -> "⏳"
                                    device.isConnected -> "🟢"
                                    else -> "🔴"
                                }
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = statusBg
                                ) {
                                    Text(
                                        text = "$dot ${device.statusText}",
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        color = statusColor,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Card 2: Konten YouTube & Jeda Popup
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
            ) {
                Column(
                    modifier = Modifier.padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = "🎬 Konten Video YouTube & Jeda Popup",
                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold)
                    )

                    OutlinedTextField(
                        value = youtubeUrl,
                        onValueChange = { youtubeUrl = it },
                        label = { Text("Link Video YouTube", fontSize = 12.sp) },
                        placeholder = { Text("https://www.youtube.com/watch?v=...", fontSize = 12.sp) },
                        modifier = Modifier.fillMaxWidth(),
                        singleLine = true
                    )

                    // Live YouTube Preview Box
                    val ytId = extractYouTubeVideoId(youtubeUrl)
                    if (ytId.isNotEmpty()) {
                        Surface(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(8.dp),
                            color = Color(0xFF0F172A)
                        ) {
                            Row(
                                modifier = Modifier
                                    .padding(10.dp)
                                    .fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(width = 80.dp, height = 46.dp)
                                        .background(Color(0xFF1E293B), RoundedCornerShape(4.dp)),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text("▶ YouTube", color = Color.Red, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                                }
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        "● Live Preview YouTube",
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = Color(0xFFEF4444)
                                    )
                                    Text(
                                        "ID Video: $ytId",
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        color = Color(0xFFF8FAFC)
                                    )
                                }
                            }
                        }
                    } else if (youtubeUrl.trim().isNotEmpty()) {
                        Surface(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(6.dp),
                            color = Color(0xFFFEF2F2)
                        ) {
                            Text(
                                text = "⚠️ Format link YouTube kurang sesuai (contoh: https://www.youtube.com/watch?v=XXXXXXXXXXX)",
                                fontSize = 11.sp,
                                color = Color(0xFFDC2626),
                                modifier = Modifier.padding(8.dp)
                            )
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        OutlinedTextField(
                            value = popupDelay,
                            onValueChange = { popupDelay = it },
                            label = { Text("Jeda Popup Penayangan (detik)", fontSize = 12.sp) },
                            modifier = Modifier.weight(1f),
                            singleLine = true
                        )
                        Surface(
                            shape = RoundedCornerShape(6.dp),
                            color = MaterialTheme.colorScheme.surfaceVariant,
                            modifier = Modifier.padding(top = 8.dp)
                        ) {
                            Text(
                                text = "Detik",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 12.dp)
                            )
                        }
                    }
                }
            }

            // Card 3: Jadwal Operasional Penayangan JWS
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
            ) {
                Column(
                    modifier = Modifier.padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "⏰ Jadwal Operasional Penayangan JWS",
                                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold)
                            )
                            Text(
                                text = "Waktu aktif penayangan JWS secara otomatis",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Button(
                            onClick = { timeRanges.add(TimeRangeItem("05:00", "06:00")) },
                            modifier = Modifier.height(34.dp),
                            contentPadding = PaddingValues(horizontal = 8.dp)
                        ) {
                            Text("+ Tambah Jam", fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }

                    timeRanges.forEachIndexed { index, range ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(
                                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                                    shape = RoundedCornerShape(6.dp)
                                )
                                .padding(6.dp),
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Sesi ${index + 1}",
                                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            OutlinedTextField(
                                value = range.startTime,
                                onValueChange = { range.startTime = it },
                                placeholder = { Text("04:30", fontSize = 12.sp) },
                                modifier = Modifier
                                    .weight(1f)
                                    .height(48.dp),
                                singleLine = true
                            )
                            Text(
                                text = "s/d",
                                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            OutlinedTextField(
                                value = range.endTime,
                                onValueChange = { range.endTime = it },
                                placeholder = { Text("06:00", fontSize = 12.sp) },
                                modifier = Modifier
                                    .weight(1f)
                                    .height(48.dp),
                                singleLine = true
                            )
                            FilledTonalButton(
                                onClick = {
                                    if (timeRanges.size > 1) {
                                        timeRanges.removeAt(index)
                                    } else {
                                        onShowToast("Minimal harus ada 1 rentang waktu!")
                                    }
                                },
                                modifier = Modifier.height(36.dp),
                                contentPadding = PaddingValues(horizontal = 8.dp),
                                colors = ButtonDefaults.filledTonalButtonColors(
                                    containerColor = MaterialTheme.colorScheme.errorContainer,
                                    contentColor = MaterialTheme.colorScheme.onErrorContainer
                                )
                            ) {
                                Text("✕", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(4.dp))

            // Primary Action Button
            Button(
                onClick = {
                    val validDevices = masjidDevices.map { it.masjidId.trim() }.filter { it.isNotEmpty() }
                    val trimmedUrl = youtubeUrl.trim()
                    val delaySec = popupDelay.trim().toIntOrNull() ?: 60

                    if (validDevices.isEmpty() || trimmedUrl.isEmpty()) {
                        onShowToast("Minimal 1 ID Masjid dan Link YouTube harus diisi!")
                        return@Button
                    }

                    isLoading = true
                    val timeRangesList = timeRanges.map {
                        mapOf("startTime" to it.startTime.trim(), "endTime" to it.endTime.trim())
                    }
                    val data = mapOf(
                        "videoUrl" to trimmedUrl,
                        "popupDelay" to delaySec,
                        "popupDelaySeconds" to delaySec,
                        "timeRanges" to timeRangesList
                    )

                    val firestore = FirebaseFirestore.getInstance()
                    val tasks = mutableListOf<Task<Void>>()
                    for (devId in validDevices) {
                        val task = firestore.collection("jws")
                            .document(devId)
                            .set(data, SetOptions.merge())
                        tasks.add(task)
                    }

                    Tasks.whenAllComplete(tasks)
                        .addOnSuccessListener {
                            isLoading = false
                            onShowToast("Berhasil mengirim ke ${validDevices.size} perangkat JWS!")
                            masjidDevices.forEach { dev -> checkDeviceConnection(dev) }
                        }
                        .addOnFailureListener { e ->
                            isLoading = false
                            onShowToast("Gagal mengirim ke beberapa perangkat: ${e.message}")
                        }
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
                enabled = !isLoading,
                shape = RoundedCornerShape(8.dp)
            ) {
                if (isLoading) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(20.dp),
                        color = MaterialTheme.colorScheme.onPrimary,
                        strokeWidth = 2.dp
                    )
                } else {
                    Text("🚀 Tayangkan & Simpan di JWS Masjid", style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Bold))
                }
            }
        }
    }
}
