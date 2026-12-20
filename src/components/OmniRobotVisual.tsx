import { useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { Bot } from 'lucide-react';
import { ASSETS } from '../data/smartforxData';

interface OmniRobotVisualProps {
  mode?: 'stage' | 'avatar' | 'roaming';
  isStreaming?: boolean;
  isListening?: boolean;
  isSpeaking?: boolean;
  voiceLevel?: number;
  expanded?: boolean;
  greetingBanner?: string | null;
}

export default function OmniRobotVisual({
  mode = 'stage',
  isStreaming = false,
  isListening = false,
  isSpeaking = false,
  voiceLevel = 0,
  expanded = false,
  greetingBanner = null,
}: OmniRobotVisualProps) {
  const [heroError, setHeroError] = useState(false);
  const [emblemError, setEmblemError] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const smoothX = useSpring(pointerX, { stiffness: 170, damping: 24, mass: 0.5 });
  const smoothY = useSpring(pointerY, { stiffness: 170, damping: 24, mass: 0.5 });

  const tiltRotateY = useTransform(smoothX, [0, 1], [-4.5, 4.5]);
  const tiltRotateX = useTransform(smoothY, [0, 1], [4.5, -4.5]);
  const spotlightX = useTransform(smoothX, [0, 1], ['0%', '100%']);
  const spotlightY = useTransform(smoothY, [0, 1], ['0%', '100%']);
  const spotlightBg = useMotionTemplate`radial-gradient(280px circle at ${spotlightX} ${spotlightY}, rgba(212, 175, 55, 0.22), transparent 65%)`;

  const isActive = isStreaming || isListening || isSpeaking;
  const clampedLevel = Math.max(0, Math.min(1, voiceLevel));

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || mode !== 'stage') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerX.set((e.clientX - rect.left) / rect.width);
    pointerY.set((e.clientY - rect.top) / rect.height);
  };

  const handlePointerLeave = () => {
    pointerX.set(0.5);
    pointerY.set(0.5);
  };

  if (mode === 'roaming') {
    return (
      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center sm:h-16 sm:w-16">
        {!prefersReducedMotion && (
          <motion.div
            aria-hidden="true"
            animate={{ scale: [0.95, 1.14, 0.95], opacity: [0.45, 0.85, 0.45] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -bottom-1.5 h-2.5 w-10 rounded-full bg-sky-400/50 blur-sm"
          />
        )}
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  y: [0, -5, 0, -3, 0],
                  rotate: [0, -4, 4, -2, 0],
                }
          }
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
          }
          className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 bg-[#09090B] transition-colors ${
            isSpeaking
              ? 'border-emerald-400 shadow-[0_0_28px_rgba(52,211,153,0.6)]'
              : 'border-[#D4AF37]/80 shadow-[0_0_24px_rgba(56,189,248,0.45)]'
          }`}
        >
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 rounded-full border border-dashed ${
                isSpeaking ? 'border-emerald-300/90' : 'border-sky-300/75'
              }`}
              animate={{ rotate: 360 }}
              transition={{ duration: isSpeaking ? 2.5 : 7, repeat: Infinity, ease: 'linear' }}
            />
          )}
          {emblemError ? (
            <Bot className="h-7 w-7 text-[#D4AF37]" />
          ) : (
            <motion.img
              src={ASSETS.omniRoamingRobot}
              alt="OMNI CORE moving companion robot"
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setEmblemError(true)}
              animate={
                prefersReducedMotion
                  ? undefined
                  : { scale: isSpeaking ? 1.08 + clampedLevel * 0.08 : [1.04, 1.1, 1.04] }
              }
              transition={
                isSpeaking
                  ? { duration: 0.08 }
                  : prefersReducedMotion
                    ? undefined
                    : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
              }
              className="h-full w-full rounded-full object-cover object-top brightness-110 contrast-110"
            />
          )}
          {isSpeaking && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 inset-x-0 flex items-end justify-center gap-0.5"
            >
              {[0.5, 0.9, 0.7, 1, 0.6].map((f, i) => (
                <span
                  key={i}
                  className="w-0.5 rounded-full bg-emerald-300"
                  style={{ height: `${Math.round(4 + f * Math.max(0.35, clampedLevel) * 9)}px` }}
                />
              ))}
            </div>
          )}
          {!prefersReducedMotion && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent sfx-anim-specular"
            />
          )}
        </motion.div>
      </div>
    );
  }

  if (mode === 'avatar') {
    const ringBorder = isListening
      ? 'border-red-400/80'
      : isSpeaking
        ? 'border-emerald-400/80'
        : 'border-[#D4AF37]/60';
    return (
      <div
        className={`relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-[#09090B] transition-colors ${
          isListening
            ? 'border-red-400/80 shadow-[0_0_14px_rgba(248,113,113,0.4)]'
            : isSpeaking
              ? 'border-emerald-400/80 shadow-[0_0_16px_rgba(52,211,153,0.45)]'
              : 'border-[#D4AF37]/60'
        }`}
      >
        {!prefersReducedMotion && (
          <motion.div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 rounded-full border border-dashed ${ringBorder}`}
            animate={{ rotate: 360 }}
            transition={{
              duration: isActive ? 3.5 : 18,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        )}
        {emblemError ? (
          <Bot className="h-4 w-4 text-[#D4AF37]" />
        ) : (
          <motion.img
            src={ASSETS.omniRoamingRobot}
            alt="OMNI CORE autonomous robot avatar"
            referrerPolicy="no-referrer"
            onError={() => setEmblemError(true)}
            className="h-full w-full rounded-full object-cover object-top p-[2px] will-change-transform"
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    scale: isSpeaking
                      ? 1 + clampedLevel * 0.14
                      : isListening
                        ? [1, 1.09, 1]
                        : isStreaming
                          ? [1, 1.08, 1]
                          : [1, 1.04, 1],
                    rotate: isActive ? [0, -3, 3, 0] : [0, -2, 2, 0],
                  }
            }
            transition={
              isSpeaking
                ? { duration: 0.08 }
                : prefersReducedMotion
                  ? undefined
                  : {
                      duration: isActive ? 1.2 : 3.8,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
            }
          />
        )}
      </div>
    );
  }

  const statusText = isListening
    ? 'Recording Voice...'
    : isSpeaking
      ? 'Speaking Voice Reply'
      : isStreaming
        ? 'Streaming Response'
        : 'Voice & Text Ready';

  const statusAccent = isListening
    ? 'text-red-300'
    : isSpeaking
      ? 'text-emerald-300'
      : 'text-[#D4AF37]';

  const eqHeights = [0.42, 0.78, 1, 0.65, 0.9, 0.55, 0.85, 0.45];

  return (
    <motion.div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        prefersReducedMotion
          ? undefined
          : {
              transformPerspective: 900,
              rotateX: tiltRotateX,
              rotateY: tiltRotateY,
            }
      }
      className={`group relative w-full shrink-0 overflow-hidden border-b border-white/10 bg-[#09090B] will-change-transform ${
        expanded ? 'h-48' : 'h-36'
      }`}
    >
      {/* Layer 1: Multi-axis articulated parallax robot chassis */}
      {heroError ? (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#18181D] via-[#111114] to-[#09090B] px-4 text-center">
          <Bot className="h-7 w-7 text-[#D4AF37]" />
          <p className="mt-1.5 text-xs font-medium text-[#FAFAFA]">OMNI CORE Autonomous Robotics</p>
        </div>
      ) : (
        <motion.img
          src={ASSETS.omniGreetingRobotStage}
          alt="OMNI CORE obsidian carbon and brushed 24K gold humanoid robot welcoming client"
          referrerPolicy="no-referrer"
          loading="eager"
          onError={() => setHeroError(true)}
          className="h-full w-full object-cover object-[50%_24%] will-change-transform"
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  scale: isSpeaking
                    ? 1.06 + clampedLevel * 0.06
                    : isActive
                      ? [1.05, 1.11, 1.06, 1.05]
                      : [1.03, 1.08, 1.04, 1.03],
                  x: ['0%', '-1.4%', '1.2%', '0%'],
                  y: ['0%', '-1%', '0.8%', '0%'],
                  rotate: [-0.3, 0.35, -0.2, -0.3],
                }
          }
          transition={
            prefersReducedMotion
              ? undefined
              : {
                  scale: isSpeaking ? { duration: 0.1 } : undefined,
                  duration: isActive ? 6.5 : 13,
                  ease: 'easeInOut',
                  repeat: Infinity,
                  repeatType: 'mirror',
                }
          }
        />
      )}

      {/* Layer 2: Precision coordinate grid & pointer specular spotlight */}
      {!prefersReducedMotion && !heroError && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(212,175,55,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(212,175,55,0.16) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{ background: spotlightBg }}
          />
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#D4AF37]/16 to-transparent"
            initial={{ x: '-110%' }}
            animate={{ x: ['-110%', '135%'] }}
            transition={{
              duration: isActive ? 2.4 : 4.8,
              repeat: Infinity,
              repeatDelay: isActive ? 1 : 3.6,
              ease: 'easeInOut',
            }}
          />
        </>
      )}

      {/* Layer 3: Counter-rotating gyroscopic optical rings over robot focal core */}
      {!prefersReducedMotion && !heroError && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <motion.svg
            viewBox="0 0 180 180"
            className={expanded ? 'h-40 w-40 opacity-80' : 'h-32 w-32 opacity-75'}
          >
            <motion.circle
              cx="90"
              cy="90"
              r="76"
              fill="none"
              stroke={
                isListening
                  ? 'rgba(248,113,113,0.48)'
                  : isSpeaking
                    ? 'rgba(52,211,153,0.48)'
                    : 'rgba(212,175,55,0.34)'
              }
              strokeWidth="1"
              strokeDasharray="18 10 6 10"
              style={{ transformOrigin: '90px 90px' }}
              animate={{ rotate: 360 }}
              transition={{
                duration: isActive ? 6.5 : 22,
                repeat: Infinity,
                ease: 'linear',
              }}
            />
            <motion.circle
              cx="90"
              cy="90"
              r="58"
              fill="none"
              stroke="rgba(250,250,250,0.24)"
              strokeWidth="1"
              strokeDasharray="4 6"
              style={{ transformOrigin: '90px 90px' }}
              animate={{ rotate: -360 }}
              transition={{
                duration: isActive ? 4.5 : 15,
                repeat: Infinity,
                ease: 'linear',
              }}
            />
            <motion.circle
              cx="90"
              cy="90"
              r="40"
              fill="none"
              stroke={
                isListening
                  ? 'rgba(248,113,113,0.72)'
                  : isSpeaking
                    ? 'rgba(52,211,153,0.78)'
                    : 'rgba(212,175,55,0.52)'
              }
              strokeWidth={isSpeaking || isListening ? '1.8' : '1.25'}
              strokeDasharray="28 35"
              style={{ transformOrigin: '90px 90px' }}
              animate={{
                rotate: [0, 180, 360],
                scale:
                  isSpeaking || isListening
                    ? 0.94 + Math.max(0.14, clampedLevel) * 0.22
                    : isStreaming
                      ? [0.95, 1.07, 0.95]
                      : [0.97, 1.03, 0.97],
              }}
              transition={{
                rotate: { duration: isActive ? 4 : 12, repeat: Infinity, ease: 'linear' },
                scale:
                  isSpeaking || isListening
                    ? { duration: 0.08 }
                    : { duration: isStreaming ? 1.5 : 3.8, repeat: Infinity, ease: 'easeInOut' },
              }}
            />
          </motion.svg>
        </div>
      )}

      {/* Layer 4: Dual-axis optic scanline & corner tactical reticle */}
      {!prefersReducedMotion && !heroError && (
        <>
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#D4AF37]/80 to-transparent shadow-[0_0_12px_rgba(212,175,55,0.45)]"
            initial={{ top: '-4%' }}
            animate={{ top: ['-4%', '104%'] }}
            transition={{
              duration: isActive ? 2 : 4.6,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-[1.5px] bg-gradient-to-b from-transparent via-[#D4AF37]/50 to-transparent"
            initial={{ left: '-2%' }}
            animate={{ left: ['-2%', '102%'] }}
            transition={{
              duration: isActive ? 2.6 : 5.8,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-2.5">
            <span className="absolute left-0 top-0 h-2.5 w-2.5 border-l border-t border-[#D4AF37]/60" />
            <span className="absolute right-0 top-0 h-2.5 w-2.5 border-r border-t border-[#D4AF37]/60" />
            <span className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b border-l border-[#D4AF37]/60" />
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 border-b border-r border-[#D4AF37]/60" />
          </div>
        </>
      )}

      {/* Layer 5: Neural harmonic waveform & live voice equalizer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/25 to-transparent"
      />

      {!prefersReducedMotion && !heroError && (
        <svg
          aria-hidden="true"
          viewBox="0 0 400 40"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-5 h-7 w-full opacity-80"
        >
          <motion.path
            d="M 0 22 Q 40 8 80 22 T 160 22 T 240 22 T 320 22 T 400 22"
            fill="none"
            stroke={
              isListening
                ? 'rgba(248,113,113,0.8)'
                : isSpeaking
                  ? 'rgba(52,211,153,0.85)'
                  : 'rgba(212,175,55,0.65)'
            }
            strokeWidth={isActive ? '1.8' : '1.1'}
            initial={{ pathLength: 0.25, opacity: 0.3 }}
            animate={{
              pathLength: [0.25, 1, 0.25],
              opacity: isActive ? [0.55, 1, 0.55] : [0.25, 0.65, 0.25],
            }}
            transition={{
              duration: isActive ? 1.4 : 5.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
          <motion.path
            d="M 0 26 Q 55 36 110 24 T 220 24 T 330 24 T 400 24"
            fill="none"
            stroke="rgba(250,250,250,0.32)"
            strokeWidth="0.9"
            strokeDasharray="3 4"
            initial={{ pathLength: 0.15, opacity: 0.2 }}
            animate={{ pathLength: [0.15, 1, 0.15], opacity: [0.2, 0.55, 0.2] }}
            transition={{
              duration: isActive ? 2 : 6.5,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 0.5,
            }}
          />
        </svg>
      )}

      {(isSpeaking || isListening) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-7 left-1/2 flex -translate-x-1/2 items-end gap-1 rounded-md border border-white/10 bg-[#09090B]/75 px-2.5 py-1 backdrop-blur-sm"
        >
          {eqHeights.map((factor, idx) => {
            const levelBoost = Math.max(0.22, clampedLevel);
            const barHeight = Math.round(6 + factor * levelBoost * 18);
            return (
              <span
                key={idx}
                className={`w-1 rounded-full transition-[height] duration-75 ${
                  isListening ? 'bg-red-400' : 'bg-emerald-400'
                }`}
                style={{ height: `${barHeight}px` }}
              />
            );
          })}
        </div>
      )}

      {greetingBanner && (
        <motion.div
          initial={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="pointer-events-none absolute inset-x-3 top-2.5 flex items-center justify-between gap-2 rounded-lg border border-[#D4AF37]/45 bg-[#09090B]/80 px-3 py-1.5 backdrop-blur-md"
        >
          <span className="truncate font-display text-xs font-semibold text-[#FCD34D]">
            {greetingBanner}
          </span>
          <span className="shrink-0 font-mono text-[9px] uppercase tracking-wider text-sky-300">
            Online
          </span>
        </motion.div>
      )}

      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 px-4 py-2 text-[11px]">
        <span className="truncate font-medium text-[#FAFAFA]">OMNI CORE Autonomous Unit</span>
        <span className={`shrink-0 whitespace-nowrap font-mono ${statusAccent}`}>
          {statusText}
        </span>
      </div>
    </motion.div>
  );
}
