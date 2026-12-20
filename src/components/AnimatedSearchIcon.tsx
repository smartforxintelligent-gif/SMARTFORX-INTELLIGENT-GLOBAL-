import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Search } from 'lucide-react';
import { ASSETS } from '../data/smartforxData';

interface AnimatedSearchIconProps {
  size?: 'sm' | 'md' | 'lg';
  active?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-6 w-6 rounded-md',
  md: 'h-7 w-7 rounded-md',
  lg: 'h-9 w-9 rounded-lg',
};

export default function AnimatedSearchIcon({
  size = 'sm',
  active = false,
  className = '',
}: AnimatedSearchIconProps) {
  const [hasError, setHasError] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  if (hasError) {
    return (
      <span
        className={`inline-flex items-center justify-center border border-[#D4AF37]/40 bg-[#09090B] ${SIZE_CLASSES[size]} ${className}`}
      >
        <Search className="h-3.5 w-3.5 text-[#D4AF37]" />
      </span>
    );
  }

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden border bg-[#09090B] ${
        active ? 'border-[#D4AF37]' : 'border-[#D4AF37]/45'
      } ${SIZE_CLASSES[size]} ${className}`}
    >
      <motion.img
        src={ASSETS.iconSearchGold}
        alt=""
        aria-hidden="true"
        draggable={false}
        onError={() => setHasError(true)}
        animate={
          prefersReducedMotion
            ? undefined
            : {
                scale: active ? [1.08, 1.18, 1.08] : [1.05, 1.12, 1.05],
                rotate: active ? [0, -9, 8, 0] : [0, -5, 5, 0],
              }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : {
                duration: active ? 1.8 : 3.4,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
        className="h-full w-full object-cover brightness-110 contrast-110"
      />
      {!prefersReducedMotion && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#FCD34D]/30 to-transparent sfx-anim-specular"
        />
      )}
    </span>
  );
}
