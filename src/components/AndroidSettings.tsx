import { useEffect, useState, type FC } from 'react';
import {
  Wifi,
  UserCircle2,
  AppWindow,
  Tv,
  Volume2,
  Bluetooth,
  Palette,
  ArrowRight,
  ArrowLeft,
  Check,
  Pin,
  Eye,
  EyeOff,
  RotateCcw,
  Trash2,
  Home,
  Wrench,
  Copy,
  QrCode,
} from 'lucide-react';
import {
  ACCENT_OPTIONS,
  BG_OPTIONS,
  WIFI_NETWORKS,
  type LauncherSettings,
  type SettingsCategory,
  type TVApp,
} from '../data/catalog';
import { AppBrandMark } from './AppIcons';

interface AndroidSettingsProps {
  settings: LauncherSettings;
  installedApps: TVApp[];
  isNativeHost: boolean;
  deviceModel: string;
  androidVersion: string;
  initialCategory: SettingsCategory;
  detectedResolution: string;
  effectiveScale: number;
  onOpenCalibration: () => void;
  onOpenQrRemote?: () => void;
  onOpenNativeSystemSettings?: (action?: string) => void;
  onUninstallApp: (id: string) => void;
  onClearAllApps: () => void;
  onRestoreApps: () => void;
  onRefreshNativeApps: () => void;
  onUpdate: (patch: Partial<LauncherSettings>) => void;
  onReset: () => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const AndroidSettings: FC<AndroidSettingsProps> = ({
  settings,
  installedApps,
  isNativeHost,
  deviceModel,
  androidVersion,
  initialCategory,
  detectedResolution,
  effectiveScale,
  onOpenCalibration,
  onOpenQrRemote,
  onOpenNativeSystemSettings,
  onUninstallApp,
  onClearAllApps,
  onRestoreApps,
  onRefreshNativeApps,
  onUpdate,
  onReset,
  onClose,
  onNotify,
}) => {
  const { lang } = settings;
  const isRtl = lang === 'ar';
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const [category, setCategory] = useState<SettingsCategory>(initialCategory);
  const [cacheMB, setCacheMB] = useState(418);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const categories: { id: SettingsCategory; label: { ar: string; en: string }; sub: { ar: string; en: string }; icon: typeof Wifi }[] = [
    {
      id: 'network',
      label: { ar: 'الشبكة والإنترنت', en: 'Network & Internet' },
      sub: { ar: settings.wifiEnabled ? settings.wifiNetwork : 'غير متصل', en: settings.wifiEnabled ? settings.wifiNetwork : 'Offline' },
      icon: Wifi,
    },
    {
      id: 'accounts',
      label: { ar: 'الحسابات وتسجيل الدخول', en: 'Accounts & Sign In' },
      sub: { ar: 'حساب التلفاز الشخصي', en: 'Personal TV profile' },
      icon: UserCircle2,
    },
    {
      id: 'apps',
      label: { ar: 'التطبيقات', en: 'Apps' },
      sub: { ar: `${installedApps.length} تطبيق مثبت`, en: `${installedApps.length} installed` },
      icon: AppWindow,
    },
    {
      id: 'display',
      label: { ar: 'العرض والصوت', en: 'Display & Sound' },
      sub: { ar: settings.resolution, en: settings.resolution },
      icon: Volume2,
    },
    {
      id: 'device',
      label: { ar: 'تفضيلات الجهاز', en: 'Device Preferences' },
      sub: { ar: 'حول الجهاز · اللغة · التخزين', en: 'About · Language · Storage' },
      icon: Tv,
    },
    {
      id: 'remotes',
      label: { ar: 'الريموت والإكسسوارات', en: 'Remotes & Accessories' },
      sub: { ar: settings.bluetoothEnabled ? 'الريموت متصل' : 'البلوتوث متوقف', en: settings.bluetoothEnabled ? 'Remote paired' : 'Bluetooth off' },
      icon: Bluetooth,
    },
    {
      id: 'developer',
      label: { ar: 'تثبيت اللانشر والمطوّر', en: 'Launcher Lock & Dev' },
      sub: { ar: 'اللانشر الدائم · خيارات المطوّر', en: 'Default Home · Developer' },
      icon: Wrench,
    },
    {
      id: 'launcher',
      label: { ar: 'مظهر XA TV', en: 'XA TV Appearance' },
      sub: { ar: 'الألوان · الخلفية · حجم الأيقونات', en: 'Colors · Background · Icons' },
      icon: Palette,
    },
  ];

  const togglePin = (id: string) => {
    const pinned = settings.pinnedAppIds.includes(id);
    const next = pinned
      ? settings.pinnedAppIds.filter((x) => x !== id)
      : [...settings.pinnedAppIds, id];
    onUpdate({ pinnedAppIds: next });
  };

  const toggleHidden = (id: string) => {
    if (id === 'settings') return; // Keep Settings accessible
    const hidden = settings.hiddenAppIds.includes(id);
    const next = hidden
      ? settings.hiddenAppIds.filter((x) => x !== id)
      : [...settings.hiddenAppIds, id];
    onUpdate({ hiddenAppIds: next });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0a0e1a] overflow-y-auto animate-tvxa-fade"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ar' ? 'إعدادات Android TV' : 'Android TV Settings'}
    >
      <div className="max-w-[1380px] mx-auto min-h-screen px-6 md:px-14 py-8 md:py-12">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 pb-8 border-b border-white/[0.08]">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-sm font-medium text-[#F4F1EB] transition-colors tv-focus-ring"
            >
              <BackIcon className="w-4 h-4" aria-hidden="true" />
              <span>{lang === 'ar' ? 'رجوع' : 'Back'}</span>
            </button>
            <div>
              <h1 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F1EB]">
                {lang === 'ar' ? 'إعدادات Android TV' : 'Android TV Settings'}
              </h1>
            </div>
          </div>
          <span className="text-xs text-[#8E94A0] hidden sm:inline">
            Android TV OS {androidVersion}
          </span>
        </div>

