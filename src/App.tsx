import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Settings,
  Folder,
  Wifi,
  WifiOff,
  Bluetooth,
  Sun,
  Volume2,
  Minus,
  Plus,
  QrCode,
} from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  TV_APPS,
  type LauncherSettings,
  type TVApp,
} from './data/catalog';
import {
  getNativeDeviceInfo,
  isAndroidTVHost,
  launchNativeApp,
  loadNativeInstalledApps,
  openNativeSettings,
} from './utils/tvBridge';
import { playNavSound } from './utils/sound';
import { AppBrandMark } from './components/AppIcons';
import { AndroidSettings } from './components/AndroidSettings';
import { AppLaunchScreen } from './components/AppLaunchScreen';
import { AnimatedNatureBackground } from './components/AnimatedNatureBackground';
import { ScreenCalibrationOverlay } from './components/ScreenCalibrationOverlay';
import { FileManagerOverlay } from './components/FileManagerOverlay';
import {
  PhoneRemoteView,
  type RemoteCommand,
  type RemotePayload,
} from './components/PhoneRemoteView';
import { QrRemoteOverlay } from './components/QrRemoteOverlay';

const REMOTE_CODE_KEY = 'xatv_remote_code_v1';
const REMOTE_CODE_RE = /^[A-Z0-9_-]{3,16}$/;

function normalizeRemoteCode(raw: string): string {
  return raw.toUpperCase().trim().replace(/\s+/g, '');
}

function makeLocalCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

const SETTINGS_KEY = 'tvxa_apps_launcher_settings_v2';

type RowItem =
  | { kind: 'settings'; id: string; label: string }
  | { kind: 'files'; id: string; label: string }
  | { kind: 'app'; app: TVApp };

function renderAppIcon(app: TVApp) {
  if (app.iconDataUrl) {
    return (
      <img
        src={app.iconDataUrl}
        alt={app.name}
        className="w-16 h-16 sm:w-[72px] sm:h-[72px] object-contain rounded-2xl shrink-0"
      />
    );
  }
  return (
    <AppBrandMark
      id={app.id}
      color={app.brandColor}
      className="w-14 h-14 sm:w-16 sm:h-16 shrink-0"
    />
  );
}

