package com.novatv.launcher.data

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.os.Build
import android.provider.Settings
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap

data class InstalledApp(
    val packageName: String,
    val label: String,
    val icon: ImageBitmap?,
)

object AppRepository {

    /**
     * Loads all real installed Android TV (Leanback) and regular launcher apps,
     * deduplicated by package name and sorted alphabetically.
     */
    fun loadInstalledApps(context: Context): List<InstalledApp> {
        val pm = context.packageManager
        val selfPackage = context.packageName
        val seen = HashSet<String>()
        val result = mutableListOf<InstalledApp>()

        val categories = listOf(
            Intent.CATEGORY_LEANBACK_LAUNCHER,
            Intent.CATEGORY_LAUNCHER,
        )

        for (category in categories) {
            val intent = Intent(Intent.ACTION_MAIN).addCategory(category)
            val activities = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.queryIntentActivities(intent, PackageManager.ResolveInfoFlags.of(0L))
            } else {
                @Suppress("DEPRECATION")
                pm.queryIntentActivities(intent, 0)
            }

            for (resolveInfo in activities) {
                val pkg = resolveInfo.activityInfo.packageName
                if (pkg == selfPackage || !seen.add(pkg)) continue

                val label = resolveInfo.loadLabel(pm).toString().ifBlank { pkg }
                val iconDrawable = runCatching { resolveInfo.loadIcon(pm) }.getOrNull()
                val iconBitmap = iconDrawable?.let { drawableToImageBitmap(it) }

                result.add(
                    InstalledApp(
                        packageName = pkg,
                        label = label,
                        icon = iconBitmap,
                    )
                )
            }
        }

        return result.sortedBy { it.label.lowercase() }
    }

    /**
     * Launches the selected app using its Android TV Leanback intent when available,
     * falling back to its standard launch intent.
     */
    fun launchApp(context: Context, packageName: String) {
        val pm = context.packageManager
        val intent = pm.getLeanbackLaunchIntentForPackage(packageName)
            ?: pm.getLaunchIntentForPackage(packageName)
            ?: return
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        runCatching { context.startActivity(intent) }
    }

    /**
     * Opens native Android system settings (defaults to Settings.ACTION_SETTINGS).
     * If a device-specific sub-screen is unavailable, safely falls back to ACTION_SETTINGS.
     */
    fun openAndroidSettings(context: Context, action: String = Settings.ACTION_SETTINGS) {
        val primary = Intent(action).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
        val opened = runCatching {
            context.startActivity(primary)
            true
        }.getOrDefault(false)

        if (!opened && action != Settings.ACTION_SETTINGS) {
            val fallback = Intent(Settings.ACTION_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            runCatching { context.startActivity(fallback) }
        }
    }

    /**
     * Checks whether a real package (such as Google Play Services or Play Store) is installed and enabled.
     */
    fun isPackageInstalled(context: Context, packageName: String): Boolean {
        return runCatching {
            val info = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                context.packageManager.getApplicationInfo(
                    packageName,
                    PackageManager.ApplicationInfoFlags.of(0L),
                )
            } else {
                @Suppress("DEPRECATION")
                context.packageManager.getApplicationInfo(packageName, 0)
            }
            info.enabled
        }.getOrDefault(false)
    }

    fun isGooglePlayServicesAvailable(context: Context): Boolean =
        isPackageInstalled(context, "com.google.android.gms")

    fun isPlayStoreAvailable(context: Context): Boolean =
        isPackageInstalled(context, "com.android.vending")

    /**
     * Opens Google Play Store directly when installed on the TV.
     */
    fun openPlayStore(context: Context): Boolean {
        val pm = context.packageManager
        val intent = pm.getLeanbackLaunchIntentForPackage("com.android.vending")
            ?: pm.getLaunchIntentForPackage("com.android.vending")
            ?: return false
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return runCatching {
            context.startActivity(intent)
            true
        }.getOrDefault(false)
    }

    private const val PREFS_NAME = "xa_tv_launcher_prefs"
    private const val KEY_KEEP_ON_BOOT = "keep_launcher_on_boot"
    private const val KEY_LOCK_BACK = "lock_back_button"

    fun isKeepLauncherOnBoot(context: Context): Boolean =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getBoolean(KEY_KEEP_ON_BOOT, true)

    fun setKeepLauncherOnBoot(context: Context, enabled: Boolean) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_KEEP_ON_BOOT, enabled)
            .apply()
    }

    fun isBackButtonLocked(context: Context): Boolean =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getBoolean(KEY_LOCK_BACK, true)

    fun setBackButtonLocked(context: Context, enabled: Boolean) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_LOCK_BACK, enabled)
            .apply()
    }

    /**
     * Returns true if XA TV is currently set as the TV's default Home launcher.
     */
    fun isDefaultLauncher(context: Context): Boolean {
        val homeIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
        val resolved = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            context.packageManager.resolveActivity(
                homeIntent,
                PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong()),
            )
        } else {
            @Suppress("DEPRECATION")
            context.packageManager.resolveActivity(homeIntent, PackageManager.MATCH_DEFAULT_ONLY)
        }
        return resolved?.activityInfo?.packageName == context.packageName
    }

    /**
     * Opens Android TV Default Home App settings so the user can permanently set XA TV.
     */
    fun openDefaultHomeSettings(context: Context) {
        val actions = listOf(
            Settings.ACTION_HOME_SETTINGS,
            Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS,
            Settings.ACTION_SETTINGS,
        )
        for (action in actions) {
            val intent = Intent(action).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
            if (runCatching { context.startActivity(intent); true }.getOrDefault(false)) return
        }
    }

    private fun drawableToImageBitmap(drawable: Drawable, sizePx: Int = 96): ImageBitmap? {
        return runCatching {
            val bitmap = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bitmap)
            drawable.setBounds(0, 0, sizePx, sizePx)
            drawable.draw(canvas)
            bitmap.asImageBitmap()
        }.getOrNull()
    }
}
