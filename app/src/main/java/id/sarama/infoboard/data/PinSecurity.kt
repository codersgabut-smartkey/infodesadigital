package id.sarama.infoboard.data

import android.util.Base64
import org.json.JSONObject
import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

object PinSecurity {
    private const val PBKDF2_PREFIX = "pbkdf2$"
    private const val PBKDF2_ITERATIONS = 10_000
    private const val PBKDF2_KEY_BITS = 256

    fun setPinHash(system: JSONObject, pin: String, random: SecureRandom) {
        val saltBytes = ByteArray(16)
        random.nextBytes(saltBytes)
        val salt = saltBytes.joinToString("") { "%02x".format(it) }
        system.put("adminPinSalt", salt)
        system.put("adminPinHash", hashPin(pin, salt))
    }

    fun hashPin(pin: String, salt: String): String {
        val spec = PBEKeySpec(pin.toCharArray(), salt.toByteArray(Charsets.UTF_8), PBKDF2_ITERATIONS, PBKDF2_KEY_BITS)
        val derived = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
        return "$PBKDF2_PREFIX$PBKDF2_ITERATIONS$" + Base64.encodeToString(derived, Base64.NO_WRAP)
    }

    fun verifyPin(pin: String, salt: String, storedHash: String): Boolean {
        if (storedHash.startsWith(PBKDF2_PREFIX)) {
            val parts = storedHash.split('$')
            if (parts.size != 3) return false
            val iterations = parts[1].toIntOrNull()?.takeIf { it in 1_000..200_000 } ?: return false
            val spec = PBEKeySpec(pin.toCharArray(), salt.toByteArray(Charsets.UTF_8), iterations, PBKDF2_KEY_BITS)
            val derived = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
            val candidate = "$PBKDF2_PREFIX$iterations$" + Base64.encodeToString(derived, Base64.NO_WRAP)
            return slowEquals(storedHash, candidate)
        }
        // Backward compatibility for legacy single-round SHA-256 hashes.
        val legacyDigest = MessageDigest.getInstance("SHA-256").digest("$salt:$pin".toByteArray(Charsets.UTF_8))
        val legacyHash = Base64.encodeToString(legacyDigest, Base64.NO_WRAP)
        return slowEquals(storedHash, legacyHash)
    }

    fun isLegacyHash(storedHash: String): Boolean = !storedHash.startsWith(PBKDF2_PREFIX)

    fun slowEquals(a: String, b: String): Boolean {
        val ab = a.toByteArray(Charsets.UTF_8)
        val bb = b.toByteArray(Charsets.UTF_8)
        var diff = ab.size xor bb.size
        val max = maxOf(ab.size, bb.size)
        for (i in 0 until max) {
            val av = if (i < ab.size) ab[i].toInt() else 0
            val bv = if (i < bb.size) bb[i].toInt() else 0
            diff = diff or (av xor bv)
        }
        return diff == 0
    }
}
