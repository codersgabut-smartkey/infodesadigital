package id.sarama.infodesa.net

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Build
import java.net.Inet4Address
import java.net.NetworkInterface

object DeviceNetwork {
    data class LocalNetworkStatus(
        val preferredIp: String,
        val allIps: List<String>,
        val activeInterface: String,
        val transport: String,
        val online: Boolean
    )

    fun localIpAddress(context: Context? = null): String = localNetworkStatus(context).preferredIp

    fun localNetworkStatus(context: Context? = null): LocalNetworkStatus {
        val active = activeNetworkInfo(context)
        val allIps = allUsableIpv4Addresses()
        val preferred = when {
            active.first.isUsableLocalIp() -> active.first
            allIps.isNotEmpty() -> allIps.first()
            else -> "127.0.0.1"
        }
        return LocalNetworkStatus(
            preferredIp = preferred,
            allIps = if (allIps.contains(preferred)) allIps else listOf(preferred) + allIps,
            activeInterface = active.second.ifBlank { "tidak terbaca" },
            transport = active.third.ifBlank { "tidak terbaca" },
            online = isOnline(context)
        )
    }

    fun isOnline(context: Context?): Boolean {
        if (context == null) return false
        return try {
            val manager = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                val network = manager.activeNetwork ?: return false
                val capabilities = manager.getNetworkCapabilities(network) ?: return false
                capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            } else {
                @Suppress("DEPRECATION")
                manager.activeNetworkInfo?.isConnected == true
            }
        } catch (_: Exception) {
            false
        }
    }

    private fun activeNetworkInfo(context: Context?): Triple<String, String, String> {
        if (context == null) return Triple("", "", "")
        return try {
            val manager = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            val network = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) manager.activeNetwork else null
            val capabilities = if (network != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) manager.getNetworkCapabilities(network) else null
            val link = if (network != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) manager.getLinkProperties(network) else null
            val address = link?.linkAddresses
                ?.mapNotNull { it.address }
                ?.filterIsInstance<Inet4Address>()
                ?.mapNotNull { it.hostAddress }
                ?.firstOrNull { it.isUsableLocalIp() }
                ?: ""
            val transport = transportName(capabilities)
            Triple(address, link?.interfaceName ?: "", transport)
        } catch (_: Exception) {
            Triple("", "", "")
        }
    }

    private fun allUsableIpv4Addresses(): List<String> {
        return try {
            val result = mutableListOf<Pair<Int, String>>()
            val interfaces = NetworkInterface.getNetworkInterfaces()
            while (interfaces.hasMoreElements()) {
                val item = interfaces.nextElement()
                if (!item.isUp || item.isLoopback) continue
                val weight = interfaceWeight(item.name ?: "")
                val addresses = item.inetAddresses
                while (addresses.hasMoreElements()) {
                    val address = addresses.nextElement()
                    val host = address.hostAddress ?: continue
                    if (address is Inet4Address && host.isUsableLocalIp()) {
                        result += weight to host
                    }
                }
            }
            result.sortedBy { it.first }.map { it.second }.distinct()
        } catch (_: Exception) {
            emptyList()
        }
    }

    private fun interfaceWeight(name: String): Int {
        val n = name.lowercase()
        return when {
            n.startsWith("wlan") || n.startsWith("wifi") -> 0
            n.startsWith("eth") || n.startsWith("en") -> 1
            n.startsWith("ap") || n.contains("hotspot") -> 2
            n.startsWith("usb") -> 3
            n.startsWith("tun") || n.startsWith("tap") || n.startsWith("ppp") -> 90
            n.startsWith("rmnet") || n.startsWith("ccmni") || n.startsWith("cell") -> 95
            else -> 50
        }
    }

    private fun String.isUsableLocalIp(): Boolean {
        if (isBlank()) return false
        if (startsWith("127.")) return false
        if (startsWith("169.254.")) return false
        val parts = split('.').mapNotNull { it.toIntOrNull() }
        if (parts.size != 4) return false
        val a = parts[0]
        val b = parts[1]
        return a == 10 || (a == 172 && b in 16..31) || (a == 192 && b == 168)
    }

    private fun transportName(capabilities: NetworkCapabilities?): String {
        if (capabilities == null) return "tidak terbaca"
        return when {
            capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "Wi-Fi"
            capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "Ethernet/LAN"
            capabilities.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "Seluler"
            capabilities.hasTransport(NetworkCapabilities.TRANSPORT_VPN) -> "VPN"
            else -> "Jaringan aktif"
        }
    }
}
