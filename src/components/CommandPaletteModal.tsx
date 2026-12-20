import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  Archive,
  ArrowRight,
  Building2,
  Calculator,
  Church,
  Compass,
  FileSearch,
  Flame,
  Globe2,
  Handshake,
  Hospital,
  Layers,
  Music2,
  Radio,
  Scale,
  ShieldCheck,
  Store,
  Workflow,
  X,
} from 'lucide-react';
import { ASSETS } from '../data/smartforxData';
import type { AppRoute, OwnerModuleId, WorkspaceTab } from '../types';
import { TOTAL_SECTOR_COUNT, queryGlobalSectors } from '../utils/sectorCatalog';
import AnimatedSearchIcon from './AnimatedSearchIcon';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute, workspaceTab?: WorkspaceTab, industryId?: string) => void;
  onOpenOperatorSession?: () => void;
  onOpenOwnerModule?: (module: OwnerModuleId) => void;
  onOpenGlobalLocaleMoney?: (tab?: 'languages' | 'currencies' | 'wallet') => void;
  isOwnerAuthenticated?: boolean;
}

interface CommandItem {
  id: string;
  group: 'Owner Private Consoles' | 'Workspace Modules' | 'Platform Pages' | 'Sector Playbooks';
  title: string;
  subtitle: string;
  route: AppRoute;
  workspaceTab?: WorkspaceTab;
  industryId?: string;
  ownerModule?: OwnerModuleId;
  customAction?: 'languages' | 'wallet';
  icon: typeof Compass;
}

