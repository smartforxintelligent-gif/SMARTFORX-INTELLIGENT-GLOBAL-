import type { BrandLogoAnimationStyle, BrandLogoConfig } from '../types';
import { getInMemoryFpPermission, setInMemoryFpPermission } from './ownerAuthMemory';

const STORAGE_KEY = 'smartforx_brand_logo_v2';

export const DEFAULT_BR_CREST_IMAGE = '/src/assets/images/brand_crest_royal_emblem_1796719941658.jpg';

export const BR_PRESET_IMAGES: { id: string; label: string; subtitle: string; url: string }[] = [
  {
    id: 'royal-shield',
    label: '24k Royal Crown Crest',
    subtitle: 'Faceted brass & obsidian shield',
    url: '/src/assets/images/brand_crest_royal_emblem_1796719941658.jpg',
  },
  {
    id: 'aureole-seal',
    label: 'Liquid Gold Orbital Seal',
    subtitle: 'Molten ring & dark diamond core',
    url: '/src/assets/images/brand_crest_aureole_seal_1796719942113.jpg',
  },
  {
    id: 'botanical-laurel',
    label: 'Sovereign Laurel Emblem',
    subtitle: 'Brushed gold botanical medallion',
    url: '/src/assets/images/brand_crest_botanical_crest_1796719941636.jpg',
  },
];

export const DEFAULT_BRAND_LOGO_CONFIG: BrandLogoConfig = {
  logoImageUrl: null,
  animationImageUrl: null,
  animationStyle: 'liquid-shimmer',
  brImageUrl: DEFAULT_BR_CREST_IMAGE,
  brAnimationStyle: 'liquid-shimmer',
  updatedAt: '',
  lockedToOwner: true,
  ownerDisplayName: null,
};

let memoryLogoConfig: BrandLogoConfig | null = null;
let serverSyncStarted = false;

function normalizeAnimStyle(raw: unknown): BrandLogoAnimationStyle {
  return raw === 'liquid-shimmer' ||
    raw === 'orbital-pulse' ||
    raw === 'cyber-scan' ||
    raw === 'royal-float' ||
    raw === 'none'
    ? raw
    : 'liquid-shimmer';
}

export function getCachedBrandLogoConfig(): BrandLogoConfig {
  if (memoryLogoConfig) return memoryLogoConfig;
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<BrandLogoConfig>;
        memoryLogoConfig = {
          logoImageUrl: typeof parsed.logoImageUrl === 'string' ? parsed.logoImageUrl : null,
          animationImageUrl: typeof parsed.animationImageUrl === 'string' ? parsed.animationImageUrl : null,
          animationStyle: normalizeAnimStyle(parsed.animationStyle),
          brImageUrl: typeof parsed.brImageUrl === 'string' ? parsed.brImageUrl : DEFAULT_BR_CREST_IMAGE,
          brAnimationStyle: normalizeAnimStyle(parsed.brAnimationStyle),
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
          lockedToOwner: typeof parsed.lockedToOwner === 'boolean' ? parsed.lockedToOwner : true,
          ownerDisplayName: typeof parsed.ownerDisplayName === 'string' ? parsed.ownerDisplayName : null,
        };
        return memoryLogoConfig;
      }
    } catch {
      // Ignore storage read error
    }
  }
  return DEFAULT_BRAND_LOGO_CONFIG;
}

function broadcastLogoUpdate(config: BrandLogoConfig): void {
  memoryLogoConfig = config;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore quota exceeded
    }
    window.dispatchEvent(new CustomEvent<BrandLogoConfig>('smartforx:logo-updated', { detail: config }));
  }
}

export async function syncBrandLogoFromServer(force = false): Promise<BrandLogoConfig> {
  if (serverSyncStarted && !force && memoryLogoConfig) {
    return memoryLogoConfig;
  }
  serverSyncStarted = true;
  try {
    const res = await fetch('/api/brand/logo');
    const data = await res.json();
    if (res.ok && data?.brandLogo) {
      const next: BrandLogoConfig = {
        logoImageUrl: typeof data.brandLogo.logoImageUrl === 'string' ? data.brandLogo.logoImageUrl : null,
        animationImageUrl:
          typeof data.brandLogo.animationImageUrl === 'string' ? data.brandLogo.animationImageUrl : null,
        animationStyle: normalizeAnimStyle(data.brandLogo.animationStyle),
        brImageUrl:
          typeof data.brandLogo.brImageUrl === 'string'
            ? data.brandLogo.brImageUrl
            : DEFAULT_BR_CREST_IMAGE,
        brAnimationStyle: normalizeAnimStyle(data.brandLogo.brAnimationStyle),
        updatedAt: typeof data.brandLogo.updatedAt === 'string' ? data.brandLogo.updatedAt : new Date().toISOString(),
        lockedToOwner: Boolean(data.brandLogo.lockedToOwner),
        ownerDisplayName:
          typeof data.brandLogo.ownerDisplayName === 'string' ? data.brandLogo.ownerDisplayName : null,
      };
      broadcastLogoUpdate(next);
      return next;
    }
  } catch {
    // Non-fatal
  }
  return getCachedBrandLogoConfig();
}

export async function saveBrandLogoConfig(
  input: {
    logoImageUrl: string | null;
    animationImageUrl: string | null;
    animationStyle: BrandLogoAnimationStyle;
    brImageUrl: string | null;
    brAnimationStyle: BrandLogoAnimationStyle;
    fingerprintAssertion?: unknown;
    currentPasscode?: string;
    fpPermissionToken?: string | null;
  },
  boardToken: string | null,
): Promise<BrandLogoConfig> {
  if (!boardToken) {
    throw new Error('Owner Lock Active: Only the authenticated Account Owner can modify logos or animations.');
  }
  const activeFpToken = input.fpPermissionToken ?? getInMemoryFpPermission().token;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${boardToken}`,
  };
  if (activeFpToken) {
    headers['x-fp-permission-token'] = activeFpToken;
  }

  const res = await fetch('/api/brand/logo', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      logoImageUrl: input.logoImageUrl,
      animationImageUrl: input.animationImageUrl,
      animationStyle: input.animationStyle,
      brImageUrl: input.brImageUrl,
      brAnimationStyle: input.brAnimationStyle,
      ...(activeFpToken ? { fpPermissionToken: activeFpToken } : {}),
      ...(input.fingerprintAssertion ? { fingerprintAssertion: input.fingerprintAssertion } : {}),
      ...(input.currentPasscode ? { currentPasscode: input.currentPasscode } : {}),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error || 'Could not save brand logo and animation settings.') as Error & {
      requiresFingerprint?: boolean;
      status?: number;
    };
    err.requiresFingerprint = Boolean(data?.requiresFingerprint);
    err.status = res.status;
    throw err;
  }
  if (typeof data?.fpPermissionToken === 'string' && typeof data?.fpPermissionExpiresAt === 'number') {
    setInMemoryFpPermission(data.fpPermissionToken, data.fpPermissionExpiresAt);
  }
  const saved: BrandLogoConfig = data.brandLogo as BrandLogoConfig;
  broadcastLogoUpdate(saved);
  return saved;
}

export function openLogoCustomizerModal(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('smartforx:open-logo-customizer'));
  }
}
