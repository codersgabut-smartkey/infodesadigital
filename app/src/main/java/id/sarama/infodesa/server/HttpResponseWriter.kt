package id.sarama.infodesa.server

import android.content.Context
import org.json.JSONObject
import java.io.FileNotFoundException
import java.net.Socket

internal class HttpResponseWriter(
    private val context: Context,
    private val assetVersionProvider: () -> String
) {
    fun sendPinChangeRequired(socket: Socket) {
        sendJson(
            socket,
            403,
            JSONObject()
                .put("ok", false)
                .put("error", "PIN default masih aktif. Ganti PIN admin minimal 6 digit sebelum mengubah data dashboard.")
        )
    }

    fun sendPlainUnauthorizedNoPrompt(socket: Socket, message: String) {
        sendBytes(socket, 403, "text/plain; charset=utf-8", message.toByteArray(Charsets.UTF_8), null, "no-store")
    }

    fun sendUnauthorized(socket: Socket) {
        val body = JSONObject()
            .put("ok", false)
            .put("error", "Unauthorized")
            .toString()
            .toByteArray(Charsets.UTF_8)
        sendBytes(socket, 403, "application/json; charset=utf-8", body, null, "no-store")
    }

    fun sendAsset(socket: Socket, path: String, contentType: String) {
        try {
            val rawBytes = context.assets.open(path).use { it.readBytes() }
            val bytes = if (path.endsWith(".html", ignoreCase = true)) {
                String(rawBytes, Charsets.UTF_8)
                    .replace("__ASSET_VERSION__", assetVersionProvider())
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

    fun sendRepositoryJson(socket: Socket, block: () -> JSONObject) {
        try {
            sendJson(socket, 200, block())
        } catch (e: IllegalArgumentException) {
            sendJson(socket, 400, JSONObject().put("ok", false).put("error", e.message ?: "Data upload tidak valid"))
        }
    }

    fun sendJson(socket: Socket, code: Int, json: JSONObject) {
        sendBytes(socket, code, "application/json; charset=utf-8", json.toString().toByteArray(Charsets.UTF_8))
    }

    fun sendText(socket: Socket, code: Int, contentType: String, text: String) {
        sendBytes(socket, code, contentType, text.toByteArray(Charsets.UTF_8))
    }

    fun sendBytes(
        socket: Socket,
        code: Int,
        contentType: String,
        body: ByteArray,
        disposition: String? = null,
        cacheControl: String = "no-store"
    ) {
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
            append("Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n")
            append("Access-Control-Allow-Headers: Content-Type, Authorization, X-Admin-Token\r\n")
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
}
