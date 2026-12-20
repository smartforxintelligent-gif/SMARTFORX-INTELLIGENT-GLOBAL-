import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Cpu, Globe2, MessageSquare, Palette, UserCheck, Users, Wallet, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ASSETS } from '../data/smartforxData';
import type { AppRoute, UserAccountProfile } from '../types';
import { subscribeDomTranslationStatus } from '../utils/domTranslationEngine';
import { useGlobalLocaleCurrency } from '../utils/globalLocaleAndCurrency';
import {
  PERFORMANCE_MODE_EVENT,
  applyPerformanceMode,
  getStoredPerformanceMode,
  type SystemPerformanceMode,
} from '../utils/performanceMode';
import { prefetchRouteModule } from '../utils/routePrefetch';
import { useSiteContent } from '../utils/siteContentConfig';
import {
  SYSTEM_TINT_EVENT,
  SYSTEM_TINT_PRESETS,
  applySystemTint,
  getStoredSystemTintId,
  type SystemTintId,
  type SystemTintPreset,
} from '../utils/systemThemeTint';
import AnimatedSearchIcon from './AnimatedSearchIcon';
import type { GlobalModalTab } from './GlobalLanguageMoneyModal';
import PWAInstallButton from './PWAInstallButton';
import SmartforxLogo from './SmartforxLogo';

interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onGoBack?: () => void;
  canGoBack?: boolean;
  isOwnerAuthenticated?: boolean;
  unreadNotificationsCount?: number;
  onOpenNotifications?: () => void;
  onDoubleTapNotifications?: () => void;
  onOpenFeedback?: () => void;
  onOpenAccountModal?: () => void;
  onOpenGlobalLocaleMoney?: (tab?: GlobalModalTab) => void;
  onOpenCommandPalette?: () => void;
  userAccount?: UserAccountProfile | null;
}

const PUBLIC_NAV_ITEMS: {
  id: AppRoute;
  label: string;
  subtitle: string;
  image: string;
  animClass: string;
}[] = [
  { id: 'overview', label: 'Overview', subtitle: 'Command Atrium', image: ASSETS.overviewPavilion, animClass: 'sfx-anim-kenBurns' },
  { id: 'market-mall', label: 'Market Hub Mall', subtitle: 'Global Commerce', image: ASSETS.mallAtriumHero, animClass: 'sfx-anim-panRight' },
  { id: 'church-activities', label: 'Church', subtitle: 'Sanctuary & Choir', image: ASSETS.churchSanctuary, animClass: 'sfx-anim-auroraDrift' },
  { id: 'broadcast', label: 'Broadcast Media', subtitle: 'Live Production', image: ASSETS.broadcastStudioStage, animClass: 'sfx-anim-horizonSweep' },
  { id: 'band-music', label: 'Band Music', subtitle: 'Stage & Studio', image: ASSETS.bandLiveStageArena, animClass: 'sfx-anim-orbitPulse' },
  { id: 'research-hub', label: 'Research Hub', subtitle: 'Observatory & Data', image: ASSETS.researchHubObservatory, animClass: 'sfx-anim-cinematicParallax' },
  { id: 'partner-directory', label: 'Partners', subtitle: 'Opt-In Matching', image: ASSETS.diplomaticSummitHall, animClass: 'sfx-anim-horizonSweep' },
  { id: 'solutions', label: 'Solutions', subtitle: 'Enterprise Systems', image: ASSETS.solutionsMonolith, animClass: 'sfx-anim-prismBreathe' },
  { id: 'omni-core', label: 'OMNI CORE', subtitle: 'Autonomous Ops', image: ASSETS.omniControlStage, animClass: 'sfx-anim-vaultLockSpin' },
  { id: 'industries', label: 'Industries', subtitle: 'Global Sectors', image: ASSETS.aviationTelecomHub, animClass: 'sfx-anim-panLeft' },
  { id: 'lab', label: 'Lab', subtitle: 'Optical Metrology', image: ASSETS.labMetrologyBay, animClass: 'sfx-anim-float' },
];

