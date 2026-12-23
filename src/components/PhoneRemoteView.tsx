import { useCallback, useEffect, useRef, useState, type FC, type FormEvent } from 'react';
import {
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Home,
  Settings,
  Folder,
  Sun,
  Volume2,
  Minus,
  Plus,
  Smartphone,
  Link2,
  MousePointer2,
  Keyboard,
  Gamepad2,
  Delete,
  CornerDownLeft,
  Send,
} from 'lucide-react';

export type RemoteCommand =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'ok'
  | 'back'
  | 'home'
  | 'settings'
  | 'files'
  | 'vol_up'
  | 'vol_down'
  | 'brightness'
  | 'mouse_move'
  | 'mouse_click'
  | 'mouse_scroll'
  | 'key_text'
  | 'key_backspace'
  | 'key_enter';

export interface RemotePayload {
  dx?: number;
  dy?: number;
  delta?: number;
  text?: string;
}

const LAST_CODE_KEY = 'xatv_phone_last_code_v1';
const CODE_RE = /^[A-Z0-9_-]{3,16}$/;

function normalizeCode(raw: string): string {
  return raw.toUpperCase().trim().replace(/\s+/g, '');
}

interface PhoneRemoteViewProps {
  initialCode?: string;
  onLocalCommand?: (cmd: RemoteCommand, payload?: RemotePayload) => void;
  embedded?: boolean;
}

