package com.novatv.launcher.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Apps
import androidx.compose.material.icons.rounded.Bluetooth
import androidx.compose.material.icons.rounded.BluetoothDisabled
import androidx.compose.material.icons.rounded.BrightnessHigh
import androidx.compose.material.icons.rounded.Folder
import androidx.compose.material.icons.rounded.QrCode2
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material.icons.rounded.Wifi
import androidx.compose.material.icons.rounded.WifiOff
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.zIndex
import com.novatv.launcher.data.InstalledApp
import com.novatv.launcher.data.TopBarStatus
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.roundToInt

private val NovaNavyBackground = Color(0xFF0A0E1A)
private val NovaCardSurface = Color(0xD90E1528)
private val NovaAccent = Color(0xFFFFB02E)

private val CardWidth = 148.dp
private val CardHeight = 148.dp
private val CardSpacing = 22.dp
private val RowHorizontalPadding = 52.dp
private val RowVerticalPadding = 24.dp

@Composable
fun NovaTvLauncherScreen(
    apps: List<InstalledApp>,
    status: TopBarStatus,
    brightnessOverride: Int,
    onAppClick: (InstalledApp) -> Unit,
    onSettingsClick: () -> Unit,
    onFileManagerClick: () -> Unit,
    onWifiClick: () -> Unit,
    onBluetoothClick: () -> Unit,
    onVolumeUp: () -> Unit,
    onVolumeDown: () -> Unit,
    onCycleBrightness: () -> Unit,
    phoneConnected: Boolean = false,
    onQrRemoteClick: () -> Unit = {},
) {
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        var currentTime by remember { mutableStateOf(formatCurrentTime()) }
        var focusedIndex by remember { mutableIntStateOf(0) }
        var isLaunchingAny by remember { mutableStateOf(false) }

        val firstItemFocus = remember { FocusRequester() }
        val rowState = rememberLazyListState()
        val density = LocalDensity.current

        LaunchedEffect(Unit) {
            while (true) {
                currentTime = formatCurrentTime()
                delay(15_000L)
            }
        }

        LaunchedEffect(Unit) {
            runCatching { firstItemFocus.requestFocus() }
        }

        val targetOffsetPx by remember {
            derivedStateOf {
                val layoutInfo = rowState.layoutInfo
                val targetItem = layoutInfo.visibleItemsInfo.find { it.index == focusedIndex }
                if (targetItem != null) {
                    targetItem.offset.toFloat()
                } else {
                    with(density) {
                        val stepPx = (CardWidth + CardSpacing).toPx()
                        val padPx = RowHorizontalPadding.toPx()
                        val firstOffset = rowState.firstVisibleItemScrollOffset
                        val deltaIndex = focusedIndex - rowState.firstVisibleItemIndex
                        padPx + (deltaIndex * stepPx) - firstOffset
                    }
                }
            }
        }

        val animatedGliderDp by animateDpAsState(
            targetValue = with(density) { targetOffsetPx.toDp() },
            animationSpec = spring(dampingRatio = 0.74f, stiffness = 480f),
            label = "slidingGlassX",
        )
        val gliderScale by animateFloatAsState(
            targetValue = if (isLaunchingAny) 1.18f else 1.09f,
            animationSpec = spring(dampingRatio = 0.6f, stiffness = 420f),
            label = "slidingGlassScale",
        )

        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(NovaNavyBackground)
        ) {
            AnimatedNatureBackground(modifier = Modifier.fillMaxSize())

            // Optional software brightness veil matching user's top bar brightness setting
            val dimAlpha = ((100 - brightnessOverride) / 100f) * 0.6f
            if (dimAlpha > 0.01f) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(Color.Black.copy(alpha = dimAlpha))
                )
            }

            // Phone/Smart-TV style compact top status & quick control bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .align(Alignment.TopCenter)
                    .padding(horizontal = 44.dp, vertical = 26.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "XA TV",
                    color = Color.White,
                    fontSize = 28.sp,
                    fontWeight = FontWeight.ExtraBold,
                    letterSpacing = 1.5.sp,
                )

                // Quick TV control strip (Wi-Fi, Bluetooth, Brightness, Volume - / + / Mute)
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(18.dp))
                        .background(Color(0xB80E1528))
                        .border(1.dp, Color.White.copy(alpha = 0.14f), RoundedCornerShape(18.dp))
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    TopControlChip(onClick = onWifiClick) {
                        Icon(
                            imageVector = if (status.wifiConnected) Icons.Rounded.Wifi else Icons.Rounded.WifiOff,
                            contentDescription = "الشبكة",
                            tint = if (status.wifiConnected) NovaAccent else Color.White.copy(alpha = 0.6f),
                            modifier = Modifier.size(19.dp),
                        )
                        Spacer(modifier = Modifier.width(5.dp))
                        Text(
                            text = if (status.wifiConnected) "متصل" else "مقطوع",
                            color = Color.White,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }

                    TopControlChip(onClick = onBluetoothClick) {
                        Icon(
                            imageVector = if (status.bluetoothEnabled) Icons.Rounded.Bluetooth else Icons.Rounded.BluetoothDisabled,
                            contentDescription = "البلوتوث",
                            tint = if (status.bluetoothEnabled) Color(0xFF7CB6FF) else Color.White.copy(alpha = 0.6f),
                            modifier = Modifier.size(19.dp),
                        )
                    }

                    TopControlChip(onClick = onCycleBrightness) {
                        Icon(
                            imageVector = Icons.Rounded.BrightnessHigh,
                            contentDescription = "سطوع الشاشة",
                            tint = NovaAccent,
                            modifier = Modifier.size(19.dp),
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = "$brightnessOverride%",
                            color = Color.White,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }

                    // Volume raise / lower only (no mute toggle)
                    Row(
                        modifier = Modifier
                            .clip(RoundedCornerShape(12.dp))
                            .background(Color.White.copy(alpha = 0.06f))
                            .padding(horizontal = 4.dp, vertical = 2.dp),
                        horizontalArrangement = Arrangement.spacedBy(2.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        TopControlChip(onClick = onVolumeDown) {
                            Icon(
                                imageVector = Icons.Rounded.Remove,
                                contentDescription = "خفض الصوت",
                                tint = Color.White,
                                modifier = Modifier.size(18.dp),
                            )
                        }

                        Row(
                            modifier = Modifier.padding(horizontal = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.VolumeUp,
                                contentDescription = "مستوى الصوت",
                                tint = Color.White.copy(alpha = 0.9f),
                                modifier = Modifier.size(18.dp),
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = "${status.volumePercent}%",
                                color = Color.White,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }

                        TopControlChip(onClick = onVolumeUp) {
                            Icon(
                                imageVector = Icons.Rounded.Add,
                                contentDescription = "رفع الصوت",
                                tint = Color.White,
                                modifier = Modifier.size(18.dp),
                            )
                        }
                    }

                    TopControlChip(onClick = onQrRemoteClick) {
                        Icon(
                            imageVector = Icons.Rounded.QrCode2,
                            contentDescription = "ريموت الجوال",
                            tint = if (phoneConnected) Color(0xFF34D399) else NovaAccent,
                            modifier = Modifier.size(19.dp),
                        )
                        Spacer(modifier = Modifier.width(5.dp))
                        Text(
                            text = "ريموت",
                            color = Color.White,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }

                Text(
                    text = currentTime,
                    color = Color.White,
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Bold,
                )
            }

            // Centered horizontal row container with ONE shared sliding crystal-glass selector box
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .align(Alignment.Center)
                    .padding(top = 24.dp),
            ) {
                LazyRow(
                    state = rowState,
                    modifier = Modifier.fillMaxWidth(),
                    contentPadding = PaddingValues(
                        horizontal = RowHorizontalPadding,
                        vertical = RowVerticalPadding,
                    ),
                    horizontalArrangement = Arrangement.spacedBy(CardSpacing),
                    verticalAlignment = Alignment.Top,
                ) {
                    item(key = "settings_tile") {
                        BottomBarTile(
                            label = "الإعدادات",
                            isSelected = focusedIndex == 0,
                            onFocus = { focusedIndex = 0 },
                            onLaunchStateChange = { isLaunchingAny = it },
                            onClick = onSettingsClick,
                            modifier = Modifier.focusRequester(firstItemFocus),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Settings,
                                contentDescription = "الإعدادات",
                                tint = Color.White,
                                modifier = Modifier.size(54.dp),
                            )
                        }
                    }

                    item(key = "file_manager_tile") {
                        BottomBarTile(
                            label = "مدير الملفات",
                            isSelected = focusedIndex == 1,
                            onFocus = { focusedIndex = 1 },
                            onLaunchStateChange = { isLaunchingAny = it },
                            onClick = onFileManagerClick,
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Folder,
                                contentDescription = "مدير الملفات",
                                tint = NovaAccent,
                                modifier = Modifier.size(56.dp),
                            )
                        }
                    }

                    itemsIndexed(
                        items = apps,
                        key = { _, app -> app.packageName },
                    ) { index, app ->
                        val rowIndex = index + 2
                        BottomBarTile(
                            label = app.label,
                            isSelected = focusedIndex == rowIndex,
                            onFocus = { focusedIndex = rowIndex },
                            onLaunchStateChange = { isLaunchingAny = it },
                            onClick = { onAppClick(app) },
                        ) {
                            if (app.icon != null) {
                                Image(
                                    bitmap = app.icon,
                                    contentDescription = app.label,
                                    contentScale = ContentScale.Fit,
                                    modifier = Modifier
                                        .size(72.dp)
                                        .clip(RoundedCornerShape(16.dp)),
                                )
                            } else {
                                Box(
                                    modifier = Modifier
                                        .size(72.dp)
                                        .clip(RoundedCornerShape(16.dp))
                                        .background(Color.White.copy(alpha = 0.1f)),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.Apps,
                                        contentDescription = app.label,
                                        tint = Color.White,
                                        modifier = Modifier.size(38.dp),
                                    )
                                }
                            }
                        }
                    }
                }

                val gliderShape = RoundedCornerShape(24.dp)
                val gliderXPx = with(density) { animatedGliderDp.toPx().roundToInt() }
                val gliderYPx = with(density) { RowVerticalPadding.toPx().roundToInt() }

                Box(
                    modifier = Modifier
                        .offset { IntOffset(x = gliderXPx, y = gliderYPx) }
                        .size(width = CardWidth, height = CardHeight)
                        .graphicsLayer {
                            scaleX = gliderScale
                            scaleY = gliderScale
                        }
                        .clip(gliderShape)
                        .background(
                            brush = Brush.linearGradient(
                                colors = listOf(
                                    Color.White.copy(alpha = 0.14f),
                                    Color.White.copy(alpha = 0.02f),
                                    Color(0xFF0A1022).copy(alpha = 0.25f),
                                )
                            )
                        )
                        .border(
                            width = 3.dp,
                            brush = Brush.verticalGradient(
                                colors = listOf(Color.White, Color.White.copy(alpha = 0.78f))
                            ),
                            shape = gliderShape,
                        )
                        .zIndex(0f),
                )
            }
        }
    }
}

