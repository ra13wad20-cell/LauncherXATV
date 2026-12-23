package com.novatv.launcher.ui

import android.os.Build
import android.provider.Settings
import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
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
import androidx.compose.material.icons.rounded.Apps
import androidx.compose.material.icons.rounded.Bluetooth
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Language
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.PowerSettingsNew
import androidx.compose.material.icons.rounded.QrCode2
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Storage
import androidx.compose.material.icons.rounded.Tv
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material.icons.rounded.Wifi
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val SettingsBg = Color(0xFF0A0E1A)
private val SettingsPanel = Color(0xFF12192B)
private val SettingsMuted = Color(0xFF9EB0CF)
private val SettingsAccent = Color(0xFFFFB02E)

private data class TvSettingsCategory(
    val title: String,
    val subtitle: String,
    val icon: ImageVector,
    val items: List<TvSettingsActionItem>,
)

private data class TvSettingsActionItem(
    val title: String,
    val subtitle: String,
    val icon: ImageVector,
    val action: String?,
    val toggleState: Boolean? = null,
)

@Composable
fun AndroidTvSettingsScreen(
    installedAppsCount: Int,
    gmsAvailable: Boolean,
    playStoreAvailable: Boolean,
    isDefaultHome: Boolean,
    keepOnBoot: Boolean,
    lockBack: Boolean,
    onToggleKeepOnBoot: (Boolean) -> Unit,
    onToggleLockBack: (Boolean) -> Unit,
    onSetDefaultHome: () -> Unit,
    onRefreshApps: () -> Unit,
    onOpenPlayStore: () -> Unit,
    onOpenQrRemote: () -> Unit,
    onOpenSystemAction: (String) -> Unit,
    onBack: () -> Unit,
) {
    BackHandler(onBack = onBack)

    val categories = remember(
        installedAppsCount,
        gmsAvailable,
        playStoreAvailable,
        isDefaultHome,
        keepOnBoot,
        lockBack,
    ) {
        listOf(
            TvSettingsCategory(
                title = "تثبيت اللانشر الدائم",
                subtitle = if (isDefaultHome) "مفعّل كلانشر افتراضي" else "تعيين XA TV بدل الأصلي",
                icon = Icons.Rounded.Home,
                items = listOf(
                    TvSettingsActionItem(
                        title = "تعيين XA TV كلانشر افتراضي دائم",
                        subtitle = if (isDefaultHome) {
                            "الحالة: XA TV هو اللانشر الافتراضي الحالي"
                        } else {
                            "اضغط لاختيار XA TV كشاشة رئيسية دائمة بدل اللانشر الأصلي"
                        },
                        icon = Icons.Rounded.Home,
                        action = "SET_DEFAULT_HOME",
                    ),
                    TvSettingsActionItem(
                        title = "البقاء في اللانشر بعد إطفاء وتشغيل التلفاز",
                        subtitle = "فتح XA TV تلقائيًا عند إعادة تشغيل الجهاز",
                        icon = Icons.Rounded.PowerSettingsNew,
                        action = "TOGGLE_KEEP_ON_BOOT",
                        toggleState = keepOnBoot,
                    ),
                    TvSettingsActionItem(
                        title = "منع الخروج بزر الرجوع",
                        subtitle = "إبقاء التلفاز داخل XA TV دائمًا عند ضغط Back",
                        icon = Icons.Rounded.Lock,
                        action = "TOGGLE_LOCK_BACK",
                        toggleState = lockBack,
                    ),
                ),
            ),
            TvSettingsCategory(
                title = "الشبكة والإنترنت",
                subtitle = "Wi-Fi والإيثرنت",
                icon = Icons.Rounded.Wifi,
                items = listOf(
                    TvSettingsActionItem(
                        title = "إعدادات Wi-Fi",
                        subtitle = "الاتصال بالشبكات اللاسلكية وإدارتها",
                        icon = Icons.Rounded.Wifi,
                        action = Settings.ACTION_WIFI_SETTINGS,
                    ),
                    TvSettingsActionItem(
                        title = "إعدادات الشبكة الكاملة",
                        subtitle = "الشبكة اللاسلكية والسلكية وVPN",
                        icon = Icons.Rounded.Settings,
                        action = Settings.ACTION_WIRELESS_SETTINGS,
                    ),
                ),
            ),
            TvSettingsCategory(
                title = "الحسابات وخدمات Google",
                subtitle = if (gmsAvailable) "خدمات Google مفعّلة" else "غير مثبتة على الجهاز",
                icon = Icons.Rounded.Person,
                items = listOf(
                    TvSettingsActionItem(
                        title = "حسابات Google والمزامنة",
                        subtitle = if (gmsAvailable) {
                            "إدارة حساب Google المسجّل والمزامنة"
                        } else {
                            "خدمات Google غير مثبتة في نظام هذا التلفاز"
                        },
                        icon = Icons.Rounded.Person,
                        action = Settings.ACTION_SYNC_SETTINGS,
                    ),
                    TvSettingsActionItem(
                        title = "إضافة حساب Google",
                        subtitle = "تسجيل الدخول للاستفادة من خدمات Google",
                        icon = Icons.Rounded.Person,
                        action = Settings.ACTION_ADD_ACCOUNT,
                    ),
                    TvSettingsActionItem(
                        title = "متجر Google Play",
                        subtitle = if (playStoreAvailable) {
                            "متوفر — اضغط لفتح المتجر وتنزيل التطبيقات"
                        } else {
                            "متجر Play غير مثبت على هذا الجهاز"
                        },
                        icon = Icons.Rounded.Apps,
                        action = if (playStoreAvailable) "OPEN_PLAY_STORE" else Settings.ACTION_SETTINGS,
                    ),
                ),
            ),
            TvSettingsCategory(
                title = "التطبيقات",
                subtitle = "$installedAppsCount تطبيق مثبت",
                icon = Icons.Rounded.Apps,
                items = listOf(
                    TvSettingsActionItem(
                        title = "جميع التطبيقات المثبتة",
                        subtitle = "عرض، إيقاف، أو إلغاء تثبيت التطبيقات",
                        icon = Icons.Rounded.Apps,
                        action = Settings.ACTION_APPLICATION_SETTINGS,
                    ),
                    TvSettingsActionItem(
                        title = "إدارة التطبيقات",
                        subtitle = "الأذونات وذاكرة التخزين المؤقت",
                        icon = Icons.Rounded.Settings,
                        action = Settings.ACTION_MANAGE_ALL_APPLICATIONS_SETTINGS,
                    ),
                ),
            ),
            TvSettingsCategory(
                title = "العرض والصوت",
                subtitle = "الدقة · السطوع · مستوى الصوت",
                icon = Icons.Rounded.VolumeUp,
                items = listOf(
                    TvSettingsActionItem(
                        title = "إعدادات الشاشة والعرض",
                        subtitle = "الدقة، HDR، ومقاس العرض",
                        icon = Icons.Rounded.Tv,
                        action = Settings.ACTION_DISPLAY_SETTINGS,
                    ),
                    TvSettingsActionItem(
                        title = "إعدادات الصوت",
                        subtitle = "مخرج الصوت ومستوى الصوت",
                        icon = Icons.Rounded.VolumeUp,
                        action = Settings.ACTION_SOUND_SETTINGS,
                    ),
                ),
            ),
            TvSettingsCategory(
                title = "تفضيلات الجهاز",
                subtitle = "حول الجهاز · اللغة · التاريخ · التخزين",
                icon = Icons.Rounded.Tv,
                items = listOf(
                    TvSettingsActionItem(
                        title = "حول الجهاز",
                        subtitle = "${Build.MANUFACTURER} ${Build.MODEL} · Android ${Build.VERSION.RELEASE}",
                        icon = Icons.Rounded.Info,
                        action = Settings.ACTION_DEVICE_INFO_SETTINGS,
                    ),
                    TvSettingsActionItem(
                        title = "التاريخ والوقت",
                        subtitle = "المنطقة الزمنية وتنسيق 12/24 ساعة",
                        icon = Icons.Rounded.Schedule,
                        action = Settings.ACTION_DATE_SETTINGS,
                    ),
                    TvSettingsActionItem(
                        title = "اللغة والإدخال",
                        subtitle = "تغيير لغة النظام ولوحة المفاتيح",
                        icon = Icons.Rounded.Language,
                        action = Settings.ACTION_LOCALE_SETTINGS,
                    ),
                    TvSettingsActionItem(
                        title = "التخزين",
                        subtitle = "المساحة المتاحة وإدارة الذاكرة",
                        icon = Icons.Rounded.Storage,
                        action = Settings.ACTION_INTERNAL_STORAGE_SETTINGS,
                    ),
                ),
            ),
            TvSettingsCategory(
                title = "الريموت والملحقات",
                subtitle = "البلوتوث وأجهزة التحكم",
                icon = Icons.Rounded.Bluetooth,
                items = listOf(
                    TvSettingsActionItem(
                        title = "ريموت الجوال عبر كود QR",
                        subtitle = "امسح الكود بكاميرا جوالك وتحكم بالتلفاز عبر الواي فاي بدون تطبيق",
                        icon = Icons.Rounded.QrCode2,
                        action = "OPEN_QR_REMOTE",
                    ),
                    TvSettingsActionItem(
                        title = "البلوتوث والريموت",
                        subtitle = "إقران ريموت التلفاز والسماعات اللاسلكية",
                        icon = Icons.Rounded.Bluetooth,
                        action = Settings.ACTION_BLUETOOTH_SETTINGS,
                    ),
                ),
            ),
            TvSettingsCategory(
                title = "خيارات المطوّر",
                subtitle = "المطوّر · ADB · تشخيص اللانشر",
                icon = Icons.Rounded.Build,
                items = listOf(
                    TvSettingsActionItem(
                        title = "معلومات المطوّر والحزمة",
                        subtitle = "المطوّر: XA TV · الحزمة: com.novatv.launcher · الإصدار 1.0",
                        icon = Icons.Rounded.Info,
                        action = Settings.ACTION_DEVICE_INFO_SETTINGS,
                    ),
                    TvSettingsActionItem(
                        title = "فتح خيارات مطوّري Android",
                        subtitle = "تصحيح USB، ADB عبر الشبكة، وإعدادات الرسوميات",
                        icon = Icons.Rounded.Build,
                        action = Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS,
                    ),
                    TvSettingsActionItem(
                        title = "أمر ADB لتثبيت اللانشر دائمًا",
                        subtitle = "adb shell cmd package set-home-activity com.novatv.launcher/.MainActivity",
                        icon = Icons.Rounded.Lock,
                        action = "SET_DEFAULT_HOME",
                    ),
                    TvSettingsActionItem(
                        title = "تحديث قائمة التطبيقات المثبتة",
                        subtitle = "إعادة فحص جميع التطبيقات وحالة اللانشر الافتراضي الآن",
                        icon = Icons.Rounded.Refresh,
                        action = "REFRESH_APPS",
                    ),
                ),
            ),
            TvSettingsCategory(
                title = "إعدادات النظام الكاملة",
                subtitle = "فتح إعدادات أندرويد الأصلية",
                icon = Icons.Rounded.Settings,
                items = listOf(
                    TvSettingsActionItem(
                        title = "فتح إعدادات أندرويد",
                        subtitle = "الوصول المباشر إلى Settings.ACTION_SETTINGS",
                        icon = Icons.Rounded.Settings,
                        action = Settings.ACTION_SETTINGS,
                    ),
                ),
            ),
        )
    }

    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        var selectedCategoryIndex by remember { mutableIntStateOf(0) }
        val firstCategoryFocus = remember { FocusRequester() }

        LaunchedEffect(Unit) {
            runCatching { firstCategoryFocus.requestFocus() }
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(SettingsBg)
                .padding(horizontal = 48.dp, vertical = 34.dp),
        ) {
            // Header
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    SettingsFocusRow(onClick = onBack) { _ ->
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
                            Text(
                                text = "رجوع",
                                color = Color.White,
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                    Spacer(modifier = Modifier.width(20.dp))
                    Text(
                        text = "إعدادات Android TV",
                        color = Color.White,
                        fontSize = 28.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }

                Text(
                    text = "Android TV ${Build.VERSION.RELEASE}",
                    color = SettingsMuted,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Medium,
                )
            }

            Spacer(modifier = Modifier.height(28.dp))

            // Authentic Android TV two-column settings layout
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                horizontalArrangement = Arrangement.spacedBy(28.dp),
            ) {
                // Right column (start in RTL): Categories list
                LazyColumn(
                    modifier = Modifier
                        .width(340.dp)
                        .fillMaxHeight(),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    itemsIndexed(categories) { index, cat ->
                        val isSelected = selectedCategoryIndex == index
                        val focusMod = if (index == 0) {
                            Modifier.focusRequester(firstCategoryFocus)
                        } else {
                            Modifier
                        }
                        SettingsFocusRow(
                            isActive = isSelected,
                            onFocused = { selectedCategoryIndex = index },
                            onClick = { selectedCategoryIndex = index },
                            modifier = focusMod.fillMaxWidth(),
                        ) { focused ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 18.dp, vertical = 14.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(
                                    imageVector = cat.icon,
                                    contentDescription = cat.title,
                                    tint = if (focused || isSelected) SettingsAccent else SettingsMuted,
                                    modifier = Modifier.size(24.dp),
                                )
                                Spacer(modifier = Modifier.width(14.dp))
                                Column {
                                    Text(
                                        text = cat.title,
                                        color = Color.White,
                                        fontSize = 17.sp,
                                        fontWeight = FontWeight.Bold,
                                    )
                                    Text(
                                        text = cat.subtitle,
                                        color = SettingsMuted,
                                        fontSize = 12.sp,
                                    )
                                }
                            }
                        }
                    }
                }

                // Left column: Details & real system intents / toggles
                val activeCat = categories[selectedCategoryIndex]
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                        .clip(RoundedCornerShape(22.dp))
                        .background(SettingsPanel)
                        .border(1.dp, Color.White.copy(alpha = 0.08f), RoundedCornerShape(22.dp))
                        .padding(28.dp),
                ) {
                    Text(
                        text = activeCat.title,
                        color = Color.White,
                        fontSize = 23.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    Spacer(modifier = Modifier.height(18.dp))

                    LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        itemsIndexed(activeCat.items) { _, item ->
                            SettingsFocusRow(
                                onClick = {
                                    when (val action = item.action ?: Settings.ACTION_SETTINGS) {
                                        "OPEN_PLAY_STORE" -> onOpenPlayStore()
                                        "OPEN_QR_REMOTE" -> onOpenQrRemote()
                                        "SET_DEFAULT_HOME" -> onSetDefaultHome()
                                        "TOGGLE_KEEP_ON_BOOT" -> onToggleKeepOnBoot(!keepOnBoot)
                                        "TOGGLE_LOCK_BACK" -> onToggleLockBack(!lockBack)
                                        "REFRESH_APPS" -> onRefreshApps()
                                        else -> onOpenSystemAction(action)
                                    }
                                },
                                modifier = Modifier.fillMaxWidth(),
                            ) { _ ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(horizontal = 20.dp, vertical = 16.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        Icon(
                                            imageVector = item.icon,
                                            contentDescription = item.title,
                                            tint = SettingsAccent,
                                            modifier = Modifier.size(24.dp),
                                        )
                                        Spacer(modifier = Modifier.width(14.dp))
                                        Column {
                                            Text(
                                                text = item.title,
                                                color = Color.White,
                                                fontSize = 17.sp,
                                                fontWeight = FontWeight.SemiBold,
                                            )
                                            Text(
                                                text = item.subtitle,
                                                color = SettingsMuted,
                                                fontSize = 13.sp,
                                            )
                                        }
                                    }

                                    if (item.toggleState != null) {
                                        Spacer(modifier = Modifier.width(16.dp))
                                        Text(
                                            text = if (item.toggleState) "مفعّل" else "معطّل",
                                            color = if (item.toggleState) SettingsAccent else SettingsMuted,
                                            fontSize = 14.sp,
                                            fontWeight = FontWeight.Bold,
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SettingsFocusRow(
    modifier: Modifier = Modifier,
    isActive: Boolean = false,
    onFocused: () -> Unit = {},
    onClick: () -> Unit,
    content: @Composable (isFocused: Boolean) -> Unit,
) {
    var isFocused by remember { mutableStateOf(false) }
    val scale by animateFloatAsState(
        targetValue = if (isFocused) 1.025f else 1f,
        animationSpec = tween(durationMillis = 140),
        label = "settingsRowScale",
    )
    val shape = RoundedCornerShape(16.dp)

    Box(
        modifier = modifier
            .scale(scale)
            .clip(shape)
            .background(
                when {
                    isFocused -> Color.White.copy(alpha = 0.14f)
                    isActive -> Color.White.copy(alpha = 0.08f)
                    else -> Color.White.copy(alpha = 0.03f)
                }
            )
            .border(
                width = if (isFocused) 2.5.dp else 1.dp,
                color = if (isFocused) Color.White else Color.White.copy(alpha = 0.06f),
                shape = shape,
            )
            .onFocusChanged {
                isFocused = it.isFocused
                if (it.isFocused) onFocused()
            }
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
        content(isFocused)
    }
}
