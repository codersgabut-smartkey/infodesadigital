package id.sarama.infodesa.server

import android.content.Context
import id.sarama.infodesa.data.AppStateRepository
import id.sarama.infodesa.data.SyncResult
import id.sarama.infodesa.net.DeviceNetwork
import org.json.JSONObject

class BmkgRoutes(
    private val context: Context,
    private val repository: AppStateRepository
) {
    fun syncWeather(body: String): JSONObject {
        return repository.syncBmkgWeather(body, DeviceNetwork.isOnline(context)).toJsonResponse()
    }

    fun syncWeatherAlert(body: String): JSONObject {
        return repository.syncBmkgWeatherAlert(body, DeviceNetwork.isOnline(context)).toJsonResponse()
    }

    fun syncEarthquake(body: String): JSONObject {
        return repository.syncBmkgEarthquake(body, DeviceNetwork.isOnline(context)).toJsonResponse()
    }

    fun syncEarthquakeNow(body: String): JSONObject {
        return repository.syncBmkgEarthquakeNow(body, DeviceNetwork.isOnline(context)).toJsonResponse()
    }

    fun syncAll(body: String): JSONObject {
        return repository.syncBmkgAll(body, DeviceNetwork.isOnline(context)).toJsonResponse()
    }

    fun testWeatherAlertPopup(body: String): JSONObject {
        return repository.triggerWeatherAlertPopupTest(body).toJsonResponse()
    }

    fun testEarthquakePopup(body: String): JSONObject {
        return repository.triggerEarthquakePopupTest(body).toJsonResponse()
    }

    fun clearTemporaryPopups(): JSONObject {
        return repository.clearTemporaryPopups().toJsonResponse()
    }

    fun clearEarthquakeTest(): JSONObject {
        return repository.clearEarthquakePopupTest().toJsonResponse()
    }

    private fun SyncResult.toJsonResponse(): JSONObject {
        return JSONObject()
            .put("ok", ok)
            .put("state", JSONObject(state))
            .put("message", message)
    }
}
