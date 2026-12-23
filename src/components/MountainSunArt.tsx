import type { FC } from 'react';

/**
 * Bespoke layered vector illustration of majestic mountains & glowing sun
 * for the "ما وراء الأفق" (Beyond the Horizon) XA TV hero banner.
 */
export const MountainSunArt: FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg
    viewBox="0 0 1600 620"
    preserveAspectRatio="xMidYMid slice"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#0f1730" />
        <stop offset="48%" stopColor="#1e2747" />
        <stop offset="82%" stopColor="#4f3530" />
        <stop offset="100%" stopColor="#945526" />
      </linearGradient>

      <radialGradient id="sunGlow" cx="28%" cy="48%" r="42%">
        <stop offset="0%" stopColor="#ffdc88" stopOpacity="0.95" />
        <stop offset="22%" stopColor="#ffb02e" stopOpacity="0.58" />
        <stop offset="55%" stopColor="#f97316" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#1b223d" stopOpacity="0" />
      </radialGradient>

      <linearGradient id="sunDisk" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#ffe79e" />
        <stop offset="65%" stopColor="#ffb02e" />
        <stop offset="100%" stopColor="#eb7d1c" />
      </linearGradient>

      <linearGradient id="mtnFar" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#2e3152" />
        <stop offset="100%" stopColor="#161b33" />
      </linearGradient>

      <linearGradient id="mtnMid" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#1f2542" />
        <stop offset="100%" stopColor="#0f1428" />
      </linearGradient>

      <linearGradient id="mtnFront" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#14192e" />
        <stop offset="100%" stopColor="#0a0e1a" />
      </linearGradient>

      <linearGradient id="ridgeHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffb02e" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#ffb02e" stopOpacity="0" />
      </linearGradient>
    </defs>

    {/* Sky */}
    <rect width="1600" height="620" fill="url(#skyGrad)" />

    {/* Subtle quiet stars */}
    <g fill="#ffffff" opacity="0.5">
      <circle cx="180" cy="74" r="1.4" />
      <circle cx="320" cy="48" r="1.1" />
      <circle cx="490" cy="96" r="1.6" />
      <circle cx="640" cy="60" r="1.2" />
      <circle cx="840" cy="84" r="1.5" />
      <circle cx="1010" cy="46" r="1.3" />
      <circle cx="1190" cy="92" r="1.4" />
      <circle cx="1360" cy="58" r="1.2" />
      <circle cx="1470" cy="112" r="1.5" />
    </g>

    {/* Soft wide sun halo (placed left side so Arabic RTL copy sits clearly on right) */}
    <rect width="1600" height="620" fill="url(#sunGlow)" />

    {/* Sun disk */}
    <circle cx="430" cy="296" r="118" fill="url(#sunDisk)" />

    {/* Subtle horizon clouds */}
    <g fill="#ffd28c" opacity="0.16">
      <ellipse cx="430" cy="396" rx="340" ry="26" />
      <ellipse cx="210" cy="342" rx="180" ry="14" />
      <ellipse cx="670" cy="356" rx="220" ry="16" />
    </g>

    {/* Far mountain range */}
    <path
      d="M0 440 L170 315 L310 390 L470 250 L625 368 L790 275 L960 395 L1140 240 L1320 365 L1465 290 L1600 395 L1600 620 L0 620 Z"
      fill="url(#mtnFar)"
    />

    {/* Sun-kissed far ridge highlights */}
    <path d="M470 250 L368 338 L470 320 Z" fill="url(#ridgeHighlight)" />
    <path d="M170 315 L88 375 L170 365 Z" fill="url(#ridgeHighlight)" opacity="0.65" />

    {/* Mid mountain range */}
    <path
      d="M0 490 L125 365 L270 432 L410 318 L590 455 L745 340 L920 460 L1100 305 L1290 442 L1455 352 L1600 458 L1600 620 L0 620 Z"
      fill="url(#mtnMid)"
    />
    <path d="M410 318 L315 396 L418 392 Z" fill="url(#ridgeHighlight)" opacity="0.7" />
    <path d="M745 340 L655 410 L752 406 Z" fill="url(#ridgeHighlight)" opacity="0.4" />

    {/* Warm valley mist */}
    <rect
      y="435"
      width="1600"
      height="130"
      fill="url(#sunGlow)"
      opacity="0.22"
    />

    {/* Foreground silhouettes */}
    <path
      d="M0 540 L190 442 L355 512 L520 432 L685 520 L865 445 L1045 530 L1250 412 L1440 510 L1600 448 L1600 620 L0 620 Z"
      fill="url(#mtnFront)"
    />

    {/* Soft bottom fade to navy canvas */}
    <linearGradient id="bottomFade" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stopColor="#0a0e1a" stopOpacity="0" />
      <stop offset="100%" stopColor="#0a0e1a" stopOpacity="0.92" />
    </linearGradient>
    <rect y="480" width="1600" height="140" fill="url(#bottomFade)" />
  </svg>
);

