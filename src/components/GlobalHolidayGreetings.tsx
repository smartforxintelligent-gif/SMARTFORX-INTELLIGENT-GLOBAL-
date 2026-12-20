import { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, Calendar, Check, Copy, Globe2, Lock, Search, Send } from 'lucide-react';
import { computeGlobalHolidaysSnapshot } from '../data/globalHolidays';
import type { GlobalCountryHoliday, HolidayRegion } from '../types';
import { copyToClipboardSafely, downloadExecutiveBriefingHtml } from '../utils/qrAndExport';

const REGIONS: ('All' | HolidayRegion)[] = ['All', 'Africa', 'Europe', 'Americas', 'Asia-Pacific', 'Middle East'];

interface GlobalHolidayGreetingsProps {
  boardToken: string;
  defaultCompanyName?: string;
  ownerFullName?: string;
  onAuditUpdated?: () => void;
}

export default function GlobalHolidayGreetings({
  boardToken,
  defaultCompanyName,
  ownerFullName,
  onAuditUpdated,
}: GlobalHolidayGreetingsProps) {
  const [companyName, setCompanyName] = useState(defaultCompanyName?.trim() || 'SMARTFORX INTELLIGENT');
  const [snapshot, setSnapshot] = useState(() =>
    computeGlobalHolidaysSnapshot(
      undefined,
      `${defaultCompanyName?.trim() || 'SMARTFORX INTELLIGENT'} · ${ownerFullName?.trim() || 'C.E.O THE FOUNDER'}`,
    ),
  );
  const [activeTab, setActiveTab] = useState<'today' | 'upcoming' | 'all'>('today');
  const [selectedRegion, setSelectedRegion] = useState<'All' | HolidayRegion>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [dispatchedKey, setDispatchedKey] = useState<string | null>(null);
  const [dispatchStatus, setDispatchStatus] = useState<string | null>(null);

  useEffect(() => {
    if (defaultCompanyName?.trim()) {
      setCompanyName(defaultCompanyName.trim());
    }
  }, [defaultCompanyName]);

  const effectiveSignature = useMemo(() => {
    const cleanCompany = companyName.trim() || 'SMARTFORX INTELLIGENT';
    const cleanOwner = ownerFullName?.trim() || 'C.E.O THE FOUNDER';
    return `${cleanCompany} · ${cleanOwner}`;
  }, [companyName, ownerFullName]);

  const fetchPrivateHolidays = useCallback(
    async (companyQuery: string) => {
      try {
        const res = await fetch(`/api/holidays/global?company=${encodeURIComponent(companyQuery)}`, {
          headers: { Authorization: `Bearer ${boardToken}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data && Array.isArray(data.todayHolidays) && Array.isArray(data.allCountriesNationalHolidays)) {
          setSnapshot((prev) => ({
            ...prev,
            totalCountriesCount: data.totalCountriesCount || prev.totalCountriesCount,
            todayCount: typeof data.todayCount === 'number' ? data.todayCount : prev.todayCount,
            todayHolidays: data.todayHolidays,
            upcomingHolidays: data.upcomingHolidays || prev.upcomingHolidays,
            allCountriesNationalHolidays: data.allCountriesNationalHolidays,
            regionCounts: data.regionCounts || prev.regionCounts,
            referenceDateIso: data.referenceDateIso || prev.referenceDateIso,
          }));
        }
      } catch {
        // Fallback already rendered safely via local company computation
      }
    },
    [boardToken],
  );

  useEffect(() => {
    setSnapshot(computeGlobalHolidaysSnapshot(undefined, effectiveSignature));
    void fetchPrivateHolidays(companyName.trim() || 'SMARTFORX INTELLIGENT');
  }, [effectiveSignature, companyName, fetchPrivateHolidays]);

  useEffect(() => {
    if (snapshot.todayHolidays.length === 0 && activeTab === 'today') {
      setActiveTab('upcoming');
    }
  }, [snapshot.todayHolidays.length, activeTab]);

  const activeList: GlobalCountryHoliday[] = useMemo(() => {
    const base =
      activeTab === 'today'
        ? snapshot.todayHolidays
        : activeTab === 'upcoming'
          ? snapshot.upcomingHolidays
          : snapshot.allCountriesNationalHolidays;
    const q = searchQuery.trim().toLowerCase();
    return base.filter((item) => {
      if (selectedRegion !== 'All' && item.region !== selectedRegion) return false;
      if (
        q &&
        !item.countryName.toLowerCase().includes(q) &&
        !item.holidayName.toLowerCase().includes(q) &&
        !item.countryCode.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeTab, selectedRegion, searchQuery, snapshot]);

  const handleCopyWish = async (item: GlobalCountryHoliday) => {
    const key = `${item.countryCode}-${item.holidayName}`;
    const ok = await copyToClipboardSafely(`${item.flagEmoji} ${item.officialWish}`);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const handleDispatchPrivateCompanyWish = async (item: GlobalCountryHoliday) => {
    const key = `${item.countryCode}-${item.holidayName}`;
    setDispatchStatus(null);
    try {
      const res = await fetch('/api/holidays/global/dispatch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          countryName: item.countryName,
          holidayName: item.holidayName,
          companyName: companyName.trim() || 'SMARTFORX INTELLIGENT',
        }),
      });
      if (res.ok) {
        setDispatchedKey(key);
        setDispatchStatus(
          `Private holiday wish issued from ${companyName.trim() || 'SMARTFORX INTELLIGENT'} to ${item.countryName} (${item.holidayName}).`,
        );
        onAuditUpdated?.();
        window.setTimeout(() => setDispatchedKey(null), 2500);
      }
    } catch {
      // Non-fatal
    }
  };

  const handleExportAllCountriesWishes = () => {
    const cleanCo = companyName.trim() || 'SMARTFORX INTELLIGENT';
    downloadExecutiveBriefingHtml({
      title: `${cleanCo} · Private Official Holidays & Company Wishes (${snapshot.totalCountriesCount} Countries)`,
      organization: effectiveSignature,
      subtitle: `Private Company Diplomatic & National Greetings · Reference Date: ${snapshot.referenceDateIso}`,
      metrics: [
        { label: 'Wishing Company', value: cleanCo },
        { label: 'Countries Covered', value: String(snapshot.totalCountriesCount) },
        { label: 'Celebrating Today', value: String(snapshot.todayHolidays.length) },
      ],
      sections: [
        {
          heading: `Official Wishes from ${cleanCo} — All ${snapshot.totalCountriesCount} Countries`,
          body: snapshot.allCountriesNationalHolidays
            .map((h) => `${h.flagEmoji} ${h.countryName} (${h.displayDate}) — ${h.holidayName}\n${h.officialWish}`)
            .join('\n\n'),
        },
      ],
      filename: `${cleanCo.replace(/[^A-Za-z0-9]+/g, '-')}-Private-195-Countries-Wishes.html`,
    });
  };

  return (
    <div id="global-holidays" className="space-y-6 rounded-xl border border-[#D4AF37]/35 bg-[#09090B] p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 md:flex-row md:items-end">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
            <Lock className="h-3.5 w-3.5" />
            <span>Private Owner Only · Your Company Wishes All {snapshot.totalCountriesCount} Countries</span>
          </p>
          <h2
            className="mt-2 font-display text-2xl font-bold tracking-tight text-[#FAFAFA]"
            style={{ textWrap: 'balance' }}
          >
            Private {snapshot.totalCountriesCount}-Country Company Holiday Wishes Console
          </h2>
          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#A1A1AA]">
            Hidden from public visitors. Only you can inspect, personalize under your company name, copy, or issue official greetings across all {snapshot.totalCountriesCount} nations worldwide.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportAllCountriesWishes}
          className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-4 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
        >
          <Calendar className="h-3.5 w-3.5" />
          <span>Export Company Wishes Book ({snapshot.totalCountriesCount})</span>
        </button>
      </div>

      {/* Company Name Sender Customizer */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <Building2 className="h-4 w-4 shrink-0 text-[#D4AF37]" />
          <div>
            <p className="text-xs font-semibold text-[#FAFAFA]">Company Sending All {snapshot.totalCountriesCount}-Country Wishes</p>
            <p className="text-[11px] text-[#A1A1AA]">Every national wish below automatically signs off from your company.</p>
          </div>
        </div>
        <div className="w-full sm:w-80">
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            aria-label="Your Company Name for Wishes"
            placeholder="Your Company Name (e.g. SMARTFORX INTELLIGENT)"
            className="w-full rounded-lg border border-[#D4AF37]/40 bg-[#09090B] px-3 py-2 text-xs font-semibold text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
      </div>

      {dispatchStatus && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          {dispatchStatus}
        </div>
      )}

      {/* Controls: View Tabs + Region Filter + Country Search */}
      <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#111114] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap gap-1.5 rounded-lg border border-white/10 bg-[#09090B] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('today')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'today' ? 'bg-[#D4AF37] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              Today&apos;s Wishes ({snapshot.todayHolidays.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('upcoming')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'upcoming' ? 'bg-[#D4AF37] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              Upcoming Holidays ({snapshot.upcomingHolidays.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'all' ? 'bg-[#D4AF37] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              All {snapshot.totalCountriesCount} Countries
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#71717A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search any country or holiday..."
              aria-label="Search country or official holiday"
              className="w-full rounded-lg border border-white/15 bg-[#09090B] py-2 pl-8 pr-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3">
          {REGIONS.map((reg) => {
            const active = selectedRegion === reg;
            const countLabel =
              reg === 'All'
                ? snapshot.totalCountriesCount
                : snapshot.regionCounts[reg] ?? '';
            return (
              <button
                key={reg}
                type="button"
                onClick={() => setSelectedRegion(reg)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                    : 'border-white/10 bg-[#09090B] text-[#A1A1AA] hover:border-white/25 hover:text-[#FAFAFA]'
                }`}
              >
                {reg} ({countLabel})
              </button>
            );
          })}
        </div>
      </div>

      {/* Holiday Wishes Grid */}
      {activeList.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#111114] p-8 text-center">
          <p className="text-sm text-[#A1A1AA]">
            No holidays matched that filter. Switch to <strong className="text-[#FAFAFA]">All {snapshot.totalCountriesCount} Countries</strong> to view every nation&apos;s official holiday wish.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveTab('all');
              setSelectedRegion('All');
              setSearchQuery('');
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
          >
            <Globe2 className="h-3.5 w-3.5" />
            <span>Show All {snapshot.totalCountriesCount} Countries</span>
          </button>
        </div>
      ) : (
        <div className="grid max-h-[540px] gap-4 overflow-y-auto pr-1 md:grid-cols-2 lg:grid-cols-3">
          {activeList.map((item) => {
            const copyId = `${item.countryCode}-${item.holidayName}`;
            const key = `${copyId}-${item.dateIso}`;
            const isCopied = copiedKey === copyId;
            const isDispatched = dispatchedKey === copyId;
            return (
              <article
                key={key}
                className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                  item.isToday
                    ? 'border-[#D4AF37]/60 bg-gradient-to-br from-[#19150C] to-[#111114]'
                    : 'border-white/10 bg-[#111114] hover:border-[#D4AF37]/35'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xl leading-none" aria-hidden="true">
                        {item.flagEmoji}
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-sm font-bold text-[#FAFAFA]">
                          {item.countryName}
                        </h3>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                          {item.region} · {item.holidayCategory}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                        item.isToday
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                          : 'border-white/15 bg-[#09090B] text-[#D4AF37]'
                      }`}
                    >
                      {item.isToday ? 'TODAY' : `${item.displayDate} · ${item.daysUntil}d`}
                    </span>
                  </div>

                  <p className="mt-3 font-display text-sm font-semibold text-[#D4AF37]">{item.holidayName}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#D4D4D8]">{item.officialWish}</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <span className="truncate font-mono text-[10px] uppercase tracking-wider text-[#D4AF37]">
                    {companyName.trim() || 'SMARTFORX INTELLIGENT'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDispatchPrivateCompanyWish(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-2.5 py-1 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                    >
                      {isDispatched ? <Check className="h-3 w-3" /> : <Send className="h-3 w-3" />}
                      <span>{isDispatched ? 'Sent' : 'Send Wish'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyWish(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#09090B] px-2.5 py-1 text-[11px] font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                    >
                      {isCopied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                      <span>{isCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