const PLATFORM_PAGES: CommandItem[] = [
  {
    id: 'page-activity',
    group: 'Owner Private Consoles',
    title: 'Private Owner Live Activity & Console',
    subtitle: 'Real-time visitor telemetry, session revocation & owner details',
    route: 'activity',
    ownerModule: 'live-feed',
    icon: ShieldCheck,
  },
  {
    id: 'page-board',
    group: 'Owner Private Consoles',
    title: 'Owner Board Pipeline (Leads & Partners)',
    subtitle: 'Manage strategic demo leads & 100% partner resellers',
    route: 'omni-core',
    workspaceTab: 'board',
    icon: Layers,
  },
  {
    id: 'action-languages',
    group: 'Platform Pages',
    title: '89 Languages Translator & 161 Currencies Wallet',
    subtitle: 'Translate the full platform live & switch global checkout currency',
    route: 'overview',
    customAction: 'languages',
    icon: Globe2,
  },
  {
    id: 'page-overview',
    group: 'Platform Pages',
    title: 'Executive Overview & Mission Control',
    subtitle: 'Hero, Neural Tech Dock, 12 Capabilities & Autonomous Mission Brief',
    route: 'overview',
    icon: Compass,
  },
  {
    id: 'page-mall',
    group: 'Platform Pages',
    title: 'SMARTFORX Market Hub Mall',
    subtitle: 'Public omnichannel storefronts, Cooking, Boutique, Gym, Fuel, Grocery & Dining',
    route: 'market-mall',
    icon: Store,
  },
  {
    id: 'page-church',
    group: 'Platform Pages',
    title: 'Church Activities & Fellowship',
    subtitle: 'Sanctuary services, RSVPs, confidential prayer requests & 5K global stream',
    route: 'church-activities',
    icon: Church,
  },
  {
    id: 'page-broadcast',
    group: 'Platform Pages',
    title: 'Broadcast Media Studio & All Platforms',
    subtitle: '14 linked video, audio & social channels, rolling teleprompter & voiceover TTS',
    route: 'broadcast',
    icon: Radio,
  },
  {
    id: 'page-band-music',
    group: 'Platform Pages',
    title: 'Band Music Studio & 5K Live Soundstage',
    subtitle: '5K concert recorder, polyphonic synth, 16-step beat deck, 14 music DSPs & VIP tour passes',
    route: 'band-music',
    icon: Music2,
  },
  {
    id: 'page-research-hub',
    group: 'Platform Pages',
    title: 'SMARTFORX INTELLIGENT RESEARCH HUB',
    subtitle: 'Ultra-fast live World Pulse news, multi-depth web-grounded dossiers & citations',
    route: 'research-hub',
    icon: Globe2,
  },
  {
    id: 'page-partner-directory',
    group: 'Platform Pages',
    title: 'Opt-In Partner & Connection Directory',
    subtitle: 'Voluntary profiles, transparent compatibility scores & mutual-opt-in contact unlock',
    route: 'partner-directory',
    icon: Handshake,
  },
  {
    id: 'page-creative-studio',
    group: 'Workspace Modules',
    title: 'OMNI CORE Creative Studio',
    subtitle: 'Songs, lyrics, movie scripts, animation storyboards & image prompt packs',
    route: 'omni-core',
    workspaceTab: 'creative-studio',
    icon: Layers,
  },
  {
    id: 'page-scenario-forecast',
    group: 'Workspace Modules',
    title: 'Data-Based Scenario Forecasting',
    subtitle: 'Interactive Conservative/Base/Optimistic growth model & sensitivity matrix',
    route: 'omni-core',
    workspaceTab: 'forecasting',
    icon: Activity,
  },
  {
    id: 'page-vault-archive',
    group: 'Owner Private Consoles',
    title: 'Private Downloads & Copies Vault (Owner-Only)',
    subtitle: 'Inspect, re-download, or re-copy every archived CSV, HTML briefing & clipboard copy',
    route: 'activity',
    ownerModule: 'vault-archive',
    icon: Archive,
  },
  {
    id: 'page-partner-tier',
    group: 'Owner Private Consoles',
    title: '100% Partner Tier & Reseller Hub (Owner-Only)',
    subtitle: 'Commission estimator, portal provisioning & registered network',
    route: 'activity',
    ownerModule: 'partner-tier',
    icon: Handshake,
  },
  {
    id: 'page-global-holidays',
    group: 'Owner Private Consoles',
    title: '195-Country Company Holiday Wishes (Owner-Only)',
    subtitle: 'Private national & international holiday greetings from your company',
    route: 'activity',
    ownerModule: 'global-holidays',
    icon: Globe2,
  },
  {
    id: 'page-solutions',
    group: 'Platform Pages',
    title: 'Solutions Architecture & ROI',
    subtitle: '6 Autonomous operational systems & module runners',
    route: 'solutions',
    icon: Layers,
  },
  {
    id: 'page-industries',
    group: 'Platform Pages',
    title: '1,000,016 Sector Playbooks & Hospital Operations',
    subtitle: 'Live Hospital ward telemetry + searchable global catalog across 20 macro domains',
    route: 'industries',
    icon: Hospital,
  },
  {
    id: 'page-lab',
    group: 'Platform Pages',
    title: 'Intelligence Lab & Investor Deck',
    subtitle: '10-slide board deck, research briefs & audit lab',
    route: 'lab',
    icon: FileSearch,
  },
  {
    id: 'page-demo',
    group: 'Platform Pages',
    title: 'Book Strategic Demo & Store Packages',
    subtitle: 'Pilot deployment, strategic contact & native store packages',
    route: 'demo',
    icon: Building2,
  },
];

