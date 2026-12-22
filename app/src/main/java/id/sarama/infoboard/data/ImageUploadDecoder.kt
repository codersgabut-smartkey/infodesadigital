package id.sarama.infoboard.data

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.os.Build
import android.util.Base64
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.util.Locale
import kotlin.math.min
import kotlin.math.roundToInt

data class UploadedImage(
    val bytes: ByteArray,
    val extension: String
)

object ImageUploadDecoder {
    private const val MAX_IMAGE_WIDTH = 4096
    private const val MAX_IMAGE_HEIGHT = 4096
    private const val MAX_IMAGE_PIXELS = 16_777_216L // 4096 x 4096

    fun decode(
        rawJson: String,
        fallbackName: String,
        maxBytes: Int,
        allowSvg: Boolean,
        emptyMessage: String,
        invalidMessage: String,
        tooLargeMessage: String,
        formatMessage: String,
        targetMaxWidth: Int = MAX_IMAGE_WIDTH,
        targetMaxHeight: Int = MAX_IMAGE_HEIGHT,
        forceOutputExtension: String? = null,
        outputQuality: Int = 86,
        maxOutputBytes: Int = maxBytes
    ): UploadedImage {
        val payload = JSONObject(rawJson)
        val dataUrl = payload.optString("dataUrl", "").trim()
        val base64 = payload.optString("base64", "").trim()
        val fileName = payload.optString("fileName", fallbackName).trim().ifBlank { fallbackName }
        val mimeFromPayload = payload.optString("mime", "").lowercase(Locale.US).trim()
        val mimeFromDataUrl = Regex("^data:([^;,]+)").find(dataUrl)?.groupValues?.getOrNull(1)?.lowercase(Locale.US)?.trim() ?: ""
        val declaredMime = mimeFromDataUrl.ifBlank { mimeFromPayload }
        val declaredExtension = extensionFromFileName(fileName)

        if (allowSvg && (declaredExtension == "svg" || declaredMime.contains("svg"))) {
            throw IllegalArgumentException("SVG tidak didukung untuk upload gambar ini. Gunakan PNG, JPG, atau WEBP.")
        }
        if (declaredExtension != null && !isSupportedRasterExtension(declaredExtension)) {
            throw IllegalArgumentException(formatMessage)
        }
        if (declaredMime.isNotBlank() && mimeToKind(declaredMime) == null) {
            throw IllegalArgumentException(formatMessage)
        }

        val encoded = when {
            dataUrl.contains(",") -> dataUrl.substringAfter(',')
            base64.isNotBlank() -> base64
            else -> throw IllegalArgumentException(emptyMessage)
        }

        if (encodedBase64Length(encoded) > maxBase64LengthFor(maxBytes)) {
            throw IllegalArgumentException(tooLargeMessage)
        }

        val bytes = try {
            Base64.decode(encoded, Base64.DEFAULT)
        } catch (e: Exception) {
            throw IllegalArgumentException(invalidMessage)
        }
        if (bytes.isEmpty()) throw IllegalArgumentException(emptyMessage)
        if (bytes.size > maxBytes) throw IllegalArgumentException(tooLargeMessage)

        val signatureKind = detectImageKind(bytes)
            ?: throw IllegalArgumentException("File bukan gambar valid. Gunakan PNG, JPG, atau WEBP.")

        if (declaredExtension != null && declaredExtension != signatureKind.extension) {
            throw IllegalArgumentException("Extension file tidak sesuai dengan isi gambar.")
        }

        val mimeKind = if (declaredMime.isBlank()) null else mimeToKind(declaredMime)
        if (mimeKind != null && mimeKind != signatureKind) {
            throw IllegalArgumentException("MIME gambar tidak sesuai dengan isi file.")
        }

        val bounds = validateImageBounds(bytes, invalidMessage)
        val outputExtension = normalizeOutputExtension(forceOutputExtension) ?: signatureKind.extension
        val targetWidth = targetMaxWidth.coerceIn(1, MAX_IMAGE_WIDTH)
        val targetHeight = targetMaxHeight.coerceIn(1, MAX_IMAGE_HEIGHT)

        val shouldReencode = outputExtension != signatureKind.extension ||
            bounds.width > targetWidth ||
            bounds.height > targetHeight ||
            bytes.size > maxOutputBytes
        if (!shouldReencode) {
            return UploadedImage(bytes, signatureKind.extension)
        }

        return resizeAndEncode(
            bytes = bytes,
            sourceWidth = bounds.width,
            sourceHeight = bounds.height,
            targetMaxWidth = targetWidth,
            targetMaxHeight = targetHeight,
            outputExtension = outputExtension,
            outputQuality = outputQuality,
            maxBytes = maxOutputBytes,
            invalidMessage = invalidMessage,
            tooLargeMessage = tooLargeMessage
        )
    }

