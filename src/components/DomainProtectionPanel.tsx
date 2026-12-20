import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Globe,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';

interface DomainProtectionChecklist {
  domainLockConfirmed: boolean;
  autoRenewConfirmed: boolean;
  twoFactorConfirmed: boolean;
  dnssecConfirmed: boolean;
  billingBackupConfirmed: boolean;
}

interface RdapInspectionResult {
  checked: boolean;
  found: boolean;
  registrarName: string | null;
  expirationDate: string | null;
  statuses: string[];
  transferLockDetected: boolean;
  deleteLockDetected: boolean;
  updateLockDetected: boolean;
  note: string;
}

interface PrimaryDnsHealth {
  resolvesA: boolean;
  aRecords: string[];
  nsRecords: string[];
  mxRecords: string[];
  hasSpf: boolean;
  hasDmarc: boolean;
}

interface LookalikeScanEntry {
  domain: string;
  category: 'tld-swap' | 'typo' | 'homoglyph' | 'brand-spoof';
  reason: string;
  status: 'active-dns' | 'no-dns-record' | 'timeout';
  aRecords: string[];
  mxPresent: boolean;
  nsPresent: boolean;
}

interface DomainScanSummary {
  scannedAt: string;
  primaryDomain: string;
  rdap: RdapInspectionResult;
  primaryDns: PrimaryDnsHealth;
  totalChecked: number;
  activeLookalikes: number;
  noDnsCount: number;
  timeoutCount: number;
  entries: LookalikeScanEntry[];
}

interface DomainProtectionState {
  primaryDomain: string;
  registrarName: string;
  renewalReminderDate: string;
  lookalikeWatchEnabled: boolean;
  customWatchDomains: string[];
  checklist: DomainProtectionChecklist;
  lastScan: DomainScanSummary | null;
  updatedAt: string;
}

interface DomainProtectionPanelProps {
  boardToken: string;
  defaultDomain?: string;
}

const CHECKLIST_ITEMS: {
  key: keyof DomainProtectionChecklist;
  label: string;
  hint: string;
}[] = [
  {
    key: 'domainLockConfirmed',
    label: 'Domain Lock (clientTransferProhibited)',
    hint: 'Turn this on inside your domain registrar to block unauthorized transfers.',
  },
  {
    key: 'autoRenewConfirmed',
    label: 'Auto-Renew Enabled',
    hint: 'Turn on automatic renewal in your registrar billing panel before expiration.',
  },
  {
    key: 'billingBackupConfirmed',
    label: 'Valid Payment Method & Renewal Alerts',
    hint: 'Keep an unexpired card and secondary email so renewals never fail silently.',
  },
  {
    key: 'twoFactorConfirmed',
    label: '2-Step Verification on Registrar & Google Account',
    hint: 'Protects both your custom domain registrar and your hosted .run.app app.',
  },
  {
    key: 'dnssecConfirmed',
    label: 'DNSSEC Enabled',
    hint: 'Helps prevent DNS spoofing once your custom domain is live.',
  },
];

const CATEGORY_LABELS: Record<LookalikeScanEntry['category'], string> = {
  'tld-swap': 'TLD Swap',
  typo: 'Typo',
  homoglyph: 'Homoglyph',
  'brand-spoof': 'Brand Spoof',
};

