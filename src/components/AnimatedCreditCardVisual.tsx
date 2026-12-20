import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CreditCard } from 'lucide-react';
import { ASSETS } from '../data/smartforxData';

interface AnimatedCreditCardVisualProps {
  imageSrc?: string;
  title?: string;
  subtitle?: string;
  amountLabel?: string;
  compact?: boolean;
  className?: string;
}

export default function AnimatedCreditCardVisual({
  imageSrc = ASSETS.creditCardGoldObsidian,
  title = 'SMARTFORX Executive Credit Card',
  subtitle = '24K Gold & Obsidian · Contactless Encrypted',
  amountLabel,
  compact = false,
  className = '',
}: AnimatedCreditCardVisualProps) {
  const [hasError, setHasError] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? undefined : { opacity: 0, y: 6 }}
      animate={
        prefersReducedMotion
          ? { opacity: 1, y: 0 }
          : {
              opacity: 1,
              y: [0, -4, 0],
            }
      }
      transition={
        prefersReducedMotion
          ? undefined
          : {
              opacity: { duration: 0.25 },
              y: { duration: 4.2, repeat: Infinity, ease: 'easeInOut' },
            }
      }
      className={`group relative overflow-hidden rounded-xl border border-[#FCD34D]/55 bg-[#09090B] shadow-[0_12px_36px_rgba(252,211,77,0.18)] ${
        compact ? 'h-28 sm:h-32' : 'aspect-[16/9] max-h-[250px]'
      } ${className}`}
    >
      {/* Golden-white breathing aura backdrop */}
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          animate={{ opacity: [0.35, 0.85, 0.35], scale: [1, 1.06, 1] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -inset-4 z-0 bg-gradient-to-tr from-[#FCD34D]/20 via-white/15 to-[#D4AF37]/25"
        />
      )}

      {hasError ? (
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#191610] via-[#0E0E12] to-[#1A160B] p-4 text-center">
          <CreditCard className="h-6 w-6 text-[#FCD34D]" />
          <p className="mt-1.5 text-xs font-semibold text-[#FAFAFA]">{title}</p>
        </div>
      ) : (
        <motion.img
          src={imageSrc}
          alt={title}
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  scale: [1.03, 1.08, 1.03],
                  rotate: [-0.45, 0.45, -0.45],
                }
          }
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 6.5, repeat: Infinity, ease: 'easeInOut' }
          }
          className="relative z-0 h-full w-full object-cover object-center brightness-110 contrast-110 will-change-transform"
        />
      )}

      {/* Dual Golden-White Specular Light Sweeps */}
      {!prefersReducedMotion && !hasError && (
        <>
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 z-10 w-[75%] -skew-x-12 bg-gradient-to-r from-transparent via-[#FCD34D]/30 to-transparent"
            animate={{ x: ['-40%', '260%'] }}
            transition={{
              duration: 2.6,
              repeat: Infinity,
              repeatDelay: 1.6,
              ease: 'easeInOut',
            }}
          />
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 z-10 w-[35%] -skew-x-12 bg-gradient-to-r from-transparent via-white/55 to-transparent"
            animate={{ x: ['-30%', '340%'] }}
            transition={{
              duration: 2.6,
              repeat: Infinity,
              repeatDelay: 1.6,
              delay: 0.12,
              ease: 'easeInOut',
            }}
          />
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 rounded-xl border border-white/40"
            animate={{
              opacity: [0.25, 0.85, 0.25],
              boxShadow: [
                'inset 0 0 12px rgba(252,211,77,0.18)',
                'inset 0 0 24px rgba(255,255,255,0.35)',
                'inset 0 0 12px rgba(252,211,77,0.18)',
              ],
            }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          />
        </>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#09090B]/92 via-[#09090B]/20 to-transparent"
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3">
        <div className="min-w-0">
          <p className="truncate font-display text-xs font-bold text-[#FCD34D] sm:text-sm">
            {title}
          </p>
          <p className="truncate font-mono text-[10px] text-white/90">{subtitle}</p>
        </div>
        {amountLabel && (
          <span className="shrink-0 rounded-md border border-[#FCD34D]/50 bg-white/15 px-2 py-0.5 font-mono text-[11px] font-bold text-white backdrop-blur-sm tabular-nums">
            {amountLabel}
          </span>
        )}
      </div>
    </motion.div>
  );
}