export default function App() {
  const [settings, setSettings] = useState<LauncherSettings>(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return DEFAULT_SETTINGS;
      const parsed = JSON.parse(raw) as Partial<LauncherSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        lang: 'ar',
        installedAppIds: Array.isArray(parsed.installedAppIds)
          ? parsed.installedAppIds
          : DEFAULT_SETTINGS.installedAppIds,
      };
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const isNativeHost = useMemo(() => isAndroidTVHost(), []);
  const nativeDevice = useMemo(() => getNativeDeviceInfo(), []);
  const [nativeApps, setNativeApps] = useState<TVApp[] | null>(() => loadNativeInstalledApps());

  const [now, setNow] = useState(() => new Date());
  const [focusZone, setFocusZone] = useState<'top' | 'row'>('row');
  const [topIndex, setTopIndex] = useState(0);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [volume, setVolume] = useState(70);
  const [brightness, setBrightness] = useState(100);
  const [launchingIndex, setLaunchingIndex] = useState<number | null>(null);
  const [launchFlashColor, setLaunchFlashColor] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [fileManagerOpen, setFileManagerOpen] = useState(false);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [qrRemoteOpen, setQrRemoteOpen] = useState(false);
  const [remoteCode, setRemoteCode] = useState<string>(() => {
    try {
      const saved = normalizeRemoteCode(localStorage.getItem(REMOTE_CODE_KEY) || '');
      if (REMOTE_CODE_RE.test(saved)) return saved;
    } catch {
      // Ignore storage failures
    }
    return makeLocalCode();
  });
  const [phoneConnected, setPhoneConnected] = useState(false);
  const [activeApp, setActiveApp] = useState<TVApp | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [remoteCursor, setRemoteCursor] = useState<{
    x: number;
    y: number;
    visible: boolean;
    clicking: boolean;
  }>({ x: 640, y: 360, visible: false, clicking: false });
  const cursorPosRef = useRef<{ x: number; y: number }>({ x: 640, y: 360 });
  const cursorHideRef = useRef<number | null>(null);

  // Detect if this page was opened on a phone (/remote, /r/CODE, or ?remote=1&code=CODE)
  const phoneMode = useMemo<{ active: boolean; code: string }>(() => {
    const path = window.location.pathname;
    if (/^\/remote\/?$/.test(path)) {
      return { active: true, code: '' };
    }
    const pathMatch = path.match(/^\/r\/([A-Za-z0-9_-]{3,16})\/?$/);
    if (pathMatch) {
      return { active: true, code: normalizeRemoteCode(pathMatch[1]) };
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('remote') === '1') {
      return { active: true, code: normalizeRemoteCode(params.get('code') || '') };
    }
    return { active: false, code: '' };
  }, []);
  const [gliderRect, setGliderRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    ready: boolean;
  }>({ left: 0, top: 0, width: 148, height: 148, ready: false });
  const [isGliderMoving, setIsGliderMoving] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const rowContainerRef = useRef<HTMLDivElement>(null);
  const gliderTimerRef = useRef<number | null>(null);

  // Update clock every 15s to keep CPU usage near zero
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    document.documentElement.lang = 'ar';
    document.documentElement.dir = 'rtl';
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage limits
    }
  }, [settings]);

  const installedApps = useMemo(() => {
    if (isNativeHost && nativeApps !== null) {
      return nativeApps;
    }
    return TV_APPS.filter((a) => settings.installedAppIds.includes(a.id));
  }, [isNativeHost, nativeApps, settings.installedAppIds]);

  const visibleApps = useMemo(
    () => installedApps.filter((a) => !settings.hiddenAppIds.includes(a.id)),
    [installedApps, settings.hiddenAppIds],
  );

  // Single horizontal row: Settings, built-in File Manager, then all installed apps
  const rowItems = useMemo<RowItem[]>(() => {
    const items: RowItem[] = [
      { kind: 'settings', id: '__settings__', label: 'الإعدادات' },
      { kind: 'files', id: '__files__', label: 'مدير الملفات' },
    ];
    visibleApps.forEach((app) => items.push({ kind: 'app', app }));
    return items;
  }, [visibleApps]);

  useEffect(() => {
    if (focusedIndex >= rowItems.length) {
      setFocusedIndex(Math.max(0, rowItems.length - 1));
    }
  }, [focusedIndex, rowItems.length]);

  // Measure exact screen-relative coordinates of the focused wrapper inside the non-scrolling viewportRef.
  // Placing the glass glider outside overflow-x-auto eliminates all RTL scrollLeft / offsetLeft drift!
  const syncGliderPosition = useCallback(() => {
    const viewport = viewportRef.current;
    const container = rowContainerRef.current;
    if (!viewport || !container) return;
    const wrapper = container.querySelector<HTMLElement>(
      `[data-row-idx="${focusedIndex}"]`,
    );
    if (!wrapper) return;

    const vRect = viewport.getBoundingClientRect();
    const wRect = wrapper.getBoundingClientRect();
    const btnSize = wrapper.offsetWidth;

    setGliderRect({
      left: wRect.left - vRect.left,
      top: wRect.top - vRect.top,
      width: btnSize,
      height: btnSize,
      ready: true,
    });
  }, [focusedIndex]);

  useLayoutEffect(() => {
    syncGliderPosition();
    const raf = window.requestAnimationFrame(syncGliderPosition);
    setIsGliderMoving(true);
    if (gliderTimerRef.current) window.clearTimeout(gliderTimerRef.current);
    gliderTimerRef.current = window.setTimeout(() => setIsGliderMoving(false), 260);
    return () => window.cancelAnimationFrame(raf);
  }, [focusedIndex, rowItems.length, syncGliderPosition]);

  useEffect(() => {
    const el = rowContainerRef.current?.querySelector<HTMLElement>(`[data-row-idx="${focusedIndex}"]`);
    el?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [focusedIndex]);

  useEffect(() => {
    const container = rowContainerRef.current;
    const onScroll = () => syncGliderPosition();
    container?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', syncGliderPosition, { passive: true });
    return () => {
      container?.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', syncGliderPosition);
      if (gliderTimerRef.current) window.clearTimeout(gliderTimerRef.current);
    };
  }, [syncGliderPosition]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  const updateSettings = useCallback((patch: Partial<LauncherSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    showToast('تمت استعادة الإعدادات الافتراضية');
  }, [showToast]);

  const refreshNativeApps = useCallback(() => {
    const refreshed = loadNativeInstalledApps();
    if (refreshed !== null) {
      setNativeApps(refreshed);
      showToast('تم تحديث قائمة التطبيقات');
    }
  }, [showToast]);

  const openSystemSettings = useCallback(() => {
    playNavSound('select', settings.remoteSounds);
    if (isNativeHost && openNativeSettings('android.settings.SETTINGS')) {
      return;
    }
    setSettingsOpen(true);
  }, [isNativeHost, settings.remoteSounds]);

  const launchApp = useCallback(
    (app: TVApp) => {
      playNavSound('select', settings.remoteSounds);
      if (isNativeHost && launchNativeApp(app.packageName)) {
        return;
      }
      if (app.id === 'settings' || app.packageName === 'com.android.tv.settings') {
        openSystemSettings();
        return;
      }
      setActiveApp(app);
    },
    [isNativeHost, openSystemSettings, settings.remoteSounds],
  );

  const uninstallApp = useCallback(
    (id: string) => {
      playNavSound('back', settings.remoteSounds);
      setSettings((prev) => ({
        ...prev,
        installedAppIds: prev.installedAppIds.filter((x) => x !== id),
        pinnedAppIds: prev.pinnedAppIds.filter((x) => x !== id),
        hiddenAppIds: prev.hiddenAppIds.filter((x) => x !== id),
      }));
      showToast('تمت إزالة التطبيق');
    },
    [settings.remoteSounds, showToast],
  );

  const clearAllApps = useCallback(() => {
    playNavSound('back', settings.remoteSounds);
    setSettings((prev) => ({
      ...prev,
      installedAppIds: [],
      pinnedAppIds: [],
      hiddenAppIds: [],
    }));
    showToast('تم إخلاء القائمة');
  }, [settings.remoteSounds, showToast]);

  const restoreApps = useCallback(() => {
    playNavSound('select', settings.remoteSounds);
    setSettings((prev) => ({
      ...prev,
      installedAppIds: DEFAULT_SETTINGS.installedAppIds,
      pinnedAppIds: DEFAULT_SETTINGS.pinnedAppIds,
      hiddenAppIds: [],
    }));
    showToast('تمت استعادة التطبيقات');
  }, [settings.remoteSounds, showToast]);

  const togglePin = useCallback(
    (id: string) => {
      playNavSound('select', settings.remoteSounds);
      setSettings((prev) => {
        const pinned = prev.pinnedAppIds.includes(id);
        return {
          ...prev,
          pinnedAppIds: pinned
            ? prev.pinnedAppIds.filter((x) => x !== id)
            : [...prev.pinnedAppIds, id],
        };
      });
    },
    [settings.remoteSounds],
  );

  const triggerTileLaunch = useCallback(
    (idx: number) => {
      if (launchingIndex !== null) return;
      const item = rowItems[idx];
      if (!item) return;

      setFocusedIndex(idx);
      setLaunchingIndex(idx);
      setLaunchFlashColor(item.kind === 'app' ? item.app.brandColor : '#ffffff');
      playNavSound('select', settings.remoteSounds);

      window.setTimeout(() => {
        if (item.kind === 'settings') {
          openSystemSettings();
        } else if (item.kind === 'files') {
          setFileManagerOpen(true);
        } else {
          launchApp(item.app);
        }
        window.setTimeout(() => {
          setLaunchingIndex(null);
          setLaunchFlashColor(null);
        }, 90);
      }, 170);
    },
    [launchApp, launchingIndex, openSystemSettings, rowItems, settings.remoteSounds],
  );

  const activateFocused = useCallback(() => {
    triggerTileLaunch(focusedIndex);
  }, [focusedIndex, triggerTileLaunch]);

  const activateTopControl = useCallback(
    (idx: number) => {
      playNavSound('select', settings.remoteSounds);
      if (idx === 0) {
        updateSettings({ wifiEnabled: !settings.wifiEnabled });
        showToast(!settings.wifiEnabled ? 'تم تشغيل الواي فاي' : 'تم إيقاف الواي فاي');
      } else if (idx === 1) {
        updateSettings({ bluetoothEnabled: !settings.bluetoothEnabled });
        showToast(!settings.bluetoothEnabled ? 'تم تشغيل البلوتوث' : 'تم إيقاف البلوتوث');
      } else if (idx === 2) {
        const next = brightness >= 95 ? 70 : brightness >= 65 ? 45 : 100;
        setBrightness(next);
        showToast(`سطوع الشاشة: ${next}%`);
      } else if (idx === 3) {
        const next = Math.max(0, volume - 10);
        setVolume(next);
        showToast(`الصوت: ${next}%`);
      } else if (idx === 4) {
        const next = Math.min(100, volume + 10);
        setVolume(next);
        showToast(`الصوت: ${next}%`);
      } else if (idx === 5) {
        setQrRemoteOpen(true);
      }
    },
    [brightness, settings.bluetoothEnabled, settings.remoteSounds, settings.wifiEnabled, showToast, updateSettings, volume],
  );

  // Save a custom memorable pairing code/name (e.g. ry666)
  const applyCustomRemoteCode = useCallback(
    (raw: string): { ok: boolean; error?: string } => {
      const cleaned = normalizeRemoteCode(raw);
      if (!REMOTE_CODE_RE.test(cleaned)) {
        return {
          ok: false,
          error: 'استخدم 3 إلى 16 حرفاً أو رقماً بالإنجليزية فقط (مثل ry666)',
        };
      }
      setPhoneConnected(false);
      setRemoteCode(cleaned);
      try {
        localStorage.setItem(REMOTE_CODE_KEY, cleaned);
      } catch {
        // Ignore storage errors
      }
      fetch('/api/remote/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: cleaned }),
      }).catch(() => {});
      showToast(`تم حفظ كود التلفاز: ${cleaned}`);
      return { ok: true };
    },
    [showToast],
  );

  // Request a fresh random pairing code (falls back safely if offline)
  const regenerateRemoteCode = useCallback(() => {
    setPhoneConnected(false);
    fetch('/api/remote/session', { method: 'POST' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { code?: string } | null) => {
        const next = data?.code || makeLocalCode();
        setRemoteCode(next);
        try {
          localStorage.setItem(REMOTE_CODE_KEY, next);
        } catch {
          // Ignore storage errors
        }
        showToast(`رمز ريموت الجوال الجديد: ${next}`);
      })
      .catch(() => {
        const next = makeLocalCode();
        setRemoteCode(next);
        showToast(`رمز ريموت الجوال الجديد: ${next}`);
      });
  }, [showToast]);

  // Register saved/initial pairing code on mount when running in TV mode
  useEffect(() => {
    if (phoneMode.active) return;
    fetch('/api/remote/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: remoteCode }),
    }).catch(() => {
      // Keep local fallback code for BroadcastChannel testing
    });
    // Only register once on mount; updates go through applyCustomRemoteCode / regenerateRemoteCode
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phoneMode.active]);

  const handleRemoteCommand = useCallback(
    (cmd: RemoteCommand, payload?: RemotePayload) => {
      setPhoneConnected(true);
      switch (cmd) {
        case 'mouse_move': {
          const nextX = Math.max(
            8,
            Math.min(window.innerWidth - 8, cursorPosRef.current.x + (payload?.dx ?? 0)),
          );
          const nextY = Math.max(
            8,
            Math.min(window.innerHeight - 8, cursorPosRef.current.y + (payload?.dy ?? 0)),
          );
          cursorPosRef.current = { x: nextX, y: nextY };
          setRemoteCursor((c) => ({ ...c, x: nextX, y: nextY, visible: true }));
          if (cursorHideRef.current) window.clearTimeout(cursorHideRef.current);
          cursorHideRef.current = window.setTimeout(() => {
            setRemoteCursor((c) => ({ ...c, visible: false }));
          }, 8000);
          break;
        }
        case 'mouse_click': {
          const { x, y } = cursorPosRef.current;
          setRemoteCursor({ x, y, visible: true, clicking: true });
          window.setTimeout(() => setRemoteCursor((c) => ({ ...c, clicking: false })), 180);
          const target = document.elementFromPoint(x, y) as HTMLElement | null;
          if (target) {
            target.focus?.();
            target.click?.();
          }
          break;
        }
        case 'mouse_scroll': {
          const delta = payload?.delta ?? 200;
          const target = document.elementFromPoint(
            cursorPosRef.current.x,
            cursorPosRef.current.y,
          ) as HTMLElement | null;
          let el: HTMLElement | null = target;
          let scrolled = false;
          while (el && el !== document.body) {
            if (el.scrollHeight > el.clientHeight + 4) {
              el.scrollBy({ top: delta, behavior: 'smooth' });
              scrolled = true;
              break;
            }
            el = el.parentElement;
          }
          if (!scrolled) window.scrollBy({ top: delta, behavior: 'smooth' });
          break;
        }
        case 'key_text': {
          const text = payload?.text ?? '';
          if (!text) break;
          const active = document.activeElement as HTMLInputElement | HTMLTextAreaElement | null;
          if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
            const proto =
              active.tagName === 'TEXTAREA'
                ? window.HTMLTextAreaElement.prototype
                : window.HTMLInputElement.prototype;
            const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
            const nextVal = `${active.value}${text}`;
            if (setter) setter.call(active, nextVal);
            else active.value = nextVal;
            active.dispatchEvent(new Event('input', { bubbles: true }));
          } else {
            showToast(`نص من الجوال: ${text}`);
          }
          break;
        }
        case 'key_backspace': {
          const active = document.activeElement as HTMLInputElement | HTMLTextAreaElement | null;
          if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
            const proto =
              active.tagName === 'TEXTAREA'
                ? window.HTMLTextAreaElement.prototype
                : window.HTMLInputElement.prototype;
            const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
            const nextVal = active.value.slice(0, -1);
            if (setter) setter.call(active, nextVal);
            else active.value = nextVal;
            active.dispatchEvent(new Event('input', { bubbles: true }));
          }
          break;
        }
        case 'key_enter': {
          const active = document.activeElement as HTMLElement | null;
          if (active && active.tagName === 'INPUT') {
            (active as HTMLInputElement).form?.requestSubmit?.();
          } else if (focusZone === 'top') {
            activateTopControl(topIndex);
          } else {
            activateFocused();
          }
          break;
        }
        case 'up':
          playNavSound('move', settings.remoteSounds);
          setFocusZone('top');
          break;
        case 'down':
          playNavSound('move', settings.remoteSounds);
          setFocusZone('row');
          break;
        case 'left':
          playNavSound('move', settings.remoteSounds);
          if (focusZone === 'top') setTopIndex((prev) => Math.min(5, prev + 1));
          else setFocusedIndex((prev) => Math.min(rowItems.length - 1, prev + 1));
          break;
        case 'right':
          playNavSound('move', settings.remoteSounds);
          if (focusZone === 'top') setTopIndex((prev) => Math.max(0, prev - 1));
          else setFocusedIndex((prev) => Math.max(0, prev - 1));
          break;
        case 'ok':
          if (focusZone === 'top') activateTopControl(topIndex);
          else activateFocused();
          break;
        case 'back':
          playNavSound('back', settings.remoteSounds);
          if (calibrationOpen) setCalibrationOpen(false);
          else if (qrRemoteOpen) setQrRemoteOpen(false);
          else if (fileManagerOpen) setFileManagerOpen(false);
          else if (activeApp) setActiveApp(null);
          else if (settingsOpen) setSettingsOpen(false);
          break;
        case 'home':
          playNavSound('select', settings.remoteSounds);
          setCalibrationOpen(false);
          setQrRemoteOpen(false);
          setFileManagerOpen(false);
          setActiveApp(null);
          setSettingsOpen(false);
          setFocusZone('row');
          break;
        case 'settings':
          setFileManagerOpen(false);
          setQrRemoteOpen(false);
          setActiveApp(null);
          openSystemSettings();
          break;
        case 'files':
          playNavSound('select', settings.remoteSounds);
          setSettingsOpen(false);
          setQrRemoteOpen(false);
          setActiveApp(null);
          setFileManagerOpen(true);
          break;
        case 'vol_up':
          setVolume((v) => {
            const next = Math.min(100, v + 10);
            showToast(`الصوت: ${next}%`);
            return next;
          });
          break;
        case 'vol_down':
          setVolume((v) => {
            const next = Math.max(0, v - 10);
            showToast(`الصوت: ${next}%`);
            return next;
          });
          break;
        case 'brightness':
          setBrightness((b) => {
            const next = b >= 95 ? 70 : b >= 65 ? 45 : 100;
            showToast(`سطوع الشاشة: ${next}%`);
            return next;
          });
          break;
      }
    },
    [
      activateFocused,
      activateTopControl,
      activeApp,
      calibrationOpen,
      fileManagerOpen,
      focusZone,
      openSystemSettings,
      qrRemoteOpen,
      rowItems.length,
      settings.remoteSounds,
      settingsOpen,
      showToast,
      topIndex,
    ],
  );

  // Keep latest remote command handler in a ref so SSE stays connected without re-subscribing
  const remoteCmdRef = useRef(handleRemoteCommand);
  useEffect(() => {
    remoteCmdRef.current = handleRemoteCommand;
  }, [handleRemoteCommand]);

  useEffect(() => {
    if (phoneMode.active || !remoteCode) return;

    const es = new EventSource(`/api/remote/stream?code=${encodeURIComponent(remoteCode)}`);
    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as RemotePayload & {
          type?: string;
          cmd?: RemoteCommand;
          phoneActive?: boolean;
        };
        if (data.type === 'paired' || (data.type === 'status' && data.phoneActive)) {
          setPhoneConnected(true);
          if (data.type === 'paired') showToast('تم اتصال ريموت الجوال');
        } else if (data.type === 'cmd' && data.cmd) {
          remoteCmdRef.current(data.cmd, data);
        }
      } catch {
        // Ignore malformed SSE packets
      }
    };

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(`xatv_remote_${remoteCode}`);
      channel.onmessage = (ev) => {
        const data = ev.data as RemotePayload & { type?: string; cmd?: RemoteCommand };
        if (data?.type === 'paired') {
          setPhoneConnected(true);
          showToast('تم اتصال ريموت الجوال');
        } else if (data?.type === 'cmd' && data.cmd) {
          remoteCmdRef.current(data.cmd, data);
        }
      };
    } catch {
      channel = null;
    }

    return () => {
      es.close();
      channel?.close();
      if (cursorHideRef.current) window.clearTimeout(cursorHideRef.current);
    };
  }, [phoneMode.active, remoteCode, showToast]);

  const anyModalOpen = settingsOpen || fileManagerOpen || calibrationOpen || qrRemoteOpen || Boolean(activeApp);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;

      // Universal hardware volume keys from any smart remote (raise / lower only)
      if (e.key === 'AudioVolumeUp') {
        e.preventDefault();
        setVolume((v) => Math.min(100, v + 5));
        return;
      }
      if (e.key === 'AudioVolumeDown') {
        e.preventDefault();
        setVolume((v) => Math.max(0, v - 5));
        return;
      }

      if (e.key === 'Escape' || e.key === 'Backspace') {
        if (calibrationOpen) {
          e.preventDefault();
          setCalibrationOpen(false);
        } else if (qrRemoteOpen) {
          e.preventDefault();
          setQrRemoteOpen(false);
        } else if (fileManagerOpen) {
          e.preventDefault();
          setFileManagerOpen(false);
        } else if (activeApp) {
          e.preventDefault();
          setActiveApp(null);
        } else if (settingsOpen) {
          e.preventDefault();
          setSettingsOpen(false);
        }
        return;
      }

      if (anyModalOpen) return;

      const isConfirm = e.key === 'Enter' || e.key === ' ' || e.key === 'Select';

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        playNavSound('move', settings.remoteSounds);
        setFocusZone('top');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        playNavSound('move', settings.remoteSounds);
        setFocusZone('row');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        playNavSound('move', settings.remoteSounds);
        if (focusZone === 'top') setTopIndex((prev) => Math.min(5, prev + 1));
        else setFocusedIndex((prev) => Math.min(rowItems.length - 1, prev + 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        playNavSound('move', settings.remoteSounds);
        if (focusZone === 'top') setTopIndex((prev) => Math.max(0, prev - 1));
        else setFocusedIndex((prev) => Math.max(0, prev - 1));
      } else if (isConfirm) {
        e.preventDefault();
        if (focusZone === 'top') activateTopControl(topIndex);
        else activateFocused();
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    activateFocused,
    activateTopControl,
    activeApp,
    anyModalOpen,
    calibrationOpen,
    fileManagerOpen,
    focusZone,
    qrRemoteOpen,
    rowItems.length,
    settings.remoteSounds,
    settingsOpen,
    topIndex,
  ]);

  // If opened on a smartphone (/remote, /r/CODE, or ?remote=1&code=CODE), render the Phone Remote UI
  if (phoneMode.active) {
    return <PhoneRemoteView initialCode={phoneMode.code} />;
  }

  const timeFormatted = now.toLocaleTimeString('ar-AE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: !settings.clock24h,
  });

  return (
    <div
      dir="rtl"
      className="h-screen w-full bg-[#0a0e1a] text-white flex flex-col relative overflow-hidden"
    >
      {/* Live animated mountains & nature wallpaper */}
      <AnimatedNatureBackground />

      {/* Software screen brightness dimmer linked to top control bar */}
      {brightness < 100 && (
        <div
          className="fixed inset-0 z-[5] bg-black pointer-events-none transition-opacity duration-200"
          style={{ opacity: ((100 - brightness) / 100) * 0.62 }}
          aria-hidden="true"
        />
      )}

      {/* Top phone/Smart-TV style quick status & control bar */}
      <header className="relative z-10 flex items-center justify-between gap-4 w-full max-w-[1920px] mx-auto px-6 sm:px-10 lg:px-14 pt-6 sm:pt-8 shrink-0">
        <span
          dir="ltr"
          className="text-xl sm:text-3xl font-extrabold tracking-[0.06em] text-white select-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] whitespace-nowrap shrink-0"
        >
          XA TV
        </span>

        {/* Compact quick control strip: Wi-Fi, Bluetooth, Brightness, Volume (- / % / +) */}
        <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 rounded-2xl bg-[#0e1528]/82 border border-white/[0.14] overflow-x-auto no-scrollbar shrink-0">
          {(
            [
              {
                label: settings.wifiEnabled ? 'متصل' : 'مقطوع',
                icon: settings.wifiEnabled ? (
                  <Wifi className="w-4 h-4 text-[#ffb02e]" aria-hidden="true" />
                ) : (
                  <WifiOff className="w-4 h-4 text-white/60" aria-hidden="true" />
                ),
                aria: 'شبكة الواي فاي',
              },
              {
                label: '',
                icon: (
                  <Bluetooth
                    className={`w-4 h-4 ${settings.bluetoothEnabled ? 'text-[#7cb6ff]' : 'text-white/50'}`}
                    aria-hidden="true"
                  />
                ),
                aria: 'البلوتوث',
              },
              {
                label: `${brightness}%`,
                icon: <Sun className="w-4 h-4 text-[#ffb02e]" aria-hidden="true" />,
                aria: 'سطوع الشاشة',
              },
            ] as const
          ).map((ctrl, idx) => {
            const topFocused = !anyModalOpen && focusZone === 'top' && topIndex === idx;
            return (
              <button
                key={idx}
                type="button"
                onMouseEnter={() => {
                  setFocusZone('top');
                  setTopIndex(idx);
                }}
                onClick={() => activateTopControl(idx)}
                aria-label={ctrl.aria}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer outline-none transition-colors border ${
                  topFocused
                    ? 'bg-white/25 border-white text-white'
                    : 'bg-white/[0.06] border-transparent text-white/90 hover:bg-white/[0.14]'
                }`}
              >
                {ctrl.icon}
                {ctrl.label && <span className="tabular-nums hidden sm:inline">{ctrl.label}</span>}
              </button>
            );
          })}

          {/* Volume raise / lower only (no mute toggle) */}
          <div className="inline-flex items-center gap-1 px-1 py-0.5 rounded-xl bg-white/[0.06] shrink-0">
            <button
              type="button"
              onMouseEnter={() => {
                setFocusZone('top');
                setTopIndex(3);
              }}
              onClick={() => activateTopControl(3)}
              aria-label="خفض الصوت"
              className={`inline-flex items-center justify-center w-7 h-7 rounded-lg cursor-pointer outline-none transition-colors border ${
                !anyModalOpen && focusZone === 'top' && topIndex === 3
                  ? 'bg-white/25 border-white text-white'
                  : 'bg-transparent border-transparent text-white/90 hover:bg-white/[0.14]'
              }`}
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
            </button>

            <span className="inline-flex items-center gap-1 px-1.5 text-xs font-bold text-white whitespace-nowrap select-none">
              <Volume2 className="w-4 h-4 text-white/90" aria-hidden="true" />
              <span className="tabular-nums">{volume}%</span>
            </span>

            <button
              type="button"
              onMouseEnter={() => {
                setFocusZone('top');
                setTopIndex(4);
              }}
              onClick={() => activateTopControl(4)}
              aria-label="رفع الصوت"
              className={`inline-flex items-center justify-center w-7 h-7 rounded-lg cursor-pointer outline-none transition-colors border ${
                !anyModalOpen && focusZone === 'top' && topIndex === 4
                  ? 'bg-white/25 border-white text-white'
                  : 'bg-transparent border-transparent text-white/90 hover:bg-white/[0.14]'
              }`}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* QR Phone Remote quick launch button */}
          <button
            type="button"
            onMouseEnter={() => {
              setFocusZone('top');
              setTopIndex(5);
            }}
            onClick={() => activateTopControl(5)}
            aria-label="ريموت الجوال عبر QR"
            title="ريموت الجوال عبر QR"
            className={`relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer outline-none transition-colors border ${
              !anyModalOpen && focusZone === 'top' && topIndex === 5
                ? 'bg-white/25 border-white text-white'
                : 'bg-white/[0.06] border-transparent text-[#ffb02e] hover:bg-white/[0.14]'
            }`}
          >
            <QrCode className="w-4 h-4" aria-hidden="true" />
            <span className="hidden md:inline text-white">ريموت الجوال</span>
            {phoneConnected && (
              <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
            )}
          </button>
        </div>

        <time className="text-xl sm:text-3xl font-bold tabular-nums text-white select-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] whitespace-nowrap shrink-0">
          {timeFormatted}
        </time>
      </header>

      {/* Single horizontal Samsung-style row centered vertically (LazyRow equivalent) */}
      <main className="relative z-10 w-full flex-1 flex items-center shrink-0">
        <div
          ref={viewportRef}
          className="relative w-full max-w-[1920px] mx-auto overflow-hidden"
        >
          {/* Single shared sliding crystal-glass focus square (outside scroll container so RTL positioning never drifts!) */}
          {!anyModalOpen && focusZone === 'row' && gliderRect.ready && (
            <div
              aria-hidden="true"
              className="xatv-glass-glider absolute left-0 top-0 rounded-[24px] pointer-events-none z-10"
              style={{
                width: `${gliderRect.width}px`,
                height: `${gliderRect.height}px`,
                transform: `translate3d(${gliderRect.left}px, ${gliderRect.top}px, 0) scale(${
                  launchingIndex === focusedIndex
                    ? 1.18
                    : isGliderMoving
                      ? '1.12, 1.04'
                      : 1.09
                })`,
                opacity: launchingIndex === focusedIndex ? 0.95 : 1,
              }}
            />
          )}

          <div
            ref={rowContainerRef}
            role="list"
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.currentTarget.scrollLeft -= e.deltaY;
              }
            }}
            className="relative z-20 flex flex-nowrap items-start gap-5 sm:gap-6 overflow-x-auto no-scrollbar px-8 sm:px-12 lg:px-14 py-10 w-full"
          >
            {rowItems.map((item, idx) => {
              const focused = !anyModalOpen && focusZone === 'row' && focusedIndex === idx;
              const key = item.kind === 'app' ? item.app.id : item.id;
              const label = item.kind === 'app' ? item.app.label.ar : item.label;

              return (
                <div
                  key={key}
                  role="listitem"
                  data-row-idx={idx}
                  className="relative flex flex-col items-center shrink-0 w-[132px] sm:w-[148px]"
                >
                  <button
                    type="button"
                    onMouseEnter={() => {
                      setFocusZone('row');
                      setFocusedIndex(idx);
                    }}
                    onFocus={() => {
                      setFocusZone('row');
                      setFocusedIndex(idx);
                    }}
                    onClick={() => triggerTileLaunch(idx)}
                    className={`xatv-focusable relative overflow-hidden w-[132px] h-[132px] sm:w-[148px] sm:h-[148px] rounded-[22px] flex items-center justify-center cursor-pointer outline-none border ${
                      launchingIndex === idx
                        ? 'xatv-tile-launching bg-transparent border-transparent'
                        : focused
                          ? 'scale-[1.09] bg-transparent border-transparent z-30'
                          : 'bg-[#0e1528]/88 border-white/[0.1]'
                    }`}
                    aria-label={label}
                  >
                    {launchingIndex === idx && (
                      <span
                        className="absolute inset-0 bg-white/28 animate-xatv-launch-flash pointer-events-none"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`relative z-10 transition-transform duration-150 ${
                        focused ? 'scale-105' : ''
                      }`}
                    >
                      {item.kind === 'settings' ? (
                        <Settings className="w-12 h-12 sm:w-14 sm:h-14 text-white" aria-hidden="true" />
                      ) : item.kind === 'files' ? (
                        <Folder className="w-12 h-12 sm:w-14 sm:h-14 text-[#ffb02e]" aria-hidden="true" />
                      ) : (
                        renderAppIcon(item.app)
                      )}
                    </span>
                  </button>

                  <span
                    className={`mt-4 h-6 text-sm sm:text-base font-bold text-white truncate max-w-full text-center transition-all duration-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] ${
                      focused ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-1 pointer-events-none'
                    }`}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {settingsOpen && (
        <AndroidSettings
          settings={settings}
          installedApps={installedApps}
          isNativeHost={isNativeHost}
          deviceModel={nativeDevice?.model ?? 'XA TV'}
          androidVersion={nativeDevice?.androidVersion ?? '14.0'}
          initialCategory="network"
          detectedResolution={`${window.innerWidth} × ${window.innerHeight}`}
          effectiveScale={1}
          onOpenCalibration={() => {
            setSettingsOpen(false);
            setCalibrationOpen(true);
          }}
          onOpenQrRemote={() => {
            setSettingsOpen(false);
            setQrRemoteOpen(true);
          }}
          onOpenNativeSystemSettings={(action) => openNativeSettings(action)}
          onUninstallApp={uninstallApp}
          onClearAllApps={clearAllApps}
          onRestoreApps={restoreApps}
          onRefreshNativeApps={refreshNativeApps}
          onUpdate={updateSettings}
          onReset={resetSettings}
          onClose={() => setSettingsOpen(false)}
          onNotify={showToast}
        />
      )}

      {calibrationOpen && (
        <ScreenCalibrationOverlay
          lang="ar"
          settings={settings}
          viewport={{
            width: window.innerWidth,
            height: window.innerHeight,
            dpr: Number((window.devicePixelRatio || 1).toFixed(1)),
            ratioLabel: '16:9',
            autoScale: 1,
          }}
          onUpdate={updateSettings}
          onClose={() => {
            setCalibrationOpen(false);
            showToast('تم حفظ مقاس الشاشة بنجاح');
          }}
        />
      )}

      {fileManagerOpen && (
        <FileManagerOverlay
          onClose={() => setFileManagerOpen(false)}
          onNotify={showToast}
        />
      )}

      {qrRemoteOpen && (
        <QrRemoteOverlay
          code={remoteCode}
          phoneConnected={phoneConnected}
          onSetCustomCode={applyCustomRemoteCode}
          onRegenerate={regenerateRemoteCode}
          onLocalCommand={handleRemoteCommand}
          onNotify={showToast}
          onClose={() => setQrRemoteOpen(false)}
        />
      )}

      {activeApp && (
        <AppLaunchScreen
          lang="ar"
          app={activeApp}
          isPinned={settings.pinnedAppIds.includes(activeApp.id)}
          onTogglePin={togglePin}
          onClose={() => setActiveApp(null)}
        />
      )}

      {launchFlashColor && (
        <div
          className="fixed inset-0 z-40 pointer-events-none animate-xatv-launch-flash"
          style={{
            background: `radial-gradient(circle at center, ${launchFlashColor} 0%, transparent 65%)`,
          }}
          aria-hidden="true"
        />
      )}

      {remoteCursor.visible && (
        <div
          aria-hidden="true"
          className="fixed left-0 top-0 z-[100] pointer-events-none transition-transform duration-75 ease-out"
          style={{
            transform: `translate3d(${remoteCursor.x}px, ${remoteCursor.y}px, 0)`,
          }}
        >
          <span
            className={`block -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_16px_rgba(255,176,46,0.9)] transition-all duration-100 ${
              remoteCursor.clicking
                ? 'w-7 h-7 bg-[#ffb02e]/60 scale-90'
                : 'w-5 h-5 bg-[#ffb02e]/90 scale-100'
            }`}
          />
        </div>
      )}

      {toast && (
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] px-5 py-2.5 rounded-full bg-[#131a2e] border border-white/20 text-sm font-semibold text-white shadow-2xl animate-tvxa-fade"
          role="status"
          aria-live="polite"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
