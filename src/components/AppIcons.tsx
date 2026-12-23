import type { FC } from 'react';

interface AppIconProps {
  id: string;
  color: string;
  className?: string;
}

export const AppBrandMark: FC<AppIconProps> = ({ id, color, className = 'w-8 h-8' }) => {
  switch (id) {
    case 'netflix':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M9 5h5.5l7.5 19.5V5H27v26h-5.3L14 11.4V31H9V5Z" fill={color} />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="8" width="30" height="20" rx="6" fill={color} />
          <path d="M15 13.5v9l8-4.5-8-4.5Z" fill="#0B0C10" />
        </svg>
      );
    case 'shahid':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <circle cx="13" cy="18" r="6.5" stroke={color} strokeWidth="2.6" />
          <circle cx="23" cy="18" r="6.5" stroke="#53B7FF" strokeWidth="2.6" />
        </svg>
      );
    case 'osn':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <circle cx="14" cy="18" r="8" stroke={color} strokeWidth="2.6" />
          <path d="M27 12v12M21 18h12" stroke="#F4F1EB" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'playstore':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M8 6.5v23L28 18 8 6.5Z" fill={color} fillOpacity="0.9" />
          <path d="M8 6.5l12 11.5L8 29.5" stroke="#F4F1EB" strokeWidth="1.6" strokeOpacity="0.7" />
        </svg>
      );
    case 'settings':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="5" stroke={color} strokeWidth="2.5" />
          <path
            d="M18 6v4M18 26v4M6 18h4M26 18h4M9.5 9.5l2.8 2.8M23.7 23.7l2.8 2.8M26.5 9.5l-2.8 2.8M12.3 23.7l-2.8 2.8"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'appletv':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="8" width="28" height="20" rx="5" stroke={color} strokeWidth="2.2" />
          <path d="M13.5 14.5v7.5m-2.3-5.2h4.6m3.2-2.3 2.5 7.5 2.5-7.5" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'prime':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M8 20.5c5.5 4.2 14.5 4.2 20 0" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M25.5 19.5l3 1-1.2 3" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 15v-3.5a2.5 2.5 0 0 1 5 0V15m4-3.5v3.5m3-3.5L22.5 15" stroke="#F4F1EB" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'disney':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M6 19.5c3.5-7.5 17-10.5 24-3" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M14 14v12m-3.5-10.5c6-1.2 11 0.8 11 5.2 0 4.4-5 6.4-11 5.2" stroke="#F4F1EB" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'plex':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M11 7h7.5l8 11-8 11H11l8-11-8-11Z" fill={color} />
        </svg>
      );
    case 'spotify':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="12" stroke={color} strokeWidth="2.4" />
          <path d="M11.5 14.5c4.5-1.3 9-1 13 1.1M12.5 18.6c3.8-1 7.6-.8 11 .9M13.5 22.4c3-.7 6-.5 8.5.7" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'files':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M6 11a3 3 0 0 1 3-3h6l3 3h9a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V11Z" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      );
    case 'browser':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="11.5" stroke={color} strokeWidth="2.2" />
          <ellipse cx="18" cy="18" rx="5.5" ry="11.5" stroke={color} strokeWidth="1.9" />
          <path d="M7 18h22" stroke={color} strokeWidth="1.9" />
        </svg>
      );
    case 'cast':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M6 13V9.5A1.5 1.5 0 0 1 7.5 8h21A1.5 1.5 0 0 1 30 9.5v17a1.5 1.5 0 0 1-1.5 1.5H20" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M6 27a1 1 0 0 1 1 1M6 22a6 6 0 0 1 6 6M6 17a11 11 0 0 1 11 11" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
        </svg>
      );
    case 'downloader':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M18 7v15m0 0-6-6m6 6 6-6M8 27h20" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'livetv':
    default:
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="9" width="26" height="17" rx="3.5" stroke={color} strokeWidth="2.2" />
          <path d="M13 29h10M18 26v3" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="18" cy="17.5" r="3" fill={color} />
        </svg>
      );
  }
};
