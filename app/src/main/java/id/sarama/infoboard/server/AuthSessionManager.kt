package id.sarama.infoboard.server

import java.security.SecureRandom
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

class AuthSessionManager(
    private val tokenTtlMs: Long = DEFAULT_TOKEN_TTL_MS,
    private val maxLoginFailures: Int = DEFAULT_MAX_LOGIN_FAILURES,
    private val loginLockMs: Long = DEFAULT_LOGIN_LOCK_MS
) {
    private val activeTokens = ConcurrentHashMap<String, Long>()
    private val secureRandom = SecureRandom()

    private var failedLoginCount: Int = 0
    private var loginLockedUntil: Long = 0L

    @Synchronized
    fun canAttemptLogin(): Boolean {
        return System.currentTimeMillis() >= loginLockedUntil
    }

    @Synchronized
    fun recordLoginSuccess() {
        failedLoginCount = 0
        loginLockedUntil = 0L
    }

    @Synchronized
    fun recordLoginFailure() {
        failedLoginCount += 1
        if (failedLoginCount >= maxLoginFailures) {
            loginLockedUntil = System.currentTimeMillis() + loginLockMs
            failedLoginCount = 0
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
            if (entry.value < now) {
                iterator.remove()
            }
        }
    }

    private fun extractToken(headers: Map<String, String>): String? {
        val headerToken = (headers["x-admin-token"] ?: headers["x-desa-token"])?.takeIf { it.isNotBlank() }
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
    }
}