    fun decodeDataUrlBytes(dataUrl: String): ByteArray {
        val base64 = dataUrl.substringAfter(',', dataUrl).trim()
        return Base64.decode(base64, Base64.DEFAULT)
    }

    private fun validateImageBounds(bytes: ByteArray, invalidMessage: String): ImageBounds {
        val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options)
        val width = options.outWidth
        val height = options.outHeight
        if (width <= 0 || height <= 0) {
            throw IllegalArgumentException(invalidMessage)
        }
        if (width > MAX_IMAGE_WIDTH || height > MAX_IMAGE_HEIGHT) {
            throw IllegalArgumentException("Dimensi gambar maksimal ${MAX_IMAGE_WIDTH}x${MAX_IMAGE_HEIGHT} piksel.")
        }
        if (width.toLong() * height.toLong() > MAX_IMAGE_PIXELS) {
            throw IllegalArgumentException("Total piksel gambar maksimal ${MAX_IMAGE_PIXELS} piksel.")
        }
        return ImageBounds(width, height)
    }

    private fun resizeAndEncode(
        bytes: ByteArray,
        sourceWidth: Int,
        sourceHeight: Int,
        targetMaxWidth: Int,
        targetMaxHeight: Int,
        outputExtension: String,
        outputQuality: Int,
        maxBytes: Int,
        invalidMessage: String,
        tooLargeMessage: String
    ): UploadedImage {
        val sampleSize = calculateInSampleSize(sourceWidth, sourceHeight, targetMaxWidth, targetMaxHeight)
        val decodeOptions = BitmapFactory.Options().apply { inSampleSize = sampleSize }
        val decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, decodeOptions)
            ?: throw IllegalArgumentException(invalidMessage)

        val scaled = scaleBitmapIfNeeded(decoded, targetMaxWidth, targetMaxHeight)
        val outputBitmap = if (outputExtension == "jpg") bitmapOnWhiteBackground(scaled) else scaled
        val compressed = try {
            val format = compressFormatFor(outputExtension)
            val startQuality = outputQuality.coerceIn(60, 95)
            val qualitySteps = if (outputExtension == "png") {
                listOf(startQuality)
            } else {
                generateSequence(startQuality) { previous -> (previous - 5).takeIf { it >= 60 } }.toList()
            }
            var bestBytes: ByteArray? = null
            for (quality in qualitySteps) {
                val candidate = ByteArrayOutputStream().use { output ->
                    if (!outputBitmap.compress(format, quality, output)) {
                        throw IllegalArgumentException("Gagal mengompres gambar upload")
                    }
                    output.toByteArray()
                }
                bestBytes = candidate
                if (candidate.size <= maxBytes) break
            }
            bestBytes ?: ByteArray(0)
        } finally {
            if (outputBitmap !== scaled) outputBitmap.recycle()
            if (scaled !== decoded) scaled.recycle()
            decoded.recycle()
        }

        if (compressed.isEmpty()) throw IllegalArgumentException(invalidMessage)
        if (compressed.size > maxBytes) throw IllegalArgumentException(tooLargeMessage)
        return UploadedImage(compressed, outputExtension)
    }

    private fun scaleBitmapIfNeeded(bitmap: Bitmap, targetMaxWidth: Int, targetMaxHeight: Int): Bitmap {
        if (bitmap.width <= targetMaxWidth && bitmap.height <= targetMaxHeight) return bitmap
        val scale = min(targetMaxWidth.toFloat() / bitmap.width.toFloat(), targetMaxHeight.toFloat() / bitmap.height.toFloat())
        val width = (bitmap.width * scale).roundToInt().coerceAtLeast(1)
        val height = (bitmap.height * scale).roundToInt().coerceAtLeast(1)
        return Bitmap.createScaledBitmap(bitmap, width, height, true)
    }

    private fun bitmapOnWhiteBackground(bitmap: Bitmap): Bitmap {
        if (!bitmap.hasAlpha()) return bitmap
        val output = Bitmap.createBitmap(bitmap.width, bitmap.height, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(output)
        canvas.drawColor(Color.WHITE)
        canvas.drawBitmap(bitmap, 0f, 0f, null)
        return output
    }

    private fun calculateInSampleSize(width: Int, height: Int, targetMaxWidth: Int, targetMaxHeight: Int): Int {
        var sampleSize = 1
        while (width / sampleSize > targetMaxWidth * 2 || height / sampleSize > targetMaxHeight * 2) {
            sampleSize *= 2
        }
        return sampleSize.coerceAtLeast(1)
    }

    @Suppress("DEPRECATION")
    private fun compressFormatFor(extension: String): Bitmap.CompressFormat {
        return when (extension) {
            "png" -> Bitmap.CompressFormat.PNG
            "webp" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                Bitmap.CompressFormat.WEBP_LOSSY
            } else {
                Bitmap.CompressFormat.WEBP
            }
            else -> Bitmap.CompressFormat.JPEG
        }
    }

    private fun detectImageKind(bytes: ByteArray): ImageKind? {
        return when {
            isPng(bytes) -> ImageKind.PNG
            isJpeg(bytes) -> ImageKind.JPG
            isWebp(bytes) -> ImageKind.WEBP
            else -> null
        }
    }

    private fun isPng(bytes: ByteArray): Boolean {
        val sig = byteArrayOf(0x89.toByte(), 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)
        return bytes.size >= sig.size && sig.indices.all { bytes[it] == sig[it] }
    }

    private fun isJpeg(bytes: ByteArray): Boolean {
        return bytes.size >= 3 &&
            bytes[0] == 0xFF.toByte() &&
            bytes[1] == 0xD8.toByte() &&
            bytes[2] == 0xFF.toByte()
    }

    private fun isWebp(bytes: ByteArray): Boolean {
        return bytes.size >= 12 &&
            bytes[0] == 'R'.code.toByte() &&
            bytes[1] == 'I'.code.toByte() &&
            bytes[2] == 'F'.code.toByte() &&
            bytes[3] == 'F'.code.toByte() &&
            bytes[8] == 'W'.code.toByte() &&
            bytes[9] == 'E'.code.toByte() &&
            bytes[10] == 'B'.code.toByte() &&
            bytes[11] == 'P'.code.toByte()
    }

    private fun encodedBase64Length(value: String): Int {
        var count = 0
        value.forEach { if (!it.isWhitespace()) count++ }
        return count
    }

    private fun maxBase64LengthFor(maxBytes: Int): Int {
        return ((maxBytes + 2) / 3) * 4 + 8
    }

    private fun extensionFromFileName(fileName: String): String? {
        val name = fileName.substringBefore('?', fileName).substringBefore('#', fileName).lowercase(Locale.US).trim()
        val dot = name.lastIndexOf('.')
        if (dot < 0 || dot == name.lastIndex) return null
        return when (name.substring(dot + 1)) {
            "jpeg" -> "jpg"
            "jpg" -> "jpg"
            "png" -> "png"
            "webp" -> "webp"
            "svg" -> "svg"
            else -> name.substring(dot + 1)
        }
    }

    private fun normalizeOutputExtension(value: String?): String? {
        return when (value?.lowercase(Locale.US)?.trim()) {
            null, "" -> null
            "jpeg", "jpg" -> "jpg"
            "png" -> "png"
            "webp" -> "webp"
            else -> null
        }
    }

    private fun isSupportedRasterExtension(ext: String): Boolean {
        return ext == "jpg" || ext == "png" || ext == "webp"
    }

    private fun mimeToKind(mime: String): ImageKind? {
        return when (mime.substringBefore(';').lowercase(Locale.US).trim()) {
            "image/jpeg", "image/jpg" -> ImageKind.JPG
            "image/png" -> ImageKind.PNG
            "image/webp" -> ImageKind.WEBP
            else -> null
        }
    }

    private data class ImageBounds(val width: Int, val height: Int)

    private enum class ImageKind(val extension: String) {
        PNG("png"),
        JPG("jpg"),
        WEBP("webp")
    }
}
