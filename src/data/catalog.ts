export type Lang = 'ar' | 'en';
export type AccentTheme = 'champagne' | 'slate' | 'emerald' | 'bronze';
export type BgTheme = 'obsidian' | 'slate' | 'carbon' | 'emerald-dark';
export type TileSize = 'compact' | 'normal' | 'large';
export type SettingsCategory =
  | 'network'
  | 'accounts'
  | 'apps'
  | 'device'
  | 'remotes'
  | 'display'
  | 'developer'
  | 'launcher';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface TVApp {
  id: string;
  name: string;
  label: LocalizedText;
  category: LocalizedText;
  brandColor: string;
  accentGlow: string;
  packageName: string;
  version: string;
  sizeMB: number;
  pinned?: boolean;
  isSystem?: boolean;
  iconDataUrl?: string;
}

export interface TVInput {
  id: string;
  label: LocalizedText;
  device: LocalizedText;
  connected: boolean;
}

export type TVSizePreset = 'auto' | '32' | '43' | '55' | '65' | '75' | '85';

export interface LauncherSettings {
  lang: Lang;
  accent: AccentTheme;
  bgTheme: BgTheme;
  tileSize: TileSize;
  showClockHeader: boolean;
  showInputsRow: boolean;
  showAppLabels: boolean;
  clock24h: boolean;
  remoteSounds: boolean;
  hiddenAppIds: string[];
  pinnedAppIds: string[];
  installedAppIds: string[];
  // Simulated Android TV system settings (persisted locally)
  wifiEnabled: boolean;
  wifiNetwork: string;
  bluetoothEnabled: boolean;
  hdrEnabled: boolean;
  resolution: '4K 60Hz' | '4K 120Hz' | '1080p 60Hz';
  audioOutput: 'arc' | 'speakers' | 'optical';
  cecEnabled: boolean;
  // Screen scaling & overscan safe-area calibration
  autoScale: boolean;
  tvSizePreset: TVSizePreset;
  uiScale: number; // 0.75..1.25
  overscanPercent: number; // 0..8
  // Permanent launcher lock options
  keepLauncherOnBoot: boolean;
  lockBackButton: boolean;
}

