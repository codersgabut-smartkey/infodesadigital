package id.sarama.infoboard.data

import android.util.Base64
import org.json.JSONObject
import java.security.MessageDigest
import java.security.SecureRandom

object PinSecurity {
    fun setPinHash(system: JSONObject, pin: String, random: SecureRandom) {
        val saltBytes = ByteArray(16)
        random.nextBytes(saltBytes)
        val salt = saltBytes.joinToString("") { "%02x".format(it) }
        system.put("adminPinSalt", salt)
        system.put("adminPinHash", hashPin(pin, salt))
    }

    fun hashPin(pin: String, salt: String): String {
        val digest = MessageDigest.getInstance("SHA-256").digest("$salt:$pin".toByteArray(Charsets.UTF_8))
        return Base64.encodeToString(digest, Base64.NO_WRAP)
    }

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
