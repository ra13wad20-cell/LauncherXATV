package com.novatv.launcher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.novatv.launcher.data.AppRepository

/**
 * Automatically brings XA TV back to the foreground after the TV powers on or updates
 * when "Keep XA TV on boot" is enabled in Settings.
 */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (action == Intent.ACTION_BOOT_COMPLETED ||
            action == Intent.ACTION_LOCKED_BOOT_COMPLETED ||
            action == Intent.ACTION_MY_PACKAGE_REPLACED
        ) {
            if (!AppRepository.isKeepLauncherOnBoot(context)) return
            val launchIntent = Intent(context, MainActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            }
            runCatching { context.startActivity(launchIntent) }
        }
    }
}