const WORKSPACE_MODULES: CommandItem[] = [
  {
    id: 'ws-command',
    group: 'Workspace Modules',
    title: 'OMNI Command AI (Unified Core)',
    subtitle: 'Cross-enterprise orchestration across Hospital, Mall, Church, Treasury & Security (Online + Offline)',
    route: 'omni-core',
    workspaceTab: 'command',
    icon: ShieldCheck,
  },
  {
    id: 'ws-predict',
    group: 'Owner Private Consoles',
    title: '14-Day Risk Audit & Predictive CSV Scanner (Owner-Only)',
    subtitle: 'Forecast stockouts, fiscal drift & batch CSV anomalies',
    route: 'activity',
    ownerModule: 'predictive-csv',
    icon: Compass,
  },
  {
    id: 'ws-conflict',
    group: 'Owner Private Consoles',
    title: 'Conflict ZOPA Engine (Owner-Only)',
    subtitle: 'Multi-party ZOPA synthesis & binding SHA-256 milestones',
    route: 'activity',
    ownerModule: 'conflict-zopa',
    icon: Scale,
  },
  {
    id: 'ws-forensics',
    group: 'Owner Private Consoles',
    title: 'Forensic Invoice & CSV Scanner (Owner-Only)',
    subtitle: 'Detect duplicate invoices, split structuring & outliers',
    route: 'activity',
    ownerModule: 'forensic-scanner',
    icon: FileSearch,
  },
  {
    id: 'ws-integrity',
    group: 'Owner Private Consoles',
    title: 'SHA-256 Cyber Security Console (Owner-Only)',
    subtitle: '7-layer WAF, HMAC-SHA256 seal, 2FA & immutable hash chain',
    route: 'activity',
    ownerModule: 'sha256',
    icon: ShieldCheck,
  },
  {
    id: 'ws-hospital-ops',
    group: 'Owner Private Consoles',
    title: 'Hospital Backend Monitor (Owner-Only)',
    subtitle: 'Emergency trauma diversion, ICU beds, pharmacy stock & patient triage queue',
    route: 'activity',
    ownerModule: 'hospital-ops',
    icon: Hospital,
  },
  {
    id: 'ws-church-ops',
    group: 'Owner Private Consoles',
    title: 'Church Activities Monitor (Owner-Only)',
    subtitle: 'Sanctuary 5K stream, service scheduling, confidential prayers & outreach roster',
    route: 'activity',
    ownerModule: 'church-activities',
    icon: Church,
  },
  {
    id: 'ws-simulator',
    group: 'Workspace Modules',
    title: 'Crisis War-Room Simulator',
    subtitle: 'Compound FX, outage & supply shock survival curves',
    route: 'omni-core',
    workspaceTab: 'simulator',
    icon: Flame,
  },
  {
    id: 'ws-workflows',
    group: 'Workspace Modules',
    title: 'Autonomous 5-Stage Workflow Rules',
    subtitle: 'Compile natural-language SLAs into DAG escalation rules',
    route: 'omni-core',
    workspaceTab: 'workflows',
    icon: Workflow,
  },
  {
    id: 'ws-orchestrator',
    group: 'Workspace Modules',
    title: 'Autonomous Agent Fleet Orchestrator',
    subtitle: 'Scale concurrent monitoring agents across live nodes',
    route: 'omni-core',
    workspaceTab: 'orchestrator',
    icon: Activity,
  },
  {
    id: 'ws-government',
    group: 'Workspace Modules',
    title: 'County & Government Command',
    subtitle: 'Regional infrastructure telemetry & citizen escalation',
    route: 'omni-core',
    workspaceTab: 'government',
    icon: Building2,
  },
  {
    id: 'ws-impact',
    group: 'Workspace Modules',
    title: 'ROI & Executive Impact Studio',
    subtitle: 'Boardroom savings calculator & architectural showcase',
    route: 'omni-core',
    workspaceTab: 'impact',
    icon: Calculator,
  },
];

