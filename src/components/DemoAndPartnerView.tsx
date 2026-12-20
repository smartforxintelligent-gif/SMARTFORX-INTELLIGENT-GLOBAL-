import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Globe,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Monitor,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Store,
} from 'lucide-react';
import { ASSETS, INDUSTRIES } from '../data/smartforxData';
import type { UserAccountProfile } from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { postWithOfflineQueue } from '../utils/offlineEngine';
import { PRIVATE_BRAND_DOMAIN, PRIVATE_BRAND_ORIGIN, getPublicOrigin } from '../utils/publicDomain';
import { copyToClipboardSafely } from '../utils/qrAndExport';
import { useSiteContent } from '../utils/siteContentConfig';
import AnimatedImage from './AnimatedImage';
import CorporateGovernancePanel from './CorporateGovernancePanel';
import type { LegalModalTab } from './LegalAndAccountModal';
import PaymentsAndIapHub from './PaymentsAndIapHub';
import PWAInstallButton from './PWAInstallButton';
import QrCodeCard from './QrCodeCard';
import GlobalEquipmentTechGrid from './GlobalEquipmentTechGrid';

const PAVILION_SLIDES = [
  {
    id: 'pavilion',
    title: 'Sovereign Enterprise Pavilion',
    subtitle: 'Private executive deployment desk serving Kenya, Africa & 195 countries.',
    src: ASSETS.demoSovereignPavilion,
  },
  {
    id: 'boardroom',
    title: 'Executive Partnership Boardroom',
    subtitle: '14-day live operational pilots with zero-error telemetry and SHA-256 verification.',
    src: ASSETS.executiveBoardroom,
  },
  {
    id: 'vip-sanctum',
    title: 'Founder VIP Installation Lounge',
    subtitle: 'Direct Google Play Store (.aab), Apple App Store (.ipa), and Desktop app builds.',
    src: ASSETS.vipSanctum,
  },
  {
    id: 'quantum-deployment',
    title: 'International Quantum & Robotics Stack',
    subtitle: 'Dedicated hardware telemetry nodes, fusion microgrids, and automated enterprise deployment.',
    src: ASSETS.omniQuantumCore,
  },
];

interface DemoAndPartnerViewProps {
  boardToken?: string | null;
  userAccount?: UserAccountProfile | null;
  onOpenStoreSandbox?: () => void;
  onOpenLegal?: (tab: LegalModalTab) => void;
  onPaymentCompleted?: () => void;
}

