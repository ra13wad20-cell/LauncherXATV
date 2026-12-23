import { useEffect, useMemo, useRef, useState, type FC } from 'react';
import { Search, X } from 'lucide-react';
import type { Lang, TVApp } from '../data/catalog';
import { AppBrandMark } from './AppIcons';

interface SearchOverlayProps {
  lang: Lang;
  apps: TVApp[];
  onClose: () => void;
  onSelectApp: (app: TVApp) => void;
}

export const SearchOverlay: FC<SearchOverlayProps> = ({
  lang,
  apps,
  onClose,
  onSelectApp,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter(
      (app) =>
        app.name.toLowerCase().includes(q) ||
        app.label.ar.toLowerCase().includes(q) ||
        app.label.en.toLowerCase().includes(q) ||
        app.category.ar.toLowerCase().includes(q) ||
        app.category.en.toLowerCase().includes(q),
    );
  }, [apps, query]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#08090C]/95 backdrop-blur-2xl overflow-y-auto animate-tvxa-fade"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ar' ? 'بحث في التطبيقات' : 'Search apps'}
    >
      <div className="max-w-[1100px] mx-auto px-6 md:px-10 py-10">
        <div className="flex items-center gap-4 pb-5 border-b border-white/[0.1]">
          <Search className="w-6 h-6 text-[var(--tvxa-accent)] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === 'ar' ? 'ابحث باسم التطبيق...' : 'Search installed apps...'}
            className="w-full bg-transparent text-xl md:text-3xl font-display text-[#F4F1EB] placeholder:text-[#666C78] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-white/[0.08] hover:bg-white/[0.16] flex items-center justify-center text-[#F4F1EB] transition-colors shrink-0 tv-focus-ring"
            aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mt-8">
          {filtered.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => {
                onClose();
                onSelectApp(app);
              }}
              className="flex flex-col items-center gap-3 p-6 rounded-2xl bg-[#12192b] hover:bg-[#1a243d] border border-white/[0.1] hover:border-[var(--tvxa-accent)] transition-all tv-focus-ring"
            >
              <AppBrandMark id={app.id} color={app.brandColor} className="w-9 h-9" />
              <span className="text-sm font-medium text-[#F4F1EB]">{app.label[lang]}</span>
            </button>
          ))}
        </div>

        {filtered.length === 0 && (
          <p className="py-16 text-center text-sm text-[#8E94A0]">
            {lang === 'ar' ? 'لا يوجد تطبيق مطابق لبحثك.' : 'No matching apps found.'}
          </p>
        )}
      </div>
    </div>
  );
};