export default function CommandPaletteModal({
  isOpen,
  onClose,
  onNavigate,
  onOpenOperatorSession,
  onOpenOwnerModule,
  onOpenGlobalLocaleMoney,
  isOwnerAuthenticated = false,
}: CommandPaletteModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSelectedIndex(0);
      return;
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const results = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const baseItems = [...WORKSPACE_MODULES, ...PLATFORM_PAGES].filter((item) => {
      if (item.group === 'Owner Private Consoles' || item.route === 'activity') {
        return false;
      }
      if (isOwnerAuthenticated) return true;
      return item.workspaceTab !== 'board';
    });

    const matchedBase = q
      ? baseItems.filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            item.subtitle.toLowerCase().includes(q) ||
            item.group.toLowerCase().includes(q),
        )
      : baseItems;

    const sectorResult = queryGlobalSectors({
      categoryGroup: 'all',
      macroDomainId: 'all',
      searchQuery: q || 'hospital',
      page: 1,
      pageSize: q ? 6 : 4,
    });

    const sectorItems: CommandItem[] = sectorResult.items.map((sec) => ({
      id: `sector-${sec.id}`,
      group: 'Sector Playbooks',
      title: sec.name,
      subtitle: `${sec.sectorTag} · Est. $${sec.avgMonthlySavingsUsd.toLocaleString()}/mo`,
      route: 'industries',
      industryId: sec.id,
      icon: Globe2,
    }));

    return [...matchedBase, ...sectorItems].slice(0, 14);
  }, [query, isOwnerAuthenticated]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const executeItem = (chosen: CommandItem) => {
    if (chosen.customAction && onOpenGlobalLocaleMoney) {
      onClose();
      onOpenGlobalLocaleMoney(chosen.customAction);
      return;
    }
    onNavigate(chosen.route, chosen.workspaceTab, chosen.industryId);
    if (isOwnerAuthenticated && chosen.ownerModule) {
      onOpenOwnerModule?.(chosen.ownerModule);
    }
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
      } else if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault();
        executeItem(results[selectedIndex]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, results, selectedIndex, isOwnerAuthenticated]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isOwnerAuthenticated ? 'Private Owner Command Console' : 'SMARTFORX Quick Command & Tech Launcher'}
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#030408]/78 px-4 pt-16 backdrop-blur-md sm:pt-24"
      onClick={onClose}
    >
      <motion.div
        initial={prefersReducedMotion ? undefined : { opacity: 0, y: -10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/[0.14] bg-[#070910]/90 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-24 w-full overflow-hidden border-b border-white/[0.08] bg-[#06070B]">
          <motion.img
            src={ASSETS.searchPortalBanner}
            alt="SMARTFORX Quantum Search Radar"
            draggable={false}
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    scale: [1.03, 1.09, 1.03],
                    x: ['0%', '-1.2%', '1%', '0%'],
                  }
            }
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 10, repeat: Infinity, ease: 'easeInOut' }
            }
            className="h-full w-full object-cover object-center brightness-110 contrast-110"
          />
          {!prefersReducedMotion && (
            <>
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#D4AF37]/80 to-transparent"
                animate={{ top: ['-5%', '105%'] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'linear' }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent sfx-anim-specular"
              />
            </>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-[#09090B]/30 to-transparent" />
          <div className="absolute inset-x-4 bottom-2.5 flex items-center justify-between gap-2">
            <span className="font-display text-xs font-bold tracking-wide text-[#FCD34D]">
              SMARTFORX Quantum Search &amp; Command Hub
            </span>
            <span className="font-mono text-[10px] text-sky-300">
              {TOTAL_SECTOR_COUNT.toLocaleString()} Sectors Ready
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 border-b border-white/[0.08] bg-[#06070B]/70 px-4 py-3.5">
          <AnimatedSearchIcon size="lg" active={query.trim().length > 0} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isOwnerAuthenticated
                ? `Owner Command: jump to any tool, Mall, or search ${TOTAL_SECTOR_COUNT.toLocaleString()} sectors...`
                : `Quick Launcher: jump to Mall, OMNI CORE, Hospital, Translator, or ${TOTAL_SECTOR_COUNT.toLocaleString()} sectors...`
            }
            className="w-full bg-transparent text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-lg border border-white/[0.08] p-1.5 text-[#94A3B8] transition-colors hover:border-white/20 hover:text-[#FAFAFA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2 space-y-0.5">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#94A3B8]">
              No matching command or sector found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => executeItem(item)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                    active
                      ? 'bg-[#D4AF37]/[0.14] text-[#FAFAFA] shadow-[inset_0_0_0_1px_rgba(212,175,55,0.28)]'
                      : 'text-[#CBD5E1] hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#FCD34D]' : 'text-[#71717A]'}`} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">{item.title}</span>
                        <span className="hidden text-[11px] text-[#52525B] sm:inline">· {item.group}</span>
                      </div>
                      <p className="truncate text-xs text-[#94A3B8]">{item.subtitle}</p>
                    </div>
                  </div>
                  <ArrowRight className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#FCD34D]' : 'text-[#3F3F46]'}`} />
                </button>
              );
            })
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#06070B]/70 px-4 py-2.5 text-[11px] text-[#71717A]">
          <div className="flex items-center gap-3 font-mono text-[10px]">
            <span><kbd className="rounded border border-white/[0.12] bg-white/[0.04] px-1.5 py-0.5 text-[#CBD5E1]">↵</kbd> Launch</span>
            <span>·</span>
            <span>Up / Down to navigate</span>
            <span>·</span>
            <span>Esc to close</span>
          </div>
          <div className="flex items-center gap-4">
            {onOpenGlobalLocaleMoney && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGlobalLocaleMoney('languages');
                }}
                className="font-medium text-sky-300 hover:underline whitespace-nowrap shrink-0"
              >
                89 Languages &amp; Currency
              </button>
            )}
            {onOpenOperatorSession && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenOperatorSession();
                }}
                className="font-medium text-[#D4AF37] hover:underline whitespace-nowrap shrink-0"
              >
                Account &amp; Sessions →
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