export default function DomainProtectionPanel({
  boardToken,
  defaultDomain = 'smartforxintelligent.com',
}: DomainProtectionPanelProps) {
  const [state, setState] = useState<DomainProtectionState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [filterActiveOnly, setFilterActiveOnly] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadState = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/security/domain-protection', {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      const data = await res.json();
      if (res.ok && data?.primaryDomain) {
        setState(data as DomainProtectionState);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  }, [boardToken]);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  const saveSettings = async (patch: Partial<DomainProtectionState>) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/security/domain-protection', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save domain protection settings.');
      setState(data as DomainProtectionState);
      setFeedback({ type: 'success', text: 'Domain protection checklist and watch settings saved.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Save failed.',
      });
    } finally {
      setSaving(false);
    }
  };

  const runScan = async () => {
    setScanning(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/security/domain-protection/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          primaryDomain: state?.primaryDomain || defaultDomain,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lookalike scan failed.');
      if (data.state) {
        setState(data.state as DomainProtectionState);
      }
      const hits = data.summary?.activeLookalikes ?? 0;
      const total = data.summary?.totalChecked ?? 0;
      setFeedback({
        type: 'success',
        text: `Live RDAP & DNS scan complete: ${hits} active DNS hit${hits === 1 ? '' : 's'} out of ${total} lookalike variants checked.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Scan failed.',
      });
    } finally {
      setScanning(false);
    }
  };

  const handleAddCustomDomain = async () => {
    if (!state) return;
    const candidate = customInput.trim().toLowerCase();
    if (!candidate) return;
    const nextList = Array.from(new Set([...state.customWatchDomains, candidate])).slice(0, 15);
    setCustomInput('');
    await saveSettings({ customWatchDomains: nextList });
  };

  const handleRemoveCustomDomain = async (domain: string) => {
    if (!state) return;
    await saveSettings({
      customWatchDomains: state.customWatchDomains.filter((d) => d !== domain),
    });
  };

  if (loading || !state) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#09090B] p-5 text-xs text-[#A1A1AA] flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
        <span>Loading Domain Lock &amp; Lookalike Watchdog...</span>
      </div>
    );
  }

  const completedCount = Object.values(state.checklist).filter(Boolean).length;
  const lastScan = state.lastScan;
  const visibleEntries = (lastScan?.entries || []).filter((entry) =>
    filterActiveOnly ? entry.status === 'active-dns' : true,
  );

  return (
    <div className="rounded-xl border border-[#D4AF37]/30 bg-[#09090B] p-5 space-y-5">
      <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FCD34D]">
            <Lock className="h-3.5 w-3.5" />
            <span>Domain Lock · Auto-Renew Checklist · Lookalike Watchdog</span>
          </p>
          <h3 className="mt-1 font-display text-base font-bold text-white">
            Domain Ownership &amp; Spoof Monitor
          </h3>
        </div>
        <button
          type="button"
          disabled={scanning}
          onClick={() => void runScan()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {scanning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          <span>{scanning ? 'Scanning DNS & RDAP...' : 'Run Live Lookalike Scan'}</span>
        </button>
      </div>

      {/* Honest limitation disclosure */}
      <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-100">
        <strong className="text-amber-300">Important:</strong> This website cannot flip registrar switches or billing settings on your behalf. Turn on{' '}
        <strong>Domain Lock</strong> and <strong>Auto-Renew</strong> directly inside your domain registrar account (your hosted <code className="text-white">.run.app</code> preview address is managed by Google and protected by your Google account 2-Step Verification). Use the live scan below to check real public ICANN RDAP lock flags and monitor lookalike domains in DNS.
      </div>

      {/* Domain config + save */}
      <div className="grid gap-3 md:grid-cols-4">
        <label className="space-y-1 text-xs md:col-span-2">
          <span className="text-[#A1A1AA]">Primary Custom Domain</span>
          <input
            type="text"
            value={state.primaryDomain}
            onChange={(e) => setState({ ...state, primaryDomain: e.target.value })}
            placeholder="smartforxintelligent.com"
            className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-white"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-[#A1A1AA]">Registrar Name</span>
          <input
            type="text"
            value={state.registrarName}
            onChange={(e) => setState({ ...state, registrarName: e.target.value })}
            placeholder="e.g., Cloudflare / Namecheap"
            className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-[#A1A1AA]">Renewal Reminder Date</span>
          <input
            type="date"
            value={state.renewalReminderDate}
            onChange={(e) => setState({ ...state, renewalReminderDate: e.target.value })}
            className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#E4E4E7]">
          <input
            type="checkbox"
            checked={state.lookalikeWatchEnabled}
            onChange={(e) => setState({ ...state, lookalikeWatchEnabled: e.target.checked })}
            className="h-4 w-4 accent-[#D4AF37]"
          />
          <Eye className="h-3.5 w-3.5 text-emerald-400" />
          <span>Run automatic lookalike DNS watch every 12 hours while server is running</span>
        </label>
        <button
          type="button"
          disabled={saving}
          onClick={() =>
            void saveSettings({
              primaryDomain: state.primaryDomain,
              registrarName: state.registrarName,
              renewalReminderDate: state.renewalReminderDate,
              lookalikeWatchEnabled: state.lookalikeWatchEnabled,
              checklist: state.checklist,
            })
          }
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-3.5 py-1.5 text-xs font-semibold text-[#FCD34D] hover:bg-[#D4AF37]/25 disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          <span>Save Protection Settings</span>
        </button>
      </div>

      {/* Registrar Self-Attestation Checklist */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-white">Registrar Security Checklist (Self-Confirmed)</span>
          <span className="font-mono text-[11px] text-[#FCD34D]">
            {completedCount}/{CHECKLIST_ITEMS.length} confirmed
          </span>
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          {CHECKLIST_ITEMS.map((item) => {
            const checked = state.checklist[item.key];
            return (
              <label
                key={item.key}
                className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-xs transition-colors ${
                  checked
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-white/10 bg-[#111114] hover:border-white/25'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => {
                    const nextChecklist = { ...state.checklist, [item.key]: e.target.checked };
                    setState({ ...state, checklist: nextChecklist });
                    void saveSettings({ checklist: nextChecklist });
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-500"
                />
                <span className="min-w-0">
                  <span className="block font-semibold text-white">{item.label}</span>
                  <span className="block text-[11px] text-[#A1A1AA]">{item.hint}</span>
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Custom Watchlist Domains */}
      <div className="space-y-2 rounded-lg border border-white/10 bg-[#111114] p-3.5">
        <p className="text-xs font-semibold text-white">Custom Lookalike Domains to Watch ({state.customWatchDomains.length}/15)</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="e.g., smartforx.com or smartforx-pay.com"
            className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 font-mono text-xs text-white"
          />
          <button
            type="button"
            disabled={saving || !customInput.trim()}
            onClick={() => void handleAddCustomDomain()}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:border-[#D4AF37] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Watch Domain</span>
          </button>
        </div>
        {state.customWatchDomains.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {state.customWatchDomains.map((d) => (
              <span
                key={d}
                className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-[#09090B] px-2 py-1 font-mono text-[11px] text-[#E4E4E7]"
              >
                <span>{d}</span>
                <button
                  type="button"
                  onClick={() => void handleRemoveCustomDomain(d)}
                  aria-label={`Remove ${d}`}
                  className="text-[#94A3B8] hover:text-red-300"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Live Scan Results */}
      {lastScan && (
        <div className="space-y-4 border-t border-white/10 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <Globe className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Latest Registry &amp; DNS Scan: {lastScan.primaryDomain}</span>
            </span>
            <span className="font-mono text-[10px] text-[#94A3B8]">
              {new Date(lastScan.scannedAt).toLocaleString()}
            </span>
          </div>

          {/* Primary Domain RDAP + DNS Summary */}
          <div className="grid gap-3 md:grid-cols-2">
            <div
              className={`rounded-lg border p-3.5 text-xs space-y-1.5 ${
                lastScan.rdap.transferLockDetected
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-amber-400/40 bg-amber-500/10'
              }`}
            >
              <p className="inline-flex items-center gap-1.5 font-semibold text-white">
                {lastScan.rdap.transferLockDetected ? (
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                ) : (
                  <ShieldAlert className="h-4 w-4 text-amber-300" />
                )}
                <span>
                  ICANN RDAP Lock Check:{' '}
                  {lastScan.rdap.transferLockDetected
                    ? 'Transfer Lock Detected'
                    : lastScan.rdap.found
                      ? 'Transfer Lock NOT Detected'
                      : 'Not Registered / Unavailable'}
                </span>
              </p>
              <p className="text-[11px] leading-relaxed text-[#E4E4E7]">{lastScan.rdap.note}</p>
              {(lastScan.rdap.registrarName || lastScan.rdap.expirationDate) && (
                <p className="font-mono text-[10px] text-[#CBD5E1]">
                  {lastScan.rdap.registrarName ? `Registrar: ${lastScan.rdap.registrarName}` : ''}
                  {lastScan.rdap.registrarName && lastScan.rdap.expirationDate ? ' · ' : ''}
                  {lastScan.rdap.expirationDate ? `Expires: ${lastScan.rdap.expirationDate}` : ''}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-white/10 bg-[#111114] p-3.5 text-xs space-y-1.5">
              <p className="font-semibold text-white">Primary DNS &amp; Email Anti-Spoof Signals</p>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                <span className={lastScan.primaryDns.resolvesA ? 'text-emerald-300' : 'text-[#94A3B8]'}>
                  A Record: {lastScan.primaryDns.resolvesA ? `${lastScan.primaryDns.aRecords.length} active` : 'None'}
                </span>
                <span className={lastScan.primaryDns.nsRecords.length > 0 ? 'text-emerald-300' : 'text-[#94A3B8]'}>
                  NS Records: {lastScan.primaryDns.nsRecords.length}
                </span>
                <span className={lastScan.primaryDns.hasSpf ? 'text-emerald-300' : 'text-amber-300'}>
                  SPF: {lastScan.primaryDns.hasSpf ? 'Present' : 'Missing'}
                </span>
                <span className={lastScan.primaryDns.hasDmarc ? 'text-emerald-300' : 'text-amber-300'}>
                  DMARC: {lastScan.primaryDns.hasDmarc ? 'Present' : 'Missing'}
                </span>
              </div>
              <p className="text-[11px] text-[#A1A1AA]">
                SPF and DMARC help stop scammers from sending emails pretending to be your domain.
              </p>
            </div>
          </div>

          {/* Lookalike Table Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              <span className="text-[#E4E4E7]">Checked: {lastScan.totalChecked}</span>
              <span className={lastScan.activeLookalikes > 0 ? 'text-amber-300 font-semibold' : 'text-emerald-300'}>
                Active DNS: {lastScan.activeLookalikes}
              </span>
              <span className="text-[#94A3B8]">No DNS: {lastScan.noDnsCount}</span>
            </div>
            <button
              type="button"
              onClick={() => setFilterActiveOnly((v) => !v)}
              className="rounded border border-white/15 bg-[#111114] px-2.5 py-1 text-[11px] text-[#E4E4E7] hover:border-[#D4AF37]"
            >
              {filterActiveOnly ? 'Show All Variants' : 'Show Active DNS Only'}
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto rounded-lg border border-white/10 bg-[#111114]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 border-b border-white/10 bg-[#0D0F16] font-mono text-[10px] uppercase text-[#94A3B8]">
                <tr>
                  <th className="px-3 py-2">Variant Domain</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">DNS Status</th>
                  <th className="px-3 py-2 hidden sm:table-cell">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {visibleEntries.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-5 text-center text-[#94A3B8]">
                      No active DNS hits detected among the checked lookalike domains.
                    </td>
                  </tr>
                ) : (
                  visibleEntries.map((entry) => (
                    <tr key={entry.domain} className="hover:bg-white/[0.03]">
                      <td className="px-3 py-2 font-mono text-[11px] text-white">{entry.domain}</td>
                      <td className="px-3 py-2 text-[11px] text-[#CBD5E1] whitespace-nowrap">
                        {CATEGORY_LABELS[entry.category]}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {entry.status === 'active-dns' ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-amber-300">
                            <AlertTriangle className="h-3 w-3" />
                            ACTIVE DNS
                          </span>
                        ) : entry.status === 'timeout' ? (
                          <span className="font-mono text-[10px] text-[#94A3B8]">TIMEOUT</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-300/90">
                            <CheckCircle2 className="h-3 w-3" />
                            No DNS
                          </span>
                        )}
                      </td>
                      <td className="hidden px-3 py-2 text-[11px] text-[#94A3B8] sm:table-cell">
                        {entry.status === 'active-dns'
                          ? `${entry.aRecords.length ? `A: ${entry.aRecords[0]}` : ''}${entry.mxPresent ? ' · MX' : ''}${entry.nsPresent ? ' · NS' : ''}`.replace(/^ · /, '')
                          : entry.reason}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-[#71717A]">
            Note: A domain showing &quot;No DNS&quot; usually has no active website or mail server, though someone can still register and park a domain without DNS records. Review any &quot;Active DNS&quot; match manually—it may be unrelated or a spoof site.
          </p>
        </div>
      )}

      {feedback && (
        <p
          className={`rounded-lg border p-3 text-xs ${
            feedback.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}
