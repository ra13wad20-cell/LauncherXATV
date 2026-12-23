package com.novatv.launcher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.KeyEvent
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import android.view.MotionEvent
import kotlin.math.roundToInt
import androidx.lifecycle.lifecycleScope
import com.novatv.launcher.data.AppRepository
import com.novatv.launcher.data.InstalledApp
import com.novatv.launcher.data.PhoneRemoteServer
import com.novatv.launcher.data.SystemControlHelper
import com.novatv.launcher.data.TopBarStatus
import com.novatv.launcher.ui.AndroidTvSettingsScreen
import com.novatv.launcher.ui.FileManagerScreen
import com.novatv.launcher.ui.NovaTvLauncherScreen
import com.novatv.launcher.ui.QrRemoteDialog
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class MainActivity : ComponentActivity() {

    private var installedApps by mutableStateOf<List<InstalledApp>>(emptyList())
    private var topStatus by mutableStateOf(
        TopBarStatus(
            wifiConnected = true,
            bluetoothEnabled = false,
            volumePercent = 50,
            brightnessPercent = 85,
        )
    )
    private var brightnessOverride by mutableIntStateOf(100)
    private var showQrRemoteState by mutableStateOf(false)
    private var showSettingsState by mutableStateOf(false)
    private var showFileManagerState by mutableStateOf(false)
    private var phoneConnected by mutableStateOf(false)
    private var remoteUrl by mutableStateOf("")
    private var remoteToken by mutableStateOf("")
    private var remoteCursorVisible by mutableStateOf(false)
    private var remoteCursorX by mutableFloatStateOf(640f)
    private var remoteCursorY by mutableFloatStateOf(360f)
    private var phoneRemoteServer: PhoneRemoteServer? = null

    private val packageChangeReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            refreshInstalledApps()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val filter = IntentFilter().apply {
            addAction(Intent.ACTION_PACKAGE_ADDED)
            addAction(Intent.ACTION_PACKAGE_REMOVED)
            addAction(Intent.ACTION_PACKAGE_REPLACED)
            addDataScheme("package")
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(packageChangeReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
            @Suppress("UnspecifiedRegisterReceiverFlag")
            registerReceiver(packageChangeReceiver, filter)
        }

        refreshStatus()

        val prefs = getSharedPreferences("xatv_prefs", Context.MODE_PRIVATE)
        val savedCode = prefs.getString("remote_pair_code", null)

        phoneRemoteServer = PhoneRemoteServer(
            port = 8765,
            initialToken = savedCode,
            onCommand = { cmd -> handlePhoneRemoteCommand(cmd) },
            onPhoneConnected = {
                runOnUiThread { phoneConnected = true }
            },
        ).also { server ->
            server.start()
            remoteUrl = server.getRemoteUrl()
            remoteToken = server.token
            prefs.edit().putString("remote_pair_code", server.token).apply()
        }

        setContent {
            var keepOnBoot by remember { mutableStateOf(AppRepository.isKeepLauncherOnBoot(this)) }
            var lockBack by remember { mutableStateOf(AppRepository.isBackButtonLocked(this)) }
            var isDefaultHome by remember { mutableStateOf(AppRepository.isDefaultLauncher(this)) }

            BackHandler(enabled = !showSettingsState && !showFileManagerState && !showQrRemoteState && lockBack) {
                // Keep user inside XA TV
            }

            Box(modifier = Modifier.fillMaxSize()) {
            when {
                showQrRemoteState -> {
                    val prefs = remember { getSharedPreferences("xatv_prefs", Context.MODE_PRIVATE) }
                    QrRemoteDialog(
                        remoteUrl = remoteUrl,
                        baseUrl = phoneRemoteServer?.getBaseUrl() ?: remoteUrl.substringBefore("?"),
                        pairingToken = remoteToken,
                        phoneConnected = phoneConnected,
                        onSetCustomCode = { raw ->
                            val server = phoneRemoteServer ?: return@QrRemoteDialog false
                            val ok = server.setCustomToken(raw)
                            if (ok) {
                                remoteToken = server.token
                                remoteUrl = server.getRemoteUrl()
                                phoneConnected = false
                                prefs.edit().putString("remote_pair_code", server.token).apply()
                            }
                            ok
                        },
                        onRegenerate = {
                            phoneRemoteServer?.let { server ->
                                remoteToken = server.regenerateToken()
                                remoteUrl = server.getRemoteUrl()
                                phoneConnected = false
                                prefs.edit().putString("remote_pair_code", server.token).apply()
                            }
                        },
                        onClose = { showQrRemoteState = false },
                    )
                }
                showSettingsState -> {
                    AndroidTvSettingsScreen(
                        installedAppsCount = installedApps.size,
                        gmsAvailable = AppRepository.isGooglePlayServicesAvailable(this),
                        playStoreAvailable = AppRepository.isPlayStoreAvailable(this),
                        isDefaultHome = isDefaultHome,
                        keepOnBoot = keepOnBoot,
                        lockBack = lockBack,
                        onToggleKeepOnBoot = { next ->
                            keepOnBoot = next
                            AppRepository.setKeepLauncherOnBoot(this, next)
                        },
                        onToggleLockBack = { next ->
                            lockBack = next
                            AppRepository.setBackButtonLocked(this, next)
                        },
                        onSetDefaultHome = { AppRepository.openDefaultHomeSettings(this) },
                        onRefreshApps = {
                            refreshInstalledApps()
                            isDefaultHome = AppRepository.isDefaultLauncher(this)
                        },
                        onOpenPlayStore = {
                            if (!AppRepository.openPlayStore(this)) {
                                AppRepository.openAndroidSettings(this, Settings.ACTION_SETTINGS)
                            }
                        },
                        onOpenQrRemote = {
                            remoteUrl = phoneRemoteServer?.getRemoteUrl() ?: remoteUrl
                            showSettingsState = false
                            showQrRemoteState = true
                        },
                        onOpenSystemAction = { action -> AppRepository.openAndroidSettings(this, action) },
                        onBack = {
                            isDefaultHome = AppRepository.isDefaultLauncher(this)
                            refreshStatus()
                            showSettingsState = false
                        },
                    )
                }
                showFileManagerState -> {
                    FileManagerScreen(onBack = { showFileManagerState = false })
                }
                else -> {
                    NovaTvLauncherScreen(
                        apps = installedApps,
                        status = topStatus,
                        brightnessOverride = brightnessOverride,
                        onAppClick = { app -> AppRepository.launchApp(this, app.packageName) },
                        onSettingsClick = {
                            isDefaultHome = AppRepository.isDefaultLauncher(this)
                            showSettingsState = true
                        },
                        onFileManagerClick = { showFileManagerState = true },
                        onWifiClick = { AppRepository.openAndroidSettings(this, Settings.ACTION_WIFI_SETTINGS) },
                        onBluetoothClick = { AppRepository.openAndroidSettings(this, Settings.ACTION_BLUETOOTH_SETTINGS) },
                        onVolumeUp = {
                            SystemControlHelper.adjustVolume(this, +1)
                            refreshStatus()
                        },
                        onVolumeDown = {
                            SystemControlHelper.adjustVolume(this, -1)
                            refreshStatus()
                        },
                        onCycleBrightness = {
                            brightnessOverride = when {
                                brightnessOverride >= 95 -> 65
                                brightnessOverride >= 60 -> 40
                                else -> 100
                            }
                        },
                        phoneConnected = phoneConnected,
                        onQrRemoteClick = {
                            remoteUrl = phoneRemoteServer?.getRemoteUrl() ?: remoteUrl
                            showQrRemoteState = true
                        },
                    )
                }
            }

            if (remoteCursorVisible) {
                Box(
                    modifier = Modifier
                        .offset {
                            IntOffset(
                                (remoteCursorX - 12f).roundToInt(),
                                (remoteCursorY - 12f).roundToInt(),
                            )
                        }
                        .size(24.dp)
                        .clip(CircleShape)
                        .background(Color(0xE6FFB02E))
                        .border(2.5.dp, Color.White, CircleShape)
                )
            }
            }
        }
    }

    /**
     * Universal Smart Remote key dispatcher supporting standard Android TV remotes,
     * Samsung/LG/Xiaomi/Fire TV remotes, Bluetooth gamepads, Air Mouse, and generic USB HID remotes.
     */
    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val action = event.action
        val isDownOrUp = action == KeyEvent.ACTION_DOWN || action == KeyEvent.ACTION_UP

        // Handle hardware volume & settings triggers on ACTION_DOWN only to avoid double-firing
        when (event.keyCode) {
            KeyEvent.KEYCODE_VOLUME_UP -> {
                if (action == KeyEvent.ACTION_DOWN) {
                    SystemControlHelper.adjustVolume(this, +1)
                    refreshStatus()
                }
                return true
            }
            KeyEvent.KEYCODE_VOLUME_DOWN -> {
                if (action == KeyEvent.ACTION_DOWN) {
                    SystemControlHelper.adjustVolume(this, -1)
                    refreshStatus()
                }
                return true
            }
            KeyEvent.KEYCODE_SETTINGS,
            KeyEvent.KEYCODE_MENU -> {
                if (action == KeyEvent.ACTION_DOWN) {
                    AppRepository.openAndroidSettings(this, Settings.ACTION_SETTINGS)
                }
                return true
            }
        }

        // Map unfamiliar smart remote buttons symmetrically on both ACTION_DOWN and ACTION_UP
        if (isDownOrUp) {
            val mappedKeyCode = when (event.keyCode) {
                KeyEvent.KEYCODE_BUTTON_A,
                KeyEvent.KEYCODE_BUTTON_SELECT,
                KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> KeyEvent.KEYCODE_DPAD_CENTER
                KeyEvent.KEYCODE_BUTTON_L1,
                KeyEvent.KEYCODE_CHANNEL_UP -> KeyEvent.KEYCODE_DPAD_RIGHT
                KeyEvent.KEYCODE_BUTTON_R1,
                KeyEvent.KEYCODE_CHANNEL_DOWN -> KeyEvent.KEYCODE_DPAD_LEFT
                KeyEvent.KEYCODE_BUTTON_B,
                KeyEvent.KEYCODE_ESCAPE -> KeyEvent.KEYCODE_BACK
                else -> null
            }
            if (mappedKeyCode != null) {
                val remapped = KeyEvent(
                    event.downTime,
                    event.eventTime,
                    action,
                    mappedKeyCode,
                    event.repeatCount,
                    event.metaState,
                    event.deviceId,
                    event.scanCode,
                    event.flags,
                    event.source,
                )
                return runCatching { super.dispatchKeyEvent(remapped) }.getOrDefault(true)
            }
        }

        return runCatching { super.dispatchKeyEvent(event) }.getOrDefault(true)
    }

    override fun onResume() {
        super.onResume()
        refreshInstalledApps()
        refreshStatus()
    }

    override fun onDestroy() {
        phoneRemoteServer?.stop()
        phoneRemoteServer = null
        runCatching { unregisterReceiver(packageChangeReceiver) }
        super.onDestroy()
    }

    private fun handlePhoneRemoteCommand(rawCmd: String) {
        val cmd = rawCmd.substringBefore(":")
        val payload = rawCmd.substringAfter(":", "")
        runOnUiThread {
            when (cmd) {
                "mouse_move" -> {
                    val parts = payload.split(",")
                    val dx = parts.getOrNull(0)?.toFloatOrNull() ?: 0f
                    val dy = parts.getOrNull(1)?.toFloatOrNull() ?: 0f
                    val maxX = window.decorView.width.coerceAtLeast(320).toFloat()
                    val maxY = window.decorView.height.coerceAtLeast(240).toFloat()
                    remoteCursorX = (remoteCursorX + dx).coerceIn(0f, maxX)
                    remoteCursorY = (remoteCursorY + dy).coerceIn(0f, maxY)
                    remoteCursorVisible = true
                }
                "mouse_click" -> {
                    remoteCursorVisible = true
                    runCatching {
                        val now = android.os.SystemClock.uptimeMillis()
                        val down = MotionEvent.obtain(now, now, MotionEvent.ACTION_DOWN, remoteCursorX, remoteCursorY, 0)
                        val up = MotionEvent.obtain(now, now + 40, MotionEvent.ACTION_UP, remoteCursorX, remoteCursorY, 0)
                        super.dispatchTouchEvent(down)
                        super.dispatchTouchEvent(up)
                        down.recycle()
                        up.recycle()
                    }
                }
                "key_text" -> {
                    if (payload.isNotEmpty()) {
                        runCatching {
                            val now = android.os.SystemClock.uptimeMillis()
                            super.dispatchKeyEvent(
                                KeyEvent(now, payload, android.view.KeyCharacterMap.VIRTUAL_KEYBOARD, 0)
                            )
                        }
                    }
                }
                "key_backspace" -> injectKey(KeyEvent.KEYCODE_DEL)
                "key_enter" -> injectKey(KeyEvent.KEYCODE_ENTER)
                "up" -> injectKey(KeyEvent.KEYCODE_DPAD_UP)
                "down" -> injectKey(KeyEvent.KEYCODE_DPAD_DOWN)
                "left" -> injectKey(KeyEvent.KEYCODE_DPAD_LEFT)
                "right" -> injectKey(KeyEvent.KEYCODE_DPAD_RIGHT)
                "ok" -> injectKey(KeyEvent.KEYCODE_DPAD_CENTER)
                "back" -> {
                    when {
                        showQrRemoteState -> showQrRemoteState = false
                        showFileManagerState -> showFileManagerState = false
                        showSettingsState -> showSettingsState = false
                        else -> injectKey(KeyEvent.KEYCODE_BACK)
                    }
                }
                "home" -> {
                    showQrRemoteState = false
                    showFileManagerState = false
                    showSettingsState = false
                }
                "settings" -> {
                    showQrRemoteState = false
                    showFileManagerState = false
                    showSettingsState = true
                }
                "files" -> {
                    showQrRemoteState = false
                    showSettingsState = false
                    showFileManagerState = true
                }
                "vol_up" -> {
                    SystemControlHelper.adjustVolume(this, +1)
                    refreshStatus()
                }
                "vol_down" -> {
                    SystemControlHelper.adjustVolume(this, -1)
                    refreshStatus()
                }
                "brightness" -> {
                    brightnessOverride = when {
                        brightnessOverride >= 95 -> 65
                        brightnessOverride >= 60 -> 40
                        else -> 100
                    }
                }
            }
        }
    }

    private fun injectKey(keyCode: Int) {
        runCatching {
            val now = android.os.SystemClock.uptimeMillis()
            super.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_DOWN, keyCode, 0))
            super.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_UP, keyCode, 0))
        }
    }

    private fun refreshInstalledApps() {
        lifecycleScope.launch {
            installedApps = withContext(Dispatchers.IO) {
                AppRepository.loadInstalledApps(this@MainActivity)
            }
        }
    }

    private fun refreshStatus() {
        topStatus = SystemControlHelper.readStatus(this)
    }
}
