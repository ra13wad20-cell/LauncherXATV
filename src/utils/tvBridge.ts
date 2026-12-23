import type { TVApp } from '../data/catalog';

interface NativeTVApp {
  packageName: string;
  label: string;
  version?: string;
  sizeMB?: number;
  iconDataUrl?: string;
  isSystem?: boolean;
}

interface NativeDeviceInfo {
  model: string;
  androidVersion: string;
  manufacturer?: string;
}

interface TVXANativeBridge {
  getInstalledApps: () => string; // JSON string of NativeTVApp[]
  launchApp: (packageName: string) => boolean;
  openAndroidSettings: (action?: string) => boolean;
  getDeviceInfo?: () => string; // JSON string of NativeDeviceInfo
}

declare global {
  interface Window {
    TVXABridge?: TVXANativeBridge;
  }
}

export function isAndroidTVHost(): boolean {
  return typeof window !== 'undefined' && typeof window.TVXABridge?.getInstalledApps === 'function';
}

export function loadNativeInstalledApps(): TVApp[] | null {
  if (!isAndroidTVHost()) return null;
  try {
    const raw = window.TVXABridge!.getInstalledApps();
    const parsed = JSON.parse(raw) as NativeTVApp[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      id: item.packageName,
      name: item.label,
      label: { ar: item.label, en: item.label },
      category: {
        ar: item.isSystem ? 'نظام' : 'مثبّت',
        en: item.isSystem ? 'System' : 'Installed',
      },
      brandColor: '#D6B57A',
      accentGlow: 'rgba(214, 181, 122, 0.16)',
      packageName: item.packageName,
      version: item.version ?? '1.0',
      sizeMB: item.sizeMB ?? 0,
      isSystem: Boolean(item.isSystem),
      iconDataUrl: item.iconDataUrl,
    }));
  } catch {
    return [];
  }
}

export function launchNativeApp(packageName: string): boolean {
  if (!isAndroidTVHost()) return false;
  try {
    return Boolean(window.TVXABridge!.launchApp(packageName));
  } catch {
    return false;
  }
}

export function openNativeSettings(action?: string): boolean {
  if (!isAndroidTVHost()) return false;
  try {
    return Boolean(window.TVXABridge!.openAndroidSettings(action ?? 'android.settings.SETTINGS'));
  } catch {
    return false;
  }
}

export function getNativeDeviceInfo(): NativeDeviceInfo | null {
  if (!isAndroidTVHost() || typeof window.TVXABridge?.getDeviceInfo !== 'function') return null;
  try {
    const raw = window.TVXABridge.getDeviceInfo();
    return JSON.parse(raw) as NativeDeviceInfo;
  } catch {
    return null;
  }
}
