import { useEffect, useRef, useState } from 'react';
import {
  Download,
  FileCode2,
  Fingerprint,
  ImagePlus,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { BrandLogoAnimationStyle, BrandLogoConfig } from '../types';
import { collectFingerprintAssertion } from '../utils/biometricAndVoice';
import {
  BR_PRESET_IMAGES,
  DEFAULT_BR_CREST_IMAGE,
  getCachedBrandLogoConfig,
  saveBrandLogoConfig,
} from '../utils/brandLogoConfig';
import { getInMemoryFpPermission } from '../utils/ownerAuthMemory';
import { downloadPrivateFile } from '../utils/qrAndExport';
import { buildCleanBrandHtml, drawLiquidGoldCardToCanvas } from './OfficialBrandCard';
import SmartforxLogo, { AnimatedBrEmblem } from './SmartforxLogo';

interface LogoCustomizerModalProps {
  isOpen: boolean;
  boardToken: string | null;
  onClose: () => void;
}

const ANIMATION_PRESETS: { id: BrandLogoAnimationStyle; label: string; detail: string }[] = [
  { id: 'liquid-shimmer', label: 'Liquid Gold Sheen', detail: 'Sweeping metallic glint' },
  { id: 'orbital-pulse', label: 'Orbital Pulse Glow', detail: 'Breathing beacon ring' },
  { id: 'cyber-scan', label: 'Laser Scan Sweep', detail: 'Vertical optic beam' },
  { id: 'royal-float', label: 'Royal Float', detail: 'Smooth hovering crest' },
  { id: 'none', label: 'Static Crest', detail: 'Zero motion effects' },
];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > 1_400_000) {
      reject(new Error('Image file must be under 1.4 MB. Please choose a smaller PNG, JPG, WebP, or GIF.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.readAsDataURL(file);
  });
}

