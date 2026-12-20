import { useEffect, useId, useState } from 'react';
import { Crown } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { BrandLogoAnimationStyle, BrandLogoConfig } from '../types';
import {
  DEFAULT_BR_CREST_IMAGE,
  getCachedBrandLogoConfig,
  syncBrandLogoFromServer,
} from '../utils/brandLogoConfig';
import { getSafeImageSrc } from '../utils/safeImageUrl';

interface SmartforxLogoProps {
  size?: number;
  tone?: 'gold' | 'platinum' | 'obsidian';
  className?: string;
  decorative?: boolean;
  previewConfig?: BrandLogoConfig | null;
}

interface AnimatedBrEmblemProps {
  size?: number;
  className?: string;
  rounded?: 'xl' | 'full';
  decorative?: boolean;
  previewConfig?: BrandLogoConfig | null;
  overrideStyle?: BrandLogoAnimationStyle;
  overrideImageUrl?: string | null;
}

export function AnimatedBrEmblem({
  size = 44,
  className = '',
  rounded = 'xl',
  decorative = false,
  previewConfig = null,
  overrideStyle,
  overrideImageUrl,
}: AnimatedBrEmblemProps) {
  const prefersReducedMotion = useReducedMotion();
  const [liveConfig, setLiveConfig] = useState<BrandLogoConfig>(() => getCachedBrandLogoConfig());
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (previewConfig) return;
    let active = true;
    syncBrandLogoFromServer().then((cfg) => {
      if (active) setLiveConfig(cfg);
    });
    const onUpdated = (evt: Event) => {
      const customEvt = evt as CustomEvent<BrandLogoConfig>;
      if (customEvt.detail) {
        setLiveConfig(customEvt.detail);
      } else {
        setLiveConfig(getCachedBrandLogoConfig());
      }
    };
    window.addEventListener('smartforx:logo-updated', onUpdated);
    return () => {
      active = false;
      window.removeEventListener('smartforx:logo-updated', onUpdated);
    };
  }, [previewConfig]);

  const activeConfig = previewConfig ?? liveConfig;
  const rawSrc = overrideImageUrl ?? activeConfig.brImageUrl ?? DEFAULT_BR_CREST_IMAGE;
  const brSrc = getSafeImageSrc(rawSrc) || DEFAULT_BR_CREST_IMAGE;
  const animStyle: BrandLogoAnimationStyle = prefersReducedMotion
    ? 'none'
    : overrideStyle ?? activeConfig.brAnimationStyle ?? activeConfig.animationStyle ?? 'liquid-shimmer';

  useEffect(() => {
    setImgError(false);
  }, [brSrc]);

  const motionProps =
    animStyle === 'royal-float'
      ? {
          animate: { y: [0, -3.5, 0] },
          transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' as const },
        }
      : animStyle === 'orbital-pulse'
        ? {
            animate: { scale: [1, 1.06, 1] },
            transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' as const },
          }
        : {};

  const radiusClass = rounded === 'full' ? 'rounded-full' : 'rounded-xl';

  return (
    <motion.span
      {...motionProps}
      style={{ width: size, height: size }}
      aria-hidden={decorative ? true : undefined}
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-[#D4AF37]/65 bg-[#09090B] shadow-[0_0_20px_rgba(212,175,55,0.28)] ${radiusClass} ${className}`}
    >
      {imgError ? (
        <Crown className="h-1/2 w-1/2 text-[#D4AF37]" />
      ) : (
        <motion.img
          src={brSrc}
          alt={decorative ? '' : 'SMARTFORX Animated Brand Crest'}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          animate={
            animStyle === 'none'
              ? undefined
              : animStyle === 'orbital-pulse'
                ? { scale: [1.02, 1.09, 1.02] }
                : animStyle === 'royal-float'
                  ? { scale: [1.03, 1.07, 1.03] }
                  : { scale: [1.02, 1.06, 1.02] }
          }
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className="h-full w-full object-cover"
        />
      )}

      {activeConfig.animationImageUrl && (
        <motion.img
          src={activeConfig.animationImageUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          animate={
            animStyle === 'none'
              ? undefined
              : animStyle === 'orbital-pulse'
                ? { rotate: [0, 360], opacity: [0.35, 0.7, 0.35] }
                : { opacity: [0.3, 0.68, 0.3], scale: [1, 1.06, 1] }
          }
          transition={{ duration: animStyle === 'orbital-pulse' ? 8 : 3.4, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover mix-blend-screen"
        />
      )}

      {animStyle === 'liquid-shimmer' && (
        <motion.span
          aria-hidden="true"
          animate={{ x: ['-130%', '140%'] }}
          transition={{ duration: 2.7, repeat: Infinity, repeatDelay: 1.2, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#FFF8C5]/45 to-transparent"
        />
      )}

      {animStyle === 'cyber-scan' && (
        <motion.span
          aria-hidden="true"
          animate={{ y: ['-10%', '110%'] }}
          transition={{ duration: 2.1, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none absolute inset-x-0 h-[2px] bg-[#D4AF37]/85 shadow-[0_0_8px_#D4AF37]"
        />
      )}

      {animStyle === 'orbital-pulse' && (
        <motion.span
          aria-hidden="true"
          animate={{ opacity: [0.22, 0.82, 0.22] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className={`pointer-events-none absolute inset-0 ring-1 ring-inset ring-[#FFF8C5]/75 ${radiusClass}`}
        />
      )}
    </motion.span>
  );
}

const TONE_PALETTES = {
  gold: {
    ringStart: '#FFF8C5',
    ringMid: '#D4AF37',
    ringEnd: '#9E7817',
    innerStroke: '#FFFFFF',
    waveHighlight: '#FFF8C5',
    waveMid: '#D4AF37',
    waveDeep: '#2C2105',
    bgPlate: '#050507',
    circleBg: '#0A0A0A',
  },
  platinum: {
    ringStart: '#1E242E',
    ringMid: '#0B0C0F',
    ringEnd: '#334155',
    innerStroke: '#FAFAFA',
    waveHighlight: '#FFF8C5',
    waveMid: '#D4AF37',
    waveDeep: '#0B0C0F',
    bgPlate: '#14171F',
    circleBg: '#0A0A0A',
  },
  obsidian: {
    ringStart: '#FFF8C5',
    ringMid: '#D4AF37',
    ringEnd: '#9E7817',
    innerStroke: '#FFFFFF',
    waveHighlight: '#FFF8C5',
    waveMid: '#D4AF37',
    waveDeep: '#2C2105',
    bgPlate: '#08080A',
    circleBg: '#0A0A0A',
  },
} as const;

export default function SmartforxLogo({
  size = 40,
  tone = 'gold',
  className = '',
  decorative = false,
  previewConfig = null,
}: SmartforxLogoProps) {
  const uid = useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion();
  const [liveConfig, setLiveConfig] = useState<BrandLogoConfig>(() => getCachedBrandLogoConfig());

  useEffect(() => {
    if (previewConfig) return;
    let active = true;
    syncBrandLogoFromServer().then((cfg) => {
      if (active) setLiveConfig(cfg);
    });
    const onUpdated = (evt: Event) => {
      const customEvt = evt as CustomEvent<BrandLogoConfig>;
      if (customEvt.detail) {
        setLiveConfig(customEvt.detail);
      } else {
        setLiveConfig(getCachedBrandLogoConfig());
      }
    };
    window.addEventListener('smartforx:logo-updated', onUpdated);
    return () => {
      active = false;
      window.removeEventListener('smartforx:logo-updated', onUpdated);
    };
  }, [previewConfig]);

  const activeConfig = previewConfig ?? liveConfig;
  const animStyle = prefersReducedMotion ? 'none' : activeConfig.animationStyle;
  const brSrc = getSafeImageSrc(activeConfig.brImageUrl) || DEFAULT_BR_CREST_IMAGE;
  const palette = TONE_PALETTES[tone];
  const gradPrimary = `sfx-crest-${uid}`;
  const gradDiamondS = `sfx-diamond-s-${uid}`;
  const gradWaveA = `sfx-wave-a-${uid}`;
  const gradWaveB = `sfx-wave-b-${uid}`;
  const gradSunburst = `sfx-sun-${uid}`;
  const clipCard = `sfx-clip-${uid}`;
  const clipCornerCrest = `sfx-br-crest-${uid}`;

  // Clean Sovereign Crest with animated BR emblem image corner badge, Crown + Sunburst + Circle + Diamond S, Pure Liquid Gold Silk Waves
  const renderBuiltInCrest = () => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : 'SMARTFORX INTELLIGENT Official Emblem'}
    >
      <defs>
        <radialGradient id={gradSunburst} cx="50%" cy="44%" r="54%">
          <stop offset="0%" stopColor={palette.ringMid} stopOpacity="0.42" />
          <stop offset="55%" stopColor={palette.ringMid} stopOpacity="0.12" />
          <stop offset="100%" stopColor={palette.bgPlate} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={gradPrimary} x1="16" y1="8" x2="112" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.ringStart} />
          <stop offset="48%" stopColor={palette.ringMid} />
          <stop offset="100%" stopColor={palette.ringEnd} />
        </linearGradient>
        <linearGradient id={gradDiamondS} x1="36" y1="30" x2="92" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="28%" stopColor="#D4AF37" />
          <stop offset="52%" stopColor="#FFFDF2" />
          <stop offset="76%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
        <linearGradient id={gradWaveA} x1="0" y1="92" x2="128" y2="118" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#09090B" />
          <stop offset="25%" stopColor={palette.waveMid} />
          <stop offset="50%" stopColor={palette.waveHighlight} />
          <stop offset="75%" stopColor={palette.waveMid} />
          <stop offset="100%" stopColor="#09090B" />
        </linearGradient>
        <linearGradient id={gradWaveB} x1="0" y1="104" x2="128" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.waveDeep} />
          <stop offset="35%" stopColor={palette.waveHighlight} />
          <stop offset="68%" stopColor={palette.waveMid} />
          <stop offset="100%" stopColor="#09090B" />
        </linearGradient>
        <clipPath id={clipCard}>
          <rect x="2" y="2" width="124" height="124" rx="26" />
        </clipPath>
        <clipPath id={clipCornerCrest}>
          <rect x="9" y="9" width="22" height="22" rx="6" />
        </clipPath>
      </defs>

      {/* Obsidian Card Container */}
      <rect
        x="2"
        y="2"
        width="124"
        height="124"
        rx="26"
        fill={palette.bgPlate}
        stroke={`url(#${gradPrimary})`}
        strokeWidth="3"
      />

      <g clipPath={`url(#${clipCard})`}>
        {/* Warm Radial Glow + Subtle Sunburst Rays */}
        <rect x="0" y="0" width="128" height="128" fill={`url(#${gradSunburst})`} />
        <g stroke={palette.ringMid} strokeOpacity="0.22" strokeWidth="1.2">
          <line x1="64" y1="58" x2="64" y2="6" />
          <line x1="64" y1="58" x2="96" y2="12" />
          <line x1="64" y1="58" x2="118" y2="34" />
          <line x1="64" y1="58" x2="122" y2="62" />
          <line x1="64" y1="58" x2="114" y2="90" />
          <line x1="64" y1="58" x2="32" y2="12" />
          <line x1="64" y1="58" x2="10" y2="34" />
          <line x1="64" y1="58" x2="6" y2="62" />
          <line x1="64" y1="58" x2="14" y2="90" />
        </g>

        {/* Top-Left Animated BR Emblem Image (Replaces static B / BOSS text) */}
        <g>
          <image
            href={brSrc}
            x="9"
            y="9"
            width="22"
            height="22"
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${clipCornerCrest})`}
          />
          <rect
            x="9"
            y="9"
            width="22"
            height="22"
            rx="6"
            stroke={`url(#${gradPrimary})`}
            strokeWidth="1.3"
            fill="none"
          />
        </g>

        {/* Top-Right Golden Botanical Leaf */}
        <g transform="translate(101, 12)">
          <path
            d="M15 2 C9 2, 4 6, 3 13 C9 14, 14 10, 15 2 Z"
            fill={`url(#${gradPrimary})`}
          />
          <path
            d="M3 13 C7 9, 11 6, 15 2"
            stroke={palette.bgPlate}
            strokeWidth="1"
            strokeLinecap="round"
          />
        </g>

        {/* Royal Crown Above Circle */}
        <path
          d="M47 29 L50 18 L57 23 L64 14 L71 23 L78 18 L81 29 Z"
          fill={`url(#${gradPrimary})`}
          stroke="#FFF8C5"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <rect x="47" y="29" width="34" height="3" rx="1.2" fill="#FFF8C5" fillOpacity="0.9" />

        {/* Gold Circle Housing Diamond S */}
        <circle
          cx="64"
          cy="63"
          r="30.5"
          fill={palette.circleBg}
          stroke={`url(#${gradPrimary})`}
          strokeWidth="3.2"
        />
        <circle
          cx="64"
          cy="63"
          r="26.5"
          stroke={palette.ringStart}
          strokeOpacity="0.28"
          strokeWidth="0.8"
          fill="none"
        />

        {/* Metallic Skewed Diamond S */}
        <g transform="translate(64, 65) skewX(-4)">
          <text
            x="0"
            y="16"
            textAnchor="middle"
            fill={`url(#${gradDiamondS})`}
            fontFamily="Georgia, 'Times New Roman', serif"
            fontWeight="900"
            fontSize="50"
          >
            S
          </text>
        </g>

        {/* Pure Liquid Gold Silk Waves at Bottom (No VIP) */}
        <path
          d="M0 98 C24 88, 46 110, 74 96 C96 85, 112 100, 128 91 L128 128 L0 128 Z"
          fill={`url(#${gradWaveA})`}
          fillOpacity="0.95"
        />
        <path
          d="M0 108 C28 119, 54 96, 84 109 C104 117, 116 102, 128 108 L128 128 L0 128 Z"
          fill={`url(#${gradWaveB})`}
          fillOpacity="0.98"
        />
        <path
          d="M0 99 C24 89, 46 111, 74 97 C96 86, 112 101, 128 92"
          stroke="#FFF8C5"
          strokeWidth="1.4"
          strokeOpacity="0.9"
          fill="none"
        />
        <path
          d="M0 109 C28 119, 54 97, 84 110 C104 117, 116 103, 128 108"
          stroke="#FFFFFF"
          strokeWidth="0.85"
          strokeOpacity="0.55"
          fill="none"
        />
      </g>

      {/* Outer Gold Frame Accent */}
      <rect
        x="2"
        y="2"
        width="124"
        height="124"
        rx="26"
        stroke={`url(#${gradPrimary})`}
        strokeWidth="2.8"
        fill="none"
      />
    </svg>
  );

  const motionProps =
    animStyle === 'royal-float'
      ? {
          animate: { y: [0, -3, 0] },
          transition: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' as const },
        }
      : animStyle === 'orbital-pulse'
        ? {
            animate: { scale: [1, 1.05, 1] },
            transition: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' as const },
          }
        : {};

  return (
    <motion.span
      {...motionProps}
      data-protected-media="true"
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onDragStart={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      style={{ width: size, height: size }}
      className={`relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-[22%] ${
        activeConfig.logoImageUrl ? 'border border-[#D4AF37]/60 bg-[#09090B]' : ''
      } ${className}`}
    >
      {activeConfig.logoImageUrl ? (
        <img
          src={activeConfig.logoImageUrl}
          alt={decorative ? '' : 'SMARTFORX INTELLIGENT Custom Logo'}
          aria-hidden={decorative ? true : undefined}
          draggable={false}
          referrerPolicy="no-referrer"
          className="pointer-events-none h-full w-full select-none object-cover"
        />
      ) : (
        <span className="pointer-events-none inline-flex h-full w-full select-none items-center justify-center">
          {renderBuiltInCrest()}
        </span>
      )}

      {/* Optional Custom Animation Image Overlay */}
      {activeConfig.animationImageUrl && (
        <motion.img
          src={activeConfig.animationImageUrl}
          alt=""
          aria-hidden="true"
          draggable={false}
          referrerPolicy="no-referrer"
          animate={
            animStyle === 'none'
              ? undefined
              : animStyle === 'orbital-pulse'
                ? { rotate: [0, 360], opacity: [0.4, 0.72, 0.4] }
                : { opacity: [0.38, 0.78, 0.38], scale: [1, 1.08, 1] }
          }
          transition={{ duration: animStyle === 'orbital-pulse' ? 8 : 3.2, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover mix-blend-screen"
        />
      )}

      {/* Motion Effects Overlays */}
      {animStyle === 'liquid-shimmer' && (
        <motion.span
          aria-hidden="true"
          animate={{ x: ['-130%', '140%'] }}
          transition={{ duration: 2.9, repeat: Infinity, repeatDelay: 1.4, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#FFF1B8]/40 to-transparent"
        />
      )}

      {animStyle === 'cyber-scan' && (
        <motion.span
          aria-hidden="true"
          animate={{ y: ['-10%', '110%'] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none absolute inset-x-0 h-[2px] bg-[#D4AF37]/80 shadow-[0_0_8px_#D4AF37]"
        />
      )}

      {animStyle === 'orbital-pulse' && (
        <motion.span
          aria-hidden="true"
          animate={{ opacity: [0.2, 0.75, 0.2] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-0 rounded-[22%] ring-1 ring-inset ring-[#D4AF37]/75"
        />
      )}
    </motion.span>
  );
}