@Composable
private fun TopControlChip(
    onClick: () -> Unit,
    content: @Composable () -> Unit,
) {
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(12.dp)

    Row(
        modifier = Modifier
            .clip(shape)
            .background(if (focused) Color.White.copy(alpha = 0.22f) else Color.White.copy(alpha = 0.06f))
            .border(
                width = if (focused) 2.dp else 1.dp,
                color = if (focused) Color.White else Color.Transparent,
                shape = shape,
            )
            .onFocusChanged { focused = it.isFocused }
            .onKeyEvent { event ->
                if (event.type == KeyEventType.KeyUp && isConfirmKey(event.key)) {
                    onClick()
                    true
                } else {
                    false
                }
            }
            .focusable()
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 7.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        content()
    }
}

private fun isConfirmKey(key: Key): Boolean =
    key == Key.DirectionCenter ||
        key == Key.Enter ||
        key == Key.NumPadEnter ||
        key == Key.Spacebar ||
        key == Key.ButtonA

@Composable
private fun BottomBarTile(
    label: String,
    isSelected: Boolean,
    onFocus: () -> Unit,
    onLaunchStateChange: (Boolean) -> Unit,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    iconContent: @Composable () -> Unit,
) {
    val scope = rememberCoroutineScope()
    var isPressed by remember { mutableStateOf(false) }
    var isLaunching by remember { mutableStateOf(false) }

    val targetScale = when {
        isPressed -> 0.91f
        isLaunching -> 1.16f
        isSelected -> 1.08f
        else -> 1f
    }

    val scale by animateFloatAsState(
        targetValue = targetScale,
        animationSpec = spring(dampingRatio = 0.6f, stiffness = 460f),
        label = "tileScale",
    )
    val shape = RoundedCornerShape(22.dp)

    fun triggerLaunch() {
        if (isLaunching) return
        scope.launch {
            isPressed = true
            delay(70L)
            isPressed = false
            isLaunching = true
            onLaunchStateChange(true)
            delay(130L)
            onClick()
            delay(150L)
            isLaunching = false
            onLaunchStateChange(false)
        }
    }

    Column(
        modifier = modifier
            .width(CardWidth)
            .zIndex(if (isSelected || isLaunching) 2f else 0f),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box(
            modifier = Modifier
                .size(width = CardWidth, height = CardHeight)
                .scale(scale)
                .clip(shape)
                .background(if (isSelected) Color.White.copy(alpha = 0.08f) else NovaCardSurface)
                .border(
                    width = 1.dp,
                    color = if (isSelected) Color.Transparent else Color.White.copy(alpha = 0.1f),
                    shape = shape,
                )
                .onFocusChanged { if (it.isFocused) onFocus() }
                .onKeyEvent { event ->
                    if (isConfirmKey(event.key)) {
                        if (event.type == KeyEventType.KeyDown) {
                            isPressed = true
                            true
                        } else if (event.type == KeyEventType.KeyUp) {
                            triggerLaunch()
                            true
                        } else {
                            false
                        }
                    } else {
                        false
                    }
                }
                .focusable()
                .clickable(onClick = { triggerLaunch() }),
            contentAlignment = Alignment.Center,
        ) {
            iconContent()
        }

        Spacer(modifier = Modifier.height(14.dp))

        Box(
            modifier = Modifier
                .height(26.dp)
                .fillMaxWidth(),
            contentAlignment = Alignment.Center,
        ) {
            AnimatedVisibility(
                visible = isSelected || isLaunching,
                enter = fadeIn(tween(120)),
                exit = fadeOut(tween(90)),
            ) {
                Text(
                    text = label,
                    color = Color.White,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }
    }
}

private fun formatCurrentTime(): String {
    val formatter = SimpleDateFormat("hh:mm a", Locale("ar"))
    return formatter.format(Date())
}