export default function LogoCustomizerModal({ isOpen, boardToken, onClose }: LogoCustomizerModalProps) {
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [animImageUrl, setAnimImageUrl] = useState<string>('');
  const [animationStyle, setAnimationStyle] = useState<BrandLogoAnimationStyle>('liquid-shimmer');
  const [brImageUrl, setBrImageUrl] = useState<string>(DEFAULT_BR_CREST_IMAGE);
  const [brAnimationStyle, setBrAnimationStyle] = useState<BrandLogoAnimationStyle>('liquid-shimmer');
  const [ownerDisplayName, setOwnerDisplayName] = useState<string | null>(null);

  const [showEmergencyFallback, setShowEmergencyFallback] = useState(false);
  const [emergencyCode, setEmergencyCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const logoFileRef = useRef<HTMLInputElement | null>(null);
  const brFileRef = useRef<HTMLInputElement | null>(null);
  const animFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const current = getCachedBrandLogoConfig();
    setLogoUrl(current.logoImageUrl || '');
    setAnimImageUrl(current.animationImageUrl || '');
    setAnimationStyle(current.animationStyle || 'liquid-shimmer');
    setBrImageUrl(current.brImageUrl || DEFAULT_BR_CREST_IMAGE);
    setBrAnimationStyle(current.brAnimationStyle || 'liquid-shimmer');
    setOwnerDisplayName(current.ownerDisplayName || null);
    setEmergencyCode('');
    setShowEmergencyFallback(false);
    setFeedback(null);
  }, [isOpen]);

  if (!isOpen || !boardToken) return null;

  const previewConfig: BrandLogoConfig = {
    logoImageUrl: logoUrl.trim() || null,
    animationImageUrl: animImageUrl.trim() || null,
    animationStyle,
    brImageUrl: brImageUrl.trim() || DEFAULT_BR_CREST_IMAGE,
    brAnimationStyle,
    updatedAt: '',
    lockedToOwner: true,
    ownerDisplayName,
  };

  const handleUploadLogoFile = async (file: File | undefined) => {
    if (!file) return;
    setFeedback(null);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setLogoUrl(dataUrl);
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load logo image.' });
    }
  };

  const handleUploadBrFile = async (file: File | undefined) => {
    if (!file) return;
    setFeedback(null);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setBrImageUrl(dataUrl);
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load BR emblem image.' });
    }
  };

  const handleUploadAnimFile = async (file: File | undefined) => {
    if (!file) return;
    setFeedback(null);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setAnimImageUrl(dataUrl);
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load animation image.' });
    }
  };

  const submitWithOwnerProof = async (payload: {
    logoImageUrl: string | null;
    animationImageUrl: string | null;
    animationStyle: BrandLogoAnimationStyle;
    brImageUrl: string | null;
    brAnimationStyle: BrandLogoAnimationStyle;
  }) => {
    const cachedFp = getInMemoryFpPermission();
    const passcode = emergencyCode.trim();

    try {
      return await saveBrandLogoConfig(
        {
          ...payload,
          fpPermissionToken: cachedFp.token,
          currentPasscode: passcode || undefined,
        },
        boardToken,
      );
    } catch (err) {
      const typedErr = err as Error & { requiresFingerprint?: boolean; status?: number };
      if (typedErr.status === 401 && typedErr.requiresFingerprint && !passcode) {
        const fingerprintAssertion = await collectFingerprintAssertion(boardToken);
        return await saveBrandLogoConfig(
          {
            ...payload,
            fingerprintAssertion,
          },
          boardToken,
        );
      }
      throw err;
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const saved = await submitWithOwnerProof({
        logoImageUrl: logoUrl.trim() || null,
        animationImageUrl: animImageUrl.trim() || null,
        animationStyle,
        brImageUrl: brImageUrl.trim() || DEFAULT_BR_CREST_IMAGE,
        brAnimationStyle,
      });
      if (saved.ownerDisplayName) {
        setOwnerDisplayName(saved.ownerDisplayName);
      }
      setEmergencyCode('');
      setFeedback({
        type: 'success',
        text: 'Saved live across the entire platform & locked exclusively to you as Verified Owner.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save logo settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await submitWithOwnerProof({
        logoImageUrl: null,
        animationImageUrl: null,
        animationStyle: 'liquid-shimmer',
        brImageUrl: DEFAULT_BR_CREST_IMAGE,
        brAnimationStyle: 'liquid-shimmer',
      });
      setLogoUrl('');
      setAnimImageUrl('');
      setAnimationStyle('liquid-shimmer');
      setBrImageUrl(DEFAULT_BR_CREST_IMAGE);
      setBrAnimationStyle('liquid-shimmer');
      setEmergencyCode('');
      setFeedback({
        type: 'success',
        text: 'Restored default 24k Liquid Gold Crest, Animated BR Royal Emblem, and motion effects.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to reset logo settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logo-customizer-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#D4AF37]/40 bg-[#111114] p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
              <Lock className="h-3.5 w-3.5" />
              <span>Private Owner Only · Brand &amp; BR Animation Studio</span>
            </p>
            <h2 id="logo-customizer-title" className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">
              Logo Images, Animated BR Emblem &amp; Motion Effects
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close logo studio"
            className="rounded-lg border border-white/15 p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Strict Owner-Exclusive Protection Banner */}
        <div className="flex items-start gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <div className="space-y-0.5">
            <p className="font-semibold text-emerald-200">
              Locked Exclusively to Verified Owner{ownerDisplayName ? ` (${ownerDisplayName})` : ''} · No One Else Can Edit
            </p>
            <p className="text-[#D4D4D8]">
              Once you claim Owner status, all logos, animated BR corner emblems, and motion styles are cryptographically restricted to your Owner session and Fingerprint confirmation. Public visitors and other operators can never modify them.
            </p>
          </div>
        </div>

        {/* Live Animated Dual Preview: Main Logo + Animated BR Crest */}
        <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-[#D4AF37]/30 bg-[#09090B] p-5 sm:flex-row">
          <div className="flex items-center gap-4">
            <SmartforxLogo size={72} tone="gold" previewConfig={previewConfig} />
            <div className="flex flex-col items-center gap-1">
              <AnimatedBrEmblem size={56} rounded="xl" previewConfig={previewConfig} />
              <span className="font-mono text-[9px] uppercase tracking-wider text-[#D4AF37]">BR Emblem</span>
            </div>
            <div>
              <p className="font-display text-base font-bold text-[#FAFAFA]">SMARTFORX INTELLIGENT</p>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
                C.E.O THE FOUNDER
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                Applies live to Splash Gate, Header, Hero, Brand Cards &amp; Owner Console.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                const dataUrl = drawLiquidGoldCardToCanvas('clean-poster');
                if (!dataUrl) return;
                downloadPrivateFile({
                  filename: 'SMARTFORX-Clean-Brand-Card.png',
                  content: dataUrl,
                  mimeType: 'image/png',
                  title: 'Brand Card Poster PNG',
                  format: 'png',
                  sourceRoute: 'activity',
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Brand PNG</span>
            </button>
            <button
              type="button"
              onClick={() => {
                downloadPrivateFile({
                  filename: 'clean-brand.html',
                  content: buildCleanBrandHtml(),
                  mimeType: 'text/html;charset=utf-8',
                  title: 'Brand Card Clean HTML',
                  format: 'html',
                  sourceRoute: 'activity',
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
            >
              <FileCode2 className="h-3.5 w-3.5" />
              <span>Save Brand (.html)</span>
            </button>
          </div>
        </div>

        {/* 1. Primary Logo Image Upload / URL */}
        <div className="space-y-2 rounded-xl border border-white/10 bg-[#09090B] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="custom-logo-url" className="text-xs font-semibold text-[#FAFAFA]">
              1. Main App Logo Image (Upload from Device or Paste HTTPS URL)
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={logoFileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  void handleUploadLogoFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => logoFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Logo Image</span>
              </button>
              {logoUrl && (
                <button
                  type="button"
                  onClick={() => setLogoUrl('')}
                  className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                >
                  Use Default Crest
                </button>
              )}
            </div>
          </div>
          <input
            id="custom-logo-url"
            type="text"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="Leave empty for Liquid Gold Crest, or paste https://... image URL"
            className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        {/* 2. Animated BR Corner Crest Image (Replaces static BR / BOSS text) */}
        <div className="space-y-3 rounded-xl border border-[#D4AF37]/30 bg-[#09090B] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="custom-br-url" className="text-xs font-semibold text-[#FAFAFA]">
              2. BR Animated Emblem Image (Curated Gold Crests, Device Upload, or HTTPS URL)
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={brFileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  void handleUploadBrFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => brFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload BR Image</span>
              </button>
              {brImageUrl !== DEFAULT_BR_CREST_IMAGE && (
                <button
                  type="button"
                  onClick={() => setBrImageUrl(DEFAULT_BR_CREST_IMAGE)}
                  className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                >
                  Default BR Crest
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            {BR_PRESET_IMAGES.map((preset) => {
              const selected = brImageUrl === preset.url;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setBrImageUrl(preset.url)}
                  className={`flex items-center gap-2.5 rounded-lg border p-2 text-left transition-colors ${
                    selected
                      ? 'border-[#D4AF37] bg-[#D4AF37]/15'
                      : 'border-white/10 bg-[#111114] hover:border-white/25'
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 shrink-0 rounded-md border border-[#D4AF37]/40 object-cover"
                  />
                  <div className="min-w-0">
                    <p className={`truncate text-[11px] font-semibold ${selected ? 'text-[#D4AF37]' : 'text-[#FAFAFA]'}`}>
                      {preset.label}
                    </p>
                    <p className="truncate text-[10px] text-[#A1A1AA]">{preset.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <input
            id="custom-br-url"
            type="text"
            value={brImageUrl}
            onChange={(e) => setBrImageUrl(e.target.value)}
            placeholder="Paste custom BR animated image URL or upload from device"
            className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
          />

          <div className="space-y-1.5 pt-1">
            <p className="text-[11px] font-semibold text-[#D4D4D8]">BR Emblem Animation Effect</p>
            <div className="flex flex-wrap gap-1.5">
              {ANIMATION_PRESETS.map((preset) => {
                const selected = brAnimationStyle === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setBrAnimationStyle(preset.id)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-[#D4AF37] bg-[#D4AF37] font-semibold text-[#09090B]'
                        : 'border-white/10 bg-[#111114] text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. Logo Animation Image Overlay */}
        <div className="space-y-2 rounded-xl border border-white/10 bg-[#09090B] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="custom-anim-url" className="text-xs font-semibold text-[#FAFAFA]">
              3. Logo &amp; BR Motion Aura Overlay (GIF, WebP, PNG)
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={animFileRef}
                type="file"
                accept="image/gif,image/webp,image/png,image/jpeg,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  void handleUploadAnimFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => animFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>Upload Animation Image</span>
              </button>
              {animImageUrl && (
                <button
                  type="button"
                  onClick={() => setAnimImageUrl('')}
                  className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                >
                  Clear Overlay
                </button>
              )}
            </div>
          </div>
          <input
            id="custom-anim-url"
            type="text"
            value={animImageUrl}
            onChange={(e) => setAnimImageUrl(e.target.value)}
            placeholder="Optional: paste HTTPS GIF/WebP shimmer URL or upload from device"
            className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        {/* 4. Main Logo Motion Effect */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[#FAFAFA]">4. Main Logo Motion Animation Effect</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {ANIMATION_PRESETS.map((preset) => {
              const selected = animationStyle === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAnimationStyle(preset.id)}
                  className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    selected
                      ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FAFAFA]'
                      : 'border-white/10 bg-[#09090B] text-[#A1A1AA] hover:border-white/25'
                  }`}
                >
                  <p className={`text-xs font-semibold ${selected ? 'text-[#D4AF37]' : 'text-[#FAFAFA]'}`}>
                    {preset.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#A1A1AA]">{preset.detail}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Emergency Text Passcode Fallback */}
        <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
          <button
            type="button"
            onClick={() => setShowEmergencyFallback((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#A1A1AA] hover:text-[#D4AF37]"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>
              {showEmergencyFallback
                ? 'Hide Emergency Text Fallback (Using Owner Fingerprint)'
                : 'Hardware fingerprint unavailable? Use Emergency Text Passcode'}
            </span>
          </button>
          {showEmergencyFallback && (
            <input
              type="password"
              value={emergencyCode}
              onChange={(e) => setEmergencyCode(e.target.value)}
              placeholder="Enter Owner Emergency Text Passcode..."
              className="mt-2.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
            />
          )}
        </div>

        {feedback && (
          <div
            className={`rounded-lg border p-3 text-xs ${
              feedback.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-red-500/40 bg-red-500/10 text-red-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <button
            type="button"
            disabled={saving}
            onClick={handleResetDefault}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#FAFAFA] disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset to Liquid Gold Default</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
            >
              Close
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
            >
              <Fingerprint className="h-3.5 w-3.5" />
              <span>{saving ? 'Verifying & Saving...' : 'Save Logo & BR Animations'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
