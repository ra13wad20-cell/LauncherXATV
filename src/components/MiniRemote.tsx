import { useState, type FC } from 'react';
import {
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Home,
  Undo2,
  Gamepad2,
  X,
  Settings,
} from 'lucide-react';
import type { Lang } from '../data/catalog';

interface MiniRemoteProps {
  lang: Lang;
  onDirection: (dir: 'up' | 'down' | 'left' | 'right') => void;
  onConfirm: () => void;
  onBack: () => void;
  onHome: () => void;
  onSettings: () => void;
}

export const MiniRemote: FC<MiniRemoteProps> = ({
  lang,
  onDirection,
  onConfirm,
  onBack,
  onHome,
  onSettings,
}) => {
  const [open, setOpen] = useState(false);
  const isRtl = lang === 'ar';

  return (
    <div className={`fixed bottom-6 ${isRtl ? 'left-6' : 'right-6'} z-40`}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#13161E]/95 border border-white/[0.12] hover:border-[var(--tvxa-accent)] text-xs font-medium text-[#F4F1EB] shadow-2xl transition-colors tv-focus-ring"
        >
          <Gamepad2 className="w-4 h-4 text-[var(--tvxa-accent)]" aria-hidden="true" />
          <span>{lang === 'ar' ? 'الريموت' : 'Remote'}</span>
        </button>
      ) : (
        <div className="w-[184px] rounded-3xl bg-[#11131A]/95 border border-white/[0.12] p-4 shadow-2xl animate-tvxa-fade">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-[11px] font-medium text-[#A8ABB2]">
              {lang === 'ar' ? 'ريموت TVXA' : 'TVXA Remote'}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-6 h-6 rounded-full hover:bg-white/10 flex items-center justify-center text-[#A8ABB2] hover:text-[#F4F1EB]"
              aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative w-32 h-32 mx-auto rounded-full bg-[#191C26] border border-white/[0.08] flex items-center justify-center mb-4">
            <button
              type="button"
              onClick={() => onDirection('up')}
              className="absolute top-1.5 inset-x-0 mx-auto w-9 h-8 flex items-center justify-center text-[#C8C6C0] hover:text-[var(--tvxa-accent)]"
              aria-label="Up"
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onDirection('down')}
              className="absolute bottom-1.5 inset-x-0 mx-auto w-9 h-8 flex items-center justify-center text-[#C8C6C0] hover:text-[var(--tvxa-accent)]"
              aria-label="Down"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onDirection('left')}
              className="absolute left-1.5 inset-y-0 my-auto w-8 h-9 flex items-center justify-center text-[#C8C6C0] hover:text-[var(--tvxa-accent)]"
              aria-label="Left"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onDirection('right')}
              className="absolute right-1.5 inset-y-0 my-auto w-8 h-9 flex items-center justify-center text-[#C8C6C0] hover:text-[var(--tvxa-accent)]"
              aria-label="Right"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="w-12 h-12 rounded-full bg-[var(--tvxa-accent)] text-[var(--tvxa-accent-ink)] text-xs font-semibold hover:scale-105 active:scale-95 transition-transform"
              aria-label="OK"
            >
              OK
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onBack}
              className="h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-[#D8D5CF] flex items-center justify-center"
              title={lang === 'ar' ? 'رجوع' : 'Back'}
              aria-label={lang === 'ar' ? 'رجوع' : 'Back'}
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onHome}
              className="h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-[#D8D5CF] flex items-center justify-center"
              title={lang === 'ar' ? 'الرئيسية' : 'Home'}
              aria-label={lang === 'ar' ? 'الرئيسية' : 'Home'}
            >
              <Home className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onSettings}
              className="h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-[#D8D5CF] flex items-center justify-center"
              title={lang === 'ar' ? 'الإعدادات' : 'Settings'}
              aria-label={lang === 'ar' ? 'الإعدادات' : 'Settings'}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
