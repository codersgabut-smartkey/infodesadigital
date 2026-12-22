package id.sarama.infoboard.update

import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.net.Uri
import android.os.ParcelFileDescriptor
import java.io.File
import java.io.FileNotFoundException

class UpdateApkProvider : ContentProvider() {
    override fun onCreate(): Boolean = true

    override fun openFile(uri: Uri, mode: String): ParcelFileDescriptor {
        if (mode != "r") throw SecurityException("UpdateApkProvider hanya mendukung mode baca")
        val ctx = context ?: throw FileNotFoundException("Context tidak tersedia")
        val segment = uri.lastPathSegment
        if (segment != PENDING_APK_NAME) throw FileNotFoundException("File update tidak valid")
        val file = pendingApkFile(ctx)
        if (!file.isFile || !file.canRead()) throw FileNotFoundException("File update tidak ditemukan")
        return ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY)
    }

    override fun getType(uri: Uri): String = APK_MIME_TYPE

    override fun query(
        uri: Uri,
        projection: Array<out String>?,
        selection: String?,
        selectionArgs: Array<out String>?,
        sortOrder: String?
    ): Cursor? = null

    override fun insert(uri: Uri, values: ContentValues?): Uri? = throw UnsupportedOperationException()
    override fun delete(uri: Uri, selection: String?, selectionArgs: Array<out String>?): Int = throw UnsupportedOperationException()
    override fun update(uri: Uri, values: ContentValues?, selection: String?, selectionArgs: Array<out String>?): Int =
        throw UnsupportedOperationException()

    companion object {
        const val AUTHORITY = "id.sarama.infodesa.updateprovider"
        const val APK_MIME_TYPE = "application/vnd.android.package-archive"
        const val PENDING_APK_NAME = "pending-update.apk"

        fun updatesDir(context: Context): File {
            return File(context.filesDir, "updates").apply { if (!exists()) mkdirs() }
        }

        fun pendingApkFile(context: Context): File {
            return File(updatesDir(context), PENDING_APK_NAME)
        }

        fun contentUri(context: Context): Uri {
            return Uri.Builder()
                .scheme("content")
                .authority(AUTHORITY)
                .appendPath(PENDING_APK_NAME)
                .build()
        }
    }
}
