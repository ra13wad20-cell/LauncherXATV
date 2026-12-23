import { useEffect, type FC } from 'react';
import { RotateCcw, Check, Maximize2 } from 'lucide-react';
import type { Lang, LauncherSettings, TVSizePreset } from '../data/catalog';

interface ScreenCalibrationOverlayProps {
  lang: Lang;
  settings: LauncherSettings;
  viewport: { width: number; height: number; dpr: number; ratioLabel: string; autoScale: number };
  onUpdate: (patch: Partial<LauncherSettings>) => void;
  onClose: () => void;
}

const SIZE_PRESETS: { id: TVSizePreset; label: string; recommendedScale: number }[] = [
  { id: 'auto', label: 'تلقائي / Auto', recommendedScale: 1 },
  { id: '32', label: '32"', recommendedScale: 0.9 },
  { id: '43', label: '43"', recommendedScale: 0.95 },
  { id: '55', label: '55"', recommendedScale: 1.0 },
  { id: '65', label: '65"', recommendedScale: 1.06 },
  { id: '75', label: '75"', recommendedScale: 1.12 },
  { id: '85', label: '85"+', recommendedScale: 1.18 },
];

export const ScreenCalibrationOverlay: FC<ScreenCalibrationOverlayProps> = ({
  lang,
  settings,
  viewport,
  onUpdate,
  onClose,
}) => {
  const effectiveScale = settings.autoScale ? viewport.autoScale : settings.uiScale;
  const overscan = settings.overscanPercent;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        onUpdate({ overscanPercent: Math.min(8, Number((overscan + 0.5).toFixed(1))) });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        onUpdate({ overscanPercent: Math.max(0, Number((overscan - 0.5).toFixed(1))) });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onUpdate({
          autoScale: false,
          tvSizePreset: 'auto',
          uiScale: Math.min(1.25, Number((effectiveScale + 0.02).toFixed(2))),
        });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onUpdate({
          autoScale: false,
          tvSizePreset: 'auto',
          uiScale: Math.max(0.75, Number((effectiveScale - 0.02).toFixed(2))),
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [effectiveScale, onClose, onUpdate, overscan]);

  const applyPreset = (preset: TVSizePreset) => {
    if (preset === 'auto') {
      onUpdate({ autoScale: true, tvSizePreset: 'auto', uiScale: viewport.autoScale });
    } else {
      const found = SIZE_PRESETS.find((p) => p.id === preset);
      onUpdate({
        autoScale: false,
        tvSizePreset: preset,
        uiScale: found?.recommendedScale ?? 1,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#06070A]/96 select-none animate-tvxa-fade"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ar' ? 'معايرة مقاس شاشة التلفاز' : 'TV Screen Calibration'}
    >
      {/* Live Overscan Safe-Area Frame */}
      <div
        className="absolute transition-all duration-150 pointer-events-none"
        style={{
          inset: `${overscan}%`,
          border: '1px dashed rgba(214, 181, 122, 0.35)',
        }}
      >
        {/* Four Crisp Calibration Corner Brackets */}
        <span className="absolute -top-px -left-px w-10 h-10 border-t-[3px] border-l-[3px] border-[var(--tvxa-accent)]" />
        <span className="absolute -top-px -right-px w-10 h-10 border-t-[3px] border-r-[3px] border-[var(--tvxa-accent)]" />
        <span className="absolute -bottom-px -left-px w-10 h-10 border-b-[3px] border-l-[3px] border-[var(--tvxa-accent)]" />
        <span className="absolute -bottom-px -right-px w-10 h-10 border-b-[3px] border-r-[3px] border-[var(--tvxa-accent)]" />
      </div>

      {/* Centered Calibration Control Card */}
      <div className="absolute inset-0 flex items-center justify-center p-6">
        <div className="w-full max-w-xl bg-[#11131A]/95 border border-white/[0.12] rounded-2xl p-6 md:p-8 shadow-2xl space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[var(--tvxa-accent)] text-xs font-medium mb-1.5">
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{lang === 'ar' ? 'ضبط أبعاد الشاشة' : 'Safe Area & Scale'}</span>
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#F4F1EB]">
                {lang === 'ar' ? 'معايرة مقاس شاشة التلفاز' : 'TV Display Calibration'}
              </h2>
            </div>

            <div className="text-end text-xs text-[#9DA3AE] tabular-nums shrink-0">
              <p className="text-[#F4F1EB] font-medium">
                {viewport.width} × {viewport.height}
              </p>
              <p>{viewport.ratioLabel} · {viewport.dpr}x DPR</p>
            </div>
          </div>

          <p className="text-xs md:text-sm text-[#B4B7C0] leading-relaxed">
            {lang === 'ar'
              ? 'اضبط الزوايا الذهبية لتظهر بالكامل على أطراف شاشة تلفازك، واختر حجم الشاشة أو اترك النظام يحدده تلقائياً.'
              : 'Align the outer brackets inside your TV edges to prevent cropping, and let Auto Fit scale the interface for your screen.'}
          </p>

          {/* TV Diagonal Size Presets */}
          <div>
            <p className="text-xs text-[#9DA3AE] mb-2.5">
              {lang === 'ar' ? 'مقاس التلفاز' : 'TV Screen Size'}
            </p>
            <div className="flex flex-wrap gap-2">
              {SIZE_PRESETS.map((preset) => {
                const active =
                  (preset.id === 'auto' && settings.autoScale) ||
                  (!settings.autoScale && settings.tvSizePreset === preset.id);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium tabular-nums transition-colors tv-focus-ring whitespace-nowrap ${
                      active
                        ? 'bg-[var(--tvxa-accent)] text-[var(--tvxa-accent-ink)]'
                        : 'bg-white/[0.06] text-[#D8D5CF] hover:bg-white/[0.12]'
                    }`}
                  >
                    {preset.id === 'auto'
                      ? lang === 'ar'
                        ? 'تلقائي'
                        : 'Auto'
                      : preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-5 pt-2">
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-[#D8D5CF] font-medium">
                  {lang === 'ar' ? 'مقياس الواجهة (Zoom)' : 'UI Scale'}
                </span>
                <span className="text-[var(--tvxa-accent)] font-medium tabular-nums">
                  {Math.round(effectiveScale * 100)}%
                  {settings.autoScale ? ` (${lang === 'ar' ? 'تلقائي' : 'Auto'})` : ''}
                </span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.25}
                step={0.01}
                value={effectiveScale}
                onChange={(e) =>
                  onUpdate({
                    autoScale: false,
                    tvSizePreset: 'auto',
                    uiScale: Number(e.target.value),
                  })
                }
                className="w-full accent-[var(--tvxa-accent)] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-[#D8D5CF] font-medium">
                  {lang === 'ar' ? 'هامش الأمان للأطراف (Overscan)' : 'Safe Area Margin (Overscan)'}
                </span>
                <span className="text-[var(--tvxa-accent)] font-medium tabular-nums">
                  {overscan.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={0.5}
                value={overscan}
                onChange={(e) => onUpdate({ overscanPercent: Number(e.target.value) })}
                className="w-full accent-[var(--tvxa-accent)] cursor-pointer"
              />
            </div>
          </div>

          {/* Hint & Actions */}
          <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  autoScale: true,
                  tvSizePreset: 'auto',
                  uiScale: viewport.autoScale,
                  overscanPercent: 0,
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-[#E5E2DC] transition-colors tv-focus-ring"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'ar' ? 'ضبط تلقائي' : 'Auto Fit'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--tvxa-accent)] text-[var(--tvxa-accent-ink)] text-xs font-semibold hover:opacity-95 transition-opacity tv-focus-ring"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>{lang === 'ar' ? 'حفظ وتطبيق' : 'Save & Apply'}</span>
            </button>
          </div>

          <p className="text-[11px] text-center text-[#787E8B]">
            {lang === 'ar'
              ? 'الأسهم أعلى/أسفل لضبط الهوامش · يمين/يسار لضبط التكبير · Enter للحفظ'
              : 'Up/Down adjusts margin · Left/Right adjusts scale · Enter saves'}
          </p>
        </div>
      </div>
    </div>
  );
};