export default function Navbar({
  activeRoute,
  onNavigate,
  onGoBack,
  canGoBack = false,
  isOwnerAuthenticated: _isOwnerAuthenticated = false,
  unreadNotificationsCount = 0,
  onOpenNotifications,
  onDoubleTapNotifications,
  onOpenFeedback,
  onOpenAccountModal,
  onOpenGlobalLocaleMoney,
  onOpenCommandPalette,
  userAccount = null,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [translatingDom, setTranslatingDom] = useState(false);
  const [activeTintId, setActiveTintId] = useState<SystemTintId>(() => getStoredSystemTintId());
  const [activePerfMode, setActivePerfMode] = useState<SystemPerformanceMode>(() => getStoredPerformanceMode());
  const lastBellTapRef = useRef<number>(0);
  const bellTapTimerRef = useRef<number | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const siteContent = useSiteContent();
  const { languageCode, currencyCode, currentBalanceFormatted, t } = useGlobalLocaleCurrency();

  useEffect(() => {
    return subscribeDomTranslationStatus((st) => {
      setTranslatingDom(st.state === 'translating');
    });
  }, []);

  useEffect(() => {
    const onTint = (ev: Event) => {
      const detail = (ev as CustomEvent<SystemTintPreset>).detail;
      if (detail?.id) setActiveTintId(detail.id);
    };
    const onPerf = (ev: Event) => {
      const detail = (ev as CustomEvent<{ mode: SystemPerformanceMode }>).detail;
      if (detail?.mode) setActivePerfMode(detail.mode);
    };
    window.addEventListener(SYSTEM_TINT_EVENT, onTint);
    window.addEventListener(PERFORMANCE_MODE_EVENT, onPerf);
    return () => {
      window.removeEventListener(SYSTEM_TINT_EVENT, onTint);
      window.removeEventListener(PERFORMANCE_MODE_EVENT, onPerf);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (bellTapTimerRef.current !== null) {
        window.clearTimeout(bellTapTimerRef.current);
      }
    };
  }, []);

  const handleNotificationBellTap = () => {
    const now = Date.now();
    if (now - lastBellTapRef.current <= 340) {
      lastBellTapRef.current = 0;
      if (bellTapTimerRef.current !== null) {
        window.clearTimeout(bellTapTimerRef.current);
        bellTapTimerRef.current = null;
      }
      setMobileOpen(false);
      onDoubleTapNotifications?.();
      return;
    }
    lastBellTapRef.current = now;
    if (bellTapTimerRef.current !== null) {
      window.clearTimeout(bellTapTimerRef.current);
    }
    bellTapTimerRef.current = window.setTimeout(() => {
      bellTapTimerRef.current = null;
      lastBellTapRef.current = 0;
      onOpenNotifications?.();
    }, 280);
  };

  // Private Owner Live Activity stays hidden inside the Notification Bell icon
  const visibleNavItems = PUBLIC_NAV_ITEMS;

  const handleSelect = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#06070B]/78 backdrop-blur-2xl shadow-[0_20px_50px_-30px_rgba(0,0,0,0.9)]">
      {siteContent.announcementEnabled && siteContent.announcementText.trim() && (
        <div className="border-b border-[#D4AF37]/20 bg-[#D4AF37]/[0.08] px-4 py-1.5 text-center text-xs font-medium tracking-wide text-[#FCD34D]">
          {siteContent.announcementText}
        </div>
      )}
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2.5 px-4 py-3 sm:gap-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          {canGoBack && onGoBack && (
            <button
              type="button"
              onClick={() => {
                onGoBack();
                setMobileOpen(false);
              }}
              aria-label="Go to previous page"
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/15 bg-[#111114] px-2.5 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37] shrink-0"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('nav.previous', 'Previous')}</span>
            </button>
          )}

          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              handleSelect('overview');
            }}
            className="group flex min-w-0 items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37]"
          >
            <SmartforxLogo size={34} tone="gold" decorative className="shrink-0 transition-transform duration-200 group-hover:scale-105" />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-display text-sm font-bold tracking-tight text-[#FAFAFA] transition-colors group-hover:text-[#D4AF37] sm:text-base">
                {siteContent.brandTitle}
              </span>
              <span className="truncate font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37] sm:text-[10px]">
                {siteContent.brandSubtitle}
              </span>
            </span>
          </a>
        </div>

        <nav aria-label="Primary" className="hidden lg:flex items-center gap-1 xl:gap-1.5">
          {visibleNavItems.map((item) => {
            const active = activeRoute === item.id;
            const translatedLabel = item.id === 'activity' ? item.label : t(`nav.${item.id}`, item.label);
            return (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => prefetchRouteModule(item.id)}
                onFocus={() => prefetchRouteModule(item.id)}
                onClick={() => handleSelect(item.id)}
                className={`relative px-2 py-1.5 text-xs xl:text-[13px] font-medium transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37] ${
                  active
                    ? 'text-[#FCD34D]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                <span data-no-translate="true" className="relative z-10">{translatedLabel}</span>
                {active && (
                  <motion.span
                    layoutId="sfx-nav-active-indicator"
                    transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-x-1.5 -bottom-[1px] h-[1.5px] rounded-full bg-gradient-to-r from-[#D4AF37]/40 via-[#FCD34D] to-[#D4AF37]/40 shadow-[0_0_12px_rgba(252,211,77,0.65)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onOpenCommandPalette && (
            <motion.button
              type="button"
              onClick={onOpenCommandPalette}
              title="Quick Command & Tech Search (Ctrl+K / Cmd+K)"
              aria-label="Open Quick Command & Tech Launcher"
              whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
              className="group inline-flex h-9 items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.03] pl-1 pr-2.5 text-xs font-medium text-[#FAFAFA] backdrop-blur-md transition-colors hover:border-[#D4AF37]/50 hover:bg-white/[0.06] hover:text-[#FCD34D] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
            >
              <AnimatedSearchIcon size="sm" />
              <span className="hidden md:inline text-[11px] text-[#E4E4E7] group-hover:text-[#FCD34D]">Search</span>
              <span className="hidden xl:inline font-mono text-[10px] text-[#71717A]">⌘K</span>
            </motion.button>
          )}
          {onOpenGlobalLocaleMoney && (
            <div className="inline-flex h-9 items-center overflow-hidden rounded-lg border border-white/[0.1] bg-white/[0.03] text-xs font-medium text-[#FAFAFA] backdrop-blur-md shrink-0">
              <button
                type="button"
                onClick={() => onOpenGlobalLocaleMoney('languages')}
                title={t('nav.changeLanguage', 'Change Language (89 World Languages)')}
                aria-label="Change Language (89 World Languages)"
                className="relative inline-flex h-full items-center gap-1.5 px-2.5 transition-colors hover:bg-sky-500/15 hover:text-sky-200 whitespace-nowrap"
              >
                <Globe2 className={`h-3.5 w-3.5 text-sky-400 shrink-0 ${translatingDom ? 'animate-spin' : ''}`} />
                <span data-no-translate="true" className="font-mono text-[11px] uppercase">{languageCode}</span>
                {translatingDom && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse"
                    title="Translating page..."
                  />
                )}
              </button>
              <span className="h-4 w-px bg-white/15" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onOpenGlobalLocaleMoney('wallet')}
                title={`${t('wallet.currentMoney', 'Current Money')} (${currencyCode}): ${currentBalanceFormatted}`}
                aria-label="Open All Currencies and Current Money Wallet"
                className="inline-flex h-full items-center gap-1.5 px-2.5 transition-colors hover:bg-emerald-500/15 hover:text-emerald-200 whitespace-nowrap"
              >
                <Wallet className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span className="hidden sm:inline font-mono text-[11px] text-emerald-300 tabular-nums">
                  {currentBalanceFormatted}
                </span>
                <span className="sm:hidden font-mono text-[11px] text-emerald-300">{currencyCode}</span>
              </button>
            </div>
          )}

          {onOpenNotifications && (
            <motion.button
              type="button"
              onClick={handleNotificationBellTap}
              aria-label={`Open notifications (${unreadNotificationsCount} unread)`}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              className="group relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.03] transition-colors hover:border-[#D4AF37]/60 shrink-0 focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
            >
              <span className="relative h-full w-full overflow-hidden rounded-[7px]">
                <motion.img
                  src={ASSETS.iconNotificationBell}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : unreadNotificationsCount > 0
                        ? {
                            rotate: [0, -10, 10, -7, 7, 0],
                            scale: [1.06, 1.13, 1.06],
                          }
                        : {
                            rotate: [0, -4, 4, 0],
                            scale: [1.04, 1.09, 1.04],
                          }
                  }
                  transition={
                    prefersReducedMotion
                      ? undefined
                      : {
                          duration: unreadNotificationsCount > 0 ? 2.6 : 4.4,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }
                  }
                  className="h-full w-full object-cover brightness-110 contrast-110"
                />
                {!prefersReducedMotion && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#FCD34D]/25 to-transparent sfx-anim-specular"
                  />
                )}
              </span>
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 z-10 inline-flex min-w-[18px] items-center justify-center rounded bg-[#D4AF37] px-1 py-0.5 font-mono text-[10px] font-bold leading-none text-[#09090B] tabular-nums shadow">
                  {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                </span>
              )}
            </motion.button>
          )}

          {onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              title="Send live feedback to Platform Operations"
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] px-2.5 text-xs font-medium text-[#E4E4E7] transition-colors hover:border-[#D4AF37]/50 hover:text-[#FCD34D] whitespace-nowrap shrink-0"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span data-no-translate="true" className="hidden xl:inline">{t('nav.feedback', 'Feedback')}</span>
            </button>
          )}

          {onOpenAccountModal && (
            <button
              type="button"
              onClick={onOpenAccountModal}
              className={`hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                userAccount
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:border-emerald-400'
                  : 'border-white/[0.1] bg-white/[0.03] text-[#FAFAFA] hover:border-[#D4AF37]/50 hover:text-[#FCD34D]'
              }`}
            >
              {userAccount ? <UserCheck className="h-3.5 w-3.5" /> : <Users className="h-3.5 w-3.5" />}
              <span data-no-translate="true">{userAccount ? userAccount.name.split(' ')[0] : t('nav.account', 'Account')}</span>
            </button>
          )}

          <div className="hidden xl:inline-flex">
            <PWAInstallButton variant="header" onOpenStoreGuide={() => handleSelect('demo')} />
          </div>
          <button
            type="button"
            onMouseEnter={() => prefetchRouteModule('demo')}
            onFocus={() => prefetchRouteModule('demo')}
            onClick={() => handleSelect('demo')}
            className="hidden lg:inline-flex h-9 items-center justify-center rounded-lg bg-[#D4AF37] px-3.5 text-xs font-semibold text-[#06070B] shadow-[0_8px_24px_-8px_rgba(212,175,55,0.65)] transition-all duration-150 hover:bg-[#E5C65C] active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
          >
            <span data-no-translate="true">{t('nav.demo', 'Launch & Demo')}</span>
          </button>

          <motion.button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
            className={`relative inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg border bg-white/[0.03] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#D4AF37] ${
              mobileOpen ? 'border-[#D4AF37]' : 'border-white/[0.1] hover:border-[#D4AF37]/60'
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              {mobileOpen ? (
                <motion.span
                  key="menu-close"
                  initial={prefersReducedMotion ? undefined : { opacity: 0, rotate: -90, scale: 0.75 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, rotate: 90, scale: 0.75 }}
                  transition={{ duration: 0.18 }}
                  className="inline-flex items-center justify-center text-[#D4AF37]"
                >
                  <X className="h-5 w-5" />
                </motion.span>
              ) : (
                <motion.span
                  key="menu-three-lines"
                  initial={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.18 }}
                  className="relative h-full w-full overflow-hidden rounded-[7px]"
                >
                  <motion.img
                    src={ASSETS.iconMenuThreeLines}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : {
                            scale: [1.05, 1.11, 1.05],
                            x: [0, 1.2, 0, -1.2, 0],
                          }
                    }
                    transition={
                      prefersReducedMotion
                        ? undefined
                        : {
                            duration: 3.6,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }
                    }
                    className="h-full w-full object-cover brightness-110 contrast-110"
                  />
                  {!prefersReducedMotion && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#FCD34D]/25 to-transparent sfx-anim-specular"
                    />
                  )}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="max-h-[82vh] overflow-y-auto border-t border-white/[0.08] bg-[#07080E]/92 px-5 py-4 backdrop-blur-2xl lg:absolute lg:right-6 lg:top-full lg:mt-2 lg:w-[420px] lg:rounded-2xl lg:border lg:border-white/[0.12] lg:shadow-[0_32px_90px_-20px_rgba(0,0,0,0.92)]"
          >
            <div className="flex flex-col gap-2">
            {canGoBack && onGoBack && (
              <button
                type="button"
                onClick={() => {
                  onGoBack();
                  setMobileOpen(false);
                }}
                className="inline-flex min-h-[44px] w-full items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-left text-sm font-medium text-[#D4AF37]"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous Page</span>
              </button>
            )}
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenCommandPalette();
                }}
                className="inline-flex min-h-[48px] w-full items-center gap-2.5 rounded-xl border border-[#D4AF37]/40 bg-[#111114] px-2.5 py-2 text-left text-sm font-medium text-[#FAFAFA] transition-colors hover:border-[#D4AF37] hover:bg-[#17171C]"
              >
                <AnimatedSearchIcon size="md" />
                <span>Quick Search &amp; Tech Launcher (⌘K)</span>
              </button>
            )}
            {onOpenGlobalLocaleMoney && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenGlobalLocaleMoney('languages');
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-200"
                >
                  <Globe2 className="h-4 w-4" />
                  <span data-no-translate="true">Language ({languageCode.toUpperCase()})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenGlobalLocaleMoney('wallet');
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200 tabular-nums"
                >
                  <Wallet className="h-4 w-4" />
                  <span data-no-translate="true">{currentBalanceFormatted}</span>
                </button>
              </div>
            )}
            <div className="rounded-xl border border-[#D4AF37]/30 bg-[#11131B]/95 p-2.5">
              <div className="flex items-center justify-between gap-2 pb-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FCD34D]">
                  <Palette className="h-3.5 w-3.5" />
                  <span>System Atmosphere Tint</span>
                </span>
                <span className="font-mono text-[10px] text-[#A1A1AA]">Live 3D &amp; UI</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {SYSTEM_TINT_PRESETS.map((preset) => {
                  const selected = activeTintId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        applySystemTint(preset.id);
                        setActiveTintId(preset.id);
                      }}
                      className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition-all ${
                        selected
                          ? 'border-[#FCD34D] bg-[#D4AF37]/15 text-white shadow-[0_0_16px_rgba(212,175,55,0.2)]'
                          : 'border-white/10 bg-[#090B12] text-[#CBD5E1] hover:border-[#D4AF37]/45'
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${preset.swatchClass}`} />
                      <span className="truncate">{preset.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  <Cpu className="h-3.5 w-3.5" />
                  <span>Compute Speed</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      applyPerformanceMode('hyper');
                      setActivePerfMode('hyper');
                    }}
                    className={`rounded-md px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                      activePerfMode === 'hyper'
                        ? 'bg-[#D4AF37] text-[#09090B]'
                        : 'border border-white/15 bg-[#090B12] text-[#A1A1AA] hover:border-[#D4AF37]/50'
                    }`}
                  >
                    Hyper GPU
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      applyPerformanceMode('eco');
                      setActivePerfMode('eco');
                    }}
                    className={`rounded-md px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                      activePerfMode === 'eco'
                        ? 'bg-emerald-400 text-[#09090B]'
                        : 'border border-white/15 bg-[#090B12] text-[#A1A1AA] hover:border-emerald-400/50'
                    }`}
                  >
                    Eco Saver
                  </button>
                </div>
              </div>
            </div>
            <div className="mt-1 flex flex-col gap-2">
              {visibleNavItems.map((item, idx) => {
                const active = activeRoute === item.id;
                const translatedLabel = item.id === 'activity' ? item.label : t(`nav.${item.id}`, item.label);
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => prefetchRouteModule(item.id)}
                    onFocus={() => prefetchRouteModule(item.id)}
                    onClick={() => handleSelect(item.id)}
                    initial={prefersReducedMotion ? undefined : { opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={
                      prefersReducedMotion
                        ? undefined
                        : { duration: 0.2, delay: Math.min(idx * 0.03, 0.27), ease: 'easeOut' }
                    }
                    whileHover={prefersReducedMotion ? undefined : { x: 4, scale: 1.01 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                    className={`group relative flex min-h-[56px] w-full items-center gap-3 overflow-hidden rounded-xl border p-2 text-left transition-colors ${
                      active
                        ? 'border-[#D4AF37]/60 bg-[#D4AF37]/10 text-[#D4AF37]'
                        : 'border-white/10 bg-[#111114] text-[#E4E4E7] hover:border-[#D4AF37]/45 hover:bg-[#17171C]'
                    }`}
                  >
                    <span
                      className={`relative h-11 w-16 shrink-0 overflow-hidden rounded-lg border bg-[#09090B] ${
                        active ? 'border-[#D4AF37]/70' : 'border-white/15 group-hover:border-[#D4AF37]/50'
                      }`}
                    >
                      <img
                        src={item.image}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        loading="eager"
                        className={`h-full w-full object-cover brightness-110 contrast-105 transition-transform duration-500 group-hover:scale-110 ${
                          prefersReducedMotion ? '' : item.animClass
                        }`}
                      />
                      {!prefersReducedMotion && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-60 sfx-anim-specular"
                        />
                      )}
                    </span>

                    <span className="flex min-w-0 flex-1 flex-col">
                      <span
                        data-no-translate="true"
                        className={`truncate font-display text-sm font-semibold ${
                          active ? 'text-[#FCD34D]' : 'text-[#FAFAFA] group-hover:text-[#D4AF37]'
                        }`}
                      >
                        {translatedLabel}
                      </span>
                      <span className="truncate font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                        {item.subtitle}
                      </span>
                    </span>

                    <ChevronRight
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1 ${
                        active ? 'text-[#D4AF37]' : 'text-[#71717A] group-hover:text-[#D4AF37]'
                      }`}
                    />
                  </motion.button>
                );
              })}
            </div>
            {onOpenFeedback && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenFeedback();
                }}
                className="inline-flex min-h-[44px] w-full items-center gap-2 rounded-lg border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3 py-2 text-left text-sm font-semibold text-[#D4AF37]"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Send Live Feedback to Owner</span>
              </button>
            )}
            {onOpenAccountModal && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAccountModal();
                }}
                className="min-h-[44px] w-full rounded-lg border border-white/15 px-3 py-2 text-left text-sm font-medium text-[#FAFAFA]"
              >
                {userAccount ? `Account: ${userAccount.name}` : 'Sign In / Create Account / Reviewer'}
              </button>
            )}
            <motion.button
              type="button"
              onMouseEnter={() => prefetchRouteModule('demo')}
              onClick={() => handleSelect('demo')}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.01 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
              className="group mt-2 flex min-h-[54px] w-full items-center gap-3 overflow-hidden rounded-xl bg-[#D4AF37] p-2 text-left text-sm font-semibold text-[#09090B] shadow-lg transition-colors hover:bg-[#E0BE4A]"
            >
              <span className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-[#09090B]/25 bg-[#09090B]">
                <img
                  src={ASSETS.demoSovereignPavilion}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className={`h-full w-full object-cover brightness-110 transition-transform duration-500 group-hover:scale-110 ${
                    prefersReducedMotion ? '' : 'sfx-anim-kenBurns'
                  }`}
                />
                {!prefersReducedMotion && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent sfx-anim-specular"
                  />
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span data-no-translate="true" className="truncate font-display text-sm font-bold">
                  {t('nav.demo', 'Launch, Store & Book Demo')}
                </span>
                <span className="truncate font-mono text-[10px] uppercase tracking-wider text-[#09090B]/75">
                  Executive Access &amp; App Store
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
            </motion.button>
              <div className="pt-1">
                <PWAInstallButton variant="compact" onOpenStoreGuide={() => handleSelect('demo')} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
