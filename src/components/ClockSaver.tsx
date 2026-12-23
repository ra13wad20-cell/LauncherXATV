import { useEffect, useState, type FC } from 'react';
import type { Lang } from '../data/catalog';

interface ClockSaverProps {
  lang: Lang;
  clock24h: boolean;
  onExit: () => void;
}

export const ClockSaver: FC<ClockSaverProps> = ({ lang, clock24h, onExit }) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 5000);
    const onKey = () => onExit();
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [onExit]);

  const timeFormatted = now.toLocaleTimeString(lang === 'ar' ? 'ar-AE' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: !clock24h,
  });

  const dateFormatted = now.toLocaleDateString(lang === 'ar' ? 'ar-AE' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#040507] flex flex-col items-center justify-center p-8 cursor-pointer select-none animate-tvxa-fade"
      onClick={onExit}
      role="button"
      tabIndex={0}
      aria-label={lang === 'ar' ? 'اضغط للعودة' : 'Click to return'}
    >
      <p className="font-display text-7xl md:text-9xl font-medium text-[#F4F1EB] tabular-nums tracking-tight leading-none">
        {timeFormatted}
      </p>
      <p className="text-base md:text-xl text-[#8E94A0] mt-5">{dateFormatted}</p>
      <p className="text-xs text-[#555B66] mt-14">
        {lang === 'ar' ? 'اضغط في أي مكان للعودة إلى TVXA' : 'Press any key or click to return'}
      </p>
    </div>
  );
};