export const TV_APPS: TVApp[] = [
  {
    id: 'youtube',
    name: 'YouTube',
    label: { ar: 'يوتيوب', en: 'YouTube' },
    category: { ar: 'فيديو', en: 'Video' },
    brandColor: '#FF2D20',
    accentGlow: 'rgba(255, 45, 32, 0.2)',
    packageName: 'com.google.android.youtube.tv',
    version: '4.40.301',
    sizeMB: 84,
    pinned: true,
  },
  {
    id: 'netflix',
    name: 'Netflix',
    label: { ar: 'نتفليكس', en: 'Netflix' },
    category: { ar: 'بث', en: 'Streaming' },
    brandColor: '#E50914',
    accentGlow: 'rgba(229, 9, 20, 0.22)',
    packageName: 'com.netflix.ninja',
    version: '10.2.4',
    sizeMB: 112,
    pinned: true,
  },
  {
    id: 'shahid',
    name: 'Shahid',
    label: { ar: 'شاهد', en: 'Shahid' },
    category: { ar: 'بث عربي', en: 'Arabic TV' },
    brandColor: '#19C37D',
    accentGlow: 'rgba(25, 195, 125, 0.2)',
    packageName: 'net.mbc.shahidTV',
    version: '6.18.0',
    sizeMB: 96,
    pinned: true,
  },
  {
    id: 'osn',
    name: 'OSN+',
    label: { ar: 'OSN+', en: 'OSN+' },
    category: { ar: 'بث', en: 'Streaming' },
    brandColor: '#A988E6',
    accentGlow: 'rgba(169, 136, 230, 0.2)',
    packageName: 'com.osn.go.tv',
    version: '5.11.2',
    sizeMB: 78,
    pinned: true,
  },
  {
    id: 'playstore',
    name: 'Play Store',
    label: { ar: 'متجر Play', en: 'Play Store' },
    category: { ar: 'نظام', en: 'System' },
    brandColor: '#3BA1FF',
    accentGlow: 'rgba(59, 161, 255, 0.2)',
    packageName: 'com.android.vending',
    version: '41.3.18',
    sizeMB: 62,
    pinned: true,
    isSystem: true,
  },
  {
    id: 'settings',
    name: 'Settings',
    label: { ar: 'الإعدادات', en: 'Settings' },
    category: { ar: 'نظام', en: 'System' },
    brandColor: '#D6B57A',
    accentGlow: 'rgba(214, 181, 122, 0.2)',
    packageName: 'com.android.tv.settings',
    version: '14.0',
    sizeMB: 28,
    pinned: true,
    isSystem: true,
  },
  {
    id: 'prime',
    name: 'Prime Video',
    label: { ar: 'برايم فيديو', en: 'Prime Video' },
    category: { ar: 'بث', en: 'Streaming' },
    brandColor: '#3B9EFF',
    accentGlow: 'rgba(59, 158, 255, 0.2)',
    packageName: 'com.amazon.amazonvideo.livingroom',
    version: '6.22.1',
    sizeMB: 91,
  },
  {
    id: 'appletv',
    name: 'Apple TV',
    label: { ar: 'Apple TV', en: 'Apple TV' },
    category: { ar: 'بث', en: 'Streaming' },
    brandColor: '#EAE8E2',
    accentGlow: 'rgba(234, 232, 226, 0.14)',
    packageName: 'com.apple.atve.androidtv.appletv',
    version: '15.0.2',
    sizeMB: 64,
  },
  {
    id: 'disney',
    name: 'Disney+',
    label: { ar: 'ديزني+', en: 'Disney+' },
    category: { ar: 'بث', en: 'Streaming' },
    brandColor: '#4A7BFF',
    accentGlow: 'rgba(74, 123, 255, 0.2)',
    packageName: 'com.disney.disneyplus',
    version: '3.7.1',
    sizeMB: 88,
  },
  {
    id: 'plex',
    name: 'Plex',
    label: { ar: 'بليكس', en: 'Plex' },
    category: { ar: 'وسائط', en: 'Media' },
    brandColor: '#E5A00D',
    accentGlow: 'rgba(229, 160, 13, 0.2)',
    packageName: 'com.plexapp.android',
    version: '10.16.0',
    sizeMB: 105,
  },
  {
    id: 'spotify',
    name: 'Spotify',
    label: { ar: 'سبوتيفاي', en: 'Spotify' },
    category: { ar: 'موسيقى', en: 'Music' },
    brandColor: '#1DB954',
    accentGlow: 'rgba(29, 185, 84, 0.2)',
    packageName: 'com.spotify.tv.android',
    version: '1.94.0',
    sizeMB: 49,
  },
  {
    id: 'livetv',
    name: 'Live TV',
    label: { ar: 'التلفاز المباشر', en: 'Live TV' },
    category: { ar: 'قنوات', en: 'Channels' },
    brandColor: '#D6B57A',
    accentGlow: 'rgba(214, 181, 122, 0.18)',
    packageName: 'com.google.android.tv',
    version: '2.1.0',
    sizeMB: 34,
  },
  {
    id: 'files',
    name: 'Files',
    label: { ar: 'مدير الملفات', en: 'File Manager' },
    category: { ar: 'أدوات', en: 'Tools' },
    brandColor: '#E3B04B',
    accentGlow: 'rgba(227, 176, 75, 0.18)',
    packageName: 'com.cxinventor.file.explorer',
    version: '2.4.1',
    sizeMB: 19,
  },
  {
    id: 'browser',
    name: 'Browser',
    label: { ar: 'المتصفح', en: 'TV Browser' },
    category: { ar: 'أدوات', en: 'Tools' },
    brandColor: '#6BA7F5',
    accentGlow: 'rgba(107, 167, 245, 0.18)',
    packageName: 'com.tcl.browser',
    version: '6.3.0',
    sizeMB: 44,
  },
  {
    id: 'cast',
    name: 'Cast',
    label: { ar: 'بث الشاشة', en: 'Screen Cast' },
    category: { ar: 'اتصال', en: 'Connect' },
    brandColor: '#76C7C0',
    accentGlow: 'rgba(118, 199, 192, 0.18)',
    packageName: 'com.google.android.apps.mediashell',
    version: '1.72',
    sizeMB: 31,
  },
  {
    id: 'downloader',
    name: 'Downloader',
    label: { ar: 'التنزيلات', en: 'Downloader' },
    category: { ar: 'أدوات', en: 'Tools' },
    brandColor: '#FF8A3D',
    accentGlow: 'rgba(255, 138, 61, 0.2)',
    packageName: 'com.esaba.downloader',
    version: '1.4.4',
    sizeMB: 14,
  },
];

