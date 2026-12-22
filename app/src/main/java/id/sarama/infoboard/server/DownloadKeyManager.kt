package id.sarama.infoboard.server

import java.security.SecureRandom
import java.util.concurrent.ConcurrentHashMap

class DownloadKeyManager(
    private val keyTtlMs: Long = DEFAULT_DOWNLOAD_KEY_TTL_MS
) {
    private val downloadKeys = ConcurrentHashMap<String, Pair<String, Long>>()
    private val secureRandom = SecureRandom()

    fun createDownloadKey(fileName: String): String {
        cleanupDownloadKeys()
        val randomBytes = ByteArray(16)
        secureRandom.nextBytes(randomBytes)
        val key = randomBytes.joinToString("") { "%02x".format(it) }
        downloadKeys[key] = fileName to (System.currentTimeMillis() + keyTtlMs)
        return key
    }

    fun isValidDownloadKey(key: String, fileName: String): Boolean {
        cleanupDownloadKeys()
        val value = downloadKeys[key] ?: return false
        return value.first == fileName && value.second >= System.currentTimeMillis()
    }

    fun consumeDownloadKey(key: String) {
        downloadKeys.remove(key)
    }

    private fun cleanupDownloadKeys() {
        val now = System.currentTimeMillis()
        val iterator = downloadKeys.entries.iterator()
        while (iterator.hasNext()) {
            val entry = iterator.next()
            if (entry.value.second < now) {
                iterator.remove()
            }
        }
    }

    companion object {
        const val DEFAULT_DOWNLOAD_KEY_TTL_MS = 2L * 60L * 1000L
    }
}
