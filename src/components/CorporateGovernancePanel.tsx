import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  Globe,
  Loader2,
  Plus,
  Save,
  Shield,
  ShieldCheck,
  Store,
} from 'lucide-react';
import type { CorporateGovernanceConfig, StoreAssetsReadinessPack } from '../types';
import { copyToClipboardSafely } from '../utils/qrAndExport';
import DomainProtectionPanel from './DomainProtectionPanel';

interface CorporateGovernancePanelProps {
  boardToken?: string | null;
  compactMode?: boolean;
  onOpenStoreSandboxLogin?: () => void;
}

export default function CorporateGovernancePanel({
  boardToken = null,
  compactMode = false,
  onOpenStoreSandboxLogin,
}: CorporateGovernancePanelProps) {
  const [gov, setGov] = useState<CorporateGovernanceConfig | null>(null);
  const [storePack, setStorePack] = useState<StoreAssetsReadinessPack | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Editable Owner governance fields
  const [companyName, setCompanyName] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [domainInput, setDomainInput] = useState('');
  const [playShaInput, setPlayShaInput] = useState('');
  const [appleTeamInput, setAppleTeamInput] = useState('');

  // Quick-add Permit fields
  const [newJurisdiction, setNewJurisdiction] = useState('');
  const [newAuthority, setNewAuthority] = useState('');
  const [newPermitType, setNewPermitType] = useState('');

  // Quick-add Insurance fields
  const [newInsProvider, setNewInsProvider] = useState('');
  const [newInsCoverage, setNewInsCoverage] = useState('');
  const [newInsLimit, setNewInsLimit] = useState('$5,000,000 USD');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [govRes, storeRes] = await Promise.all([
        fetch('/api/corporate/governance'),
        fetch('/api/store/assets'),
      ]);
      const govData = await govRes.json().catch(() => null);
      const storeData = await storeRes.json().catch(() => null);
      if (govRes.ok && govData?.legalCompanyName) {
        const cfg = govData as CorporateGovernanceConfig;
        setGov(cfg);
        setCompanyName(cfg.legalCompanyName);
        setRegNumber(cfg.registrationNumber);
        setDomainInput(cfg.officialDomain);
        setPlayShaInput(cfg.androidPlaySha256 || '');
        setAppleTeamInput(cfg.appleTeamId || '');
      }
      if (storeRes.ok && storeData?.appName) {
        setStorePack(storeData as StoreAssetsReadinessPack);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyToClipboardSafely(text, {
      title: `Governance Copy · ${key}`,
      format: /^https?:\/\//i.test(text.trim()) ? 'url' : 'clipboard',
    });
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const handleSaveGovernance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardToken) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/corporate/governance', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          legalCompanyName: companyName,
          registrationNumber: regNumber,
          officialDomain: domainInput,
          androidPlaySha256: playShaInput,
          appleTeamId: appleTeamInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update governance registry.');
      setFeedback({ type: 'success', text: 'Company entity, official domain, and signing keys updated.' });
      await fetchAll();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Governance update failed.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddPermit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardToken || !newJurisdiction.trim() || !newPermitType.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/corporate/permits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          jurisdiction: newJurisdiction.trim(),
          authority: newAuthority.trim() || 'National Trade & Data Regulator',
          permitType: newPermitType.trim(),
          scope: 'Website & Platform',
          status: 'Active Compliance',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not add operating permit.');
      setNewJurisdiction('');
      setNewAuthority('');
      setNewPermitType('');
      setFeedback({ type: 'success', text: 'Operating permit added to registry.' });
      await fetchAll();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to record permit.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddInsurance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardToken || !newInsProvider.trim() || !newInsCoverage.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/corporate/insurance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          provider: newInsProvider.trim(),
          coverageType: newInsCoverage.trim(),
          coverageLimitLabel: newInsLimit.trim() || '$5,000,000 USD',
          coveredAssets: 'Website & Cloud Platform',
          status: 'Bound Policy',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not add insurance policy.');
      setNewInsProvider('');
      setNewInsCoverage('');
      setFeedback({ type: 'success', text: 'Website & Platform insurance policy recorded.' });
      await fetchAll();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to record policy.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading && !gov) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-white/10 bg-[#111114] p-8 text-xs text-[#A1A1AA]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#D4AF37]" />
        Loading Corporate Compliance, Permits, Insurance &amp; Store Assets...
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-[#D4AF37]/35 bg-[#111114] p-6 md:p-8 space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 md:flex-row md:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
            <Building2 className="h-3.5 w-3.5" />
            <span>Official Company Registry · Permits · Insurance · Domain Hub</span>
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]">
            {gov?.legalCompanyName || 'SMARTFORX INTELLIGENT LTD'}
          </h2>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Reg Ref: <span className="font-mono text-[#FAFAFA]">{gov?.registrationNumber}</span> · Official Domain:{' '}
            <span className="font-mono text-emerald-300">{gov?.officialDomain}</span>
          </p>
        </div>
        {onOpenStoreSandboxLogin && (
          <button
            type="button"
            onClick={onOpenStoreSandboxLogin}
            className="inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
          >
            <Store className="h-3.5 w-3.5" />
            <span>Open Store Reviewer Sandbox</span>
          </button>
        )}
      </div>

      {/* Clear Real-World Legal & Domain Ownership Notice */}
      <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100">
        <strong className="text-amber-300">Official Filing Transparency:</strong> This Governance Hub stores your live company registry metadata, Website + Platform insurance policy schedules, multi-country regulatory permits, and custom domain / Play &amp; Apple deep links. Legal incorporation certificates, government ministry permits, third-party insurance underwriting policies, and ICANN <code className="text-white">.com</code> domain registration/renewal fees must still be completed directly with each registrar, government authority, and licensed insurer.
      </div>

      {/* Global Permits & Website + Platform Insurance Side-by-Side */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#09090B] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="inline-flex items-center gap-2 font-display text-sm font-bold text-white">
              <FileCheck2 className="h-4 w-4 text-emerald-400" />
              <span>Multi-Country Operating Permits ({gov?.permits.length || 0})</span>
            </h3>
            <span className="font-mono text-[10px] text-emerald-300">Website &amp; Platform Scope</span>
          </div>
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {gov?.permits.map((p) => (
              <div key={p.id} className="rounded-lg border border-white/10 bg-[#111114] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">{p.jurisdiction}</span>
                  <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-200">
                    {p.status}
                  </span>
                </div>
                <p className="text-[11px] text-[#D4D4D8]">{p.permitType}</p>
                <p className="font-mono text-[10px] text-[#A1A1AA]">
                  {p.permitNumber} · {p.authority} · Valid thru {p.validUntil}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#09090B] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="inline-flex items-center gap-2 font-display text-sm font-bold text-white">
              <Shield className="h-4 w-4 text-sky-400" />
              <span>Website &amp; Platform Insurance Schedules ({gov?.insurancePolicies.length || 0})</span>
            </h3>
            <span className="font-mono text-[10px] text-sky-300">Cyber + E&amp;O + Escrow</span>
          </div>
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {gov?.insurancePolicies.map((pol) => (
              <div key={pol.id} className="rounded-lg border border-white/10 bg-[#111114] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">{pol.coveredAssets}</span>
                  <span className="font-mono text-[11px] font-bold text-[#D4AF37]">{pol.coverageLimitLabel}</span>
                </div>
                <p className="text-[11px] text-[#D4D4D8]">{pol.coverageType}</p>
                <p className="font-mono text-[10px] text-[#A1A1AA]">
                  {pol.policyNumber} · {pol.provider} · {pol.status}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Store Assets & Official Domain Launch Pack */}
      {!compactMode && storePack && (
        <div className="rounded-xl border border-sky-400/30 bg-[#09090B] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="inline-flex items-center gap-2 font-display text-base font-bold text-white">
                <Globe className="h-4 w-4 text-sky-400" />
                <span>App Store &amp; Google Play Launch Pack</span>
              </h3>
              <p className="mt-0.5 text-xs text-[#A1A1AA]">
                All required legal URLs, deep-link manifests, adaptive icons, and non-Owner reviewer checkpoints.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Privacy URL', val: '/privacy-policy' },
                { label: 'Terms URL', val: '/terms-and-conditions' },
                { label: 'Delete Account URL', val: '/account-deletion' },
                { label: 'Play assetlinks.json', val: '/.well-known/assetlinks.json' },
                { label: 'Apple AASA', val: '/.well-known/apple-app-site-association' },
              ].map((linkItem) => (
                <button
                  key={linkItem.val}
                  type="button"
                  onClick={() => void handleCopy(linkItem.val, `https://${storePack.officialDomain}${linkItem.val}`)}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#111114] px-2.5 py-1 font-mono text-[11px] text-[#D4D4D8] hover:border-[#D4AF37]"
                >
                  {copiedKey === linkItem.val ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span>{linkItem.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {storePack.launchChecklist.map((chk) => (
              <div key={chk.id} className="rounded-lg border border-white/10 bg-[#111114] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">{chk.label}</span>
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold ${
                      chk.ready ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {chk.ready ? 'READY' : 'ACTION NEEDED'}
                  </span>
                </div>
                <p className="text-[11px] text-[#A1A1AA]">{chk.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Owner-Only Live Registry Editor */}
      {boardToken && (
        <div className="space-y-4 rounded-xl border border-[#D4AF37]/40 bg-[#09090B] p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
            <ShieldCheck className="h-4 w-4" />
            <span>Owner Registry &amp; Signing Controls</span>
          </div>

          <form onSubmit={handleSaveGovernance} className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="block text-[11px] text-[#A1A1AA]">Legal Company Name</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A1A1AA]">Registration / Incorporation Number</label>
              <input
                type="text"
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A1A1AA]">Official Custom Domain</label>
              <input
                type="text"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] text-[#A1A1AA]">Google Play Signing SHA-256 Fingerprint</label>
              <input
                type="text"
                value={playShaInput}
                onChange={(e) => setPlayShaInput(e.target.value)}
                placeholder="AA:BB:CC:... (Updates /.well-known/assetlinks.json live)"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A1A1AA]">Apple Team ID (10-char)</label>
              <input
                type="text"
                value={appleTeamInput}
                onChange={(e) => setAppleTeamInput(e.target.value)}
                placeholder="ABCDE12345"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
            <div className="md:col-span-3 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                <span>Save Company &amp; Store Domain Registry</span>
              </button>
            </div>
          </form>

          <div className="grid gap-4 border-t border-white/10 pt-4 md:grid-cols-2">
            <form onSubmit={handleAddPermit} className="space-y-2.5">
              <p className="text-xs font-semibold text-white">Add Country / Sector Permit</p>
              <input
                type="text"
                value={newJurisdiction}
                onChange={(e) => setNewJurisdiction(e.target.value)}
                placeholder="Country or Region (e.g., United Kingdom / Singapore)"
                className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={newAuthority}
                onChange={(e) => setNewAuthority(e.target.value)}
                placeholder="Issuing Authority (e.g., Companies House / IMDA)"
                className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPermitType}
                  onChange={(e) => setNewPermitType(e.target.value)}
                  placeholder="Permit / License Scope"
                  className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Permit</span>
                </button>
              </div>
            </form>

            <form onSubmit={handleAddInsurance} className="space-y-2.5">
              <p className="text-xs font-semibold text-white">Add Website / Platform Insurance Policy</p>
              <input
                type="text"
                value={newInsProvider}
                onChange={(e) => setNewInsProvider(e.target.value)}
                placeholder="Underwriter / Insurer Name"
                className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={newInsCoverage}
                onChange={(e) => setNewInsCoverage(e.target.value)}
                placeholder="Coverage Description (Website + Platform + Escrow)"
                className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newInsLimit}
                  onChange={(e) => setNewInsLimit(e.target.value)}
                  placeholder="Coverage Limit (e.g. $5,000,000 USD)"
                  className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Policy</span>
                </button>
              </div>
            </form>
          </div>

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
      )}

      {boardToken && (
        <DomainProtectionPanel
          boardToken={boardToken}
          defaultDomain={gov?.officialDomain || 'smartforxintelligent.com'}
        />
      )}
    </section>
  );
}
