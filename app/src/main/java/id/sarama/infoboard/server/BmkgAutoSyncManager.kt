package id.sarama.infoboard.server

import android.content.Context
import id.sarama.infoboard.data.AppStateRepository
import id.sarama.infoboard.net.DeviceNetwork
import java.util.concurrent.ExecutorService
import java.util.concurrent.RejectedExecutionException
import java.util.concurrent.atomic.AtomicBoolean

class BmkgAutoSyncManager(
    private val context: Context,
    private val repository: AppStateRepository,
    private val executor: ExecutorService,
    private val onError: (String) -> Unit
) {
    private val running = AtomicBoolean(false)
    private val schedulerRunning = AtomicBoolean(false)

    @Volatile
    private var schedulerThread: Thread? = null

    fun startScheduler() {
        if (!schedulerRunning.compareAndSet(false, true)) return
        schedulerThread = Thread {
            while (schedulerRunning.get()) {
                trigger()
                try {
                    Thread.sleep(SCHEDULER_CHECK_MS)
                } catch (_: InterruptedException) {
                    // Stop requested.
                }
            }
        }.apply {
            name = "DesaInfoBmkgAutoSyncScheduler"
            isDaemon = true
            start()
        }
    }

    fun stopScheduler() {
        schedulerRunning.set(false)
        schedulerThread?.interrupt()
        schedulerThread = null
    }

    fun isSchedulerRunning(): Boolean = schedulerRunning.get()

    fun trigger() {
        if (!running.compareAndSet(false, true)) return

        try {
            executor.execute {
                try {
                    repository.autoSyncBmkgIfDue(DeviceNetwork.isOnline(context))
                } catch (e: Exception) {
                    onError(e.message ?: "Sinkron BMKG otomatis gagal")
                } finally {
                    running.set(false)
                }
            }
        } catch (_: RejectedExecutionException) {
            running.set(false)
        }
    }

    companion object {
        private const val SCHEDULER_CHECK_MS = 30_000L
    }
}
