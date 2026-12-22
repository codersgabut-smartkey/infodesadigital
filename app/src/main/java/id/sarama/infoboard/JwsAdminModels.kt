package id.sarama.infoboard

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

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
