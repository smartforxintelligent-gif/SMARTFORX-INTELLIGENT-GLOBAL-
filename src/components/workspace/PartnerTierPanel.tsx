import { useCallback, useEffect, useState } from 'react';
import { Download, Handshake, RefreshCw, Search, Users } from 'lucide-react';
import type { PartnerAccount } from '../../types';
import { getOperatorHeaders } from '../../utils/operatorHeaders';
import { downloadCsvFile } from '../../utils/qrAndExport';

interface PartnerTierPanelProps {
  boardToken: string | null;
  onSetBoardToken: (token: string | null) => void;
  onAuditUpdated?: () => void;
}

export default function PartnerTierPanel({
  boardToken,
  onSetBoardToken,
  onAuditUpdated,
}: PartnerTierPanelProps) {
  const [partnerClientsPerMonth, setPartnerClientsPerMonth] = useState(4);
  const [partnerOrg, setPartnerOrg] = useState('');
  const [partnerContact, setPartnerContact] = useState('');
  const [partnerEmail, setPartnerEmail] = useState('');
  const [partnerPhone, setPartnerPhone] = useState('');
  const [partnerRegion, setPartnerRegion] = useState('');
  const [partnerLoading, setPartnerLoading] = useState(false);
  const [partnerError, setPartnerError] = useState<string | null>(null);
  const [createdPartner, setCreatedPartner] = useState<PartnerAccount | null>(null);

  const [partners, setPartners] = useState<PartnerAccount[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const monthlyCommissionUsd = Math.round(partnerClientsPerMonth * 1400);
  const annualCommissionUsd = monthlyCommissionUsd * 12;

  const loadPartners = useCallback(async () => {
    if (!boardToken) return;
    setLoadingList(true);
    try {
      const res = await fetch('/api/partners', {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.status === 401) {
        onSetBoardToken(null);
        return;
      }
      const data = await res.json();
      if (res.ok && Array.isArray(data.partners)) {
        setPartners(data.partners as PartnerAccount[]);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoadingList(false);
    }
  }, [boardToken, onSetBoardToken]);

  useEffect(() => {
    loadPartners();
  }, [loadPartners]);

  const handlePartnerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardToken) return;
    setPartnerLoading(true);
    setPartnerError(null);
    setCreatedPartner(null);
    try {
      const res = await fetch('/api/partners', {
        method: 'POST',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        }),
        body: JSON.stringify({
          organization: partnerOrg.trim() || 'International',
          contactName: partnerContact.trim() || 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
          email: partnerEmail,
          phone: partnerPhone,
          region: partnerRegion.trim() || 'International',
        }),
      });
      if (res.status === 401) {
        onSetBoardToken(null);
        setPartnerError('Owner session expired. Please sign in again.');
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not provision 100% Partner portal.');
      const newPartner = data.partner as PartnerAccount;
      setCreatedPartner(newPartner);
      setPartners((prev) => [newPartner, ...prev]);
      setPartnerOrg('');
      setPartnerContact('');
      setPartnerEmail('');
      setPartnerPhone('');
      setPartnerRegion('');
      onAuditUpdated?.();
    } catch (err) {
      setPartnerError(err instanceof Error ? err.message : 'Provisioning failed.');
    } finally {
      setPartnerLoading(false);
    }
  };

  const filteredPartners = partners.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.organization.toLowerCase().includes(q) ||
      p.contactName.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      p.region.toLowerCase().includes(q) ||
      p.subdomainSlug.toLowerCase().includes(q)
    );
  });

  const handleExportPartnersCsv = () => {
    downloadCsvFile(
      'smartforx-owner-100-partner-tier.csv',
      ['Organization', 'Contact', 'Email', 'Phone', 'Region', 'Portal Subdomain', 'Commission Tier', 'Created'],
      filteredPartners.map((p) => [
        p.organization,
        p.contactName,
        p.email,
        p.phone,
        p.region,
        `${p.subdomainSlug}.smartforx.ai`,
        `${p.commissionRate}%`,
        p.createdAt,
      ]),
    );
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-7">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="flex items-center gap-2 text-sm font-medium text-[#D4AF37]">
              <Handshake className="h-4 w-4" />
              <span>Owner-Exclusive 100% Partner Tier &amp; White-Label Franchise</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#FAFAFA]">
              Provision 100% Recurring Commission Partner Portals
            </h2>
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              Issue dedicated white-label subdomains (<code className="text-[#D4D4D8]">partner.smartforx.ai</code>) and track 100% recurring commission tiers directly inside Private Owner Live Activity.
            </p>

            <div className="rounded-xl border border-white/10 bg-[#09090B] p-5 space-y-4">
              <div className="flex items-baseline justify-between text-xs">
                <label htmlFor="owner-partner-clients" className="text-[#A1A1AA]">
                  Active Lab Licenses Referred
                </label>
                <span className="font-mono text-sm font-semibold text-[#D4AF37] tabular-nums">
                  {partnerClientsPerMonth} licenses
                </span>
              </div>
              <input
                id="owner-partner-clients"
                type="range"
                min={1}
                max={25}
                value={partnerClientsPerMonth}
                onChange={(e) => setPartnerClientsPerMonth(Number(e.target.value))}
                className="w-full accent-[#D4AF37]"
              />
              <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
                <div>
                  <span className="text-[11px] text-[#A1A1AA]">Monthly Commission (100%)</span>
                  <p className="mt-0.5 font-mono text-xl font-bold text-[#FAFAFA] tabular-nums">
                    ${monthlyCommissionUsd.toLocaleString()}/mo
                  </p>
                </div>
                <div>
                  <span className="text-[11px] text-[#A1A1AA]">Annualized Run-Rate</span>
                  <p className="mt-0.5 font-mono text-xl font-bold text-[#D4AF37] tabular-nums">
                    ${annualCommissionUsd.toLocaleString()}/yr
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form onSubmit={handlePartnerSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="owner-p-org" className="block text-xs font-medium text-[#A1A1AA]">
                    Partner Firm / Agency Name
                  </label>
                  <input
                    id="owner-p-org"
                    type="text"
                    required
                    value={partnerOrg}
                    onChange={(e) => setPartnerOrg(e.target.value)}
                    placeholder="Enterprise Partner Firm"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="owner-p-contact" className="block text-xs font-medium text-[#A1A1AA]">
                    Lead Contact Name
                  </label>
                  <input
                    id="owner-p-contact"
                    type="text"
                    required
                    value={partnerContact}
                    onChange={(e) => setPartnerContact(e.target.value)}
                    placeholder="Authorized Partner Executive"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="owner-p-email" className="block text-xs font-medium text-[#A1A1AA]">
                    Work Email
                  </label>
                  <input
                    id="owner-p-email"
                    type="email"
                    required
                    value={partnerEmail}
                    onChange={(e) => setPartnerEmail(e.target.value)}
                    placeholder="partner@firm.co.ke"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="owner-p-phone" className="block text-xs font-medium text-[#A1A1AA]">
                    Phone / M-Pesa Contact
                  </label>
                  <input
                    id="owner-p-phone"
                    type="text"
                    value={partnerPhone}
                    onChange={(e) => setPartnerPhone(e.target.value)}
                    placeholder="+254 7XX XXX XXX"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="owner-p-region" className="block text-xs font-medium text-[#A1A1AA]">
                    Territory
                  </label>
                  <input
                    id="owner-p-region"
                    type="text"
                    value={partnerRegion}
                    onChange={(e) => setPartnerRegion(e.target.value)}
                    placeholder="International"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              {partnerError && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
                  {partnerError}
                </div>
              )}
              {createdPartner && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-100">
                  <p className="font-semibold">Partner Portal Provisioned: {createdPartner.organization}</p>
                  <p className="mt-1 font-mono text-xs text-emerald-200">
                    Assigned Portal: https://{createdPartner.subdomainSlug}.smartforx.ai · Tier: {createdPartner.commissionRate}% recurring
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={partnerLoading || !boardToken}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-6 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
              >
                {partnerLoading ? 'Provisioning 100% Partner Portal...' : 'Provision 100% Partner Portal'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Live Registered 100% Partner Directory */}
      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#D4AF37]" />
            <h3 className="font-display text-base font-semibold text-[#FAFAFA]">
              Registered 100%-Tier Partner Network ({filteredPartners.length})
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#71717A]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter partners..."
                className="rounded-lg border border-white/15 bg-[#09090B] py-1.5 pl-8 pr-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleExportPartnersCsv}
              disabled={filteredPartners.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 px-3 py-1.5 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={loadPartners}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#FAFAFA] hover:border-[#D4AF37]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
          </div>
        </div>

        {filteredPartners.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#A1A1AA]">
            No reseller partner portals registered yet. Provision your first 100%-tier partner above.
          </div>
        ) : (
          <div className="grid divide-y divide-white/10 md:grid-cols-2 md:divide-x md:divide-y-0">
            {filteredPartners.map((partner) => (
              <div key={partner.id} className="border-b border-white/10 p-5 text-sm">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-[#FAFAFA]">{partner.organization}</span>
                  <span className="rounded-md border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#D4AF37] tabular-nums">
                    {partner.commissionRate}% Commission
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  {partner.contactName} · {partner.email} · {partner.phone}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2 font-mono text-[11px] text-[#71717A]">
                  <span className="text-[#D4D4D8]">{partner.subdomainSlug}.smartforx.ai</span>
                  <span>{partner.region}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
