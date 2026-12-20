import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Church,
  Edit3,
  Eye,
  FileText,
  Globe2,
  Hospital,
  LayoutTemplate,
  Loader2,
  Megaphone,
  Music2,
  Phone,
  Radio,
  RefreshCw,
  RotateCcw,
  Save,
  Server,
  ShieldAlert,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import type { AppRoute, OwnerModuleId, SiteContentConfig, WorkspaceTab } from '../types';
import {
  DEFAULT_SITE_CONTENT,
  resetSiteContent,
  saveSiteContent,
  syncSiteContentFromServer,
  useSiteContent,
} from '../utils/siteContentConfig';

interface OwnerSiteEditorPanelProps {
  boardToken: string | null;
  onOpenLogoCustomizer: () => void;
  onSwitchOwnerModule: (module: OwnerModuleId) => void;
  onNavigate?: (route: AppRoute, tab?: WorkspaceTab) => void;
  onSessionExpired: () => void;
  onSiteUpdated?: () => void;
}

type EditorTab = 'hero-brand' | 'care-footer' | 'all-pages' | 'modules';

export default function OwnerSiteEditorPanel({
  boardToken,
  onOpenLogoCustomizer,
  onSwitchOwnerModule,
  onNavigate,
  onSessionExpired,
  onSiteUpdated,
}: OwnerSiteEditorPanelProps) {
  const liveContent = useSiteContent();
  const [draft, setDraft] = useState<SiteContentConfig>(liveContent);
  const [editorTab, setEditorTab] = useState<EditorTab>('hero-brand');
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  useEffect(() => {
    setDraft(liveContent);
  }, [liveContent]);

  const hasUnsavedChanges = useMemo(() => {
    const keys: (keyof SiteContentConfig)[] = [
      'brandTitle',
      'brandSubtitle',
      'operationsRegionBadge',
      'announcementEnabled',
      'announcementText',
      'heroTitle',
      'heroWelcomeMessage',
      'heroPrimaryCtaLabel',
      'heroSecondaryCtaLabel',
      'heroAudienceStrip',
      'solutionsTitle',
      'solutionsSubtitle',
      'omniCoreTitle',
      'omniCoreSubtitle',
      'industriesTitle',
      'industriesSubtitle',
      'researchHubTitle',
      'researchHubSubtitle',
      'labTitle',
      'labSubtitle',
      'demoTitle',
      'demoSubtitle',
      'churchTitle',
      'churchSubtitle',
      'broadcastTitle',
      'broadcastSubtitle',
      'bandTaglineOverride',
      'supportPhonePrimary',
      'supportPhoneSecondary',
      'contactEmail',
      'hqAddressLabel',
      'footerCopyright',
      'footerCharterLine',
    ];
    return keys.some((k) => draft[k] !== liveContent[k]);
  }, [draft, liveContent]);

  const updateField = <K extends keyof SiteContentConfig>(key: K, value: SiteContentConfig[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleRefreshFromServer = async () => {
    setRefreshing(true);
    setStatusMessage(null);
    const latest = await syncSiteContentFromServer();
    setDraft(latest);
    setRefreshing(false);
  };

  const handleSave = async () => {
    if (!boardToken) {
      setStatusMessage({ type: 'error', text: 'Owner session required to publish changes.' });
      return;
    }
    setSaving(true);
    setStatusMessage(null);
    const result = await saveSiteContent(boardToken, draft);
    setSaving(false);

    if (!result.ok) {
      if (result.status === 401) {
        onSessionExpired();
      }
      setStatusMessage({ type: 'error', text: result.error || 'Could not save website edits.' });
      return;
    }

    if (result.siteContent) {
      setDraft(result.siteContent);
    }
    setStatusMessage({
      type: 'success',
      text: 'Entire-system website changes saved and published live across all pages and desks.',
    });
    onSiteUpdated?.();
  };

  const handleReset = async () => {
    if (!boardToken) {
      setDraft(DEFAULT_SITE_CONTENT);
      return;
    }
    setResetting(true);
    setStatusMessage(null);
    const result = await resetSiteContent(boardToken);
    setResetting(false);
    if (!result.ok) {
      if (result.status === 401) onSessionExpired();
      setStatusMessage({ type: 'error', text: result.error || 'Could not restore defaults.' });
      return;
    }
    if (result.siteContent) setDraft(result.siteContent);
    setStatusMessage({ type: 'success', text: 'Factory website defaults restored across the entire system.' });
    onSiteUpdated?.();
  };

  const subsystemEditors: {
    id: string;
    title: string;
    description: string;
    icon: typeof Sparkles;
    actionLabel: string;
    onClick: () => void;
  }[] = [
    {
      id: 'logo',
      title: 'Logo, Royal Crest & Animations',
      description: 'Upload custom brand emblem images and choose motion styles across the entire site.',
      icon: Sparkles,
      actionLabel: 'Edit Logo & Anim',
      onClick: onOpenLogoCustomizer,
    },
    {
      id: 'systems',
      title: 'All-Systems Backend Control',
      description: 'Toggle lockdown, configure security switches, inspect backend telemetry, and manage APIs.',
      icon: Server,
      actionLabel: 'Open All Systems',
      onClick: () => onSwitchOwnerModule('backend-monitor'),
    },
    {
      id: 'users-directory',
      title: 'Clients & Employees Removal Desk',
      description: 'Monitor registered clients & employees and remove any client or employee (Owner-only).',
      icon: Users,
      actionLabel: 'Manage Directory',
      onClick: () => onSwitchOwnerModule('live-feed'),
    },
    {
      id: 'intrusion',
      title: 'Intrusion Radar & Firewall Gate',
      description: 'Control security alarms, quarantine rules, and non-member blocking.',
      icon: ShieldAlert,
      actionLabel: 'Security & Shield',
      onClick: () => onSwitchOwnerModule('intrusion-defense'),
    },
    {
      id: 'building-floors',
      title: 'Building Floors & Rooms (28 Floors)',
      description: 'Inspect and edit all 28 building floors, 2,185 rooms, 3,240 doors, and blueprints.',
      icon: Building2,
      actionLabel: 'Edit Building & Rooms',
      onClick: () => onSwitchOwnerModule('building-floors'),
    },
    {
      id: 'mall',
      title: 'Market Hub Mall & Products',
      description: 'Add, edit prices, rename wings, publish products, and manage Mall inventory.',
      icon: Store,
      actionLabel: 'Edit Mall Studio',
      onClick: () => onSwitchOwnerModule('market-mall'),
    },
    {
      id: 'hospital',
      title: 'Hospital Wards & Clinical Ops',
      description: 'Edit ICU ward counts, bed readiness, trauma protocols, and pharmacy alerts.',
      icon: Hospital,
      actionLabel: 'Edit Hospital',
      onClick: () => onSwitchOwnerModule('hospital-ops'),
    },
    {
      id: 'church',
      title: 'Church Services & Outreach',
      description: 'Publish weekly services, edit sanctuary capacity, and manage prayer ministries.',
      icon: Church,
      actionLabel: 'Edit Church',
      onClick: () => onSwitchOwnerModule('church-activities'),
    },
    {
      id: 'broadcast',
      title: '5K Broadcast Media Channels',
      description: 'Update live stream links, channel titles, and 14-platform media feeds.',
      icon: Radio,
      actionLabel: 'Edit Broadcast',
      onClick: () => onSwitchOwnerModule('broadcast-studio'),
    },
    {
      id: 'band',
      title: 'Band Studio Tracks & Concerts',
      description: 'Edit studio masters, tour concert dates, ticket seats, and bookings.',
      icon: Music2,
      actionLabel: 'Edit Band',
      onClick: () => onSwitchOwnerModule('band-studio'),
    },
    {
      id: 'private-office',
      title: 'Private Office & 8 Staff Roles',
      description: 'Edit executive memos, appointments, notepad, and staff task dispatches.',
      icon: Edit3,
      actionLabel: 'Private Office',
      onClick: () => onSwitchOwnerModule('private-office'),
    },
  ];

  return (
    <div className="space-y-6 rounded-2xl border border-[#D4AF37]/35 bg-[#111114] p-6">
      {/* Header & Top Actions */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
            <Edit3 className="h-3.5 w-3.5" />
            <span>Entire-System Owner Editor &amp; Live Studio</span>
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]">
            Edit the Entire Website &amp; Platform Controls
          </h2>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            One central place to edit every route headline, copy, contact desk, announcement bar, footer charter, and launch any operational backend editor.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasUnsavedChanges && (
            <span className="rounded-md border border-amber-400/45 bg-amber-500/15 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-amber-200">
              Unsaved Edits
            </span>
          )}
          <button
            type="button"
            disabled={refreshing || saving}
            onClick={handleRefreshFromServer}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
          <button
            type="button"
            disabled={resetting || saving}
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs font-medium text-[#A1A1AA] hover:border-amber-400/50 hover:text-amber-200 disabled:opacity-60"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restore Defaults</span>
          </button>
          <button
            type="button"
            disabled={saving || resetting}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#09090B] transition-colors hover:bg-[#E0BE4A] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>{saving ? 'Publishing...' : 'Save & Publish System'}</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            statusMessage.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMessage.text}</span>
          </span>
          {onNavigate && statusMessage.type === 'success' && (
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="rounded-md bg-[#D4AF37] px-3 py-1 font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap"
            >
              View Live Home
            </button>
          )}
        </div>
      )}

      {/* Navigation Tabs across Entire System */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#09090B] p-1.5">
        {(
          [
            { id: 'hero-brand', label: '1. Brand, Hero & Banner', icon: Megaphone },
            { id: 'care-footer', label: '2. Call Desk, Email & Footer', icon: Phone },
            { id: 'all-pages', label: '3. All System Pages', icon: Globe2 },
            { id: 'modules', label: '4. Backend Studios & Users', icon: Server },
          ] as const
        ).map((tab) => {
          const TabIcon = tab.icon;
          const active = editorTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setEditorTab(tab.id)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                active ? 'bg-[#D4AF37] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              <TabIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Live Preview Strip */}
      <div className="rounded-xl border border-white/10 bg-[#09090B] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
            <Eye className="h-3.5 w-3.5" />
            <span>Live System Preview</span>
          </p>
          <span className="font-mono text-[10px] text-[#71717A]">
            Last published: {new Date(liveContent.updatedAt).toLocaleString()} · {liveContent.updatedBy}
          </span>
        </div>

        {draft.announcementEnabled && draft.announcementText.trim() && (
          <div className="rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-3 py-2 text-center text-xs font-semibold text-[#FCD34D]">
            {draft.announcementText}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-12">
          <div className="md:col-span-8 space-y-1.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#D4AF37]">
              {draft.brandTitle} · {draft.brandSubtitle} | {draft.operationsRegionBadge}
            </p>
            <p className="font-display text-lg font-bold text-[#FAFAFA]">{draft.heroTitle}</p>
            <p className="text-xs leading-relaxed text-[#A1A1AA] line-clamp-2">{draft.heroWelcomeMessage}</p>
          </div>
          <div className="md:col-span-4 rounded-lg border border-white/10 bg-[#111114] p-3 text-[11px] space-y-1">
            <p className="font-semibold text-emerald-300">Direct Call Desk</p>
            <p className="font-mono text-[#D4AF37]">
              {draft.supportPhonePrimary}
              {draft.supportPhoneSecondary ? ` / ${draft.supportPhoneSecondary}` : ''}
            </p>
            <p className="truncate font-mono text-[#A1A1AA]">{draft.contactEmail}</p>
          </div>
        </div>
      </div>

      {/* TAB 1: Brand, Hero & Banner */}
      {editorTab === 'hero-brand' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-white/10 bg-[#09090B] p-5">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <Megaphone className="h-4 w-4 text-[#D4AF37]" />
              <h3 className="font-display text-sm font-bold text-[#FAFAFA]">
                Brand Header &amp; Live Announcement Banner
              </h3>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA]">Brand Title</label>
                <input
                  type="text"
                  maxLength={80}
                  value={draft.brandTitle}
                  onChange={(e) => updateField('brandTitle', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA]">Executive Subtitle</label>
                <input
                  type="text"
                  maxLength={80}
                  value={draft.brandSubtitle}
                  onChange={(e) => updateField('brandSubtitle', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#A1A1AA]">
                Operations Hub Label (Hero Kicker)
              </label>
              <input
                type="text"
                maxLength={80}
                value={draft.operationsRegionBadge}
                onChange={(e) => updateField('operationsRegionBadge', e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="rounded-lg border border-white/10 bg-[#111114] p-3 space-y-2.5">
              <label className="flex cursor-pointer items-center justify-between gap-3 text-xs font-medium text-[#FAFAFA]">
                <span>Show Top Site Announcement Banner</span>
                <input
                  type="checkbox"
                  checked={draft.announcementEnabled}
                  onChange={(e) => updateField('announcementEnabled', e.target.checked)}
                  className="h-4 w-4 accent-[#D4AF37]"
                />
              </label>
              <input
                type="text"
                maxLength={240}
                value={draft.announcementText}
                onChange={(e) => updateField('announcementText', e.target.value)}
                placeholder="e.g., Live 24/7 Service Desk Open · Call +254797978503"
                className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#52525B] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-white/10 bg-[#09090B] p-5">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <LayoutTemplate className="h-4 w-4 text-[#D4AF37]" />
              <h3 className="font-display text-sm font-bold text-[#FAFAFA]">
                Home Page Hero &amp; Welcome Statement
              </h3>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#A1A1AA]">Main Hero Headline</label>
              <input
                type="text"
                maxLength={140}
                value={draft.heroTitle}
                onChange={(e) => updateField('heroTitle', e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#A1A1AA]">Hero Welcome Message</label>
              <textarea
                rows={3}
                maxLength={600}
                value={draft.heroWelcomeMessage}
                onChange={(e) => updateField('heroWelcomeMessage', e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA]">Primary Button Label</label>
                <input
                  type="text"
                  maxLength={50}
                  value={draft.heroPrimaryCtaLabel}
                  onChange={(e) => updateField('heroPrimaryCtaLabel', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA]">Secondary Button Label</label>
                <input
                  type="text"
                  maxLength={50}
                  value={draft.heroSecondaryCtaLabel}
                  onChange={(e) => updateField('heroSecondaryCtaLabel', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#A1A1AA]">Hero Audience Strip</label>
              <input
                type="text"
                maxLength={200}
                value={draft.heroAudienceStrip}
                onChange={(e) => updateField('heroAudienceStrip', e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Call Desk, Email & Footer */}
      {editorTab === 'care-footer' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-white/10 bg-[#09090B] p-5">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <Phone className="h-4 w-4 text-emerald-400" />
              <h3 className="font-display text-sm font-bold text-[#FAFAFA]">
                Customer Care Direct Phones &amp; Support Email
              </h3>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA]">Primary Call Desk Number</label>
                <input
                  type="text"
                  maxLength={32}
                  value={draft.supportPhonePrimary}
                  onChange={(e) => updateField('supportPhonePrimary', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA]">
                  Secondary Call Desk Number
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={draft.supportPhoneSecondary}
                  onChange={(e) => updateField('supportPhoneSecondary', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA]">Official Support Email</label>
                <input
                  type="email"
                  maxLength={120}
                  value={draft.contactEmail}
                  onChange={(e) => updateField('contactEmail', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA]">HQ Location Label</label>
                <input
                  type="text"
                  maxLength={120}
                  value={draft.hqAddressLabel}
                  onChange={(e) => updateField('hqAddressLabel', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-white/10 bg-[#09090B] p-5">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <FileText className="h-4 w-4 text-[#D4AF37]" />
              <h3 className="font-display text-sm font-bold text-[#FAFAFA]">Footer Legal &amp; Charter Lines</h3>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#A1A1AA]">Footer Copyright Statement</label>
              <textarea
                rows={2}
                maxLength={240}
                value={draft.footerCopyright}
                onChange={(e) => updateField('footerCopyright', e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#A1A1AA]">
                Footer Charter &amp; Protection Line
              </label>
              <textarea
                rows={2}
                maxLength={260}
                value={draft.footerCharterLine}
                onChange={(e) => updateField('footerCharterLine', e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: All System Pages Headings & Copy */}
      {editorTab === 'all-pages' && (
        <div className="grid gap-4 lg:grid-cols-2">
          {(
            [
              {
                section: 'Solutions Page',
                titleKey: 'solutionsTitle' as const,
                subKey: 'solutionsSubtitle' as const,
                route: 'solutions' as AppRoute,
              },
              {
                section: 'OMNI CORE Command Workspace',
                titleKey: 'omniCoreTitle' as const,
                subKey: 'omniCoreSubtitle' as const,
                route: 'omni-core' as AppRoute,
              },
              {
                section: 'Industries & Hospital Portal',
                titleKey: 'industriesTitle' as const,
                subKey: 'industriesSubtitle' as const,
                route: 'industries' as AppRoute,
              },
              {
                section: 'Research Hub Observatory',
                titleKey: 'researchHubTitle' as const,
                subKey: 'researchHubSubtitle' as const,
                route: 'research-hub' as AppRoute,
              },
              {
                section: 'Intelligence Lab & Investor Deck',
                titleKey: 'labTitle' as const,
                subKey: 'labSubtitle' as const,
                route: 'lab' as AppRoute,
              },
              {
                section: 'Launch, Store & Strategic Demo',
                titleKey: 'demoTitle' as const,
                subKey: 'demoSubtitle' as const,
                route: 'demo' as AppRoute,
              },
              {
                section: 'Church Activities Sanctuary',
                titleKey: 'churchTitle' as const,
                subKey: 'churchSubtitle' as const,
                route: 'church-activities' as AppRoute,
              },
              {
                section: '5K Broadcast Media Studio',
                titleKey: 'broadcastTitle' as const,
                subKey: 'broadcastSubtitle' as const,
                route: 'broadcast' as AppRoute,
              },
            ] as const
          ).map((block) => (
            <div key={block.section} className="space-y-3 rounded-xl border border-white/10 bg-[#09090B] p-4">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">{block.section}</h3>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate(block.route)}
                    className="rounded border border-white/15 px-2 py-0.5 text-[10px] text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                  >
                    Open Page
                  </button>
                )}
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA]">Main Headline</label>
                <input
                  type="text"
                  maxLength={160}
                  value={draft[block.titleKey]}
                  onChange={(e) => updateField(block.titleKey, e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA]">Subtitle / Description</label>
                <textarea
                  rows={2}
                  maxLength={340}
                  value={draft[block.subKey]}
                  onChange={(e) => updateField(block.subKey, e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>
          ))}

          <div className="space-y-3 rounded-xl border border-white/10 bg-[#09090B] p-4 lg:col-span-2">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
              <h3 className="font-display text-sm font-bold text-[#D4AF37]">Band Music Soundstage Tagline</h3>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('band-music')}
                  className="rounded border border-white/15 px-2 py-0.5 text-[10px] text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                >
                  Open Band Page
                </button>
              )}
            </div>
            <input
              type="text"
              maxLength={260}
              value={draft.bandTaglineOverride}
              onChange={(e) => updateField('bandTaglineOverride', e.target.value)}
              placeholder="Optional custom tagline override for Band Music & 5K Soundstage (leave empty to use Band Backend tagline)"
              className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#52525B] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* TAB 4: Direct Subsystem Editors */}
      {editorTab === 'modules' && (
        <div className="space-y-3">
          <p className="text-xs text-[#A1A1AA]">
            Jump straight into any dedicated Owner editor across the entire platform to manage products, services, wards, users, security switches, and studios.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {subsystemEditors.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#09090B] p-4 text-left transition-colors hover:border-[#D4AF37]"
                >
                  <div className="space-y-1.5">
                    <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#D4AF37]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <p className="font-display text-sm font-bold text-[#FAFAFA]">{item.title}</p>
                    <p className="text-[11px] leading-relaxed text-[#A1A1AA]">{item.description}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4AF37]">
                    {item.actionLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
