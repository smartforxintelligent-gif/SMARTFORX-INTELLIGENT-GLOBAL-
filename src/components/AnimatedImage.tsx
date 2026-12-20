import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { getSafeImageSrc } from '../utils/safeImageUrl';

export type AnimatedImageVariant =
  | 'kenBurns'
  | 'float'
  | 'panRight'
  | 'panLeft'
  | 'orbitPulse'
  | 'cinematicParallax'
  | 'horizonSweep'
  | 'prismBreathe'
  | 'auroraDrift'
  | 'vaultLockSpin'
  | 'prismPulse';

export type AnimatedOverlayMode =
  | 'specular'
  | 'opticScan'
  | 'telemetryGrid'
  | 'vaultRadar'
  | 'meridianArc'
  | 'quantumMesh'
  | 'laserTrace';

interface AnimatedImageProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  fetchPriority?: 'high' | 'low' | 'auto';
  loading?: 'eager' | 'lazy';
  decoding?: 'sync' | 'async' | 'auto';
  variant?: AnimatedImageVariant;
  overlayMode?: AnimatedOverlayMode;
  interactiveTilt?: boolean;
  showMotionToggle?: boolean;
  allowOwnerControls?: boolean;
  children?: ReactNode;
}

const MOTION_CYCLE: AnimatedImageVariant[] = [
  'cinematicParallax',
  'auroraDrift',
  'orbitPulse',
  'vaultLockSpin',
  'prismPulse',
  'horizonSweep',
  'kenBurns',
];

const VARIANT_ANIM_CLASS: Record<AnimatedImageVariant, string> = {
  kenBurns: 'sfx-anim-kenBurns',
  float: 'sfx-anim-float',
  panRight: 'sfx-anim-panRight',
  panLeft: 'sfx-anim-panLeft',
  orbitPulse: 'sfx-anim-orbitPulse',
  cinematicParallax: 'sfx-anim-cinematicParallax',
  horizonSweep: 'sfx-anim-horizonSweep',
  prismBreathe: 'sfx-anim-prismBreathe',
  auroraDrift: 'sfx-anim-auroraDrift',
  vaultLockSpin: 'sfx-anim-vaultLockSpin',
  prismPulse: 'sfx-anim-prismPulse',
};

const COLOR_AURA_BY_MODE: Record<AnimatedOverlayMode, string> = {
  specular: 'radial-gradient(circle at 82% 18%, rgba(251, 191, 36, 0.18), transparent 55%)',
  opticScan: 'radial-gradient(circle at 20% 20%, rgba(56, 189, 248, 0.2), transparent 55%)',
  telemetryGrid: 'radial-gradient(circle at 80% 80%, rgba(52, 211, 153, 0.18), transparent 55%)',
  vaultRadar: 'radial-gradient(circle at 50% 18%, rgba(167, 139, 250, 0.2), transparent 55%)',
  meridianArc: 'radial-gradient(circle at 18% 82%, rgba(244, 114, 182, 0.18), transparent 55%)',
  quantumMesh: 'radial-gradient(circle at 82% 24%, rgba(34, 211, 238, 0.2), transparent 55%)',
  laserTrace: 'radial-gradient(circle at 22% 76%, rgba(16, 185, 129, 0.2), transparent 55%)',
};

export default function AnimatedImage({
  src,
  alt,
  className = 'h-full w-full object-cover',
  containerClassName = '',
  fetchPriority = 'auto',
  loading,
  decoding = 'async',
  variant = 'kenBurns',
  overlayMode = 'specular',
  interactiveTilt = true,
  showMotionToggle = false,
  allowOwnerControls = false,
  children,
}: AnimatedImageProps) {
  const [hasError, setHasError] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [overrideVariant, setOverrideVariant] = useState<AnimatedImageVariant | null>(null);
  const isHero = fetchPriority === 'high';
  const [isInView, setIsInView] = useState(() => isHero);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const effectiveVariant = overrideVariant ?? variant;
  const resolvedLoading = loading ?? (isHero ? 'eager' : 'lazy');

  useEffect(() => {
    if (isHero) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsInView(entry.isIntersecting);
        }
      },
      { rootMargin: '220px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [isHero]);

  const animateActive = !prefersReducedMotion && !motionPaused && (isHero || isInView);

  const handleCycleVariant = () => {
    const idx = MOTION_CYCLE.indexOf(effectiveVariant);
    const next = MOTION_CYCLE[(idx + 1) % MOTION_CYCLE.length];
    setOverrideVariant(next);
    setMotionPaused(false);
  };

  const animClass = animateActive ? (VARIANT_ANIM_CLASS[effectiveVariant] ?? 'sfx-anim-kenBurns') : '';
  const safeSrc = getSafeImageSrc(src);
  const showFallback = hasError || !safeSrc;

  return (
    <div
      ref={containerRef}
      data-protected-media="true"
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onDragStart={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      className={`group relative select-none overflow-hidden bg-[#14192B] ${containerClassName}`}
    >
      {showFallback ? (
        <div className="flex h-full min-h-[220px] w-full flex-col items-center justify-center bg-gradient-to-br from-[#1B223B] via-[#14192B] to-[#0E1220] p-6 text-center">
          <span className="font-mono text-xs uppercase tracking-widest text-amber-300">
            SMARTFORX INTELLIGENT · C.E.O THE FOUNDER
          </span>
          <p className="mt-2 max-w-xs text-xs text-slate-300">{alt}</p>
        </div>
      ) : (
        <div
          className={`sfx-gpu-layer pointer-events-none h-full w-full transition-[transform,filter] duration-500 ease-out ${
            interactiveTilt ? 'group-hover:scale-[1.035] group-hover:brightness-110' : ''
          }`}
        >
          <img
            src={safeSrc}
            alt={alt}
            draggable={false}
            referrerPolicy="no-referrer"
            fetchPriority={fetchPriority}
            loading={resolvedLoading}
            decoding={decoding}
            onError={() => setHasError(true)}
            className={`${className} pointer-events-none select-none brightness-[1.08] contrast-[1.04] saturate-[1.15] ${animClass} ${
              animateActive ? 'will-change-transform' : ''
            }`}
          />
        </div>
      )}

      {animateActive && !hasError && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 sfx-anim-aura"
          style={{ background: COLOR_AURA_BY_MODE[overlayMode] || COLOR_AURA_BY_MODE.specular }}
        />
      )}

      {animateActive && !hasError && interactiveTilt && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-white/0 via-white/10 to-white/0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      )}

      {isHero && animateActive && !hasError && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent sfx-anim-specular"
        />
      )}

      {allowOwnerControls && showMotionToggle && !hasError && (
        <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5 opacity-95 transition-opacity group-hover:opacity-100">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleCycleVariant();
            }}
            className="rounded-md border border-amber-400/40 bg-[#0E1220]/85 px-2.5 py-1 font-mono text-[10px] font-medium text-amber-300 backdrop-blur-sm hover:border-amber-300 hover:bg-[#14192B]"
            title="Cycle live animation motion preset"
          >
            Motion: {effectiveVariant}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMotionPaused((prev) => !prev);
            }}
            className="rounded-md border border-white/25 bg-[#0E1220]/85 px-2.5 py-1 font-mono text-[10px] font-medium text-white backdrop-blur-sm hover:border-white/50 hover:bg-[#14192B]"
          >
            {motionPaused ? 'Play' : 'Pause'}
          </button>
        </div>
      )}

      {children}
    </div>
  );
}
