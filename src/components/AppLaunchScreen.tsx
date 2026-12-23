import { useEffect, type FC } from 'react';
import { ArrowRight, ArrowLeft, Pin, Monitor } from 'lucide-react';
import type { Lang, TVApp, TVInput } from '../data/catalog';
import { AppBrandMark } from './AppIcons';

interface AppLaunchScreenProps {
  lang: Lang;
  app?: TVApp;
  input?: TVInput;
  isPinned?: boolean;
  onTogglePin?: (id: string) => void;
  onClose: () => void;
}

export const AppLaunchScreen: FC<AppLaunchScreenProps> = ({
  lang,
  app,
  input,
  isPinned,
  onTogglePin,
  onClose,
}) => {
  const isRtl = lang === 'ar';
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#07080B] flex flex-col items-center justify-center p-8 animate-tvxa-fade"
      role="dialog"
      aria-modal="true"
    >
      {/* Soft non-photo brand ambient glow */}
      {app && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(45% 45% at 50% 50%, ${app.accentGlow} 0%, transparent 72%)`,
          }}
        />
      )}

      <div className="relative z-10 flex flex-col items-center text-center max-w-md">
        <div className="w-28 h-28 rounded-3xl bg-[#12192b] border border-white/[0.12] flex items-center justify-center mb-7 shadow-2xl">
          {app ? (
            <AppBrandMark id={app.id} color={app.brandColor} className="w-14 h-14" />
          ) : (
            <Monitor className="w-12 h-12 text-[var(--tvxa-accent)]" aria-hidden="true" />
          )}
        </div>

        <h2 className="font-display text-3xl font-semibold text-[#F4F1EB] mb-2">
          {app ? app.label[lang] : input?.label[lang]}
        </h2>

        <p className="text-sm text-[#9DA3AE] mb-8 tabular-nums">
          {app
            ? `${app.packageName} · v${app.version}`
            : input
              ? `${input.device[lang]} · ${input.connected ? (lang === 'ar' ? 'متصل' : 'Connected') : lang === 'ar' ? 'لا توجد إشارة' : 'No signal'}`
              : ''}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {app && onTogglePin && (
            <button
              type="button"
              onClick={() => onTogglePin(app.id)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-colors tv-focus-ring ${
                isPinned
                  ? 'bg-[var(--tvxa-accent-soft)] text-[var(--tvxa-accent)] border border-[var(--tvxa-accent)]/35'
                  : 'bg-white/[0.06] hover:bg-white/[0.12] text-[#F4F1EB] border border-white/[0.1]'
              }`}
            >
              <Pin className="w-4 h-4" aria-hidden="true" />
              <span>
                {isPinned
                  ? lang === 'ar'
                    ? 'إزالة من المفضلة'
                    : 'Unpin from Home'
                  : lang === 'ar'
                    ? 'تثبيت بالمفضلة'
                    : 'Pin to Home'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--tvxa-accent)] text-[var(--tvxa-accent-ink)] text-sm font-semibold hover:opacity-95 transition-opacity tv-focus-ring"
          >
            <BackIcon className="w-4 h-4" aria-hidden="true" />
            <span>{lang === 'ar' ? 'العودة للواجهة' : 'Back to Home'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
