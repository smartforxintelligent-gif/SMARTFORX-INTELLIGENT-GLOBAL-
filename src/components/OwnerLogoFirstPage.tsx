import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Crown,
  Fingerprint,
  Lock,
  Server,
  Sparkles,
} from 'lucide-react';
import type { BrandLogoAnimationStyle, BrandLogoConfig } from '../types';
import {
  getCachedBrandLogoConfig,
  openLogoCustomizerModal,
  syncBrandLogoFromServer,
} from '../utils/brandLogoConfig';
import SmartforxLogo, { AnimatedBrEmblem } from './SmartforxLogo';

interface OwnerLogoFirstPageProps {
  isAuthenticated: boolean;
  ownerDisplayName?: string;
  onEnterWorkspace: () => void;
  onEnterBackendMonitor?: () => void;
}

const ANIMATION_PRESETS: { id: BrandLogoAnimationStyle; label: string }[] = [
  { id: 'liquid-shimmer', label: 'Liquid Shimmer' },
  { id: 'orbital-pulse', label: 'Orbital Pulse' },
  { id: 'cyber-scan', label: 'Cyber Scan' },
  { id: 'royal-float', label: 'Royal Float' },
];

export default function OwnerLogoFirstPage({
  isAuthenticated,
  ownerDisplayName,
  onEnterWorkspace,
  onEnterBackendMonitor,
}: OwnerLogoFirstPageProps) {
  const prefersReducedMotion = useReducedMotion();
  const [logoConfig, setLogoConfig] = useState<BrandLogoConfig>(() => getCachedBrandLogoConfig());
  const [previewAnim, setPreviewAnim] = useState<BrandLogoAnimationStyle | null>(null);

  useEffect(() => {
    let active = true;
    syncBrandLogoFromServer().then((cfg) => {
      if (active) setLogoConfig(cfg);
    });
    const onUpdated = (evt: Event) => {
      const customEvt = evt as CustomEvent<BrandLogoConfig>;
      if (customEvt.detail) {
        setLogoConfig(customEvt.detail);
      } else {
        setLogoConfig(getCachedBrandLogoConfig());
      }
    };
    window.addEventListener('smartforx:logo-updated', onUpdated);
    return () => {
      active = false;
      window.removeEventListener('smartforx:logo-updated', onUpdated);
    };
  }, []);

  const activeAnim: BrandLogoAnimationStyle = prefersReducedMotion
    ? 'none'
    : previewAnim ?? (logoConfig.animationStyle === 'none' ? 'liquid-shimmer' : logoConfig.animationStyle);

  const hasCustomLogo = Boolean(logoConfig.logoImageUrl);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Private Owner Live Activity Logo Entrance"
      className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/40 px-6 py-10 text-center sm:px-10 sm:py-14"
      style={{
        background: 'radial-gradient(circle at 50% 28%, #1C170E 0%, #09090B 60%, #040406 100%)',
      }}
    >
      {/* Rotating Sunburst Halo Backdrop */}
      <motion.div
        aria-hidden="true"
        animate={prefersReducedMotion ? undefined : { rotate: 360 }}
        transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute left-1/2 top-[44%] h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-65"
        style={{
          background:
            'repeating-conic-gradient(from 0deg, rgba(212,175,55,0.13) 0deg 2.2deg, transparent 2.2deg 8deg)',
          maskImage: 'radial-gradient(circle, rgba(0,0,0,1) 18%, rgba(0,0,0,0) 70%)',
          WebkitMaskImage: 'radial-gradient(circle, rgba(0,0,0,1) 18%, rgba(0,0,0,0) 70%)',
        }}
      />

      {/* Top Sovereign Header Strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
        <div className="flex items-center gap-3 text-left">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#09090B]/90 text-[#D4AF37]">
            <Crown className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
              Private Owner Live Activity · First Page
            </p>
            <p className="text-xs font-semibold text-[#FAFAFA]">
              {isAuthenticated
                ? `Welcome back, ${ownerDisplayName || 'Account Owner'}`
                : 'Exclusive Sovereign Access Gate'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B]/90 px-3 py-1.5 font-mono text-[11px] text-[#D4D4D8]">
            {isAuthenticated ? (
              <>
                <Lock className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-300">Owner Verified</span>
              </>
            ) : (
              <>
                <Fingerprint className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>Fingerprint Protected · Only Me</span>
              </>
            )}
          </span>

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => openLogoCustomizerModal()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Logo &amp; Anim Studio</span>
            </button>
          )}
        </div>
      </div>

      {/* Central Animated Logo Stage */}
      <div className="relative z-10 mx-auto my-8 flex flex-col items-center sm:my-10">
        <div className="relative flex items-center justify-center">
          {/* Ambient Gold Aura */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { opacity: [0.45, 0.85, 0.45], scale: [0.96, 1.06, 0.96] }
            }
            transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -inset-8 rounded-full bg-[#D4AF37]/20 blur-2xl"
          />

          {/* Outer Rotating Precision Telemetry Ring */}
          <motion.div
            aria-hidden="true"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
            className="pointer-events-none absolute -inset-7 rounded-full border border-dashed border-[#D4AF37]/45"
          />

          {/* Counter-Rotating Inner Ring */}
          <motion.div
            aria-hidden="true"
            animate={prefersReducedMotion ? undefined : { rotate: -360 }}
            transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
            className="pointer-events-none absolute -inset-4 rounded-[34px] border border-[#FFF8C5]/25"
          />

          {/* Animated Framed Logo Image */}
          <motion.div
            data-protected-media="true"
            animate={
              activeAnim === 'royal-float'
                ? { y: [0, -8, 0] }
                : activeAnim === 'orbital-pulse'
                  ? { scale: [1, 1.035, 1] }
                  : activeAnim === 'none'
                    ? undefined
                    : { y: [0, -4, 0] }
            }
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            className="relative select-none overflow-hidden rounded-3xl border-2 border-[#D4AF37] bg-[#000000] shadow-[0_0_55px_rgba(212,175,55,0.42)]"
          >
            {hasCustomLogo ? (
              <div className="p-3 sm:p-4">
                <SmartforxLogo
                  size={216}
                  tone="gold"
                  decorative
                  previewConfig={{
                    ...logoConfig,
                    animationStyle: activeAnim,
                  }}
                />
              </div>
            ) : (
              <img
                src="/pwa-512x512.png"
                alt="SMARTFORX INTELLIGENT Official Sovereign Logo"
                draggable={false}
                className="pointer-events-none h-52 w-52 select-none object-cover sm:h-64 sm:w-64"
              />
            )}

            {/* Custom Animation Image Layer if Configured */}
            {!hasCustomLogo && logoConfig.animationImageUrl && (
              <motion.img
                src={logoConfig.animationImageUrl}
                alt=""
                aria-hidden="true"
                draggable={false}
                animate={
                  activeAnim === 'none'
                    ? undefined
                    : activeAnim === 'orbital-pulse'
                      ? { rotate: [0, 360], opacity: [0.42, 0.78, 0.42] }
                      : { opacity: [0.35, 0.78, 0.35], scale: [1, 1.07, 1] }
                }
                transition={{
                  duration: activeAnim === 'orbital-pulse' ? 8 : 3.2,
                  repeat: Infinity,
                  ease: 'linear',
                }}
                className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover mix-blend-screen"
              />
            )}

            {/* Shimmer Glint Sweep */}
            {(activeAnim === 'liquid-shimmer' || activeAnim === 'royal-float') && (
              <motion.span
                aria-hidden="true"
                animate={{ x: ['-140%', '150%'] }}
                transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 1.1, ease: 'easeInOut' }}
                className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#FFF8C5]/35 to-transparent"
              />
            )}

            {/* Optical Cyber Scan Sweep */}
            {activeAnim === 'cyber-scan' && (
              <motion.span
                aria-hidden="true"
                animate={{ y: ['-10%', '110%'] }}
                transition={{ duration: 2.0, repeat: Infinity, ease: 'linear' }}
                className="pointer-events-none absolute inset-x-0 h-[2.5px] bg-[#D4AF37] shadow-[0_0_12px_#FFF8C5]"
              />
            )}

            {/* Orbital Halo Pulse Ring */}
            {activeAnim === 'orbital-pulse' && (
              <motion.span
                aria-hidden="true"
                animate={{ opacity: [0.25, 0.85, 0.25] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute inset-0 rounded-3xl ring-2 ring-inset ring-[#FFF8C5]/70"
              />
            )}
          </motion.div>
        </div>

        {/* Brand Crest Title & Tagline */}
        <div className="mt-7 space-y-2">
          <div className="inline-flex items-center gap-2.5 font-serif text-xs tracking-[0.28em] text-[#C9A227]">
            <AnimatedBrEmblem
              size={28}
              rounded="xl"
              decorative
              previewConfig={{ ...logoConfig, brAnimationStyle: activeAnim }}
            />
            <span>SOVEREIGN · BUILDING LEGACIES</span>
          </div>
          <h2 className="font-serif text-3xl font-bold tracking-[0.22em] text-[#D4AF37] sm:text-4xl">
            SMARTFORX
          </h2>
          <div className="flex items-center justify-center gap-3 font-serif text-xs tracking-[0.38em] text-[#E8C766]">
            <span className="h-px w-9 bg-[#D4AF37]" />
            <span>INTELLIGENT</span>
            <span className="h-px w-9 bg-[#D4AF37]" />
          </div>
          <p className="mx-auto max-w-xl pt-1 text-xs leading-relaxed text-[#A1A1AA]">
            {isAuthenticated
              ? 'Private Owner Live Activity & Real-Time Backend Telemetry Console. Protected exclusively by your Hardware Fingerprint & Emergency Text fallback.'
              : 'Private Owner Enclave Entrance. Verify with your Device Fingerprint (or Emergency Text backup if sensor is unavailable).'}
          </p>
        </div>

        {/* Live Logo Animation Switcher Pills */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#09090B]/85 p-1.5">
          {ANIMATION_PRESETS.map((preset) => {
            const active = activeAnim === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setPreviewAnim(preset.id)}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Primary Action Buttons */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onEnterWorkspace}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 py-2.5 text-sm font-semibold text-[#09090B] shadow-[0_0_24px_rgba(212,175,55,0.4)] transition-colors hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
          >
            {isAuthenticated ? (
              <>
                <Activity className="h-4 w-4" />
                <span>Open Owner Live Activity</span>
              </>
            ) : (
              <>
                <Fingerprint className="h-4 w-4" />
                <span>Proceed to Owner Access Gate</span>
              </>
            )}
            <ArrowRight className="h-4 w-4" />
          </button>

          {isAuthenticated && onEnterBackendMonitor && (
            <button
              type="button"
              onClick={onEnterBackendMonitor}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#09090B]/90 px-5 py-2.5 text-xs font-semibold text-[#D4AF37] transition-colors hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
            >
              <Server className="h-4 w-4" />
              <span>Open Live Backend Monitor</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Animated Liquid Gold Silk Wave Strip */}
      <div className="pointer-events-none relative z-10 mx-auto max-w-lg overflow-hidden rounded-xl border border-[#D4AF37]/35">
        <motion.div
          aria-hidden="true"
          animate={prefersReducedMotion ? undefined : { backgroundPosition: ['0% 0%', '200% 0%'] }}
          transition={{ duration: 4.4, repeat: Infinity, ease: 'linear' }}
          className="h-2.5 w-full"
          style={{
            backgroundImage:
              'linear-gradient(90deg, #09090B, #D4AF37, #FFF8C5, #D4AF37, #09090B, #D4AF37, #09090B)',
            backgroundSize: '200% 100%',
          }}
        />
      </div>
    </motion.section>
  );
}
