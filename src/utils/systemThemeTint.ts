export type SystemTintId =
  | 'golden-obsidian'
  | 'sapphire-gold'
  | 'emerald-crown'
  | 'rose-titanium';

export interface SystemTintPreset {
  id: SystemTintId;
  label: string;
  shortLabel: string;
  swatchHex: string;
  swatchClass: string;
  secondaryHex: string;
  bgBase: string;
  auraTopLeft: string;
  auraTopRight: string;
  auraBottom: string;
  accentHex: string;
  accentSoft: string;
  threeCrystalHex: number;
  threeRimHex: number;
  threeFogHex: number;
}

export const SYSTEM_TINT_PRESETS: SystemTintPreset[] = [
  {
    id: 'golden-obsidian',
    label: '24K Sovereign Gold & Pearl',
    shortLabel: '24K Gold',
    swatchHex: '#FCD34D',
    swatchClass: 'bg-[#FCD34D]',
    secondaryHex: '#FFFFFF',
    bgBase: '#07080D',
    auraTopLeft: 'rgba(252, 211, 77, 0.16)',
    auraTopRight: 'rgba(255, 255, 255, 0.08)',
    auraBottom: 'rgba(212, 175, 55, 0.12)',
    accentHex: '#D4AF37',
    accentSoft: 'rgba(212, 175, 55, 0.28)',
    threeCrystalHex: 0xfcd34d,
    threeRimHex: 0xfff8e1,
    threeFogHex: 0x07080d,
  },
  {
    id: 'sapphire-gold',
    label: 'Royal Sapphire & Gold',
    shortLabel: 'Sapphire',
    swatchHex: '#38BDF8',
    swatchClass: 'bg-[#38BDF8]',
    secondaryHex: '#FCD34D',
    bgBase: '#060A14',
    auraTopLeft: 'rgba(56, 189, 248, 0.18)',
    auraTopRight: 'rgba(252, 211, 77, 0.14)',
    auraBottom: 'rgba(59, 130, 246, 0.13)',
    accentHex: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.26)',
    threeCrystalHex: 0x38bdf8,
    threeRimHex: 0xfcd34d,
    threeFogHex: 0x060a14,
  },
  {
    id: 'emerald-crown',
    label: 'Emerald Reserve & Gold',
    shortLabel: 'Emerald',
    swatchHex: '#34D399',
    swatchClass: 'bg-[#34D399]',
    secondaryHex: '#FCD34D',
    bgBase: '#060D0B',
    auraTopLeft: 'rgba(52, 211, 153, 0.17)',
    auraTopRight: 'rgba(252, 211, 77, 0.13)',
    auraBottom: 'rgba(16, 185, 129, 0.12)',
    accentHex: '#34D399',
    accentSoft: 'rgba(52, 211, 153, 0.26)',
    threeCrystalHex: 0x34d399,
    threeRimHex: 0xfcd34d,
    threeFogHex: 0x060d0b,
  },
  {
    id: 'rose-titanium',
    label: 'Champagne Rose & Titanium',
    shortLabel: 'Champagne',
    swatchHex: '#FDA4AF',
    swatchClass: 'bg-[#FDA4AF]',
    secondaryHex: '#FDE68A',
    bgBase: '#0B070C',
    auraTopLeft: 'rgba(251, 113, 133, 0.16)',
    auraTopRight: 'rgba(253, 230, 138, 0.14)',
    auraBottom: 'rgba(244, 114, 182, 0.11)',
    accentHex: '#FDA4AF',
    accentSoft: 'rgba(251, 113, 133, 0.25)',
    threeCrystalHex: 0xfda4af,
    threeRimHex: 0xfef3c7,
    threeFogHex: 0x0b070c,
  },
];

const STORAGE_KEY = 'smartforx_system_tint_v1';
export const SYSTEM_TINT_EVENT = 'smartforx:system-tint-changed';

export function getSystemTintPreset(id?: string | null): SystemTintPreset {
  return SYSTEM_TINT_PRESETS.find((p) => p.id === id) ?? SYSTEM_TINT_PRESETS[0];
}

export function getStoredSystemTintId(): SystemTintId {
  try {
    if (typeof window === 'undefined') return 'golden-obsidian';
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return getSystemTintPreset(raw).id;
  } catch {
    return 'golden-obsidian';
  }
}

export function applySystemTint(id: SystemTintId): SystemTintPreset {
  const preset = getSystemTintPreset(id);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.style.setProperty('--sfx-bg-base', preset.bgBase);
    root.style.setProperty('--sfx-aura-1', preset.auraTopLeft);
    root.style.setProperty('--sfx-aura-2', preset.auraTopRight);
    root.style.setProperty('--sfx-aura-3', preset.auraBottom);
    root.style.setProperty('--sfx-accent', preset.accentHex);
    root.style.setProperty('--sfx-accent-soft', preset.accentSoft);
  }
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, preset.id);
      window.dispatchEvent(new CustomEvent(SYSTEM_TINT_EVENT, { detail: preset }));
    }
  } catch {
    // Non-fatal
  }
  return preset;
}
