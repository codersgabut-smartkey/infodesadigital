package id.sarama.infodesa

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (!BOOT_ACTIONS.contains(action)) return

        val launchIntent = Intent(context, MainActivity::class.java).apply {
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
            putExtra(EXTRA_AUTOSTART_ACTION, action)
        }

        // Coba buka langsung. Pada sebagian Android TV/STB ini cukup.
        try {
            context.startActivity(launchIntent)
        } catch (_: Exception) {
            // Beberapa firmware menolak start Activity langsung dari receiver.
            // Fallback di bawah akan mencoba ulang setelah sistem boot lebih siap.
        }

        scheduleFallbackLaunch(context, launchIntent)
    }

    private fun scheduleFallbackLaunch(context: Context, launchIntent: Intent) {
        val flags = PendingIntent.FLAG_UPDATE_CURRENT or
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0
        val pendingIntent = PendingIntent.getActivity(context, REQUEST_AUTOSTART, launchIntent, flags)
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        val triggerAt = System.currentTimeMillis() + AUTOSTART_DELAY_MS
        try {
            alarmManager.set(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent)
        } catch (_: Exception) {
            // Jika alarm diblokir vendor, percobaan startActivity langsung di atas tetap menjadi jalur utama.
        }
    }

    companion object {
        private const val REQUEST_AUTOSTART = 23011
        private const val AUTOSTART_DELAY_MS = 12_000L
        const val EXTRA_AUTOSTART_ACTION = "id.sarama.infodesa.extra.AUTOSTART_ACTION"

        private val BOOT_ACTIONS = setOf(
            Intent.ACTION_BOOT_COMPLETED,
            "android.intent.action.QUICKBOOT_POWERON",
            "com.htc.intent.action.QUICKBOOT_POWERON",
            Intent.ACTION_MY_PACKAGE_REPLACED
        )
    }
}
