import type { FC } from 'react';

const STARS = [
  { x: 180, y: 95, r: 1.7, d: '0s', t: '5s' },
  { x: 460, y: 120, r: 1.9, d: '1.2s', t: '4.8s' },
  { x: 760, y: 78, r: 1.6, d: '0.5s', t: '5.5s' },
  { x: 1080, y: 110, r: 2.0, d: '2.0s', t: '4.6s' },
  { x: 1380, y: 84, r: 1.5, d: '0.9s', t: '5.2s' },
  { x: 1680, y: 118, r: 1.8, d: '1.6s', t: '4.9s' },
  { x: 310, y: 200, r: 1.3, d: '2.4s', t: '5.6s' },
  { x: 1240, y: 196, r: 1.5, d: '1.4s', t: '5.1s' },
];

/**
 * Lightweight ambient mountains & nature wallpaper tuned for low-end TV WebViews.
 * Uses only GPU-composited transform/opacity animations (zero heavy blur/filter repaints).
 */
export const AnimatedNatureBackground: FC = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none select-none z-0 bg-[#0a0e1a]" aria-hidden="true">
    <div
      className="absolute inset-0"
      style={{
        background:
          'linear-gradient(180deg, #0a0e1a 0%, #121f3d 42%, #2c2841 72%, #0a0e1a 100%)',
      }}
    />

    <svg
      viewBox="0 0 1920 1080"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full"
    >
      <defs>
        <radialGradient id="liveSunHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe59e" stopOpacity="0.82" />
          <stop offset="30%" stopColor="#ffb02e" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#0a0e1a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="liveSunCore" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff2c2" />
          <stop offset="100%" stopColor="#eb8620" />
        </linearGradient>
      </defs>

      <g>
        {STARS.map((s, idx) => (
          <circle
            key={idx}
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill="#ffffff"
            className="nature-star"
            style={{ animationDelay: s.d, animationDuration: s.t }}
          />
        ))}
      </g>

      <g className="nature-sun-float">
        <circle cx="660" cy="490" r="320" fill="url(#liveSunHalo)" />
        <circle cx="660" cy="490" r="82" fill="url(#liveSunCore)" opacity="0.9" />
      </g>

      <g className="nature-cloud-slow" fill="#ffe2b5" opacity="0.1">
        <ellipse cx="460" cy="335" rx="220" ry="18" />
        <ellipse cx="1460" cy="295" rx="240" ry="20" />
      </g>

      <path
        className="nature-mtn-far"
        d="M-80 740 L200 500 L420 640 L620 450 L860 620 L1140 465 L1420 635 L1680 445 L2000 590 L2000 1080 L-80 1080 Z"
        fill="#1e2744"
      />
      <path
        className="nature-mtn-mid"
        d="M-100 820 L180 605 L400 735 L660 555 L960 755 L1260 565 L1560 735 L1820 550 L2020 660 L2020 1080 L-100 1080 Z"
        fill="#141c33"
      />
      <path
        className="nature-mtn-front"
        d="M-120 920 L220 735 L520 855 L820 705 L1140 845 L1460 715 L1760 835 L2040 725 L2040 1080 L-120 1080 Z"
        fill="#0a0e1a"
      />
    </svg>
  </div>
);
