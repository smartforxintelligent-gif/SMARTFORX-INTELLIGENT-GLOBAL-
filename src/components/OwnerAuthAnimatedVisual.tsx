import { useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { Fingerprint, KeyRound, MessageSquareWarning } from 'lucide-react';
import { ASSETS } from '../data/smartforxData';

interface OwnerAuthAnimatedVisualProps {
  mode?: 'fingerprint' | 'emergency';
  isScanning?: boolean;
  isSuccess?: boolean;
  compact?: boolean;
  headline?: string;
  statusLabel?: string;
}

export default function OwnerAuthAnimatedVisual({
  mode = 'fingerprint',
  isScanning = false,
  isSuccess = false,
  compact = false,
  headline,
  statusLabel,
}: OwnerAuthAnimatedVisualProps) {
  const [imgError, setImgError] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const smoothX = useSpring(pointerX, { stiffness: 170, damping: 24, mass: 0.5 });
  const smoothY = useSpring(pointerY, { stiffness: 170, damping: 24, mass: 0.5 });

  const tiltRotateY = useTransform(smoothX, [0, 1], [-4, 4]);
  const tiltRotateX = useTransform(smoothY, [0, 1], [4, -4]);
  const spotlightX = useTransform(smoothX, [0, 1], ['0%', '100%']);
  const spotlightY = useTransform(smoothY, [0, 1], ['0%', '100%']);
  const spotlightBg = useMotionTemplate`radial-gradient(260px circle at ${spotlightX} ${spotlightY}, rgba(212, 175, 55, 0.24), transparent 65%)`;

  const isEmergency = mode === 'emergency';
  const imgSrc = ASSETS.fingerprintScanner;
  const imgAlt = isEmergency
    ? 'Emergency Text Owner recovery security backup panel'
    : 'Illuminated hardware biometric fingerprint scanner embedded in dark obsidian glass with gold light wave';

  const defaultHeadline = isEmergency
    ? 'Emergency Text Recovery Gate'
    : 'Hardware Fingerprint Sensor (Only Me)';
  const defaultStatus = isSuccess
    ? 'Verified'
    : isEmergency
      ? 'Fallback Active'
      : isScanning
        ? 'Scanning Print'
        : 'Sensor Armed';

  const statusColorClass = isSuccess
    ? 'text-emerald-300'
    : isEmergency
      ? 'text-amber-300'
      : isScanning
        ? 'text-[#F3D574]'
        : 'text-[#D4AF37]';

  const ringStroke = isSuccess
    ? 'rgba(52,211,153,0.72)'
    : isEmergency
      ? 'rgba(251,191,36,0.68)'
      : 'rgba(212,175,55,0.58)';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || compact) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerX.set((e.clientX - rect.left) / rect.width);
    pointerY.set((e.clientY - rect.top) / rect.height);
  };

  const handlePointerLeave = () => {
    pointerX.set(0.5);
    pointerY.set(0.5);
  };

  return (
    <motion.div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        prefersReducedMotion || compact
          ? undefined
          : {
              transformPerspective: 900,
              rotateX: tiltRotateX,
              rotateY: tiltRotateY,
            }
      }
      className={`group relative w-full overflow-hidden rounded-xl border ${
        isEmergency ? 'border-amber-400/35' : 'border-[#D4AF37]/30'
      } bg-[#09090B] text-left will-change-transform ${compact ? 'h-28' : 'h-40 sm:h-44'}`}
    >
      {imgError ? (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#18181D] via-[#111114] to-[#09090B] px-4 text-center">
          {isEmergency ? (
            <MessageSquareWarning className="h-7 w-7 text-amber-400" />
          ) : (
            <Fingerprint className="h-7 w-7 text-[#D4AF37]" />
          )}
          <p className="mt-1.5 text-xs font-medium text-[#FAFAFA]">{headline || defaultHeadline}</p>
        </div>
      ) : (
        <motion.img
          src={imgSrc}
          alt={imgAlt}
          referrerPolicy="no-referrer"
          loading="eager"
          onError={() => setImgError(true)}
          className={`h-full w-full object-cover object-center will-change-transform ${
            isEmergency ? 'opacity-45 grayscale contrast-125' : ''
          }`}
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  scale: isScanning ? [1.05, 1.12, 1.07, 1.05] : [1.02, 1.08, 1.04, 1.02],
                  x: ['0%', '-1.2%', '1.1%', '0%'],
                  y: ['0%', '-0.8%', '0.8%', '0%'],
                  rotate: [-0.2, 0.25, -0.15, -0.2],
                }
          }
          transition={
            prefersReducedMotion
              ? undefined
              : {
                  duration: isScanning ? 4.2 : 12,
                  ease: 'easeInOut',
                  repeat: Infinity,
                  repeatType: 'mirror',
                }
          }
        />
      )}

      {!prefersReducedMotion && !imgError && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(212,175,55,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(212,175,55,0.16) 1px, transparent 1px)',
              backgroundSize: compact ? '26px 26px' : '34px 34px',
            }}
          />
          {!compact && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{ background: spotlightBg }}
            />
          )}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#D4AF37]/16 to-transparent"
            initial={{ x: '-110%' }}
            animate={{ x: ['-110%', '135%'] }}
            transition={{
              duration: isScanning ? 2.1 : 4.8,
              repeat: Infinity,
              repeatDelay: isScanning ? 0.6 : 3.2,
              ease: 'easeInOut',
            }}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <motion.svg
              viewBox="0 0 180 180"
              className={compact ? 'h-24 w-24 opacity-90' : 'h-36 w-36 opacity-90'}
            >
              <motion.circle
                cx="90"
                cy="90"
                r="74"
                fill="none"
                stroke={ringStroke}
                strokeWidth="1.2"
                strokeDasharray="12 8 3 8"
                style={{ transformOrigin: '90px 90px' }}
                animate={{ rotate: 360 }}
                transition={{
                  duration: isScanning ? 5 : 22,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />
              <motion.circle
                cx="90"
                cy="90"
                r="55"
                fill="none"
                stroke="rgba(250,250,250,0.26)"
                strokeWidth="1"
                strokeDasharray="2 5"
                style={{ transformOrigin: '90px 90px' }}
                animate={{ rotate: -360 }}
                transition={{
                  duration: isScanning ? 3.6 : 14,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />
              <motion.circle
                cx="90"
                cy="90"
                r="36"
                fill="none"
                stroke={isSuccess ? 'rgba(52,211,153,0.85)' : ringStroke}
                strokeWidth={isScanning || isSuccess ? '2' : '1.25'}
                style={{ transformOrigin: '90px 90px' }}
                animate={{
                  scale: isScanning ? [0.92, 1.12, 0.92] : [0.97, 1.03, 0.97],
                  opacity: isScanning ? [0.5, 1, 0.5] : [0.45, 0.85, 0.45],
                }}
                transition={{
                  duration: isScanning ? 1.1 : 3.2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            </motion.svg>
          </div>

          <motion.div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-3 h-[2px] bg-gradient-to-r from-transparent ${
              isSuccess
                ? 'via-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.75)]'
                : isEmergency
                  ? 'via-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.68)]'
                  : 'via-[#D4AF37] shadow-[0_0_14px_rgba(212,175,55,0.68)]'
            } to-transparent`}
            initial={{ top: '12%' }}
            animate={{ top: ['12%', '84%', '12%'] }}
            transition={{
              duration: isScanning ? 1.4 : 3.8,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />

          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-2 w-[1.5px] bg-gradient-to-b from-transparent via-[#D4AF37]/55 to-transparent"
            initial={{ left: '15%' }}
            animate={{ left: ['15%', '85%', '15%'] }}
            transition={{
              duration: isScanning ? 2.2 : 5.6,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        </>
      )}

      {!prefersReducedMotion && !imgError && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-2.5">
          <span className="absolute left-0 top-0 h-2.5 w-2.5 border-l border-t border-[#D4AF37]/65" />
          <span className="absolute right-0 top-0 h-2.5 w-2.5 border-r border-t border-[#D4AF37]/65" />
          <span className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b border-l border-[#D4AF37]/65" />
          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 border-b border-r border-[#D4AF37]/65" />
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/25 to-transparent"
      />

      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 border-t border-white/10 bg-[#09090B]/70 px-3.5 py-1.5 backdrop-blur-xs text-[11px]">
        <span className="inline-flex items-center gap-1.5 truncate font-medium text-[#FAFAFA]">
          {isEmergency ? (
            <KeyRound className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          ) : (
            <Fingerprint className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
          )}
          <span className="truncate">{headline || defaultHeadline}</span>
        </span>
        <span className={`shrink-0 whitespace-nowrap font-mono tabular-nums ${statusColorClass}`}>
          {statusLabel || defaultStatus}
        </span>
      </div>
    </motion.div>
  );
}
