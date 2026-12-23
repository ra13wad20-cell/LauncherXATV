package com.novatv.launcher.ui

import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Environment
import android.provider.Settings
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Android
import androidx.compose.material.icons.rounded.CleaningServices
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.Folder
import androidx.compose.material.icons.rounded.Image
import androidx.compose.material.icons.rounded.Movie
import androidx.compose.material.icons.rounded.MusicNote
import androidx.compose.material.icons.rounded.Storage
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.util.Locale

private val FmBg = Color(0xFF0A0E1A)
private val FmSurface = Color(0xFF12192B)
private val FmMuted = Color(0xFF9EB0CF)
private val FmAccent = Color(0xFFFFB02E)
private val FmDanger = Color(0xFFEF4444)

private val JUNK_EXTENSIONS = setOf("tmp", "temp", "log", "cache", "bak", "old")

/**
 * Ultra-lightweight built-in Android TV File Manager with:
 * - Browsing internal storage folders
 * - Safe one-click cleanup of temporary/junk files & cache
 * - Deleting any file or folder with a remote-friendly confirmation dialog
 */
@Composable
fun FileManagerScreen(
    onBack: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val rootDir = remember { Environment.getExternalStorageDirectory() }
    var currentDir by remember { mutableStateOf(rootDir) }
    var refreshKey by remember { mutableStateOf(0) }
    var statusMessage by remember { mutableStateOf<String?>(null) }
    var pendingDeleteFile by remember { mutableStateOf<File?>(null) }
    var isCleaning by remember { mutableStateOf(false) }

    val entries = remember(currentDir, refreshKey) {
        val list = runCatching { currentDir.listFiles()?.toList().orEmpty() }.getOrDefault(emptyList())
        list.sortedWith(compareByDescending<File> { it.isDirectory }.thenBy { it.name.lowercase(Locale.ROOT) })
    }

    val needsAllFilesPermission = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R &&
        !Environment.isExternalStorageManager()

    BackHandler {
        when {
            pendingDeleteFile != null -> pendingDeleteFile = null
            currentDir.absolutePath != rootDir.absolutePath && currentDir.parentFile != null -> {
                currentDir = currentDir.parentFile!!
            }
            else -> onBack()
        }
    }

    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        val firstFocus = remember { FocusRequester() }

        LaunchedEffect(currentDir) {
            runCatching { firstFocus.requestFocus() }
        }

        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(FmBg),
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 48.dp, vertical = 32.dp),
            ) {
                // Header
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                        FmRowButton(onClick = {
                            if (currentDir.absolutePath != rootDir.absolutePath && currentDir.parentFile != null) {
                                currentDir = currentDir.parentFile!!
                            } else {
                                onBack()
                            }
                        }) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                                    contentDescription = "رجوع",
                                    tint = Color.White,
                                    modifier = Modifier.size(20.dp),
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text("رجوع", color = Color.White, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                        Spacer(modifier = Modifier.width(18.dp))
                        Column {
                            Text(
                                text = "مدير الملفات",
                                color = Color.White,
                                fontSize = 26.sp,
                                fontWeight = FontWeight.ExtraBold,
                            )
                            Text(
                                text = currentDir.absolutePath,
                                color = FmMuted,
                                fontSize = 12.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        // One-click junk & cache cleaner button
                        FmRowButton(
                            onClick = {
                                if (isCleaning) return@FmRowButton
                                isCleaning = true
                                scope.launch {
                                    val result = withContext(Dispatchers.IO) {
                                        cleanJunkAndCache(context, currentDir)
                                    }
                                    isCleaning = false
                                    refreshKey++
                                    statusMessage = if (result.deletedCount > 0 || result.freedBytes > 0L) {
                                        "تم تنظيف ${result.deletedCount} ملف غير مهم وتحرير ${formatSize(result.freedBytes)}"
                                    } else {
                                        "الجهاز نظيف — لا توجد ملفات مؤقتة زائدة"
                                    }
                                }
                            },
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.CleaningServices,
                                    contentDescription = "تنظيف الملفات المؤقتة",
                                    tint = FmAccent,
                                    modifier = Modifier.size(18.dp),
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = if (isCleaning) "جارٍ التنظيف..." else "تنظيف الملفات المؤقتة",
                                    color = Color.White,
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }

                        FmRowButton(
                            onClick = {
                                if (needsAllFilesPermission && Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                                    val intent = Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION).apply {
                                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                                    }
                                    runCatching { context.startActivity(intent) }
                                } else {
                                    val picker = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                                        addCategory(Intent.CATEGORY_OPENABLE)
                                        type = "*/*"
                                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                                    }
                                    runCatching { context.startActivity(picker) }
                                }
                            },
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Storage,
                                    contentDescription = null,
                                    tint = Color.White,
                                    modifier = Modifier.size(18.dp),
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = if (needsAllFilesPermission) "تفعيل إذن التخزين" else "متصفح النظام",
                                    color = Color.White,
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                    }
                }

                // Cleanup / delete status banner
                if (statusMessage != null) {
                    Spacer(modifier = Modifier.height(14.dp))
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(FmAccent.copy(alpha = 0.14f))
                            .border(1.dp, FmAccent.copy(alpha = 0.45f), RoundedCornerShape(14.dp))
                            .padding(horizontal = 18.dp, vertical = 10.dp),
                    ) {
                        Text(
                            text = statusMessage!!,
                            color = Color.White,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }

                Spacer(modifier = Modifier.height(18.dp))

                // Directory contents
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f)
                        .clip(RoundedCornerShape(20.dp))
                        .background(FmSurface)
                        .border(1.dp, Color.White.copy(alpha = 0.08f), RoundedCornerShape(20.dp))
                        .padding(16.dp),
                ) {
                    if (entries.isEmpty()) {
                        Column(
                            modifier = Modifier.fillMaxSize(),
                            verticalArrangement = Arrangement.Center,
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Folder,
                                contentDescription = null,
                                tint = FmMuted,
                                modifier = Modifier.size(48.dp),
                            )
                            Spacer(modifier = Modifier.height(10.dp))
                            Text(
                                text = if (needsAllFilesPermission) {
                                    "اضغط «تفعيل إذن التخزين» لعرض ملفات التلفاز"
                                } else {
                                    "هذا المجلد فارغ"
                                },
                                color = FmMuted,
                                fontSize = 17.sp,
                                fontWeight = FontWeight.Medium,
                            )
                        }
                    } else {
                        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            itemsIndexed(entries, key = { _, f -> f.absolutePath }) { index, file ->
                                val isDir = file.isDirectory
                                val ext = file.extension.lowercase(Locale.ROOT)
                                val isJunk = !isDir && ext in JUNK_EXTENSIONS
                                val icon = when {
                                    isDir -> Icons.Rounded.Folder
                                    ext == "apk" -> Icons.Rounded.Android
                                    ext in setOf("mp4", "mkv", "avi", "mov") -> Icons.Rounded.Movie
                                    ext in setOf("mp3", "wav", "flac", "m4a") -> Icons.Rounded.MusicNote
                                    ext in setOf("jpg", "jpeg", "png", "webp") -> Icons.Rounded.Image
                                    else -> Icons.Rounded.Description
                                }
                                val mod = if (index == 0) {
                                    Modifier.focusRequester(firstFocus).weight(1f)
                                } else {
                                    Modifier.weight(1f)
                                }

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    FmRowButton(
                                        modifier = mod,
                                        onClick = {
                                            if (isDir) {
                                                currentDir = file
                                            } else {
                                                val openIntent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                                                    addCategory(Intent.CATEGORY_OPENABLE)
                                                    type = if (ext == "apk") "application/vnd.android.package-archive" else "*/*"
                                                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                                                }
                                                runCatching { context.startActivity(openIntent) }
                                                refreshKey++
                                            }
                                        },
                                    ) {
                                        Row(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .padding(horizontal = 18.dp, vertical = 13.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                        ) {
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                modifier = Modifier.weight(1f),
                                            ) {
                                                Icon(
                                                    imageVector = icon,
                                                    contentDescription = file.name,
                                                    tint = when {
                                                        isJunk -> FmDanger
                                                        isDir || ext == "apk" -> FmAccent
                                                        else -> Color.White
                                                    },
                                                    modifier = Modifier.size(24.dp),
                                                )
                                                Spacer(modifier = Modifier.width(14.dp))
                                                Text(
                                                    text = file.name,
                                                    color = Color.White,
                                                    fontSize = 16.sp,
                                                    fontWeight = FontWeight.SemiBold,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                )
                                            }
                                            Spacer(modifier = Modifier.width(14.dp))
                                            Text(
                                                text = when {
                                                    isDir -> "مجلد"
                                                    isJunk -> "مؤقت · ${formatSize(file.length())}"
                                                    else -> formatSize(file.length())
                                                },
                                                color = if (isJunk) FmDanger else FmMuted,
                                                fontSize = 13.sp,
                                            )
                                        }
                                    }

                                    // Dedicated delete button for every file / folder
                                    FmRowButton(
                                        onClick = { pendingDeleteFile = file },
                                    ) {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 13.dp),
                                        ) {
                                            Icon(
                                                imageVector = Icons.Rounded.Delete,
                                                contentDescription = "حذف ${file.name}",
                                                tint = FmDanger,
                                                modifier = Modifier.size(20.dp),
                                            )
                                            Spacer(modifier = Modifier.width(6.dp))
                                            Text(
                                                text = "حذف",
                                                color = Color.White,
                                                fontSize = 14.sp,
                                                fontWeight = FontWeight.SemiBold,
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Remote-friendly delete confirmation dialog
            val fileToDelete = pendingDeleteFile
            if (fileToDelete != null) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(Color.Black.copy(alpha = 0.72f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Column(
                        modifier = Modifier
                            .width(460.dp)
                            .clip(RoundedCornerShape(22.dp))
                            .background(FmSurface)
                            .border(1.dp, Color.White.copy(alpha = 0.14f), RoundedCornerShape(22.dp))
                            .padding(28.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Delete,
                            contentDescription = null,
                            tint = FmDanger,
                            modifier = Modifier.size(40.dp),
                        )
                        Spacer(modifier = Modifier.height(12.dp))
                        Text(
                            text = "تأكيد الحذف",
                            color = Color.White,
                            fontSize = 22.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = "هل تريد حذف «${fileToDelete.name}» نهائيًا؟",
                            color = FmMuted,
                            fontSize = 15.sp,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                        )
                        Spacer(modifier = Modifier.height(22.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                            FmRowButton(onClick = { pendingDeleteFile = null }) {
                                Text(
                                    text = "إلغاء",
                                    color = Color.White,
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.Bold,
                                    modifier = Modifier.padding(horizontal = 24.dp, vertical = 12.dp),
                                )
                            }
                            FmRowButton(
                                onClick = {
                                    val sizeBefore = computeSize(fileToDelete)
                                    val deleted = runCatching {
                                        if (fileToDelete.isDirectory) fileToDelete.deleteRecursively()
                                        else fileToDelete.delete()
                                    }.getOrDefault(false)
                                    pendingDeleteFile = null
                                    refreshKey++
                                    statusMessage = if (deleted) {
                                        "تم حذف «${fileToDelete.name}» (${formatSize(sizeBefore)})"
                                    } else {
                                        "تعذّر حذف الملف — تحقق من إذن التخزين"
                                    }
                                },
                            ) {
                                Text(
                                    text = "حذف نهائي",
                                    color = FmDanger,
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.Bold,
                                    modifier = Modifier.padding(horizontal = 24.dp, vertical = 12.dp),
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

private data class CleanupResult(val deletedCount: Int, val freedBytes: Long)

private fun cleanJunkAndCache(context: Context, currentDir: File): CleanupResult {
    var deleted = 0
    var freed = 0L

    // 1. Safely clear this app's internal and external cache directories
    val cacheDirs = listOfNotNull(context.cacheDir, context.externalCacheDir)
    cacheDirs.forEach { dir ->
        dir.listFiles()?.forEach { child ->
            val size = computeSize(child)
            if (runCatching { child.deleteRecursively() }.getOrDefault(false)) {
                deleted++
                freed += size
            }
        }
    }

    // 2. Safely remove obvious temp/log/cache files and empty folders inside current directory
    currentDir.listFiles()?.forEach { file ->
        if (file.isFile && file.extension.lowercase(Locale.ROOT) in JUNK_EXTENSIONS) {
            val size = file.length()
            if (runCatching { file.delete() }.getOrDefault(false)) {
                deleted++
                freed += size
            }
        } else if (file.isDirectory) {
            val children = runCatching { file.listFiles() }.getOrNull()
            if (children != null && children.isEmpty()) {
                if (runCatching { file.delete() }.getOrDefault(false)) {
                    deleted++
                }
            }
        }
    }

    return CleanupResult(deleted, freed)
}

private fun computeSize(file: File): Long {
    if (!file.exists()) return 0L
    if (file.isFile) return file.length()
    return runCatching {
        file.walkTopDown().filter { it.isFile }.sumOf { it.length() }
    }.getOrDefault(0L)
}

@Composable
private fun FmRowButton(
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
    content: @Composable () -> Unit,
) {
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(14.dp)

    Box(
        modifier = modifier
            .clip(shape)
            .background(if (focused) Color.White.copy(alpha = 0.14f) else Color.White.copy(alpha = 0.04f))
            .border(
                width = if (focused) 2.5.dp else 1.dp,
                color = if (focused) Color.White else Color.White.copy(alpha = 0.07f),
                shape = shape,
            )
            .onFocusChanged { focused = it.isFocused }
            .onKeyEvent { event ->
                if (event.type == KeyEventType.KeyUp &&
                    (event.key == Key.DirectionCenter || event.key == Key.Enter || event.key == Key.NumPadEnter)
                ) {
                    onClick()
                    true
                } else {
                    false
                }
            }
            .focusable()
            .clickable(onClick = onClick),
    ) {
        content()
    }
}

private fun formatSize(bytes: Long): String {
    if (bytes < 1024L) return "$bytes B"
    val kb = bytes / 1024.0
    if (kb < 1024.0) return String.format(Locale.ROOT, "%.1f KB", kb)
    val mb = kb / 1024.0
    if (mb < 1024.0) return String.format(Locale.ROOT, "%.1f MB", mb)
    return String.format(Locale.ROOT, "%.2f GB", mb / 1024.0)
}