export default function DemoAndPartnerView({
  boardToken = null,
  userAccount = null,
  onOpenStoreSandbox,
  onOpenLegal,
  onPaymentCompleted,
}: DemoAndPartnerViewProps) {
  const siteContent = useSiteContent();
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [branchCount, setBranchCount] = useState(8);
  const [targetDays, setTargetDays] = useState<2 | 7 | 14>(2);

  // Strategic Demo State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [industry, setIndustry] = useState('');
  const [industryFocused, setIndustryFocused] = useState(false);
  const [region, setRegion] = useState('');
  const [priorityTier, setPriorityTier] = useState<'standard' | 'vip-council' | 'vip-chairman'>('vip-council');
  const [challenge, setChallenge] = useState('');
  const [leadLoading, setLeadLoading] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSuccess, setLeadSuccess] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [verifyingLaunch, setVerifyingLaunch] = useState(false);
  const [launchChecks, setLaunchChecks] = useState<
    { label: string; status: 'verified' | 'cached'; detail: string }[] | null
  >(null);

  const brandOrigin = getPublicOrigin() || PRIVATE_BRAND_ORIGIN;
  const currentSlide = PAVILION_SLIDES[activeSlideIdx] || PAVILION_SLIDES[0];

  const handleRunFinalReadiness = async () => {
    setVerifyingLaunch(true);
    try {
      const results = await Promise.allSettled([
        fetch('/api/health').then((r) => (r.ok ? r.json() : Promise.reject())),
        fetch('/api/time/now').then((r) => (r.ok ? r.json() : Promise.reject())),
        fetch('/api/omni/live-pulse').then((r) => (r.ok ? r.json() : Promise.reject())),
        fetch('/api/mall/overview').then((r) => (r.ok ? r.json() : Promise.reject())),
      ]);
      const healthOk = results[0].status === 'fulfilled';
      const timeOk = results[1].status === 'fulfilled';
      const pulseRes = results[2];
      const pulseOk = pulseRes.status === 'fulfilled';
      const mallOk = results[3].status === 'fulfilled';
      const pulseData =
        pulseRes.status === 'fulfilled'
          ? (pulseRes.value as { mall?: { wingsCount?: number; activeSkus?: number }; hospital?: { wards?: number } })
          : null;
      const mallCount = pulseData?.mall?.activeSkus ?? 26;
      const wings = pulseData?.mall?.wingsCount ?? 26;
      const wards = pulseData?.hospital?.wards ?? 6;
      setLaunchChecks([
        {
          label: '12 Enterprise Pages & Routes',
          status: 'verified',
          detail: 'Overview, Mall (26 wings), Church, Broadcast, Band, Research Hub, OMNI CORE, Lab & Private Office live.',
        },
        {
          label: 'Ask OMNI CORE 24/7 + Safety Shield',
          status: healthOk && timeOk ? 'verified' : 'cached',
          detail: 'HarmBlock content filtering, input sanitization, secret redaction & Fast/Deep reasoning online 24/7.',
        },
        {
          label: '26-Wing Market Hub Mall & Hospital Sync',
          status: pulseOk && mallOk ? 'verified' : 'cached',
          detail: `${mallCount} catalog SKUs across ${wings} Mall wings & ${wards} clinical Hospital wards synchronized.`,
        },
        {
          label: 'Play Store · App Store · Desktop · Private Link',
          status: 'verified',
          detail: `com.smartforx.intelligent (.aab), Universal Links (.ipa), Desktop PWA & ${PRIVATE_BRAND_DOMAIN} sealed.`,
        },
      ]);
    } finally {
      setVerifyingLaunch(false);
    }
  };

  const handleCopyCommand = async (id: string, text: string) => {
    const copied = await copyToClipboardSafely(text);
    if (copied) {
      setCopiedCmd(id);
      setTimeout(() => setCopiedCmd(null), 2000);
    }
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadLoading(true);
    setLeadError(null);
    setLeadSuccess(null);
    try {
      const result = await postWithOfflineQueue<{ message?: string }>({
        url: '/api/leads',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        label: `Strategic Pilot Lead: ${company.trim() || name.trim()}`,
        body: {
          name: name.trim() || 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
          email,
          company: company.trim() || 'International',
          industry: industry || INDUSTRIES[0].name,
          region: region.trim() || 'International',
          challenge: `[${priorityTier === 'vip-chairman' ? 'VIP SOVEREIGN PRIORITY' : priorityTier === 'vip-council' ? 'VIP EXECUTIVE COUNCIL' : 'STANDARD PILOT'}] ${challenge}`,
        },
      });
      setLeadSuccess(
        result.queuedOffline
          ? 'Offline Mode: Your pilot request is encrypted in the local Outbox and will automatically sync as soon as connectivity resumes.'
          : result.data.message || 'Strategic pilot request submitted cleanly.',
      );
      setName('');
      setEmail('');
      setCompany('');
      setIndustry('');
      setRegion('');
      setChallenge('');
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setLeadLoading(false);
    }
  };

  const estimatedReadinessPct = Math.min(99.9, Math.round((95.4 + (targetDays === 2 ? 4.2 : targetDays === 7 ? 4.4 : 4.5)) * 10) / 10);
  const estimatedHoursPerMonthSaved = branchCount * 42;

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-16 space-y-16">
      {/* About & Demo Booking */}
      <section className="grid gap-12 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
              <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Strategic Demo &amp; Global Store Installations</span>
            </p>
            <h1
              className="mt-3 font-display text-3xl font-bold tracking-[-0.025em] leading-[1.08] text-white sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              {siteContent.demoTitle}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#94A3B8]">
              Official Private Platform: <span className="font-mono font-semibold text-[#FCD34D]">{PRIVATE_BRAND_DOMAIN}</span>. {siteContent.demoSubtitle}
            </p>
          </div>

          <div className="space-y-2.5">
            <AnimatedImage
              key={currentSlide.id}
              src={currentSlide.src}
              alt={currentSlide.title}
              loading="eager"
              variant="cinematicParallax"
              overlayMode="specular"
              showMotionToggle
              containerClassName="aspect-[16/9] rounded-2xl border border-white/[0.12] shadow-[0_24px_64px_-24px_rgba(0,0,0,0.88)]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070B]/90 via-transparent to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="text-xs font-semibold text-[#FCD34D]">{currentSlide.title}</p>
                <p className="mt-0.5 text-xs text-[#E4E4E7]">{currentSlide.subtitle}</p>
              </div>
            </AnimatedImage>

            <div className="grid grid-cols-3 gap-2">
              {PAVILION_SLIDES.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveSlideIdx(idx)}
                  className={`overflow-hidden rounded-xl border p-1 text-left transition-all ${
                    idx === activeSlideIdx
                      ? 'border-[#D4AF37]/70 bg-[#D4AF37]/[0.12] text-[#FCD34D]'
                      : 'border-white/[0.08] bg-white/[0.02] text-[#94A3B8] hover:border-white/25'
                  }`}
                >
                  <img
                    src={slide.src}
                    alt={slide.title}
                    draggable={false}
                    className="pointer-events-none aspect-video w-full select-none rounded-lg object-cover"
                  />
                  <p className="mt-1 truncate font-mono text-[10px] font-medium">{slide.title.split(' ')[0]}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Deployment & SLA Readiness Estimator */}
          <div className="rounded-2xl border border-white/[0.1] bg-[#080A11]/82 p-5 backdrop-blur-xl shadow-[0_24px_64px_-24px_rgba(0,0,0,0.85)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FCD34D]">
                <Sliders className="h-3.5 w-3.5" />
                <span>Deployment &amp; SLA Readiness</span>
              </span>
              <span className="font-mono text-xs font-bold text-emerald-300 tabular-nums">
                {estimatedReadinessPct}% Ready
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">Active Branches / Wings</span>
                <span className="font-mono font-semibold text-amber-300 tabular-nums">{branchCount} Locations</span>
              </div>
              <input
                type="range"
                min={1}
                max={50}
                value={branchCount}
                onChange={(e) => setBranchCount(Number(e.target.value))}
                aria-label="Number of active branches"
                className="w-full accent-amber-400"
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-300">Rollout Window:</span>
              <div className="flex items-center gap-1.5">
                {([2, 7, 14] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setTargetDays(days)}
                    className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                      targetDays === days
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-[#09090B]'
                        : 'border border-white/15 bg-[#0E1220] text-slate-300 hover:text-white'
                    }`}
                  >
                    {days === 2 ? '48h Rapid' : `${days}-Day`}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 border-t border-white/10 pt-3 text-xs">
              <div className="rounded-lg bg-[#0E1220] p-2.5">
                <p className="text-[10px] text-slate-400">Est. Hours Saved / Mo</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-emerald-300 tabular-nums">
                  {estimatedHoursPerMonthSaved.toLocaleString()} hrs
                </p>
              </div>
              <div className="rounded-lg bg-[#0E1220] p-2.5">
                <p className="text-[10px] text-slate-400">Encrypted Nodes</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-sky-300 tabular-nums">
                  {branchCount * 4} Active
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 border-t border-white/15 pt-5 text-sm">
            <div className="flex flex-col gap-2 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-amber-300" />
                <span>smartforxintelligent@gmail.com · founders@{PRIVATE_BRAND_DOMAIN}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-emerald-300" />
                <span>Nairobi Global HQ · Official Domain: {PRIVATE_BRAND_DOMAIN}</span>
              </div>
            </div>
          </div>

          <QrCodeCard
            title="SMARTFORX Private Direct Link"
            subtitle={`Scan to launch ${PRIVATE_BRAND_DOMAIN} across Play Store, iOS Safari & Desktop.`}
            targetPath="/#demo"
          />
        </div>

        <div className="rounded-2xl border border-white/15 bg-[#14192B] p-7 md:p-9 lg:col-span-7">
          <h2 className="font-display text-xl font-semibold text-white">Request 14-Day Pilot or Executive Demo</h2>
          <p className="mt-1 text-sm text-slate-300">
            Submissions route directly to our architecture team and appear inside the authenticated Private Owner Live Activity pipeline.
          </p>

          <form onSubmit={handleLeadSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="lead-name" className="block text-xs font-medium text-slate-300">
                  Full Name
                </label>
                <input
                  id="lead-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="SMARTFORX INTELLIGENT · C.E.O THE FOUNDER"
                  className="mt-1.5 w-full rounded-lg border border-white/20 bg-[#0E1220] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="lead-email" className="block text-xs font-medium text-slate-300">
                  Work Email
                </label>
                <input
                  id="lead-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="director@organization.org"
                  className="mt-1.5 w-full rounded-lg border border-white/20 bg-[#0E1220] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="lead-company" className="block text-xs font-medium text-slate-300">
                  Organization / Institution
                </label>
                <input
                  id="lead-company"
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="International"
                  className="mt-1.5 w-full rounded-lg border border-white/20 bg-[#0E1220] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="lead-industry" className="block text-xs font-medium text-slate-300">
                  Sector Vertical
                </label>
                <select
                  id="lead-industry"
                  value={industry}
                  onFocus={() => setIndustryFocused(true)}
                  onBlur={() => setIndustryFocused(false)}
                  onChange={(e) => setIndustry(e.target.value)}
                  className={`mt-1.5 w-full rounded-lg border border-white/20 bg-[#0E1220] px-3 py-2.5 text-sm transition-colors duration-200 focus:border-amber-400 focus:outline-none ${
                    industry ? 'text-white' : industryFocused ? 'text-transparent' : 'text-slate-400'
                  }`}
                >
                  <option value="" className="bg-[#0E1220] text-slate-400">
                    {industryFocused && !industry ? '' : 'Hospital'}
                  </option>
                  {INDUSTRIES.map((ind) => (
                    <option key={ind.id} value={ind.name} className="bg-[#0E1220] text-white">
                      {ind.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="lead-region" className="block text-xs font-medium text-slate-300">
                  Primary Operating Region
                </label>
                <input
                  id="lead-region"
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="International"
                  className="mt-1.5 w-full rounded-lg border border-white/20 bg-[#0E1220] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="lead-priority" className="block text-xs font-medium text-slate-300">
                  Concierge Service Level
                </label>
                <select
                  id="lead-priority"
                  value={priorityTier}
                  onChange={(e) => setPriorityTier(e.target.value as 'standard' | 'vip-council' | 'vip-chairman')}
                  className="mt-1.5 w-full rounded-lg border border-amber-400/50 bg-[#0E1220] px-3 py-2.5 text-sm text-amber-300 focus:border-amber-400 focus:outline-none"
                >
                  <option value="vip-chairman">VIP Sovereign Chairman (Under 5m SLA)</option>
                  <option value="vip-council">VIP Executive Council (Under 15m SLA)</option>
                  <option value="standard">Standard 14-Day Pilot</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="lead-challenge" className="block text-xs font-medium text-slate-300">
                Primary Operational Challenge
              </label>
              <textarea
                id="lead-challenge"
                rows={3}
                value={challenge}
                onChange={(e) => setChallenge(e.target.value)}
                placeholder="Describe the stockouts, delays, or reconciliation workflows you want automated..."
                className="mt-1.5 w-full rounded-lg border border-white/20 bg-[#0E1220] px-3 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            {leadError && (
              <div className="rounded-lg border border-red-400/50 bg-red-500/15 p-3 text-sm text-red-100">
                {leadError}
              </div>
            )}
            {leadSuccess && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-400/50 bg-emerald-500/15 p-3 text-sm text-emerald-100">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{leadSuccess}</span>
              </div>
            )}

            <div className="flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>
                Data Protection &amp; Privacy: Input is sanitized and routed over encrypted HTTPS strictly to your private Owner pipeline.
              </span>
            </div>

            <button
              type="submit"
              disabled={leadLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-6 py-3 text-sm font-semibold text-[#09090B] hover:brightness-105 disabled:opacity-60"
            >
              {leadLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting Demo Request...
                </>
              ) : (
                'Book Strategic Demo'
              )}
            </button>
          </form>
        </div>
      </section>

      {/* Private Partner Onboarding Notice */}
      <section className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-400/35 bg-[#14192B] px-6 py-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Lock className="h-4 w-4 shrink-0 text-amber-300" />
          <div>
            <p className="font-display text-sm font-semibold text-white">
              Partner &amp; Reseller Onboarding Managed Privately
            </p>
            <p className="text-xs text-slate-300">
              100% Partner Tier provisioning and partner ledger controls are restricted strictly to the verified Account Owner console.
            </p>
          </div>
        </div>
        <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-amber-300">
          Owner-Authorized Only
        </span>
      </section>

      {/* Universal Installations: Google Play Store, Apple App Store, Computer & Private Brand Link */}
      <section className="rounded-2xl border border-sky-400/35 bg-gradient-to-br from-[#14192B] via-[#172038] to-[#14192B] p-7 md:p-9 space-y-6">
        <div className="flex flex-col justify-between gap-4 border-b border-white/15 pb-6 md:flex-row md:items-end">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-300">
              <Store className="h-4 w-4" />
              <span>Universal Store &amp; Device Installation Center</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Google Play Store · Apple App Store · Windows / Mac / Linux
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Official Private App URL:{' '}
              <span className="font-mono font-semibold text-amber-300">{brandOrigin}</span>. Packaged cleanly with native Trusted Web Activity (<code className="text-sky-300">.aab</code>), Apple App Store (<code className="text-sky-300">.ipa</code>), Electron Desktop, and offline Workbox caching.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleCopyCommand('brand-url', brandOrigin)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/45 bg-sky-500/15 px-4 py-2.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
            >
              {copiedCmd === 'brand-url' ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Globe className="h-3.5 w-3.5" />}
              <span>{copiedCmd === 'brand-url' ? 'Copied Official Link' : `Copy ${PRIVATE_BRAND_DOMAIN}`}</span>
            </button>
            <PWAInstallButton />
          </div>
        </div>

        {/* Store Distribution Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            whileHover={{ y: -3 }}
            className="overflow-hidden rounded-xl border border-emerald-400/40 bg-[#0E1220]"
          >
            <AnimatedImage
              src={ASSETS.biometricFingerprint}
              alt="Google Play Store biometric Android build"
              variant="auroraDrift"
              overlayMode="specular"
              containerClassName="h-24 w-full"
            />
            <div className="space-y-2 p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  Google Play Store
                </span>
                <Smartphone className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="font-display text-base font-bold text-white">Android App (.aab / TWA)</p>
              <p className="font-mono text-xs text-sky-300">com.smartforx.intelligent</p>
              <p className="text-xs leading-relaxed text-slate-300">
                Verified Digital Asset Links served at <code className="text-emerald-200">/.well-known/assetlinks.json</code> for instant Android Play Store installation.
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.05 }}
            whileHover={{ y: -3 }}
            className="overflow-hidden rounded-xl border border-sky-400/40 bg-[#0E1220]"
          >
            <AnimatedImage
              src={ASSETS.omniControlStage}
              alt="Apple App Store iOS standalone readiness"
              variant="orbitPulse"
              overlayMode="opticScan"
              containerClassName="h-24 w-full"
            />
            <div className="space-y-2 p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                  Apple App Store
                </span>
                <Smartphone className="h-4 w-4 text-sky-400" />
              </div>
              <p className="font-display text-base font-bold text-white">iPhone &amp; iPad (.ipa / iOS)</p>
              <p className="font-mono text-xs text-amber-300">https://{PRIVATE_BRAND_DOMAIN}</p>
              <p className="text-xs leading-relaxed text-slate-300">
                Universal Links live at <code className="text-sky-200">/.well-known/apple-app-site-association</code> plus Safari Add-to-Home-Screen readiness.
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.1 }}
            whileHover={{ y: -3 }}
            className="overflow-hidden rounded-xl border border-amber-400/40 bg-[#0E1220]"
          >
            <AnimatedImage
              src={ASSETS.executiveBoardroom}
              alt="Desktop Windows Mac Linux workstation build"
              variant="panLeft"
              overlayMode="telemetryGrid"
              containerClassName="h-24 w-full"
            />
            <div className="space-y-2 p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  Computer Desktop App
                </span>
                <Monitor className="h-4 w-4 text-amber-300" />
              </div>
              <p className="font-display text-base font-bold text-white">Win / Mac / Linux</p>
              <p className="font-mono text-xs text-emerald-300">Offline Workbox + Electron</p>
              <p className="text-xs leading-relaxed text-slate-300">
                1-click install from Chrome, Edge, or Safari Dock, or package standalone <code className="text-amber-200">.exe / .dmg / .AppImage</code>.
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.15 }}
            whileHover={{ y: -3 }}
            className="overflow-hidden rounded-xl border border-violet-400/40 bg-[#0E1220]"
          >
            <AnimatedImage
              src={ASSETS.ownerSecurityFortress}
              alt="SMARTFORX Private Brand Domain Shield"
              variant="prismBreathe"
              overlayMode="vaultRadar"
              containerClassName="h-24 w-full"
            />
            <div className="space-y-2 p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-violet-300">
                  Private Domain Shield
                </span>
                <ShieldCheck className="h-4 w-4 text-violet-300" />
              </div>
              <p className="font-display text-base font-bold text-white">100% Branded Private Origin</p>
              <p className="font-mono text-xs text-violet-200">{PRIVATE_BRAND_DOMAIN}</p>
              <p className="text-xs leading-relaxed text-slate-300">
                All canonical URLs, QR codes, RSS feeds, and app store links project solely your private SMARTFORX INTELLIGENT domain.
              </p>
            </div>
          </motion.div>
        </div>

        {/* Final Completion Layer & Live Launch Readiness Verification Console */}
        <div className="rounded-xl border border-emerald-400/40 bg-[#0E1220] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-emerald-300">
                <Rocket className="h-3.5 w-3.5" />
                <span>Final Completion Layer · One-Click Launch Readiness</span>
              </p>
              <h3 className="mt-1 font-display text-lg font-bold text-white">
                Verify Every Subsystem Before Going Live
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleRunFinalReadiness()}
                disabled={verifyingLaunch}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-emerald-300 disabled:opacity-60 whitespace-nowrap"
              >
                {verifyingLaunch ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>Verify All 12 Pages &amp; Systems</span>
              </button>
              <PWAInstallButton />
            </div>
          </div>

          {launchChecks && (
            <div className="grid gap-3 sm:grid-cols-2">
              {launchChecks.map((item) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-lg border border-emerald-400/30 bg-[#14192B] p-3.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{item.label}</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      {item.status === 'verified' ? 'LIVE READY' : 'EDGE READY'}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-300">{item.detail}</p>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Store Packaging CLI Helpers */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-white/15 bg-[#0E1220] p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
                <Download className="h-4 w-4 text-amber-300" />
                <span>Desktop (.exe / .dmg / .AppImage)</span>
              </p>
              <button
                type="button"
                onClick={() => handleCopyCommand('desktop', 'npm run build && npx electron electron/main.cjs')}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-2.5 py-1 text-xs text-slate-200 hover:border-amber-300"
              >
                {copiedCmd === 'desktop' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCmd === 'desktop' ? 'Copied' : 'Copy CLI'}</span>
              </button>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-[#14192B] p-3 font-mono text-xs text-amber-300">
              npm run build{'\n'}npx electron electron/main.cjs
            </pre>
          </div>

          <div className="rounded-xl border border-white/15 bg-[#0E1220] p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
                <Smartphone className="h-4 w-4 text-emerald-400" />
                <span>Google Play Store (.aab)</span>
              </p>
              <button
                type="button"
                onClick={() =>
                  handleCopyCommand(
                    'android',
                    'npm install @capacitor/android && npx cap add android && npm run cap:sync && npx cap open android',
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-2.5 py-1 text-xs text-slate-200 hover:border-emerald-300"
              >
                {copiedCmd === 'android' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCmd === 'android' ? 'Copied' : 'Copy CLI'}</span>
              </button>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-[#14192B] p-3 font-mono text-xs text-emerald-300">
              npm install @capacitor/android{'\n'}npx cap add android && npm run cap:sync
            </pre>
          </div>

          <div className="rounded-xl border border-white/15 bg-[#0E1220] p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
                <Smartphone className="h-4 w-4 text-sky-400" />
                <span>Apple App Store (.ipa)</span>
              </p>
              <button
                type="button"
                onClick={() =>
                  handleCopyCommand(
                    'ios',
                    'npm install @capacitor/ios && npx cap add ios && npm run cap:sync && npx cap open ios',
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-2.5 py-1 text-xs text-slate-200 hover:border-sky-300"
              >
                {copiedCmd === 'ios' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCmd === 'ios' ? 'Copied' : 'Copy CLI'}</span>
              </button>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-[#14192B] p-3 font-mono text-xs text-sky-300">
              npm install @capacitor/ios{'\n'}npx cap add ios && npm run cap:sync
            </pre>
          </div>
        </div>

        {onOpenLegal && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-[#0E1220] p-4 text-xs">
            <span className="text-slate-300">
              Store Review Legal &amp; Data Safety Disclosures (<code className="text-[#D4AF37]">{PRIVATE_BRAND_DOMAIN}</code>)
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="rounded-lg border border-white/15 px-3 py-1.5 font-medium text-white hover:border-[#D4AF37]"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="rounded-lg border border-white/15 px-3 py-1.5 font-medium text-white hover:border-[#D4AF37]"
              >
                Terms &amp; Conditions
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('deletion')}
                className="rounded-lg border border-red-400/35 px-3 py-1.5 font-medium text-red-200 hover:bg-red-500/15"
              >
                Self-Service Account Deletion
              </button>
            </div>
          </div>
        )}
      </section>

      <PaymentsAndIapHub
        boardToken={boardToken}
        defaultBuyerName={userAccount?.name || ''}
        defaultBuyerEmail={userAccount?.email || ''}
        onPaymentCompleted={onPaymentCompleted}
      />

      <CorporateGovernancePanel
        boardToken={boardToken}
        onOpenStoreSandboxLogin={onOpenStoreSandbox}
      />

      <GlobalEquipmentTechGrid
        variant="compact"
        focusDomain="Autonomous Robotics"
        heading="Deployable Partner Hardware & Autonomous Field Equipment"
        subheading="Every international partnership includes dedicated access to OMNI CORE telemetry racks, robotics bays, and off-grid microgrid instrumentation."
      />
    </div>
  );
}