        {/* Classic Android TV two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-8 lg:gap-12 pt-8 items-start">
          {/* Left/Right Settings List */}
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-2 lg:pb-0">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex items-center gap-3.5 px-4 py-3.5 rounded-xl text-start transition-all whitespace-nowrap shrink-0 tv-focus-ring ${
                    active
                      ? 'bg-white/[0.12] text-[#F4F1EB]'
                      : 'text-[#A8ADB7] hover:bg-white/[0.05] hover:text-[#F4F1EB]'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${active ? 'text-[var(--tvxa-accent)]' : 'text-[#8E94A0]'}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{cat.label[lang]}</p>
                    <p className="text-xs text-[#808694] truncate hidden lg:block">{cat.sub[lang]}</p>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Details Pane */}
          <section className="bg-[#12192b] border border-white/[0.1] rounded-2xl p-6 md:p-9 space-y-6 animate-tvxa-fade" key={category}>
            {category === 'network' && (
              <>
                <h2 className="font-display text-xl font-medium text-[#F4F1EB]">
                  {lang === 'ar' ? 'الشبكة والإنترنت' : 'Network & Internet'}
                </h2>
                <SwitchRow
                  title="Wi‑Fi"
                  subtitle={
                    settings.wifiEnabled
                      ? lang === 'ar'
                        ? `متصل بالشبكة ${settings.wifiNetwork}`
                        : `Connected to ${settings.wifiNetwork}`
                      : lang === 'ar'
                        ? 'الواي فاي متوقف حالياً'
                        : 'Wi-Fi is turned off'
                  }
                  checked={settings.wifiEnabled}
                  onToggle={() => onUpdate({ wifiEnabled: !settings.wifiEnabled })}
                />

                {settings.wifiEnabled && (
                  <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                    {WIFI_NETWORKS.map((net) => {
                      const active = settings.wifiNetwork === net.name;
                      return (
                        <button
                          key={net.name}
                          type="button"
                          onClick={() => {
                            onUpdate({ wifiNetwork: net.name });
                            onNotify(
                              lang === 'ar' ? `تم الاتصال بـ ${net.name}` : `Connected to ${net.name}`,
                            );
                          }}
                          className="w-full py-4 flex items-center justify-between gap-4 text-start hover:bg-white/[0.03] px-2 -mx-2 rounded-lg transition-colors tv-focus-ring"
                        >
                          <div className="flex items-center gap-3">
                            <Wifi className={`w-4 h-4 ${active ? 'text-[var(--tvxa-accent)]' : 'text-[#8E94A0]'}`} />
                            <div>
                              <p className="text-sm font-medium text-[#F4F1EB]">{net.name}</p>
                              <p className="text-xs text-[#8E94A0]">{net.strength}</p>
                            </div>
                          </div>
                          {active && <Check className="w-4 h-4 text-[var(--tvxa-accent)]" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="pt-4 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#9DA3AE] tabular-nums">
                  <div>
                    <p className="text-[#787E8B] mb-1">{lang === 'ar' ? 'اتصال الإيثرنت' : 'Ethernet'}</p>
                    <p className="text-[#F4F1EB]">{lang === 'ar' ? 'غير متصل' : 'Not connected'}</p>
                  </div>
                  <div>
                    <p className="text-[#787E8B] mb-1">{lang === 'ar' ? 'عنوان IP' : 'IP Address'}</p>
                    <p className="text-[#F4F1EB]">{settings.wifiEnabled ? '192.168.1.42' : '—'}</p>
                  </div>
                </div>
              </>
            )}

            {category === 'accounts' && (
              <>
                <h2 className="font-display text-xl font-medium text-[#F4F1EB]">
                  {lang === 'ar' ? 'الحسابات وتسجيل الدخول' : 'Accounts & Sign In'}
                </h2>
                <div className="flex items-center gap-4 p-5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                  <div className="w-12 h-12 rounded-full bg-[var(--tvxa-accent-soft)] text-[var(--tvxa-accent)] flex items-center justify-center font-display text-lg font-semibold shrink-0">
                    TV
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F4F1EB]">
                      {lang === 'ar' ? 'مستخدم التلفاز الرئيسي' : 'Primary TV Profile'}
                    </p>
                    <p className="text-xs text-[#8E94A0] mt-0.5 truncate">
                      {lang === 'ar' ? 'الحساب المحلي · المزامنة مفعّلة' : 'Local TV account · Ready'}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[#9DA3AE] leading-relaxed">
                  {lang === 'ar'
                    ? 'على جهاز Android TV الحقيقي، يمكنك من هنا إدارة حساب Google وتبديل ملفات أفراد العائلة.'
                    : 'On a physical Android TV device, manage your Google account and family profiles from this menu.'}
                </p>
              </>
            )}

            {category === 'apps' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-medium text-[#F4F1EB]">
                      {lang === 'ar' ? 'التطبيقات المثبتة' : 'Installed Apps'}
                    </h2>
                    <p className="text-xs text-[#8E94A0] mt-1 tabular-nums">
                      {installedApps.length === 0
                        ? lang === 'ar'
                          ? 'لا توجد تطبيقات مثبتة حالياً'
                          : 'No apps currently installed'
                        : `${installedApps.length} ${lang === 'ar' ? 'تطبيق مثبت على الجهاز' : 'installed on this TV'}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isNativeHost ? (
                      <button
                        type="button"
                        onClick={onRefreshNativeApps}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-[#F4F1EB] transition-colors tv-focus-ring"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{lang === 'ar' ? 'تحديث القائمة' : 'Refresh Apps'}</span>
                      </button>
                    ) : (
                      <>
                        {installedApps.length > 0 && (
                          <button
                            type="button"
                            onClick={onClearAllApps}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-xs font-medium text-[#D8D5CF] transition-colors tv-focus-ring"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{lang === 'ar' ? 'تجربة الشاشة الفارغة' : 'Empty Screen'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={onRestoreApps}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-[#F4F1EB] transition-colors tv-focus-ring"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{lang === 'ar' ? 'استعادة الكل' : 'Restore All'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {installedApps.length === 0 ? (
                  <div className="py-14 text-center border border-dashed border-white/[0.1] rounded-xl">
                    <p className="text-sm font-medium text-[#F4F1EB] mb-1">
                      {lang === 'ar' ? 'القائمة فارغة' : 'No Apps Installed'}
                    </p>
                    <p className="text-xs text-[#8E94A0]">
                      {lang === 'ar'
                        ? 'أي تطبيق يتم تثبيته على التلفاز سيظهر هنا تلقائياً، والتطبيقات غير المثبتة لن تظهر.'
                        : 'Any app installed on this TV will appear here automatically.'}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/[0.06]">
                    {installedApps.map((app) => {
                      const isPinned = settings.pinnedAppIds.includes(app.id);
                      const isHidden = settings.hiddenAppIds.includes(app.id);
                      return (
                        <div key={app.id} className="py-3.5 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-white/[0.04] flex items-center justify-center shrink-0 overflow-hidden">
                              {app.iconDataUrl ? (
                                <img
                                  src={app.iconDataUrl}
                                  alt={app.label[lang]}
                                  className="w-7 h-7 object-contain"
                                />
                              ) : (
                                <AppBrandMark id={app.id} color={app.brandColor} className="w-6 h-6" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#F4F1EB] truncate">{app.label[lang]}</p>
                              <p className="text-xs text-[#808694] tabular-nums truncate">
                                {app.sizeMB > 0 ? `${app.sizeMB} MB · ` : ''}v{app.version}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => togglePin(app.id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors tv-focus-ring ${
                                isPinned
                                  ? 'bg-[var(--tvxa-accent-soft)] text-[var(--tvxa-accent)]'
                                  : 'bg-white/[0.05] text-[#B5B8C0] hover:text-[#F4F1EB]'
                              }`}
                            >
                              <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{isPinned ? (lang === 'ar' ? 'مثبّت' : 'Pinned') : lang === 'ar' ? 'تثبيت' : 'Pin'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleHidden(app.id)}
                              disabled={app.id === 'settings'}
                              className={`w-9 h-8 rounded-lg flex items-center justify-center transition-colors tv-focus-ring ${
                                app.id === 'settings'
                                  ? 'opacity-30 cursor-not-allowed bg-white/[0.04]'
                                  : isHidden
                                    ? 'bg-white/[0.04] text-[#7D828C] hover:text-[#F4F1EB]'
                                    : 'bg-white/[0.05] text-[#D4D2CC] hover:text-[var(--tvxa-accent)]'
                              }`}
                              aria-label={isHidden ? (lang === 'ar' ? 'إظهار' : 'Show') : lang === 'ar' ? 'إخفاء' : 'Hide'}
                            >
                              {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            {!isNativeHost && (
                              <button
                                type="button"
                                onClick={() => onUninstallApp(app.id)}
                                className="w-9 h-8 rounded-lg bg-white/[0.05] hover:bg-red-500/20 text-[#9DA3AE] hover:text-red-300 flex items-center justify-center transition-colors tv-focus-ring"
                                title={lang === 'ar' ? 'إلغاء تثبيت التطبيق' : 'Uninstall'}
                                aria-label={lang === 'ar' ? 'إلغاء تثبيت التطبيق' : 'Uninstall'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {category === 'display' && (
              <>
                <h2 className="font-display text-xl font-medium text-[#F4F1EB]">
                  {lang === 'ar' ? 'العرض والصوت' : 'Display & Sound'}
                </h2>

                {/* Auto TV Screen Scaling & Safe Area Card */}
                <div className="p-4 md:p-5 rounded-xl bg-white/[0.04] border border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#F4F1EB]">
                      {lang === 'ar' ? 'مقياس شاشة التلفاز والمعايرة' : 'TV Screen Scale & Calibration'}
                    </p>
                    <p className="text-xs text-[#9DA3AE] mt-1 tabular-nums">
                      {lang === 'ar'
                        ? `المقاس المكتشف: ${detectedResolution} · التكبير ${Math.round(effectiveScale * 100)}% · الهامش ${settings.overscanPercent.toFixed(1)}%`
                        : `Detected: ${detectedResolution} · Scale ${Math.round(effectiveScale * 100)}% · Margin ${settings.overscanPercent.toFixed(1)}%`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenCalibration}
                    className="px-4 py-2 rounded-lg bg-[var(--tvxa-accent)] text-[var(--tvxa-accent-ink)] text-xs font-semibold hover:opacity-95 transition-opacity tv-focus-ring whitespace-nowrap shrink-0"
                  >
                    {lang === 'ar' ? 'ضبط مقاس الشاشة' : 'Calibrate Screen'}
                  </button>
                </div>

                <div className="space-y-5 divide-y divide-white/[0.06]">
                  <div className="pb-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#F4F1EB]">
                        {lang === 'ar' ? 'دقة الشاشة' : 'Resolution'}
                      </p>
                      <p className="text-xs text-[#8E94A0] mt-0.5">HDMI Display Mode</p>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-white/[0.05] rounded-lg">
                      {(['4K 60Hz', '4K 120Hz', '1080p 60Hz'] as const).map((res) => (
                        <button
                          key={res}
                          type="button"
                          onClick={() => onUpdate({ resolution: res })}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium tabular-nums transition-colors ${
                            settings.resolution === res
                              ? 'bg-[var(--tvxa-accent)] text-[var(--tvxa-accent-ink)]'
                              : 'text-[#B5B8C0] hover:text-[#F4F1EB]'
                          }`}
                        >
                          {res}
                        </button>
                      ))}
                    </div>
                  </div>

                  <SwitchRow
                    title="HDR / Dolby Vision"
                    subtitle={lang === 'ar' ? 'تفعيل المدى الديناميكي العالي للشاشة' : 'Match dynamic range automatically'}
                    checked={settings.hdrEnabled}
                    onToggle={() => onUpdate({ hdrEnabled: !settings.hdrEnabled })}
                  />

                  <div className="pt-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#F4F1EB]">
                        {lang === 'ar' ? 'مخرج الصوت' : 'Audio Output'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-white/[0.05] rounded-lg">
                      {(
                        [
                          { id: 'arc', label: 'HDMI eARC' },
                          { id: 'speakers', label: lang === 'ar' ? 'سماعات التلفاز' : 'TV Speakers' },
                          { id: 'optical', label: 'Optical' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onUpdate({ audioOutput: opt.id })}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                            settings.audioOutput === opt.id
                              ? 'bg-[var(--tvxa-accent)] text-[var(--tvxa-accent-ink)]'
                              : 'text-[#B5B8C0] hover:text-[#F4F1EB]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <SwitchRow
                    title={lang === 'ar' ? 'أصوات التنقل بالريموت' : 'Navigation Sounds'}
                    subtitle={lang === 'ar' ? 'صوت خفيف عند الضغط على الأسهم' : 'Subtle system click on D-pad movement'}
                    checked={settings.remoteSounds}
                    onToggle={() => onUpdate({ remoteSounds: !settings.remoteSounds })}
                  />
                </div>
              </>
            )}

            {category === 'device' && (
              <>
                <h2 className="font-display text-xl font-medium text-[#F4F1EB]">
                  {lang === 'ar' ? 'تفضيلات الجهاز' : 'Device Preferences'}
                </h2>
                <div className="divide-y divide-white/[0.06]">
                  <div className="py-4 first:pt-0 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#F4F1EB]">
                        {lang === 'ar' ? 'اللغة' : 'Language'}
                      </p>
                      <p className="text-xs text-[#8E94A0] mt-0.5">
                        {lang === 'ar' ? 'العربية أو الإنجليزية' : 'Arabic (RTL) or English (LTR)'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-white/[0.05] rounded-lg">
                      <button
                        type="button"
                        onClick={() => onUpdate({ lang: 'ar' })}
                        className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          lang === 'ar'
                            ? 'bg-[var(--tvxa-accent)] text-[var(--tvxa-accent-ink)]'
                            : 'text-[#B5B8C0] hover:text-[#F4F1EB]'
                        }`}
                      >
                        العربية
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdate({ lang: 'en' })}
                        className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          lang === 'en'
                            ? 'bg-[var(--tvxa-accent)] text-[var(--tvxa-accent-ink)]'
                            : 'text-[#B5B8C0] hover:text-[#F4F1EB]'
                        }`}
                      >
                        English
                      </button>
                    </div>
                  </div>

                  <SwitchRow
                    title={lang === 'ar' ? 'تنسيق الساعة 24 ساعة' : '24-Hour Clock'}
                    subtitle={lang === 'ar' ? 'التحويل بين نظام 12 و24 ساعة' : 'Switch between 12h and 24h time'}
                    checked={settings.clock24h}
                    onToggle={() => onUpdate({ clock24h: !settings.clock24h })}
                  />

                  <SwitchRow
                    title="HDMI-CEC"
                    subtitle={lang === 'ar' ? 'تشغيل وإطفاء الأجهزة المتصلة بريموت واحد' : 'Control connected HDMI devices with one remote'}
                    checked={settings.cecEnabled}
                    onToggle={() => onUpdate({ cecEnabled: !settings.cecEnabled })}
                  />

                  {/* Storage */}
                  <div className="py-5">
                    <div className="flex items-center justify-between gap-4 mb-2.5">
                      <div>
                        <p className="text-sm font-medium text-[#F4F1EB]">
                          {lang === 'ar' ? 'التخزين الداخلي' : 'Internal Storage'}
                        </p>
                        <p className="text-xs text-[#8E94A0] tabular-nums mt-0.5">
                          {lang === 'ar'
                            ? `مستخدم 18.4 جيجا من 64 جيجا · الذاكرة المؤقتة ${cacheMB} MB`
                            : `18.4 GB used of 64 GB · Cache ${cacheMB} MB`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCacheMB(12);
                          onNotify(lang === 'ar' ? 'تم مسح الذاكرة المؤقتة' : 'Cache cleared');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-[#F4F1EB] transition-colors tv-focus-ring whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{lang === 'ar' ? 'مسح الكاش' : 'Clear Cache'}</span>
                      </button>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                      <div className="h-full w-[29%] rounded-full bg-[var(--tvxa-accent)]" />
                    </div>
                  </div>

                  {/* About */}
                  <div className="pt-5 flex flex-wrap items-center justify-between gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <p className="text-[#787E8B] mb-1">{lang === 'ar' ? 'الطراز' : 'Device Model'}</p>
                        <p className="text-[#F4F1EB]">{deviceModel}</p>
                      </div>
                      <div>
                        <p className="text-[#787E8B] mb-1">{lang === 'ar' ? 'إصدار النظام' : 'Android TV OS'}</p>
                        <p className="text-[#F4F1EB] tabular-nums">{androidVersion}</p>
                      </div>
                    </div>
                    {isNativeHost && onOpenNativeSystemSettings && (
                      <button
                        type="button"
                        onClick={() => onOpenNativeSystemSettings('android.settings.SETTINGS')}
                        className="px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-xs font-medium text-[#F4F1EB] transition-colors tv-focus-ring"
                      >
                        {lang === 'ar' ? 'إعدادات النظام الأصلية' : 'Open System Settings'}
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {category === 'remotes' && (
              <>
                <h2 className="font-display text-xl font-medium text-[#F4F1EB]">
                  {lang === 'ar' ? 'الريموت والإكسسوارات' : 'Remotes & Accessories'}
                </h2>

                {onOpenQrRemote && (
                  <div className="p-4 md:p-5 rounded-xl bg-white/[0.04] border border-white/[0.09] flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-[#ffb02e]/15 text-[#ffb02e] flex items-center justify-center shrink-0">
                        <QrCode className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#F4F1EB]">
                          {lang === 'ar' ? 'ريموت الجوال عبر كود QR' : 'Phone Remote via QR Code'}
                        </p>
                        <p className="text-xs text-[#9DA3AE] mt-0.5">
                          {lang === 'ar'
                            ? 'امسح الكود بكاميرا جوالك وتحكم باللانشر مباشرة بدون تطبيق'
                            : 'Scan with your phone camera to control XA TV in the browser'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenQrRemote}
                      className="px-4 py-2 rounded-xl bg-[#ffb02e] text-[#0a0e1a] text-xs font-extrabold cursor-pointer tv-focus-ring whitespace-nowrap shrink-0"
                    >
                      {lang === 'ar' ? 'عرض كود QR' : 'Show QR Code'}
                    </button>
                  </div>
                )}

                <SwitchRow
                  title="Bluetooth"
                  subtitle={
                    settings.bluetoothEnabled
                      ? lang === 'ar'
                        ? 'مفعّل ومستعد للاقتران'
                        : 'Enabled and ready'
                      : lang === 'ar'
                        ? 'متوقف حالياً'
                        : 'Turned off'
                  }
                  checked={settings.bluetoothEnabled}
                  onToggle={() => onUpdate({ bluetoothEnabled: !settings.bluetoothEnabled })}
                />
                {settings.bluetoothEnabled && (
                  <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                    <div className="py-4 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-[#F4F1EB]">TVXA Voice Remote</p>
                        <p className="text-xs text-[#8E94A0] tabular-nums">
                          {lang === 'ar' ? 'متصل · البطارية 86%' : 'Connected · Battery 86%'}
                        </p>
                      </div>
                      <span className="text-xs text-[var(--tvxa-accent)]">
                        {lang === 'ar' ? 'متصل' : 'Paired'}
                      </span>
                    </div>
                    <div className="py-4 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-[#F4F1EB]">Living Room Soundbar</p>
                        <p className="text-xs text-[#8E94A0]">
                          {lang === 'ar' ? 'متصل عبر HDMI eARC' : 'Connected via HDMI eARC'}
                        </p>
                      </div>
                      <span className="text-xs text-[#9DA3AE]">
                        {lang === 'ar' ? 'جاهز' : 'Ready'}
                      </span>
                    </div>
                  </div>
                )}
              </>
            )}

            {category === 'launcher' && (
              <>
                <h2 className="font-display text-xl font-medium text-[#F4F1EB]">
                  {lang === 'ar' ? 'مظهر TVXA' : 'TVXA Appearance'}
                </h2>

                <div>
                  <p className="text-xs text-[#9DA3AE] mb-3">
                    {lang === 'ar' ? 'لون إطار التركيز' : 'Focus Accent Color'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {ACCENT_OPTIONS.map((opt) => {
                      const active = settings.accent === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onUpdate({ accent: opt.id })}
                          className={`flex items-center gap-3 p-3 rounded-xl border transition-colors tv-focus-ring ${
                            active
                              ? 'bg-white/[0.08] border-[var(--tvxa-accent)]'
                              : 'bg-white/[0.02] border-white/[0.08] hover:border-white/25'
                          }`}
                        >
                          <span className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: opt.swatch }} />
                          <span className="text-xs font-medium text-[#F4F1EB] truncate">{opt.label[lang]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-5 border-t border-white/[0.06]">
                  <p className="text-xs text-[#9DA3AE] mb-3">
                    {lang === 'ar' ? 'خلفية اللانشر (بدون صور)' : 'Launcher Background (Solid / Gradient)'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {BG_OPTIONS.map((bg) => {
                      const active = settings.bgTheme === bg.id;
                      return (
                        <button
                          key={bg.id}
                          type="button"
                          onClick={() => onUpdate({ bgTheme: bg.id })}
                          className={`h-16 rounded-xl border flex items-end p-2.5 text-start transition-all tv-focus-ring ${
                            active ? 'border-[var(--tvxa-accent)] ring-1 ring-[var(--tvxa-accent)]' : 'border-white/[0.1]'
                          }`}
                          style={{ background: bg.css }}
                        >
                          <span className="text-xs font-medium text-[#F4F1EB]">{bg.label[lang]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm font-medium text-[#F4F1EB]">
                    {lang === 'ar' ? 'حجم أيقونات التطبيقات' : 'App Tile Size'}
                  </p>
                  <div className="flex items-center gap-1 p-1 bg-white/[0.05] rounded-lg">
                    {(
                      [
                        { id: 'compact', label: { ar: 'صغير', en: 'Compact' } },
                        { id: 'normal', label: { ar: 'متوسط', en: 'Normal' } },
                        { id: 'large', label: { ar: 'كبير', en: 'Large' } },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onUpdate({ tileSize: s.id })}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          settings.tileSize === s.id
                            ? 'bg-[var(--tvxa-accent)] text-[var(--tvxa-accent-ink)]'
                            : 'text-[#B5B8C0] hover:text-[#F4F1EB]'
                        }`}
                      >
                        {s.label[lang]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                  <SwitchRow
                    title={lang === 'ar' ? 'إظهار الساعة والتاريخ أعلى الشاشة' : 'Show Clock Header'}
                    subtitle={lang === 'ar' ? 'عرض ساعة رقمية كبيرة أعلى التطبيقات' : 'Display the large digital clock above apps'}
                    checked={settings.showClockHeader}
                    onToggle={() => onUpdate({ showClockHeader: !settings.showClockHeader })}
                  />
                  <SwitchRow
                    title={lang === 'ar' ? 'إظهار صف المداخل (HDMI)' : 'Show HDMI Inputs Row'}
                    subtitle={lang === 'ar' ? 'عرض مداخل HDMI 1 / 2 / 3 أسفل التطبيقات' : 'Quick switching for connected HDMI devices'}
                    checked={settings.showInputsRow}
                    onToggle={() => onUpdate({ showInputsRow: !settings.showInputsRow })}
                  />
                  <SwitchRow
                    title={lang === 'ar' ? 'إظهار أسماء التطبيقات' : 'Show App Names'}
                    subtitle={lang === 'ar' ? 'إخفاء أو إظهار النص تحت كل أيقونة' : 'Toggle text labels below each app icon'}
                    checked={settings.showAppLabels}
                    onToggle={() => onUpdate({ showAppLabels: !settings.showAppLabels })}
                  />
                </div>

                <div className="pt-4 border-t border-white/[0.06] flex justify-end">
                  <button
                    type="button"
                    onClick={onReset}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-[#F4F1EB] transition-colors tv-focus-ring"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'ar' ? 'استعادة الافتراضي' : 'Reset Launcher'}</span>
                  </button>
                </div>
              </>
            )}
            {category === 'developer' && (
              <>
                <h2 className="font-display text-xl font-medium text-[#F4F1EB]">
                  {lang === 'ar' ? 'تثبيت اللانشر الدائم وخيارات المطوّر' : 'Permanent Launcher Lock & Developer'}
                </h2>

                <div className="divide-y divide-white/[0.06]">
                  <SwitchRow
                    title={lang === 'ar' ? 'البقاء في XA TV بعد إطفاء وتشغيل التلفاز' : 'Keep XA TV on Reboot'}
                    subtitle={
                      lang === 'ar'
                        ? 'تشغيل اللانشر تلقائيًا بعد إعادة تشغيل التلفاز بدل اللانشر الأصلي'
                        : 'Automatically launch XA TV after TV reboot'
                    }
                    checked={settings.keepLauncherOnBoot}
                    onToggle={() => {
                      onUpdate({ keepLauncherOnBoot: !settings.keepLauncherOnBoot });
                      onNotify(
                        !settings.keepLauncherOnBoot
                          ? 'تم تفعيل البقاء في XA TV دائمًا'
                          : 'تم إيقاف التشغيل التلقائي عند إعادة التشغيل',
                      );
                    }}
                  />
                  <SwitchRow
                    title={lang === 'ar' ? 'منع الخروج بزر الرجوع (Back)' : 'Lock Back Button'}
                    subtitle={
                      lang === 'ar'
                        ? 'عدم الخروج من اللانشر عند ضغط زر الرجوع بالريموت'
                        : 'Prevent Back key from exiting XA TV'
                    }
                    checked={settings.lockBackButton}
                    onToggle={() => {
                      onUpdate({ lockBackButton: !settings.lockBackButton });
                      onNotify(
                        !settings.lockBackButton
                          ? 'تم قفل زر الرجوع داخل اللانشر'
                          : 'تم السماح بالخروج بزر الرجوع',
                      );
                    }}
                  />
                </div>

                <div className="pt-5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Home className="w-5 h-5 text-[var(--tvxa-accent)] shrink-0" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-[#F4F1EB]">
                        {lang === 'ar' ? 'تعيين XA TV كلانشر افتراضي دائم' : 'Set as Default Home Launcher'}
                      </p>
                      <p className="text-xs text-[#8E94A0]">
                        {lang === 'ar'
                          ? 'يفتح إعدادات التطبيق الافتراضي للشاشة الرئيسية في Android TV'
                          : 'Opens Android TV default Home app picker'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (isNativeHost && onOpenNativeSystemSettings) {
                        onOpenNativeSystemSettings('android.settings.HOME_SETTINGS');
                      } else {
                        onNotify('تعمل هذه الميزة على التلفاز الحقيقي عبر ملف Android (android-tv)');
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-[var(--tvxa-accent)] text-[#0a0e1a] text-xs font-bold cursor-pointer tv-focus-ring"
                  >
                    {lang === 'ar' ? 'تعيين كافتراضي' : 'Set Default'}
                  </button>
                </div>

                <div className="pt-5 border-t border-white/[0.06] space-y-3">
                  <p className="text-sm font-semibold text-[#F4F1EB]">
                    {lang === 'ar' ? 'معلومات المطوّر' : 'Developer Information'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-4">
                      <p className="text-[#8E94A0]">{lang === 'ar' ? 'المطوّر' : 'Developer'}</p>
                      <p className="text-[#F4F1EB] font-bold mt-1">XA TV</p>
                    </div>
                    <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-4">
                      <p className="text-[#8E94A0]">{lang === 'ar' ? 'اسم الحزمة' : 'Package'}</p>
                      <p className="text-[#F4F1EB] font-mono mt-1">com.novatv.launcher</p>
                    </div>
                    <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-4">
                      <p className="text-[#8E94A0]">{lang === 'ar' ? 'الإصدار' : 'Version'}</p>
                      <p className="text-[#F4F1EB] font-bold mt-1 tabular-nums">1.0 (Android TV)</p>
                    </div>
                    <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-4">
                      <p className="text-[#8E94A0]">{lang === 'ar' ? 'خدمات Google' : 'Google Services'}</p>
                      <p className="text-[#F4F1EB] font-bold mt-1">
                        {lang === 'ar' ? 'مدعومة بالكامل عند توفرها' : 'Fully supported'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-5 border-t border-white/[0.06] space-y-2.5">
                  <p className="text-xs text-[#9DA3AE]">
                    {lang === 'ar'
                      ? 'أمر ADB لتثبيت اللانشر دائمًا على أجهزة Android TV التي تقفل تغيير اللانشر:'
                      : 'ADB command to lock default home launcher:'}
                  </p>
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-black/35 border border-white/[0.1] px-4 py-3">
                    <code dir="ltr" className="text-[11px] text-[#ffb02e] font-mono truncate">
                      adb shell cmd package set-home-activity com.novatv.launcher/.MainActivity
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          'adb shell cmd package set-home-activity com.novatv.launcher/.MainActivity',
                        );
                        onNotify('تم نسخ أمر ADB');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.1] hover:bg-white/[0.18] text-xs font-medium text-white shrink-0 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{lang === 'ar' ? 'نسخ' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/[0.06] flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (isNativeHost && onOpenNativeSystemSettings) {
                        onOpenNativeSystemSettings('android.settings.APPLICATION_DEVELOPMENT_SETTINGS');
                      } else {
                        onNotify('تفتح خيارات مطوّري Android الحقيقية على التلفاز مباشرة');
                      }
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-xs font-medium text-[#F4F1EB] transition-colors tv-focus-ring cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5 text-[var(--tvxa-accent)]" aria-hidden="true" />
                    <span>{lang === 'ar' ? 'فتح خيارات مطوّري Android' : 'Open Android Developer Options'}</span>
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

interface SwitchRowProps {
  title: string;
  subtitle: string;
  checked: boolean;
  onToggle: () => void;
}

const SwitchRow: FC<SwitchRowProps> = ({ title, subtitle, checked, onToggle }) => (
  <div className="py-4 first:pt-0 flex items-center justify-between gap-6">
    <div>
      <p className="text-sm font-medium text-[#F4F1EB]">{title}</p>
      <p className="text-xs text-[#8E94A0] mt-0.5">{subtitle}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`relative w-12 h-7 rounded-full transition-colors shrink-0 tv-focus-ring ${
        checked ? 'bg-[var(--tvxa-accent)]' : 'bg-white/[0.15]'
      }`}
    >
      <span
        className={`absolute top-1 w-5 h-5 rounded-full transition-transform duration-200 ${
          checked
            ? 'bg-[#0D0E12] start-1 translate-x-5 rtl:-translate-x-5'
            : 'bg-[#E5E3DC] start-1 translate-x-0'
        }`}
      />
    </button>
  </div>
);
