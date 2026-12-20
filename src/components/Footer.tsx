import { Users, Wrench } from 'lucide-react';
import type { AppRoute, LoggedInSession, UserAccountProfile } from '../types';
import { useGlobalLocaleCurrency } from '../utils/globalLocaleAndCurrency';
import { useSiteContent } from '../utils/siteContentConfig';
import type { LegalModalTab } from './LegalAndAccountModal';
import SmartforxLogo from './SmartforxLogo';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
  operatorSession?: LoggedInSession | null;
  userAccount?: UserAccountProfile | null;
  onOpenOperatorSession?: () => void;
  onOpenLegal?: (tab: LegalModalTab) => void;
  onOpenAutoFix?: () => void;
  onOpenFeedback?: () => void;
}

export default function Footer({
  onNavigate,
  operatorSession = null,
  userAccount = null,
  onOpenOperatorSession,
  onOpenLegal,
  onOpenAutoFix,
  onOpenFeedback,
}: FooterProps) {
  const siteContent = useSiteContent();
  const { t } = useGlobalLocaleCurrency();

  return (
    <footer className="relative z-10 border-t border-white/[0.08] bg-[#06070B]/88 backdrop-blur-xl">
      <div className="mx-auto max-w-[1280px] px-6 py-14">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Column 1: Brand & Charter */}
          <div className="md:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <SmartforxLogo size={34} tone="gold" decorative className="shrink-0" />
              <div className="flex flex-col">
                <p className="font-display text-sm font-bold tracking-tight text-[#FAFAFA]">{siteContent.brandTitle}</p>
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
                  {siteContent.brandSubtitle}
                </span>
              </div>
            </div>
            <p className="max-w-xs text-xs leading-relaxed text-[#94A3B8]">
              {siteContent.footerCharterLine}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {onOpenFeedback && (
                <button
                  type="button"
                  onClick={onOpenFeedback}
                  className="inline-flex h-8 items-center rounded-lg border border-white/[0.12] bg-white/[0.03] px-3 text-xs font-medium text-[#E4E4E7] transition-colors hover:border-[#D4AF37]/50 hover:text-[#FCD34D] whitespace-nowrap"
                >
                  Send Live Feedback
                </button>
              )}
              {onOpenAutoFix && (
                <button
                  type="button"
                  onClick={onOpenAutoFix}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/[0.08] px-3 text-xs font-medium text-[#FCD34D] transition-colors hover:bg-[#D4AF37]/20 whitespace-nowrap"
                >
                  <Wrench className="h-3 w-3" />
                  <span>Auto-Fix</span>
                </button>
              )}
            </div>
          </div>

          {/* Column 2: Platform */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#71717A]">
              Platform
            </h3>
            <ul className="space-y-2 text-xs text-[#A1A1AA]">
              <li>
                <button type="button" onClick={() => onNavigate('overview')} className="transition-colors hover:text-[#FAFAFA]">
                  {t('nav.overview', 'Overview')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('market-mall')} className="font-medium text-[#FCD34D] transition-colors hover:text-white">
                  {t('nav.market-mall', 'Market Hub Mall')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('omni-core')} className="transition-colors hover:text-[#FAFAFA]">
                  {t('nav.omni-core', 'OMNI CORE')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('solutions')} className="transition-colors hover:text-[#FAFAFA]">
                  {t('nav.solutions', 'Solutions')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('industries')} className="transition-colors hover:text-[#FAFAFA]">
                  {t('nav.industries', 'Industries')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('lab')} className="transition-colors hover:text-[#FAFAFA]">
                  {t('nav.lab', 'Intelligence Lab')}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Divisions & Community */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#71717A]">
              Divisions
            </h3>
            <ul className="space-y-2 text-xs text-[#A1A1AA]">
              <li>
                <button type="button" onClick={() => onNavigate('church-activities')} className="transition-colors hover:text-[#FAFAFA]">
                  {t('nav.church-activities', 'Church Activities')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('broadcast')} className="transition-colors hover:text-[#FAFAFA]">
                  {t('nav.broadcast', 'Broadcast Media')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('band-music')} className="transition-colors hover:text-[#FAFAFA]">
                  {t('nav.band-music', 'Band Music')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('research-hub')} className="transition-colors hover:text-[#FAFAFA]">
                  {t('nav.research-hub', 'Research Hub')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('partner-directory')} className="transition-colors hover:text-[#FCD34D]">
                  Partner Directory
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('demo')} className="transition-colors hover:text-[#FAFAFA]">
                  Store &amp; Launch Hub
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('overview');
                    window.setTimeout(() => {
                      document.getElementById('customer-care')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 140);
                  }}
                  className="text-emerald-300 transition-colors hover:text-emerald-200"
                >
                  Customer Care
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Legal & Access */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#71717A]">
              Governance &amp; Access
            </h3>
            <ul className="space-y-2 text-xs text-[#A1A1AA]">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('overview');
                    window.setTimeout(() => {
                      document.getElementById('community-comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 140);
                  }}
                  className="transition-colors hover:text-[#FAFAFA]"
                >
                  Comments &amp; Suggestions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('overview');
                    window.setTimeout(() => {
                      document.getElementById('corruption-free-zone')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 140);
                  }}
                  className="transition-colors hover:text-[#FAFAFA]"
                >
                  Corruption-Free Charter
                </button>
              </li>
              {onOpenLegal && (
                <>
                  <li>
                    <button type="button" onClick={() => onOpenLegal('privacy')} className="transition-colors hover:text-[#FAFAFA]">
                      Privacy Policy
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onOpenLegal('terms')} className="transition-colors hover:text-[#FAFAFA]">
                      Terms &amp; Conditions
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onOpenLegal('data-protection')} className="transition-colors hover:text-[#FAFAFA]">
                      Data Protection
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onOpenLegal('copyright-ip')} className="text-[#D4AF37] transition-colors hover:text-[#FCD34D]">
                      Copyright &amp; IP
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onOpenLegal('deletion')} className="transition-colors hover:text-[#FAFAFA]">
                      Account Removal
                    </button>
                  </li>
                </>
              )}
            </ul>
            {onOpenOperatorSession && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onOpenOperatorSession}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                    userAccount || operatorSession
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400'
                      : 'border-white/[0.12] bg-white/[0.03] text-[#FAFAFA] hover:border-[#D4AF37]/50 hover:text-[#FCD34D]'
                  }`}
                >
                  <Users className="h-3 w-3" />
                  <span>
                    {userAccount
                      ? `Account: ${userAccount.name.split(' ')[0]}`
                      : operatorSession
                        ? `Session: ${operatorSession.name}`
                        : 'Account / Sign In'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/[0.06] pt-6 text-[11px] text-[#71717A] sm:flex-row sm:items-center">
          <p>{siteContent.footerCopyright}</p>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#52525B]">
            Kenya DPA 2019 · GDPR · Worldwide IP Shield
          </p>
        </div>
      </div>
    </footer>
  );
}
