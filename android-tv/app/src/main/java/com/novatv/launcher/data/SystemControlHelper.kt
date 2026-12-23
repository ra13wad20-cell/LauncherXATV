package com.novatv.launcher.data

import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.content.Context
import android.media.AudioManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.provider.Settings

data class TopBarStatus(
    val wifiConnected: Boolean,
    val bluetoothEnabled: Boolean,
    val volumePercent: Int,
    val brightnessPercent: Int,
)

/**
 * Lightweight helper reading and controlling real Android TV hardware status
 * (Network, Bluetooth, Volume, Brightness) safely with zero crashes on restricted TVs.
 */
object SystemControlHelper {

    fun readStatus(context: Context): TopBarStatus {
        return TopBarStatus(
            wifiConnected = isNetworkConnected(context),
            bluetoothEnabled = isBluetoothOn(context),
            volumePercent = getVolumePercent(context),
            brightnessPercent = getBrightnessPercent(context),
        )
    }

    fun isNetworkConnected(context: Context): Boolean {
        return runCatching {
            val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            val network = cm.activeNetwork ?: return false
            val caps = cm.getNetworkCapabilities(network) ?: return false
            caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ||
                caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) ||
                caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
        }.getOrDefault(false)
    }

    fun isBluetoothOn(context: Context): Boolean {
        return runCatching {
            val bm = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
            val adapter: BluetoothAdapter? = bm?.adapter ?: @Suppress("DEPRECATION") BluetoothAdapter.getDefaultAdapter()
            adapter?.isEnabled == true
        }.getOrDefault(false)
    }

    fun getVolumePercent(context: Context): Int {
        return runCatching {
            val am = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
            val current = am.getStreamVolume(AudioManager.STREAM_MUSIC)
            ((current * 100f) / max).toInt().coerceIn(0, 100)
        }.getOrDefault(50)
    }

    fun adjustVolume(context: Context, deltaSteps: Int) {
        if (deltaSteps == 0) return
        runCatching {
            val am = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val direction = if (deltaSteps > 0) AudioManager.ADJUST_RAISE else AudioManager.ADJUST_LOWER
            am.adjustStreamVolume(AudioManager.STREAM_MUSIC, direction, 0)
        }
    }

    fun getBrightnessPercent(context: Context): Int {
        return runCatching {
            val raw = Settings.System.getInt(
                context.contentResolver,
                Settings.System.SCREEN_BRIGHTNESS,
                200,
            )
            ((raw / 255f) * 100f).toInt().coerceIn(15, 100)
        }.getOrDefault(85)
    }
}
