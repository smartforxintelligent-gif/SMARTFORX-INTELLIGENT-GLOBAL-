import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import type { BrandLogoConfig } from '../types';
import { BR_PRESET_IMAGES, getCachedBrandLogoConfig, syncBrandLogoFromServer } from '../utils/brandLogoConfig';
import SmartforxLogo, { AnimatedBrEmblem } from './SmartforxLogo';

import { ASSETS } from '../data/smartforxData';

interface BrandSplashGateProps {
  onEnterApp: () => void;
}

const AUTO_ENTER_MS = 150;
export const SPLASH_SEEN_STORAGE_KEY = 'smartforx_splash_seen_v1';

export function markBrandSplashSeen(): void {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(SPLASH_SEEN_STORAGE_KEY, '1');
    }
  } catch {
    // Non-fatal in private browsing
  }
}

export default function BrandSplashGate({ onEnterApp }: BrandSplashGateProps) {
  const [logoConfig, setLogoConfig] = useState<BrandLogoConfig>(() => getCachedBrandLogoConfig());
  const [paused, setPaused] = useState(false);
  const onEnterAppRef = useRef(onEnterApp);
  onEnterAppRef.current = onEnterApp;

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

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => {
      markBrandSplashSeen();
      onEnterAppRef.current();
    }, AUTO_ENTER_MS);
    return () => window.clearTimeout(timer);
  }, [paused]);

  const hasCustomLogo = Boolean(logoConfig.logoImageUrl);

  return (
    <div
      role="region"
      aria-label="SMARTFORX Welcome Splash"
      className="fixed inset-0 z-[70] flex min-h-[100dvh] w-full flex-col items-center justify-between overflow-y-auto px-4 py-8 text-center"
      style={{
        background: 'radial-gradient(circle at 50% 24%, #1A1710 0%, #070709 55%, #000000 100%)',
      }}
    >
      {/* Subtle Ambient Gold Sunburst + Quantum Hyper Loader Backdrop */}
      <img
        src={ASSETS.quantumHyperLoader}
        alt=""
        aria-hidden="true"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-screen"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[40%] h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-75"
        style={{
          background:
            'repeating-conic-gradient(from 0deg, rgba(212,175,55,0.14) 0deg 2deg, transparent 2deg 7deg)',
          maskImage: 'radial-gradient(circle, rgba(0,0,0,1) 18%, rgba(0,0,0,0) 70%)',
          WebkitMaskImage: 'radial-gradient(circle, rgba(0,0,0,1) 18%, rgba(0,0,0,0) 70%)',
        }}
      />

      {/* Top Row: Animated BR Crest Image + Sovereign Laurel Emblem */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex w-full max-w-[480px] items-center justify-between px-2"
      >
        <div className="flex items-center gap-3 text-left">
          <AnimatedBrEmblem size={56} rounded="xl" previewConfig={logoConfig} />
          <div className="leading-tight">
            <p className="font-display text-xs font-bold uppercase tracking-[0.24em] text-[#D4AF37]">
              Sovereign Crest
            </p>
            <p className="mt-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-[#A1A1AA]">
              Building Legacies
            </p>
          </div>
        </div>

        <AnimatedBrEmblem
          size={46}
          rounded="full"
          decorative
          previewConfig={logoConfig}
          overrideImageUrl={BR_PRESET_IMAGES[2].url}
          overrideStyle="orbital-pulse"
        />
      </motion.div>

      {/* Center Showcase: Created 24k Gold Crown + Diamond S Emblem + Brand Typography */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 my-auto flex flex-col items-center py-6"
      >
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 rounded-[38px] bg-[#D4AF37]/15 blur-2xl"
          />
          {hasCustomLogo ? (
            <div className="relative rounded-3xl border-2 border-[#D4AF37] bg-[#000000] p-4 shadow-[0_0_45px_rgba(212,175,55,0.35)]">
              <SmartforxLogo size={200} tone="gold" decorative />
            </div>
          ) : (
            <motion.div
              data-protected-media="true"
              animate={
                logoConfig.animationStyle === 'royal-float'
                  ? { y: [0, -6, 0] }
                  : logoConfig.animationStyle === 'orbital-pulse'
                    ? { scale: [1, 1.03, 1] }
                    : undefined
              }
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="relative select-none overflow-hidden rounded-3xl border-2 border-[#D4AF37]/80 bg-[#000000] shadow-[0_0_50px_rgba(212,175,55,0.38)]"
            >
              <img
                src="/pwa-512x512.png"
                alt="SMARTFORX INTELLIGENT Official Emblem"
                draggable={false}
                className="pointer-events-none h-56 w-56 select-none object-cover sm:h-64 sm:w-64"
              />
              {logoConfig.animationImageUrl && (
                <motion.img
                  src={logoConfig.animationImageUrl}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  animate={
                    logoConfig.animationStyle === 'none'
                      ? undefined
                      : logoConfig.animationStyle === 'orbital-pulse'
                        ? { rotate: [0, 360], opacity: [0.38, 0.72, 0.38] }
                        : { opacity: [0.35, 0.75, 0.35], scale: [1, 1.06, 1] }
                  }
                  transition={{
                    duration: logoConfig.animationStyle === 'orbital-pulse' ? 8 : 3.2,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover mix-blend-screen"
                />
              )}
              {logoConfig.animationStyle === 'liquid-shimmer' && (
                <motion.span
                  aria-hidden="true"
                  animate={{ x: ['-130%', '140%'] }}
                  transition={{ duration: 2.6, repeat: Infinity, repeatDelay: 1.2, ease: 'easeInOut' }}
                  className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#FFF8C5]/30 to-transparent"
                />
              )}
              {logoConfig.animationStyle === 'cyber-scan' && (
                <motion.span
                  aria-hidden="true"
                  animate={{ y: ['-10%', '110%'] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
                  className="pointer-events-none absolute inset-x-0 h-[2px] bg-[#D4AF37]/85 shadow-[0_0_10px_#D4AF37]"
                />
              )}
              {logoConfig.animationStyle === 'orbital-pulse' && (
                <motion.span
                  aria-hidden="true"
                  animate={{ opacity: [0.2, 0.75, 0.2] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute inset-0 rounded-3xl ring-2 ring-inset ring-[#D4AF37]/75"
                />
              )}
            </motion.div>
          )}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
          className="mt-7"
        >
          <h1 className="font-serif text-3xl font-bold tracking-[0.24em] text-[#D4AF37] sm:text-4xl">
            SMARTFORX
          </h1>
          <div className="mt-2 flex items-center justify-center gap-3 font-serif text-xs tracking-[0.42em] text-[#E8C766] sm:text-sm">
            <span className="h-px w-10 bg-[#D4AF37]" />
            <span>INTELLIGENT</span>
            <span className="h-px w-10 bg-[#D4AF37]" />
          </div>
          <p className="mt-3 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A1A1AA]">
            C.E.O THE FOUNDER · THE SELF-OPTIMIZING ENTERPRISE
          </p>
        </motion.div>

        {/* Action Controls */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, delay: 0.06 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <button
            type="button"
            onClick={() => {
              markBrandSplashSeen();
              onEnterApp();
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#09090B] shadow-[0_0_25px_rgba(212,175,55,0.45)] transition-transform hover:bg-[#E0BE4A] active:scale-[0.98]"
          >
            <span>Enter SMARTFORX INTELLIGENT</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setPaused((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B]/80 px-3.5 py-3 text-xs font-medium text-[#A1A1AA] hover:border-[#D4AF37]/50 hover:text-[#FAFAFA]"
          >
            {paused ? <Play className="h-3.5 w-3.5 text-[#D4AF37]" /> : <Pause className="h-3.5 w-3.5" />}
            <span>{paused ? 'Resume Auto-Open' : 'Hold Screen'}</span>
          </button>
        </motion.div>

        {/* Smooth Auto-Enter Shimmer Progress Bar */}
        {!paused && (
          <div className="mt-5 w-56 overflow-hidden rounded-full bg-white/10">
            <motion.div
              initial={{ width: '0%' }}
              animate={{ width: '100%' }}
              transition={{ duration: AUTO_ENTER_MS / 1000, ease: 'linear' }}
              className="h-1 bg-gradient-to-r from-[#8B6812] via-[#D4AF37] to-[#FFF8C5]"
            />
          </div>
        )}
      </motion.div>

      {/* Pure Liquid Gold Silk Waves at Bottom (No VIP) */}
      <div className="pointer-events-none relative z-10 w-full max-w-[540px] overflow-hidden rounded-2xl border border-[#D4AF37]/40">
        <div className="relative h-14 w-full overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(90deg, #000000, #D4AF37, #FFF8C5, #D4AF37, #000000, #D4AF37, #000000)',
              backgroundSize: '200% 100%',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              backgroundImage:
                'repeating-linear-gradient(115deg, transparent 0 20px, rgba(255,255,255,0.2) 20px 22px)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
