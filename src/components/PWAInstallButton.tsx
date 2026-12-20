import { useState } from 'react';
import { Check, Copy, Download, Monitor, Share, Smartphone, Store, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { PRIVATE_BRAND_ORIGIN, getPublicOrigin } from '../utils/publicDomain';
import { copyToClipboardSafely } from '../utils/qrAndExport';

interface PWAInstallButtonProps {
  variant?: 'default' | 'compact' | 'header';
  onOpenStoreGuide?: () => void;
}

export default function PWAInstallButton({ variant = 'default', onOpenStoreGuide }: PWAInstallButtonProps) {
  const { canInstall, isInstalled, isIOS, deviceType, osName, promptInstall } = usePWAInstall();
  const [showInstructions, setShowInstructions] = useState(false);
  const [activeTab, setActiveTab] = useState<'desktop' | 'mobile' | 'stores'>(
    deviceType === 'mobile' ? 'mobile' : 'desktop',
  );
  const [copiedUrl, setCopiedUrl] = useState(false);

  const brandOrigin = getPublicOrigin() || PRIVATE_BRAND_ORIGIN;

  if (isInstalled) {
    if (variant === 'header') {
      return null;
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2 text-xs font-medium text-emerald-200">
        <Check className="h-3.5 w-3.5" />
        App Installed
      </span>
    );
  }

  const handleClick = async () => {
    if (canInstall) {
      const accepted = await promptInstall();
      if (accepted) return;
    }
    setActiveTab(deviceType === 'mobile' ? 'mobile' : 'desktop');
    setShowInstructions(true);
  };

  const handleCopyAppUrl = async () => {
    const ok = await copyToClipboardSafely(brandOrigin);
    if (ok) {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  const buttonClass =
    variant === 'compact'
      ? 'inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-amber-400/60 bg-amber-500/10 px-4 py-2 text-sm font-medium text-amber-300 transition-colors hover:bg-amber-500/20'
      : variant === 'header'
        ? 'inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/10 px-3 py-2 text-xs font-medium text-white transition-colors hover:border-amber-300 hover:text-amber-300 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]'
        : 'inline-flex items-center gap-2 rounded-lg border border-amber-400/60 bg-[#14192B] px-5 py-3 text-sm font-medium text-amber-300 transition-colors hover:border-amber-300 hover:bg-amber-500/15 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]';

  const label =
    variant === 'header'
      ? 'Install App'
      : canInstall
        ? deviceType === 'desktop'
          ? 'Install Desktop App'
          : 'Install Mobile App'
        : 'Install Apps & Stores';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClass}>
        {deviceType === 'desktop' ? (
          <Monitor className={variant === 'header' ? 'h-3.5 w-3.5 text-amber-300' : 'h-4 w-4'} />
        ) : (
          <Smartphone className={variant === 'header' ? 'h-3.5 w-3.5 text-amber-300' : 'h-4 w-4'} />
        )}
        <span>{label}</span>
      </button>

      {showInstructions && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl border border-sky-400/30 bg-[#14192B] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-sky-300">
                  Play Store · Apple App Store · Computer &amp; Mobile
                </p>
                <h3 id="pwa-install-title" className="mt-1 font-display text-lg font-bold text-white">
                  Install SMARTFORX INTELLIGENT · C.E.O THE FOUNDER
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close installation guide"
                onClick={() => setShowInstructions(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Platform Switcher */}
            <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl border border-white/15 bg-[#0E1220] p-1">
              <button
                type="button"
                onClick={() => setActiveTab('desktop')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                  activeTab === 'desktop'
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-[#09090B]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>Desktop App</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('mobile')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                  activeTab === 'mobile'
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-[#09090B]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Android / iOS</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('stores')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                  activeTab === 'stores'
                    ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-[#09090B]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Store className="h-3.5 w-3.5" />
                <span>App Stores</span>
              </button>
            </div>

            {activeTab === 'desktop' ? (
              <div className="mt-4 space-y-3 rounded-xl border border-white/15 bg-[#0E1220] p-4 text-sm text-slate-200">
                <p className="font-medium text-white">
                  Install on {osName === 'macos' ? 'macOS' : osName === 'windows' ? 'Windows' : osName === 'linux' ? 'Linux' : 'Desktop Computer'}:
                </p>
                <ol className="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-slate-300">
                  <li>
                    <span className="font-medium text-white">Chrome or Microsoft Edge:</span> Click the{' '}
                    <Download className="mx-0.5 inline h-3.5 w-3.5 text-amber-300" />{' '}
                    <span className="font-medium text-white">Install SMARTFORX</span> icon in the address bar (or Menu &rarr;{' '}
                    <span className="font-medium text-white">Install page as app</span>).
                  </li>
                  <li>
                    <span className="font-medium text-white">macOS Safari:</span> Click{' '}
                    <span className="font-medium text-white">File &rarr; Add to Dock</span> to pin SMARTFORX directly to your Mac Dock.
                  </li>
                  <li>
                    Runs offline-ready with encrypted browser cache at <span className="font-mono text-sky-300">{brandOrigin}</span>.
                  </li>
                </ol>
              </div>
            ) : activeTab === 'stores' ? (
              <div className="mt-4 space-y-3 rounded-xl border border-emerald-400/30 bg-[#0E1220] p-4 text-xs text-slate-200">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-3">
                    <p className="font-semibold text-emerald-300">Google Play Store (.aab / TWA)</p>
                    <p className="mt-1 text-slate-300">
                      Package ID: <span className="font-mono text-white">com.smartforx.intelligent</span>
                    </p>
                    <p className="mt-1 text-[11px] text-slate-300">
                      Digital Asset Links active at <span className="font-mono text-emerald-200">{brandOrigin}/.well-known/assetlinks.json</span>
                    </p>
                  </div>
                  <div className="rounded-lg border border-sky-400/30 bg-sky-500/10 p-3">
                    <p className="font-semibold text-sky-300">Apple App Store (.ipa / Universal)</p>
                    <p className="mt-1 text-slate-300">
                      Bundle ID: <span className="font-mono text-white">com.smartforx.intelligent</span>
                    </p>
                    <p className="mt-1 text-[11px] text-slate-300">
                      Universal Links active at <span className="font-mono text-sky-200">{brandOrigin}/.well-known/apple-app-site-association</span>
                    </p>
                  </div>
                </div>
                <p className="leading-relaxed text-slate-300">
                  Pre-configured for Google Play Console, Apple App Store Connect, Windows MSIX / macOS DMG Electron desktop installers, and Web TWA.
                </p>
              </div>
            ) : isIOS ? (
              <div className="mt-4 space-y-3 rounded-xl border border-white/15 bg-[#0E1220] p-4 text-sm text-slate-200">
                <p className="font-medium text-white">On iPhone / iPad Safari:</p>
                <ol className="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-slate-300">
                  <li>
                    Tap the <Share className="mx-1 inline h-3.5 w-3.5 text-amber-300" />{' '}
                    <span className="font-medium text-white">Share</span> button in the Safari toolbar.
                  </li>
                  <li>
                    Scroll down and tap <span className="font-medium text-white">Add to Home Screen</span>.
                  </li>
                  <li>
                    Tap <span className="font-medium text-white">Add</span> to run SMARTFORX full-screen with offline support.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="mt-4 space-y-3 rounded-xl border border-white/15 bg-[#0E1220] p-4 text-sm text-slate-200">
                <p className="font-medium text-white">On Android &amp; iPhone / iPad:</p>
                <ol className="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-slate-300">
                  <li>
                    <span className="font-medium text-white">Android (Chrome / Edge / Samsung):</span> Tap browser Menu &rarr;{' '}
                    <span className="font-medium text-white">Install app</span> or{' '}
                    <span className="font-medium text-white">Add to Home screen</span>.
                  </li>
                  <li>
                    <span className="font-medium text-white">iPhone / iPad (Safari):</span> Tap{' '}
                    <Share className="mx-0.5 inline h-3.5 w-3.5 text-amber-300" />{' '}
                    <span className="font-medium text-white">Share &rarr; Add to Home Screen</span>.
                  </li>
                  <li>
                    Store-ready packages (<span className="font-mono text-amber-300">.aab</span> &amp;{' '}
                    <span className="font-mono text-amber-300">.ipa</span>) work seamlessly for Google Play &amp; Apple App Store distribution.
                  </li>
                </ol>
              </div>
            )}

            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-sky-400/30 bg-sky-500/10 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-sky-300">Official Private Brand Link</p>
                <p className="truncate font-mono text-xs text-white">{brandOrigin}</p>
              </div>
              <button
                type="button"
                onClick={handleCopyAppUrl}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sky-400/50 bg-[#0E1220] px-3 py-1.5 text-[11px] font-medium text-sky-200 hover:bg-sky-500/20"
              >
                {copiedUrl ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                <span>{copiedUrl ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
              {onOpenStoreGuide && (
                <button
                  type="button"
                  onClick={() => {
                    setShowInstructions(false);
                    onOpenStoreGuide();
                  }}
                  className="rounded-lg border border-white/20 px-4 py-2 text-xs font-medium text-white hover:border-amber-300"
                >
                  Open Play Store &amp; Apple Store Hub
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                className="rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 px-4 py-2 text-xs font-semibold text-[#09090B] hover:brightness-105"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