export const TV_INPUTS: TVInput[] = [
  { id: 'hdmi1', label: { ar: 'HDMI 1', en: 'HDMI 1' }, device: { ar: 'رسيفر / جهاز استقبال', en: 'Satellite Box' }, connected: true },
  { id: 'hdmi2', label: { ar: 'HDMI 2 (eARC)', en: 'HDMI 2 (eARC)' }, device: { ar: 'نظام الصوت', en: 'Soundbar' }, connected: true },
  { id: 'hdmi3', label: { ar: 'HDMI 3', en: 'HDMI 3' }, device: { ar: 'PlayStation 5', en: 'PlayStation 5' }, connected: false },
];

export const DEFAULT_SETTINGS: LauncherSettings = {
  lang: 'ar',
  accent: 'champagne',
  bgTheme: 'obsidian',
  tileSize: 'normal',
  showClockHeader: true,
  showInputsRow: true,
  showAppLabels: true,
  clock24h: false,
  remoteSounds: true,
  hiddenAppIds: [],
  pinnedAppIds: ['youtube', 'netflix', 'shahid', 'osn', 'playstore', 'settings'],
  installedAppIds: [
    'youtube',
    'netflix',
    'shahid',
    'osn',
    'playstore',
    'settings',
    'prime',
    'appletv',
    'disney',
    'plex',
    'spotify',
    'livetv',
    'files',
    'browser',
    'cast',
    'downloader',
  ],
  wifiEnabled: true,
  wifiNetwork: 'Home_5G',
  bluetoothEnabled: true,
  hdrEnabled: true,
  resolution: '4K 60Hz',
  audioOutput: 'arc',
  cecEnabled: true,
  autoScale: true,
  tvSizePreset: 'auto',
  uiScale: 1,
  overscanPercent: 0,
  keepLauncherOnBoot: true,
  lockBackButton: true,
};

export const ACCENT_OPTIONS: { id: AccentTheme; label: LocalizedText; swatch: string }[] = [
  { id: 'champagne', label: { ar: 'شمبانيا داكنة', en: 'Champagne' }, swatch: '#D6B57A' },
  { id: 'slate', label: { ar: 'أزرق ليلي', en: 'Midnight Blue' }, swatch: '#9EC0E6' },
  { id: 'emerald', label: { ar: 'زمردي هادئ', en: 'Soft Emerald' }, swatch: '#8DC5A8' },
  { id: 'bronze', label: { ar: 'نحاسي دافئ', en: 'Smoked Bronze' }, swatch: '#D59D78' },
];

export const BG_OPTIONS: { id: BgTheme; label: LocalizedText; css: string }[] = [
  {
    id: 'obsidian',
    label: { ar: 'أسود سينمائي', en: 'Obsidian' },
    css: 'radial-gradient(85% 65% at 50% 0%, #171A24 0%, #090A0E 65%, #060709 100%)',
  },
  {
    id: 'slate',
    label: { ar: 'كحلي هادئ', en: 'Deep Slate' },
    css: 'radial-gradient(85% 65% at 50% 0%, #162235 0%, #0A0E17 68%, #070A11 100%)',
  },
  {
    id: 'carbon',
    label: { ar: 'رمادي كربوني', en: 'Carbon Dusk' },
    css: 'radial-gradient(85% 65% at 50% 0%, #202229 0%, #101115 68%, #0B0C0F 100%)',
  },
  {
    id: 'emerald-dark',
    label: { ar: 'أخضر داكن', en: 'Night Pine' },
    css: 'radial-gradient(85% 65% at 50% 0%, #12241F 0%, #08100E 68%, #060A09 100%)',
  },
];

export const WIFI_NETWORKS = [
  { name: 'Home_5G', strength: 'ممتاز / Strong', secured: true },
  { name: 'LivingRoom_Mesh', strength: 'جيد / Good', secured: true },
  { name: 'Guest_WiFi', strength: 'متوسط / Fair', secured: false },
];
