package id.sarama.infodesa.server

import java.security.SecureRandom
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

class AuthSessionManager(
    private val tokenTtlMs: Long = DEFAULT_TOKEN_TTL_MS,
    private val maxLoginFailures: Int = DEFAULT_MAX_LOGIN_FAILURES,
    private val loginLockMs: Long = DEFAULT_LOGIN_LOCK_MS
) {
    private data class FailureState(var count: Int = 0, var lockedUntil: Long = 0L)

    private val activeTokens = ConcurrentHashMap<String, Long>()
    private val failuresByClient = ConcurrentHashMap<String, FailureState>()
    private val secureRandom = SecureRandom()

    @Synchronized
    fun canAttemptLogin(clientKey: String = DEFAULT_CLIENT_KEY): Boolean {
        val state = failuresByClient[clientKey] ?: return true
        val now = System.currentTimeMillis()
        if (now >= state.lockedUntil) {
            if (state.lockedUntil > 0L) {
                state.lockedUntil = 0L
                state.count = 0
            }
            return true
        }
        return false
    }

    @Synchronized
    fun recordLoginSuccess(clientKey: String = DEFAULT_CLIENT_KEY) {
        failuresByClient.remove(clientKey)
    }

    @Synchronized
    fun recordLoginFailure(clientKey: String = DEFAULT_CLIENT_KEY) {
        val state = failuresByClient.getOrPut(clientKey) { FailureState() }
        state.count += 1
        if (state.count >= maxLoginFailures) {
            state.lockedUntil = System.currentTimeMillis() + loginLockMs
            state.count = 0
        }
    }

    fun createToken(): String {
        cleanupTokens()
        val randomBytes = ByteArray(16)
        secureRandom.nextBytes(randomBytes)
        val token = UUID.randomUUID().toString() + randomBytes.joinToString("") { "%02x".format(it) }
        activeTokens[token] = System.currentTimeMillis() + tokenTtlMs
        return token
    }

    fun revokeToken(headers: Map<String, String>): Boolean {
        val token = extractToken(headers) ?: return false
        return activeTokens.remove(token) != null
    }

    fun isAuthorized(headers: Map<String, String>): Boolean {
        cleanupTokens()
        val token = extractToken(headers) ?: return false
        val expiresAt = activeTokens[token] ?: return false
        return expiresAt >= System.currentTimeMillis()
    }

    private fun cleanupTokens() {
        val now = System.currentTimeMillis()
        val iterator = activeTokens.entries.iterator()
        while (iterator.hasNext()) {
            val entry = iterator.next()
            if (entry.value < now) iterator.remove()
        }
    }

    private fun extractToken(headers: Map<String, String>): String? {
        val headerToken = headers["x-admin-token"]?.takeIf { it.isNotBlank() }
        if (headerToken != null) return headerToken

        val auth = headers["authorization"] ?: ""
        if (auth.startsWith("Bearer ", ignoreCase = true)) {
            return auth.substringAfter(' ').trim()
        }

        // Token admin sengaja tidak diterima lewat query string supaya tidak tersimpan di URL/history.
        return null
    }

    companion object {
        const val DEFAULT_TOKEN_TTL_MS = 12L * 60L * 60L * 1000L
        private const val DEFAULT_MAX_LOGIN_FAILURES = 5
        private const val DEFAULT_LOGIN_LOCK_MS = 30L * 1000L
        private const val DEFAULT_CLIENT_KEY = "default"
    }
}
