import {
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type PointerEvent,
  type ReactNode,
} from 'react';

interface LiquidGlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  pullStrength?: number; // max elastic pixel pull
  stretchAmount?: number; // max subtle squash/stretch delta
  sheenRadius?: string;
  innerClassName?: string;
}

export function LiquidGlassButton({
  children,
  className = '',
  style,
  pullStrength = 14,
  stretchAmount = 0.08,
  sheenRadius = '130px',
  innerClassName = 'flex flex-col items-center justify-center w-full h-full gap-[inherit]',
  onClick,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onPointerLeave,
  disabled,
  ...rest
}: LiquidGlassButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const draggedDistanceRef = useRef(0);

  const [pressed, setPressed] = useState(false);
  const [delta, setDelta] = useState({ x: 0, y: 0 });
  const [sheen, setSheen] = useState({ x: 50, y: 50, opacity: 0 });

  // Soft rubber-band resistance curve like iOS Liquid Glass
  const damp = (raw: number, limit: number) => {
    const sign = Math.sign(raw);
    const abs = Math.abs(raw);
    return sign * limit * (1 - Math.exp(-abs / (limit * 2.8)));
  };

  const resetSpring = () => {
    startRef.current = null;
    activePointerIdRef.current = null;
    setPressed(false);
    setDelta({ x: 0, y: 0 });
    setSheen((prev) => ({ ...prev, opacity: 0 }));
  };

  const updateSheen = (clientX: number, clientY: number, opacity: number) => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(100, ((clientX - rect.left) / Math.max(1, rect.width)) * 100));
    const yPct = Math.max(0, Math.min(100, ((clientY - rect.top) / Math.max(1, rect.height)) * 100));
    setSheen({ x: xPct, y: yPct, opacity });
  };

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    startRef.current = { x: e.clientX, y: e.clientY };
    activePointerIdRef.current = e.pointerId;
    draggedDistanceRef.current = 0;
    setPressed(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if capture is unsupported
    }
    updateSheen(e.clientX, e.clientY, 0.9);
    onPointerDown?.(e);
  };

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (pressed && startRef.current && activePointerIdRef.current === e.pointerId) {
      const rawX = e.clientX - startRef.current.x;
      const rawY = e.clientY - startRef.current.y;
      draggedDistanceRef.current = Math.hypot(rawX, rawY);
      setDelta({
        x: damp(rawX, pullStrength),
        y: damp(rawY, pullStrength),
      });
      updateSheen(e.clientX, e.clientY, 1);
    } else {
      updateSheen(e.clientX, e.clientY, 0.35);
    }
    onPointerMove?.(e);
  };

  const handlePointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (activePointerIdRef.current === e.pointerId) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      resetSpring();
    }
    onPointerUp?.(e);
  };

  const handlePointerCancel = (e: PointerEvent<HTMLButtonElement>) => {
    resetSpring();
    onPointerCancel?.(e);
  };

  const handlePointerLeave = (e: PointerEvent<HTMLButtonElement>) => {
    if (!pressed) {
      setSheen((prev) => ({ ...prev, opacity: 0 }));
    }
    onPointerLeave?.(e);
  };

  const pullXRatio = Math.min(1, Math.abs(delta.x) / Math.max(1, pullStrength));
  const pullYRatio = Math.min(1, Math.abs(delta.y) / Math.max(1, pullStrength));

  const baseScale = pressed ? 0.955 : 1;
  const scaleX = baseScale + (pullXRatio - pullYRatio * 0.45) * stretchAmount;
  const scaleY = baseScale + (pullYRatio - pullXRatio * 0.45) * stretchAmount;
  const tiltX = (-delta.y / Math.max(1, pullStrength)) * 8;
  const tiltY = (delta.x / Math.max(1, pullStrength)) * 8;

  const dynamicTransform = pressed
    ? `perspective(420px) translate3d(${delta.x}px, ${delta.y}px, 0) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale(${scaleX}, ${scaleY})`
    : 'perspective(420px) translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) scale(1, 1)';

  return (
    <button
      ref={btnRef}
      disabled={disabled}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerLeave}
      onClick={(e) => {
        // Still allow normal clicks, only cancel if the user intentionally dragged far away
        if (draggedDistanceRef.current > 46) {
          e.preventDefault();
          draggedDistanceRef.current = 0;
          return;
        }
        onClick?.(e);
      }}
      className={`relative overflow-hidden select-none touch-none ${className}`}
      style={{
        ...style,
        transform: pressed ? dynamicTransform : style?.transform,
        transition: pressed
          ? 'transform 45ms linear, box-shadow 120ms ease, border-color 120ms ease'
          : 'transform 460ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 220ms ease, border-color 220ms ease, background 220ms ease',
        willChange: 'transform',
      }}
      {...rest}
    >
      {/* Moving specular curved-glass sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200 z-0"
        style={{
          opacity: sheen.opacity,
          background: `radial-gradient(${sheenRadius} circle at ${sheen.x}% ${sheen.y}%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.12) 32%, transparent 70%)`,
          mixBlendMode: 'screen',
        }}
      />
      <span className={`relative z-10 ${innerClassName}`}>
        {children}
      </span>
    </button>
  );
}