export const PhoneRemoteView: FC<PhoneRemoteViewProps> = ({
  initialCode = '',
  onLocalCommand,
  embedded = false,
}) => {
  const [activeCode, setActiveCode] = useState<string>(() => {
    const cleanInitial = normalizeCode(initialCode);
    if (cleanInitial && CODE_RE.test(cleanInitial)) return cleanInitial;
    try {
      const saved = normalizeCode(localStorage.getItem(LAST_CODE_KEY) || '');
      if (CODE_RE.test(saved)) return saved;
    } catch {
      // Ignore storage failures
    }
    return '';
  });
  const [inputCode, setInputCode] = useState(activeCode);
  const [inputError, setInputError] = useState('');
  const [editingCode, setEditingCode] = useState<boolean>(!activeCode);
  const [status, setStatus] = useState<'connecting' | 'connected' | 'offline'>('connecting');
  const [mode, setMode] = useState<'dpad' | 'mouse' | 'keyboard'>('dpad');
  const [lastLabel, setLastLabel] = useState<string>('');
  const [typedText, setTypedText] = useState<string>('');

  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const movedRef = useRef(false);
  const pendingMoveRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const moveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const clean = normalizeCode(initialCode);
    if (clean && CODE_RE.test(clean)) {
      setActiveCode(clean);
      setInputCode(clean);
      setEditingCode(false);
    }
  }, [initialCode]);

  useEffect(() => {
    return () => {
      if (moveTimerRef.current) window.clearTimeout(moveTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!activeCode || editingCode) return;

    if (onLocalCommand) {
      setStatus('connected');
      return;
    }

    let cancelled = false;
    setStatus('connecting');
    try {
      localStorage.setItem(LAST_CODE_KEY, activeCode);
    } catch {
      // Ignore storage failures
    }

    try {
      const ch = new BroadcastChannel(`xatv_remote_${activeCode}`);
      ch.postMessage({ type: 'paired', code: activeCode });
      ch.close();
    } catch {
      // BroadcastChannel unavailable
    }

    fetch('/api/remote/pair', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: activeCode }),
    })
      .then((r) => {
        if (!cancelled) setStatus(r.ok ? 'connected' : 'offline');
      })
      .catch(() => {
        if (!cancelled) setStatus('offline');
      });

    return () => {
      cancelled = true;
    };
  }, [activeCode, editingCode, onLocalCommand]);

  const send = useCallback(
    (cmd: RemoteCommand, label?: string, payload?: RemotePayload) => {
      if (!activeCode) return;
      if (label) setLastLabel(label);
      if (cmd !== 'mouse_move') {
        try {
          navigator.vibrate?.(14);
        } catch {
          // Ignore unsupported vibration
        }
      }

      if (onLocalCommand) {
        onLocalCommand(cmd, payload);
        return;
      }

      const message = { type: 'cmd', cmd, code: activeCode, ...(payload || {}) };
      try {
        const ch = new BroadcastChannel(`xatv_remote_${activeCode}`);
        ch.postMessage(message);
        ch.close();
      } catch {
        // Fallback to HTTP relay
      }

      fetch('/api/remote/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: activeCode, cmd, ...(payload || {}) }),
      })
        .then((r) => {
          setStatus(r.ok ? 'connected' : 'offline');
        })
        .catch(() => setStatus('offline'));
    },
    [activeCode, onLocalCommand],
  );

  // Batch rapid touchpad moves for silky-smooth cursor motion
  const flushMove = useCallback(() => {
    const { dx, dy } = pendingMoveRef.current;
    pendingMoveRef.current = { dx: 0, dy: 0 };
    moveTimerRef.current = null;
    if (dx !== 0 || dy !== 0) {
      send('mouse_move', undefined, { dx: Math.round(dx * 1.65), dy: Math.round(dy * 1.65) });
    }
  }, [send]);

  const handleTouchStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    movedRef.current = false;
  };

  const handleTouchMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!lastPointerRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) movedRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    pendingMoveRef.current.dx += dx;
    pendingMoveRef.current.dy += dy;
    if (!moveTimerRef.current) {
      moveTimerRef.current = window.setTimeout(flushMove, 28);
    }
  };

  const handleTouchEnd = () => {
    if (moveTimerRef.current) {
      window.clearTimeout(moveTimerRef.current);
      flushMove();
    }
    if (lastPointerRef.current && !movedRef.current) {
      send('mouse_click', 'نقر بالماوس');
    }
    lastPointerRef.current = null;
  };

  const handleConnect = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeCode(inputCode);
    if (!CODE_RE.test(cleaned)) {
      setInputError('اكتب الكود بالإنجليزية (3 إلى 16 حرفاً أو رقماً مثل ry666)');
      return;
    }
    setInputError('');
    setActiveCode(cleaned);
    setEditingCode(false);
  };

  const handleSendText = (e?: FormEvent) => {
    e?.preventDefault();
    if (!typedText.trim()) return;
    send('key_text', 'إرسال نص', { text: typedText });
    setTypedText('');
  };

  if (editingCode || !activeCode) {
    return (
      <div
        dir="rtl"
        className={`${
          embedded
            ? 'w-full rounded-3xl p-5 bg-[#0a0e1a] border border-white/[0.14]'
            : 'min-h-screen w-full bg-[#0a0e1a] px-6 py-10 flex items-center justify-center'
        } text-white`}
      >
        <form
          onSubmit={handleConnect}
          className="w-full max-w-sm rounded-3xl bg-[#12192b] border border-white/[0.12] p-6 space-y-5 shadow-2xl"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#ffb02e]/15 text-[#ffb02e] flex items-center justify-center shrink-0">
              <Smartphone className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-white">ريموت XA TV</h1>
              <p className="text-xs text-[#9eb0cf]">أزرار · ماوس · كيبورد مباشرة من المتصفح</p>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="phone-pair-code" className="block text-xs font-bold text-[#cbd5e1]">
              رمز التلفاز (مثل: <span dir="ltr" className="text-[#ffb02e]">ry666</span>)
            </label>
            <input
              id="phone-pair-code"
              dir="ltr"
              type="text"
              value={inputCode}
              onChange={(e) => {
                setInputCode(e.target.value);
                if (inputError) setInputError('');
              }}
              placeholder="ry666"
              maxLength={16}
              autoFocus
              autoComplete="off"
              className="w-full px-4 py-3.5 rounded-2xl bg-black/40 border border-white/[0.16] text-white text-center text-xl font-extrabold tracking-widest uppercase outline-none focus:border-[#ffb02e]"
            />
            {inputError && (
              <p className="text-xs font-bold text-red-300 text-center">{inputError}</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl bg-[#ffb02e] text-[#0a0e1a] text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Link2 className="w-4 h-4" aria-hidden="true" />
            <span>اتصال بالتلفاز</span>
          </button>
        </form>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className={`${
        embedded
          ? 'w-full rounded-3xl p-4 bg-[#0a0e1a] border border-white/[0.14]'
          : 'min-h-screen w-full bg-[#0a0e1a] px-4 py-5 flex flex-col justify-between'
      } text-white select-none`}
    >
      {/* Header */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#ffb02e]/15 text-[#ffb02e] flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-extrabold leading-tight">ريموت XA TV</p>
              <button
                type="button"
                onClick={() => {
                  setInputCode(activeCode);
                  setEditingCode(true);
                }}
                className="text-[10px] text-[#9eb0cf] hover:text-white leading-tight cursor-pointer"
              >
                <span dir="ltr" className="text-[#ffb02e] font-bold">{activeCode}</span> · تغيير
              </button>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
              status === 'connected'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                : status === 'connecting'
                  ? 'bg-amber-500/15 text-[#ffb02e] border border-amber-400/25'
                  : 'bg-red-500/15 text-red-300 border border-red-400/25'
            }`}
          >
            {status === 'connected' ? 'متصل' : status === 'connecting' ? 'جاري الربط' : 'غير متصل'}
          </span>
        </div>

        {/* Mode Switcher: D-Pad / Mouse / Keyboard */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#12192b] border border-white/[0.1] mb-4">
          {(
            [
              { id: 'dpad', label: 'أزرار', icon: Gamepad2 },
              { id: 'mouse', label: 'ماوس', icon: MousePointer2 },
              { id: 'keyboard', label: 'كيبورد', icon: Keyboard },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  active ? 'bg-[#ffb02e] text-[#0a0e1a]' : 'text-[#9eb0cf] hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Center Control Area */}
      <div className="flex-1 flex flex-col justify-center">
        {mode === 'dpad' && (
          <div className="flex items-center justify-center my-2">
            <div className="relative w-56 h-56 rounded-full bg-[#12192b] border border-white/[0.12] shadow-2xl flex items-center justify-center">
              <button
                type="button"
                onClick={() => send('up', 'أعلى')}
                aria-label="أعلى"
                className="absolute top-2 left-1/2 -translate-x-1/2 w-16 h-12 rounded-2xl flex items-center justify-center text-white/90 active:scale-90 active:bg-white/20 transition cursor-pointer"
              >
                <ChevronUp className="w-8 h-8" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => send('down', 'أسفل')}
                aria-label="أسفل"
                className="absolute bottom-2 left-1/2 -translate-x-1/2 w-16 h-12 rounded-2xl flex items-center justify-center text-white/90 active:scale-90 active:bg-white/20 transition cursor-pointer"
              >
                <ChevronDown className="w-8 h-8" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => send('right', 'يمين')}
                aria-label="يمين"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-12 h-16 rounded-2xl flex items-center justify-center text-white/90 active:scale-90 active:bg-white/20 transition cursor-pointer"
              >
                <ChevronRight className="w-8 h-8" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => send('left', 'يسار')}
                aria-label="يسار"
                className="absolute left-2 top-1/2 -translate-y-1/2 w-12 h-16 rounded-2xl flex items-center justify-center text-white/90 active:scale-90 active:bg-white/20 transition cursor-pointer"
              >
                <ChevronLeft className="w-8 h-8" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => send('ok', 'موافق')}
                className="w-24 h-24 rounded-full bg-white text-[#0a0e1a] font-extrabold text-lg shadow-xl active:scale-90 transition cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        )}

        {mode === 'mouse' && (
          <div className="space-y-2.5 my-1">
            {/* Full touchpad surface */}
            <div
              onPointerDown={handleTouchStart}
              onPointerMove={handleTouchMove}
              onPointerUp={handleTouchEnd}
              onPointerCancel={handleTouchEnd}
              style={{ touchAction: 'none' }}
              className="w-full h-52 rounded-3xl bg-[#12192b] border border-white/[0.15] flex flex-col items-center justify-center gap-2 text-[#9eb0cf] cursor-crosshair active:border-[#ffb02e]"
            >
              <MousePointer2 className="w-8 h-8 text-[#ffb02e]/85" aria-hidden="true" />
              <p className="text-xs font-bold text-white/90">حرّك إصبعك هنا لتحريك الماوس</p>
              <p className="text-[11px] text-[#9eb0cf]">المس مرة واحدة للنقر على الشاشة</p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => send('mouse_click', 'نقر')}
                className="h-11 rounded-xl bg-white text-[#0a0e1a] text-xs font-extrabold active:scale-95 transition cursor-pointer"
              >
                نقر (Click)
              </button>
              <button
                type="button"
                onClick={() => send('mouse_scroll', 'تمرير لأعلى', { delta: -220 })}
                className="h-11 rounded-xl bg-[#12192b] border border-white/[0.1] text-xs font-bold flex items-center justify-center gap-1 active:scale-95 cursor-pointer"
              >
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
                <span>أعلى</span>
              </button>
              <button
                type="button"
                onClick={() => send('mouse_scroll', 'تمرير لأسفل', { delta: 220 })}
                className="h-11 rounded-xl bg-[#12192b] border border-white/[0.1] text-xs font-bold flex items-center justify-center gap-1 active:scale-95 cursor-pointer"
              >
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
                <span>أسفل</span>
              </button>
            </div>
          </div>
        )}

        {mode === 'keyboard' && (
          <form onSubmit={handleSendText} className="space-y-3 my-2">
            <div className="rounded-2xl bg-[#12192b] border border-white/[0.12] p-3.5 space-y-2.5">
              <label htmlFor="remote-kb-input" className="block text-xs font-bold text-[#cbd5e1]">
                اكتب النص هنا وسيظهر مباشرة على التلفاز:
              </label>
              <input
                id="remote-kb-input"
                type="text"
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder="مثال: يوتيوب، فيلم، ry666..."
                autoFocus
                className="w-full px-3.5 py-3 rounded-xl bg-black/45 border border-white/[0.16] text-white text-sm outline-none focus:border-[#ffb02e] select-text"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#ffb02e] text-[#0a0e1a] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>إرسال النص للتلفاز</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => send('key_backspace', 'مسح حرف')}
                className="h-12 rounded-xl bg-[#12192b] border border-white/[0.1] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
              >
                <Delete className="w-4 h-4 text-red-300" aria-hidden="true" />
                <span>مسح</span>
              </button>
              <button
                type="button"
                onClick={() => send('key_text', 'مسافة', { text: ' ' })}
                className="h-12 rounded-xl bg-[#12192b] border border-white/[0.1] text-xs font-bold active:scale-95 cursor-pointer"
              >
                مسافة
              </button>
              <button
                type="button"
                onClick={() => send('key_enter', 'إدخال (Enter)')}
                className="h-12 rounded-xl bg-white text-[#0a0e1a] text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
              >
                <CornerDownLeft className="w-4 h-4" aria-hidden="true" />
                <span>إدخال</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Bottom quick bar (always visible across all 3 modes) */}
      <div className="mt-4">
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => send('back', 'رجوع')}
            className="h-12 rounded-xl bg-[#12192b] border border-white/[0.1] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold active:scale-95 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>رجوع</span>
          </button>
          <button
            type="button"
            onClick={() => send('home', 'الرئيسية')}
            className="h-12 rounded-xl bg-[#12192b] border border-white/[0.1] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold active:scale-95 cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#ffb02e]" aria-hidden="true" />
            <span>الرئيسية</span>
          </button>
          <button
            type="button"
            onClick={() => send('settings', 'الإعدادات')}
            className="h-12 rounded-xl bg-[#12192b] border border-white/[0.1] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold active:scale-95 cursor-pointer"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            <span>الإعدادات</span>
          </button>
          <button
            type="button"
            onClick={() => send('files', 'الملفات')}
            className="h-12 rounded-xl bg-[#12192b] border border-white/[0.1] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold active:scale-95 cursor-pointer"
          >
            <Folder className="w-4 h-4 text-[#ffb02e]" aria-hidden="true" />
            <span>الملفات</span>
          </button>
        </div>

        {/* Volume raise/lower ONLY (no mute) + Brightness */}
        <div className="grid grid-cols-[1fr_auto] gap-2 mt-2">
          <div className="flex items-center justify-between gap-2 px-2 h-12 rounded-xl bg-[#12192b] border border-white/[0.1]">
            <button
              type="button"
              onClick={() => send('vol_down', 'خفض الصوت')}
              aria-label="خفض الصوت"
              className="w-11 h-9 rounded-lg bg-white/[0.08] flex items-center justify-center active:scale-90 cursor-pointer"
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white/90">
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              <span>الصوت</span>
            </span>
            <button
              type="button"
              onClick={() => send('vol_up', 'رفع الصوت')}
              aria-label="رفع الصوت"
              className="w-11 h-9 rounded-lg bg-white/[0.08] flex items-center justify-center active:scale-90 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => send('brightness', 'تغيير السطوع')}
            aria-label="تغيير سطوع الشاشة"
            className="px-3.5 h-12 rounded-xl bg-[#12192b] border border-white/[0.1] flex items-center justify-center gap-1 text-xs font-bold text-[#ffb02e] active:scale-95 cursor-pointer"
          >
            <Sun className="w-4 h-4" aria-hidden="true" />
            <span>السطوع</span>
          </button>
        </div>

        <p className="text-center text-[10px] text-[#9eb0cf] mt-2.5 h-4">
          {lastLabel ? `تم الإرسال: ${lastLabel}` : 'اختر: أزرار، ماوس، أو كيبورد'}
        </p>
      </div>
    </div>
  );
};