export const ContinueCardArt: FC<{ variant: 'desert' | 'sea' | 'city' | 'space' }> = ({ variant }) => {
  if (variant === 'desert') {
    return (
      <svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="ccDesertSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1b2140" />
            <stop offset="100%" stopColor="#c4742a" />
          </linearGradient>
        </defs>
        <rect width="400" height="225" fill="url(#ccDesertSky)" />
        <circle cx="110" cy="96" r="38" fill="#ffb02e" opacity="0.92" />
        <path d="M0 156 Q120 118 240 152 T400 132 L400 225 L0 225 Z" fill="#4f2d1f" />
        <path d="M0 182 Q150 148 310 178 T400 164 L400 225 L0 225 Z" fill="#171929" />
      </svg>
    );
  }
  if (variant === 'sea') {
    return (
      <svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="ccSeaSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0f2942" />
            <stop offset="100%" stopColor="#26648e" />
          </linearGradient>
        </defs>
        <rect width="400" height="225" fill="url(#ccSeaSky)" />
        <circle cx="290" cy="84" r="28" fill="#ffd98a" opacity="0.88" />
        <path d="M0 136 H400 V225 H0 Z" fill="#0d2036" />
        <path d="M0 150 Q100 138 200 150 T400 150" stroke="#7cc2ff" strokeOpacity="0.4" strokeWidth="2" fill="none" />
        <path d="M0 174 Q120 162 240 176 T400 168" stroke="#7cc2ff" strokeOpacity="0.28" strokeWidth="2" fill="none" />
      </svg>
    );
  }
  if (variant === 'city') {
    return (
      <svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="ccCitySky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#121830" />
            <stop offset="100%" stopColor="#2e2348" />
          </linearGradient>
        </defs>
        <rect width="400" height="225" fill="url(#ccCitySky)" />
        <rect x="40" y="90" width="44" height="135" fill="#171e38" />
        <rect x="96" y="64" width="52" height="161" fill="#1c2544" />
        <rect x="160" y="102" width="40" height="123" fill="#151b31" />
        <rect x="212" y="48" width="58" height="177" fill="#1d2442" />
        <rect x="284" y="84" width="48" height="141" fill="#161c33" />
        <rect x="342" y="112" width="38" height="113" fill="#111629" />
        <g fill="#ffb02e" opacity="0.72">
          <rect x="108" y="80" width="6" height="6" />
          <rect x="126" y="96" width="6" height="6" />
          <rect x="228" y="72" width="7" height="7" />
          <rect x="246" y="110" width="7" height="7" />
          <rect x="298" y="104" width="6" height="6" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="ccSpaceSky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#090d1b" />
          <stop offset="100%" stopColor="#1e2a4a" />
        </linearGradient>
      </defs>
      <rect width="400" height="225" fill="url(#ccSpaceSky)" />
      <circle cx="200" cy="235" r="165" fill="#172f54" />
      <circle cx="200" cy="235" r="165" fill="none" stroke="#ffb02e" strokeOpacity="0.6" strokeWidth="4" />
      <g fill="#ffffff" opacity="0.65">
        <circle cx="65" cy="48" r="1.5" />
        <circle cx="132" cy="30" r="1.1" />
        <circle cx="268" cy="42" r="1.8" />
        <circle cx="332" cy="74" r="1.3" />
        <circle cx="88" cy="92" r="1.1" />
      </g>
    </svg>
  );
};
