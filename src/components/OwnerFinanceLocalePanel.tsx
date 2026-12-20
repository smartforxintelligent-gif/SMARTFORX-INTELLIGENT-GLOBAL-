import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Coins,
  CreditCard,
  Download,
  Globe2,
  Languages,
  Loader2,
  Lock,
  PlusCircle,
  RefreshCw,
  Save,
  Search,
  Smartphone,
  SlidersHorizontal,
  Unlock,
  Wallet,
} from 'lucide-react';
import type { OwnerFinanceLocaleSnapshot, OwnerPayoutRoutingConfig } from '../types';
import {
  ALL_WORLD_CURRENCIES,
  formatUsdInCurrency,
  getLanguageOption,
} from '../utils/globalLocaleAndCurrency';
import { downloadCsvFile } from '../utils/qrAndExport';

interface OwnerFinanceLocalePanelProps {
  boardToken: string | null;
  refreshSignal?: number;
  onSessionExpired: () => void;
}

const DEFAULT_PAYOUT_FORM: OwnerPayoutRoutingConfig = {
  bankName: 'SMARTFORX Founder Corporate Bank (KCB / Equity Global)',
  bankAccountName: 'BRADFORD NJIRI MUIGAI — SMARTFORX INTELLIGENT',
  bankAccountNumber: '12904401',
  bankBranchOrSwift: 'Nairobi HQ / SWIFT: KCBLKENX',
  mpesaType: 'Pochi / Direct Mobile',
  mpesaNumber: '+254797978503',
  mpesaAccountRef: 'SMARTFORX-FOUNDER',
  mpesaRecipientName: 'BRADFORD NJIRI MUIGAI',
  updatedAt: '',
};

export default function OwnerFinanceLocalePanel({
  boardToken,
  refreshSignal = 0,
  onSessionExpired,
}: OwnerFinanceLocalePanelProps) {
  const [ownerCurrency, setOwnerCurrency] = useState('USD');
  const [snapshot, setSnapshot] = useState<OwnerFinanceLocaleSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mallPriceSearch, setMallPriceSearch] = useState('');
  const [busyWalletId, setBusyWalletId] = useState<string | null>(null);
  const [creditAmounts, setCreditAmounts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Private Founder Bank & M-Pesa Vault state
  const [payoutForm, setPayoutForm] = useState<OwnerPayoutRoutingConfig>(DEFAULT_PAYOUT_FORM);
  const [isEditingPayout, setIsEditingPayout] = useState(false);
  const [savingPayout, setSavingPayout] = useState(false);

  // Payment Package Price Editor state
  const [skuEdits, setSkuEdits] = useState<Record<string, { priceUsd: string; priceKes: string }>>({});
  const [savingSkuId, setSavingSkuId] = useState<string | null>(null);

  // New Custom Payable Amount state
  const [newSkuTitle, setNewSkuTitle] = useState('');
  const [newSkuSubtitle, setNewSkuSubtitle] = useState('');
  const [newSkuCurrency, setNewSkuCurrency] = useState<'USD' | 'KES'>('USD');
  const [newSkuAmount, setNewSkuAmount] = useState('150');
  const [creatingSku, setCreatingSku] = useState(false);

  // Market Hub Mall Item Price Editor state
  const [mallEdits, setMallEdits] = useState<Record<string, { priceUsd: string; priceKes: string }>>({});
  const [savingMallId, setSavingMallId] = useState<string | null>(null);
  const [bulkScalePct, setBulkScalePct] = useState<string>('10');
  const [batchSavingTarget, setBatchSavingTarget] = useState<'skus' | 'mall' | null>(null);

  const loadSnapshot = useCallback(async () => {
    if (!boardToken) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/owner/finance-locale?currency=${encodeURIComponent(ownerCurrency)}`, {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as OwnerFinanceLocaleSnapshot;
        setSnapshot(data);
        if (data.payoutRouting) {
          setPayoutForm(data.payoutRouting);
        }
        const nextSkuEdits: Record<string, { priceUsd: string; priceKes: string }> = {};
        for (const sku of data.paymentCatalogSkus || []) {
          nextSkuEdits[sku.skuId] = {
            priceUsd: String(sku.priceUsd),
            priceKes: String(sku.priceKes),
          };
        }
        setSkuEdits(nextSkuEdits);

        const nextMallEdits: Record<string, { priceUsd: string; priceKes: string }> = {};
        for (const item of data.mallPriceItems || []) {
          nextMallEdits[item.id] = {
            priceUsd: String(item.priceUsd),
            priceKes: String(item.priceKes),
          };
        }
        setMallEdits(nextMallEdits);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  }, [boardToken, ownerCurrency, onSessionExpired]);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot, refreshSignal]);

  const handleSavePayoutConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardToken || savingPayout) return;
    setSavingPayout(true);
    setNotice(null);
    try {
      const res = await fetch('/api/owner/payout-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify(payoutForm),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save Founder Bank & M-Pesa settings.');
      setIsEditingPayout(false);
      setNotice({
        type: 'success',
        text: `Founder Bank Account (${payoutForm.bankName} · ${payoutForm.bankAccountNumber}) and M-Pesa (${payoutForm.mpesaNumber}) permanently saved.`,
      });
      await loadSnapshot();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save Founder account details.',
      });
    } finally {
      setSavingPayout(false);
    }
  };

  const handleSaveSkuPrice = async (skuId: string) => {
    if (!boardToken || savingSkuId) return;
    const draft = skuEdits[skuId];
    const priceUsd = Number(draft?.priceUsd);
    const priceKes = Number(draft?.priceKes);
    if (!Number.isFinite(priceUsd) || priceUsd <= 0 || !Number.isFinite(priceKes) || priceKes <= 0) {
      setNotice({ type: 'error', text: 'Enter valid positive USD and KES amounts.' });
      return;
    }
    setSavingSkuId(skuId);
    setNotice(null);
    try {
      const res = await fetch(`/api/owner/payments/skus/${encodeURIComponent(skuId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ priceUsd, priceKes }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not adjust payable amount.');
      setNotice({
        type: 'success',
        text: `Updated "${data.sku?.title || skuId}" to $${priceUsd.toLocaleString()} USD / KSh ${priceKes.toLocaleString()} KES.`,
      });
      await loadSnapshot();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Price adjustment failed.',
      });
    } finally {
      setSavingSkuId(null);
    }
  };

  const handleCreateCustomSku = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardToken || creatingSku) return;
    const amt = Number(newSkuAmount);
    if (!newSkuTitle.trim() || !Number.isFinite(amt) || amt <= 0) {
      setNotice({ type: 'error', text: 'Enter a title and valid positive amount.' });
      return;
    }
    setCreatingSku(true);
    setNotice(null);
    try {
      const res = await fetch('/api/owner/payments/skus', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          title: newSkuTitle.trim(),
          subtitle: newSkuSubtitle.trim() || 'Owner-Configured Custom Billable Amount',
          inputCurrency: newSkuCurrency,
          priceUsd: newSkuCurrency === 'USD' ? amt : undefined,
          priceKes: newSkuCurrency === 'KES' ? amt : undefined,
        }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create custom billable amount.');
      setNewSkuTitle('');
      setNewSkuSubtitle('');
      setNewSkuAmount('150');
      setNotice({
        type: 'success',
        text: `Created payable package "${data.sku?.title}" ($${data.sku?.priceUsd} USD / KSh ${data.sku?.priceKes?.toLocaleString()} KES) live at checkout.`,
      });
      await loadSnapshot();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not create package.',
      });
    } finally {
      setCreatingSku(false);
    }
  };

  const handleSaveMallItemPrice = async (itemId: string) => {
    if (!boardToken || savingMallId) return;
    const draft = mallEdits[itemId];
    const priceUsd = Number(draft?.priceUsd);
    const priceKes = Number(draft?.priceKes);
    if (!Number.isFinite(priceUsd) || priceUsd <= 0 || !Number.isFinite(priceKes) || priceKes <= 0) {
      setNotice({ type: 'error', text: 'Enter valid positive USD and KES prices for the Mall item.' });
      return;
    }
    setSavingMallId(itemId);
    setNotice(null);
    try {
      const res = await fetch(`/api/owner/mall-items/${encodeURIComponent(itemId)}/price`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ priceUsd, priceKes }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not adjust Market Hub Mall item price.');
      setNotice({
        type: 'success',
        text: `Mall item "${data.listing?.title}" adjusted to $${priceUsd.toLocaleString()} USD / KSh ${priceKes.toLocaleString()} KES.`,
      });
      await loadSnapshot();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Mall price update failed.',
      });
    } finally {
      setSavingMallId(null);
    }
  };

  const applyPercentageAdjustment = (target: 'skus' | 'mall', pctDelta: number) => {
    if (!Number.isFinite(pctDelta) || pctDelta <= -95 || pctDelta > 500) {
      setNotice({ type: 'error', text: 'Enter a valid percentage adjustment between -95% and +500%.' });
      return;
    }
    const factor = 1 + pctDelta / 100;
    if (target === 'skus') {
      setSkuEdits((prev) => {
        const next: Record<string, { priceUsd: string; priceKes: string }> = {};
        for (const sku of snapshot?.paymentCatalogSkus || []) {
          const curUsd = Number(prev[sku.skuId]?.priceUsd ?? sku.priceUsd) || sku.priceUsd;
          const nextUsd = Math.max(0.5, Math.round(curUsd * factor * 100) / 100);
          next[sku.skuId] = {
            priceUsd: String(nextUsd),
            priceKes: String(Math.max(50, Math.round(nextUsd * 130))),
          };
        }
        return next;
      });
      setNotice({
        type: 'success',
        text: `Scaled draft checkout package amounts by ${pctDelta > 0 ? '+' : ''}${pctDelta}%. Click "Save All Package Amounts" to publish live.`,
      });
    } else {
      setMallEdits((prev) => {
        const next: Record<string, { priceUsd: string; priceKes: string }> = {};
        for (const item of snapshot?.mallPriceItems || []) {
          const curUsd = Number(prev[item.id]?.priceUsd ?? item.priceUsd) || item.priceUsd;
          const nextUsd = Math.max(0.5, Math.round(curUsd * factor * 100) / 100);
          next[item.id] = {
            priceUsd: String(nextUsd),
            priceKes: String(Math.max(50, Math.round(nextUsd * 130))),
          };
        }
        return next;
      });
      setNotice({
        type: 'success',
        text: `Scaled draft Market Hub Mall item amounts by ${pctDelta > 0 ? '+' : ''}${pctDelta}%. Click "Save All Mall Prices" to publish live.`,
      });
    }
  };

  const handleSaveAllAmounts = async (target: 'skus' | 'mall') => {
    if (!boardToken || batchSavingTarget) return;
    setBatchSavingTarget(target);
    setNotice(null);
    let savedCount = 0;
    try {
      if (target === 'skus') {
        for (const sku of snapshot?.paymentCatalogSkus || []) {
          const draft = skuEdits[sku.skuId];
          const priceUsd = Number(draft?.priceUsd);
          const priceKes = Number(draft?.priceKes);
          if (!Number.isFinite(priceUsd) || priceUsd <= 0 || !Number.isFinite(priceKes) || priceKes <= 0) continue;
          if (priceUsd === sku.priceUsd && priceKes === sku.priceKes) continue;
          const res = await fetch(`/api/owner/payments/skus/${encodeURIComponent(sku.skuId)}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${boardToken}`,
            },
            body: JSON.stringify({ priceUsd, priceKes }),
          });
          if (res.status === 401) {
            onSessionExpired();
            return;
          }
          if (res.ok) savedCount += 1;
        }
      } else {
        for (const item of snapshot?.mallPriceItems || []) {
          const draft = mallEdits[item.id];
          const priceUsd = Number(draft?.priceUsd);
          const priceKes = Number(draft?.priceKes);
          if (!Number.isFinite(priceUsd) || priceUsd <= 0 || !Number.isFinite(priceKes) || priceKes <= 0) continue;
          if (priceUsd === item.priceUsd && priceKes === item.priceKes) continue;
          const res = await fetch(`/api/owner/mall-items/${encodeURIComponent(item.id)}/price`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${boardToken}`,
            },
            body: JSON.stringify({ priceUsd, priceKes }),
          });
          if (res.status === 401) {
            onSessionExpired();
            return;
          }
          if (res.ok) savedCount += 1;
        }
      }
      setNotice({
        type: 'success',
        text:
          savedCount > 0
            ? `Permanently saved ${savedCount} adjusted ${target === 'skus' ? 'checkout package' : 'Market Hub Mall product'} amount(s). Buyers now see the updated exact amounts.`
            : 'All amounts already match saved values.',
      });
      await loadSnapshot();
    } catch {
      setNotice({ type: 'error', text: 'Batch amount update could not complete cleanly.' });
    } finally {
      setBatchSavingTarget(null);
    }
  };

  const handleToggleFreeze = async (walletId: string) => {
    if (!boardToken || busyWalletId) return;
    setBusyWalletId(walletId);
    setNotice(null);
    try {
      const res = await fetch(`/api/owner/wallets/${encodeURIComponent(walletId)}/action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ action: 'toggle-freeze' }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not toggle wallet status.');
      setNotice({ type: 'success', text: `Updated wallet status for ${walletId}.` });
      await loadSnapshot();
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Action failed.' });
    } finally {
      setBusyWalletId(null);
    }
  };

  const handleOwnerCredit = async (walletId: string) => {
    if (!boardToken || busyWalletId) return;
    const amt = Number(creditAmounts[walletId] || '100');
    if (!Number.isFinite(amt) || amt === 0) {
      setNotice({ type: 'error', text: 'Enter a non-zero adjustment amount.' });
      return;
    }
    setBusyWalletId(walletId);
    setNotice(null);
    try {
      const res = await fetch(`/api/owner/wallets/${encodeURIComponent(walletId)}/action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          action: 'adjust',
          amount: amt,
          currency: ownerCurrency,
          note: `Founder Adjustment (${ownerCurrency})`,
        }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not adjust wallet balance.');
      setCreditAmounts((prev) => ({ ...prev, [walletId]: '' }));
      setNotice({ type: 'success', text: `Applied ${amt > 0 ? '+' : ''}${amt} ${ownerCurrency} to ${walletId}.` });
      await loadSnapshot();
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Adjustment failed.' });
    } finally {
      setBusyWalletId(null);
    }
  };

  const handleExportCsv = () => {
    if (!snapshot) return;
    downloadCsvFile(
      `smartforx-wallets-and-locales-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Wallet ID', 'Owner Name', 'Owner Email', 'Language', 'Currency', 'USD Balance', 'KES Balance', 'Status', 'Updated'],
      snapshot.wallets.map((w) => [
        w.walletId,
        w.ownerName,
        w.ownerEmail,
        w.preferredLanguage,
        w.preferredCurrency,
        w.balanceUsd.toFixed(2),
        String(w.balanceKes),
        w.frozen ? 'Frozen' : 'Active',
        w.updatedAt,
      ]),
    );
  };

  const filteredWallets = (snapshot?.wallets || []).filter((w) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      w.walletId.toLowerCase().includes(q) ||
      w.ownerName.toLowerCase().includes(q) ||
      w.ownerEmail.toLowerCase().includes(q) ||
      w.preferredCurrency.toLowerCase().includes(q) ||
      w.preferredLanguage.toLowerCase().includes(q)
    );
  });

  const filteredMallItems = (snapshot?.mallPriceItems || []).filter((item) => {
    const q = mallPriceSearch.trim().toLowerCase();
    if (!q) return true;
    return item.title.toLowerCase().includes(q) || item.wing.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Top Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/35 bg-[#111114] p-4">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
            PRIVATE OWNER REAL-TIME TREASURY, PRICING &amp; MULTILINGUAL COMMAND
          </p>
          <h3 className="font-display text-lg font-bold text-white">
            Founder Bank &amp; M-Pesa Vault, Amount Controls, Languages &amp; Current Money
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Owner Display Currency"
            value={ownerCurrency}
            onChange={(e) => setOwnerCurrency(e.target.value)}
            className="min-h-[40px] rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs font-semibold text-[#D4AF37] focus:border-[#D4AF37] focus:outline-none"
          >
            {ALL_WORLD_CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                View In: {c.code} ({c.symbol})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void loadSnapshot()}
            disabled={loading}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 text-xs font-semibold text-[#FAFAFA] hover:border-[#D4AF37]"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            <span>Sync Live</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!snapshot}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 text-xs font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-xs ${
            notice.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-4">
          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
            <Building2 className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>Founder Bank Ledger</span>
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-[#D4AF37] tabular-nums">
            {formatUsdInCurrency(snapshot?.bankSettlementVolumeUsd ?? 0, ownerCurrency)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#71717A]">
            Card &amp; Electronic Channels
          </p>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-[#111114] p-4">
          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
            <Smartphone className="h-3.5 w-3.5 text-emerald-400" />
            <span>Founder M-Pesa Ledger</span>
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-emerald-300 tabular-nums">
            {formatUsdInCurrency(snapshot?.mpesaSettlementVolumeUsd ?? 0, ownerCurrency)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#71717A]">
            M-Pesa Mobile Receipts
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
            <Wallet className="h-3.5 w-3.5 text-cyan-400" />
            <span>Total Current Money ({ownerCurrency})</span>
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {formatUsdInCurrency(snapshot?.totalPlatformBalanceUsd ?? 0, ownerCurrency)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#71717A] tabular-nums">
            {snapshot?.totalWalletsCount ?? 0} wallets · {snapshot?.activeFrozenCount ?? 0} frozen
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
            <Globe2 className="h-3.5 w-3.5 text-amber-400" />
            <span>Languages &amp; Currencies Live</span>
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-amber-300 tabular-nums">
            {snapshot?.languageBreakdown.length ?? 0} / {snapshot?.currencyBreakdown.length ?? 0}
          </p>
          <p className="mt-1 truncate text-[11px] text-[#A1A1AA]">
            Top-Ups: {formatUsdInCurrency(snapshot?.totalTopUpVolumeUsd ?? 0, ownerCurrency)}
          </p>
        </div>
      </div>

      {/* Private Founder Bank & M-Pesa Vault */}
      <form
        onSubmit={handleSavePayoutConfig}
        className="rounded-xl border border-[#D4AF37]/40 bg-[#111114] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
              PRIVATE FOUNDER BANK &amp; M-PESA VAULT
            </p>
            <h4 className="font-display text-base font-bold text-white">
              Founder Bank Account &amp; M-Pesa Account
            </h4>
            <p className="mt-0.5 font-mono text-[11px] text-[#A1A1AA]">
              {payoutForm.updatedAt
                ? `Saved Permanently · Last updated ${new Date(payoutForm.updatedAt).toLocaleString()}`
                : 'Saved Permanently on Private Owner Vault'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!isEditingPayout ? (
              <button
                type="button"
                onClick={() => setIsEditingPayout(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 bg-[#09090B] px-4 text-xs font-bold text-[#D4AF37] hover:bg-[#D4AF37]/10"
              >
                <Unlock className="h-3.5 w-3.5" />
                <span>Edit Founder Bank &amp; M-Pesa</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (snapshot?.payoutRouting) {
                      setPayoutForm(snapshot.payoutRouting);
                    }
                    setIsEditingPayout(false);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3.5 text-xs font-semibold text-[#E4E4E7] hover:border-white/40"
                >
                  <span>Cancel</span>
                </button>
                <button
                  type="submit"
                  disabled={savingPayout}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 text-xs font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                >
                  {savingPayout ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  <span>Save Permanently</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Founder Bank Account Box */}
          <div className="space-y-3 rounded-xl border border-[#D4AF37]/30 bg-[#09090B] p-4">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                <Building2 className="h-4 w-4" />
                <span>Founder Bank Account</span>
              </p>
              <span className="font-mono text-[10px] text-[#A1A1AA]">
                {isEditingPayout ? 'Editing Enabled' : 'Locked Permanent'}
              </span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] text-[#A1A1AA]">Bank Name</label>
                <input
                  type="text"
                  required
                  disabled={!isEditingPayout}
                  value={payoutForm.bankName}
                  onChange={(e) => setPayoutForm((p) => ({ ...p, bankName: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none disabled:opacity-75"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A1A1AA]">Account Holder Name</label>
                <input
                  type="text"
                  required
                  disabled={!isEditingPayout}
                  value={payoutForm.bankAccountName}
                  onChange={(e) => setPayoutForm((p) => ({ ...p, bankAccountName: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none disabled:opacity-75"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A1A1AA]">Bank Account Number</label>
                <input
                  type="text"
                  required
                  disabled={!isEditingPayout}
                  value={payoutForm.bankAccountNumber}
                  onChange={(e) => setPayoutForm((p) => ({ ...p, bankAccountNumber: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-white focus:border-[#D4AF37] focus:outline-none disabled:opacity-75"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A1A1AA]">Branch / SWIFT Code</label>
                <input
                  type="text"
                  required
                  disabled={!isEditingPayout}
                  value={payoutForm.bankBranchOrSwift}
                  onChange={(e) => setPayoutForm((p) => ({ ...p, bankBranchOrSwift: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-white focus:border-[#D4AF37] focus:outline-none disabled:opacity-75"
                />
              </div>
            </div>
          </div>

          {/* Founder M-Pesa Box */}
          <div className="space-y-3 rounded-xl border border-emerald-500/30 bg-[#09090B] p-4">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-emerald-300">
                <Smartphone className="h-4 w-4" />
                <span>Founder M-Pesa Account</span>
              </p>
              <span className="font-mono text-[10px] text-[#A1A1AA]">
                {isEditingPayout ? 'Editing Enabled' : 'Locked Permanent'}
              </span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] text-[#A1A1AA]">M-Pesa Mode</label>
                <select
                  disabled={!isEditingPayout}
                  value={payoutForm.mpesaType}
                  onChange={(e) =>
                    setPayoutForm((p) => ({
                      ...p,
                      mpesaType: e.target.value as OwnerPayoutRoutingConfig['mpesaType'],
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none disabled:opacity-75"
                >
                  <option value="Pochi / Direct Mobile">Pochi / Mobile</option>
                  <option value="Paybill">M-Pesa Paybill</option>
                  <option value="Till Number">M-Pesa Buy Goods Till</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#A1A1AA]">M-Pesa Number / Shortcode</label>
                <input
                  type="text"
                  required
                  disabled={!isEditingPayout}
                  value={payoutForm.mpesaNumber}
                  onChange={(e) => setPayoutForm((p) => ({ ...p, mpesaNumber: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-white focus:border-emerald-400 focus:outline-none disabled:opacity-75"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A1A1AA]">Account Reference</label>
                <input
                  type="text"
                  required
                  disabled={!isEditingPayout}
                  value={payoutForm.mpesaAccountRef}
                  onChange={(e) => setPayoutForm((p) => ({ ...p, mpesaAccountRef: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-white focus:border-emerald-400 focus:outline-none disabled:opacity-75"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A1A1AA]">M-Pesa Recipient Name</label>
                <input
                  type="text"
                  required
                  disabled={!isEditingPayout}
                  value={payoutForm.mpesaRecipientName}
                  onChange={(e) => setPayoutForm((p) => ({ ...p, mpesaRecipientName: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none disabled:opacity-75"
                />
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Adjust Payable Amounts Inside Private Owner Live Activity */}
      <div
        id="owner-amount-adjuster"
        className="scroll-mt-24 rounded-xl border border-emerald-500/45 bg-[#111114] p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              LIVE CHECKOUT, MALL &amp; WALLET AMOUNT ADJUSTER
            </p>
            <h4 className="flex items-center gap-2 font-display text-base font-bold text-white">
              <SlidersHorizontal className="h-4 w-4 text-[#D4AF37]" />
              <span>Adjust Any Payable Amount Inside Private Owner Live Activity</span>
            </h4>
          </div>
          <span className="font-mono text-[11px] text-emerald-200">
            M-Pesa &amp; Bank buyers are prompted for the exact saved amount below
          </span>
        </div>

        {/* Instant Bulk Percentage Scaler & Exact Buyer Prompt Preview */}
        <div className="grid gap-3 rounded-xl border border-emerald-500/25 bg-[#09090B] p-4 lg:grid-cols-12 lg:items-center">
          <div className="space-y-1 lg:col-span-5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
              Quick Bulk Amount Adjuster (% Scale)
            </p>
            <p className="text-xs text-[#CBD5E1]">
              Preview a percentage increase or discount across all packages or Mall items before saving permanently.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:col-span-7 lg:justify-end">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-2.5 py-1.5 text-xs">
              <label htmlFor="bulk-scale-pct" className="font-mono text-[10px] text-[#A1A1AA]">
                Step %
              </label>
              <input
                id="bulk-scale-pct"
                type="number"
                step="1"
                value={bulkScalePct}
                onChange={(e) => setBulkScalePct(e.target.value)}
                className="w-16 bg-transparent font-mono text-xs font-bold text-white focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => applyPercentageAdjustment('skus', -Math.abs(Number(bulkScalePct) || 10))}
              className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20"
            >
              -{Math.abs(Number(bulkScalePct) || 10)}% Packages
            </button>
            <button
              type="button"
              onClick={() => applyPercentageAdjustment('skus', Math.abs(Number(bulkScalePct) || 10))}
              className="rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/20"
            >
              +{Math.abs(Number(bulkScalePct) || 10)}% Packages
            </button>
            <button
              type="button"
              onClick={() => applyPercentageAdjustment('mall', -Math.abs(Number(bulkScalePct) || 10))}
              className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20"
            >
              -{Math.abs(Number(bulkScalePct) || 10)}% Mall
            </button>
            <button
              type="button"
              onClick={() => applyPercentageAdjustment('mall', Math.abs(Number(bulkScalePct) || 10))}
              className="rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/20"
            >
              +{Math.abs(Number(bulkScalePct) || 10)}% Mall
            </button>
          </div>
        </div>

        {/* Create Custom Payable Package */}
        <form
          onSubmit={handleCreateCustomSku}
          className="grid gap-3 rounded-xl border border-white/10 bg-[#09090B] p-4 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-4">
            <label className="block text-[11px] text-[#A1A1AA]">New Payable Package / Invoice Title</label>
            <input
              type="text"
              required
              value={newSkuTitle}
              onChange={(e) => setNewSkuTitle(e.target.value)}
              placeholder="e.g. SMARTFORX VIP Retainer"
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] text-[#A1A1AA]">Subtitle / Note</label>
            <input
              type="text"
              value={newSkuSubtitle}
              onChange={(e) => setNewSkuSubtitle(e.target.value)}
              placeholder="Custom client service amount"
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] text-[#A1A1AA]">Currency</label>
            <select
              value={newSkuCurrency}
              onChange={(e) => setNewSkuCurrency(e.target.value === 'KES' ? 'KES' : 'USD')}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-2.5 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
            >
              <option value="USD">USD ($)</option>
              <option value="KES">KES (KSh)</option>
            </select>
          </div>
          <div className="sm:col-span-1">
            <label className="block text-[11px] text-[#A1A1AA]">Amount</label>
            <input
              type="number"
              step="any"
              min="1"
              required
              value={newSkuAmount}
              onChange={(e) => setNewSkuAmount(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-2.5 py-2 font-mono text-xs text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={creatingSku}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-400 px-3 text-xs font-bold text-[#09090B] hover:bg-emerald-300 disabled:opacity-60"
            >
              {creatingSku ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PlusCircle className="h-3.5 w-3.5" />}
              <span>Add Amount</span>
            </button>
          </div>
          <p className="sm:col-span-12 font-mono text-[11px] text-[#A1A1AA]">
            Exact Buyer Prompt Preview: {newSkuCurrency === 'KES' ? `KSh ${Number(newSkuAmount || 0).toLocaleString()} KES (~$${(Number(newSkuAmount || 0) / 130).toFixed(2)} USD)` : `$${Number(newSkuAmount || 0).toLocaleString()} USD (~KSh ${Math.round(Number(newSkuAmount || 0) * 130).toLocaleString()} KES)`} · Notification sent automatically across all payment modes.
          </p>
        </form>

        {/* Adjust Payment Hub Packages + Mall Item Prices */}
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                Payment Checkout Packages ({snapshot?.paymentCatalogSkus?.length ?? 0})
              </p>
              <button
                type="button"
                disabled={batchSavingTarget !== null}
                onClick={() => void handleSaveAllAmounts('skus')}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-2.5 py-1 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-50"
              >
                {batchSavingTarget === 'skus' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                <span>Save All Package Amounts</span>
              </button>
            </div>
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {(snapshot?.paymentCatalogSkus || []).map((sku) => {
                const draft = skuEdits[sku.skuId] || {
                  priceUsd: String(sku.priceUsd),
                  priceKes: String(sku.priceKes),
                };
                return (
                  <div
                    key={sku.skuId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#09090B] p-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-white">{sku.title}</p>
                      <p className="truncate font-mono text-[10px] text-[#71717A]">{sku.skuId}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <label className="font-mono text-[10px] text-[#A1A1AA]">USD</label>
                      <input
                        type="number"
                        step="any"
                        min="0.5"
                        value={draft.priceUsd}
                        onChange={(e) => {
                          const val = e.target.value;
                          const num = Number(val);
                          setSkuEdits((prev) => ({
                            ...prev,
                            [sku.skuId]: {
                              priceUsd: val,
                              priceKes:
                                Number.isFinite(num) && num > 0
                                  ? String(Math.round(num * 130))
                                  : prev[sku.skuId]?.priceKes || String(sku.priceKes),
                            },
                          }));
                        }}
                        className="w-20 rounded-lg border border-white/15 bg-[#111114] px-2 py-1.5 font-mono text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                      />
                      <label className="font-mono text-[10px] text-[#A1A1AA]">KES</label>
                      <input
                        type="number"
                        step="1"
                        min="1"
                        value={draft.priceKes}
                        onChange={(e) => {
                          const val = e.target.value;
                          const num = Number(val);
                          setSkuEdits((prev) => ({
                            ...prev,
                            [sku.skuId]: {
                              priceKes: val,
                              priceUsd:
                                Number.isFinite(num) && num > 0
                                  ? String(Math.round((num / 130) * 100) / 100)
                                  : prev[sku.skuId]?.priceUsd || String(sku.priceUsd),
                            },
                          }));
                        }}
                        className="w-24 rounded-lg border border-white/15 bg-[#111114] px-2 py-1.5 font-mono text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveSkuPrice(sku.skuId)}
                        disabled={savingSkuId === sku.skuId}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[#D4AF37] px-2.5 text-[11px] font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                      >
                        {savingSkuId === sku.skuId ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Save className="h-3 w-3" />
                        )}
                        <span>Save</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Market Hub Mall Product Prices ({filteredMallItems.length})
              </p>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={mallPriceSearch}
                  onChange={(e) => setMallPriceSearch(e.target.value)}
                  placeholder="Filter product..."
                  className="w-32 rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1 text-[11px] text-white focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={batchSavingTarget !== null}
                  onClick={() => void handleSaveAllAmounts('mall')}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-400 hover:text-[#09090B] disabled:opacity-50"
                >
                  {batchSavingTarget === 'mall' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                  <span>Save All Mall Prices</span>
                </button>
              </div>
            </div>
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {filteredMallItems.map((item) => {
                const draft = mallEdits[item.id] || {
                  priceUsd: String(item.priceUsd),
                  priceKes: String(item.priceKes),
                };
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#09090B] p-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-white">{item.title}</p>
                      <p className="truncate font-mono text-[10px] text-[#71717A]">{item.wing}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <label className="font-mono text-[10px] text-[#A1A1AA]">USD</label>
                      <input
                        type="number"
                        step="any"
                        min="0.5"
                        value={draft.priceUsd}
                        onChange={(e) => {
                          const val = e.target.value;
                          const num = Number(val);
                          setMallEdits((prev) => ({
                            ...prev,
                            [item.id]: {
                              priceUsd: val,
                              priceKes:
                                Number.isFinite(num) && num > 0
                                  ? String(Math.round(num * 130))
                                  : prev[item.id]?.priceKes || String(item.priceKes),
                            },
                          }));
                        }}
                        className="w-20 rounded-lg border border-white/15 bg-[#111114] px-2 py-1.5 font-mono text-xs text-white focus:border-emerald-400 focus:outline-none"
                      />
                      <label className="font-mono text-[10px] text-[#A1A1AA]">KES</label>
                      <input
                        type="number"
                        step="1"
                        min="1"
                        value={draft.priceKes}
                        onChange={(e) => {
                          const val = e.target.value;
                          const num = Number(val);
                          setMallEdits((prev) => ({
                            ...prev,
                            [item.id]: {
                              priceKes: val,
                              priceUsd:
                                Number.isFinite(num) && num > 0
                                  ? String(Math.round((num / 130) * 100) / 100)
                                  : prev[item.id]?.priceUsd || String(item.priceUsd),
                            },
                          }));
                        }}
                        className="w-24 rounded-lg border border-white/15 bg-[#111114] px-2 py-1.5 font-mono text-xs text-white focus:border-emerald-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveMallItemPrice(item.id)}
                        disabled={savingMallId === item.id}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-emerald-400 px-2.5 text-[11px] font-bold text-[#09090B] hover:bg-emerald-300 disabled:opacity-60"
                      >
                        {savingMallId === item.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Save className="h-3 w-3" />
                        )}
                        <span>Update</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Live Payment Receipts Feed */}
      <div className="rounded-xl border border-white/10 bg-[#111114] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
            <CreditCard className="h-4 w-4" />
            <span>Verified Buyer Receipts ({snapshot?.recentPayments?.length ?? 0})</span>
          </p>
          <span className="font-mono text-[11px] text-[#A1A1AA]">
            Exact Buyer Prompted Amounts Verified
          </span>
        </div>
        {(snapshot?.recentPayments || []).length > 0 ? (
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {(snapshot?.recentPayments || []).map((tx) => {
              const isMpesa = tx.paymentMethod === 'mpesa' || tx.settlementDestinationType === 'mpesa';
              return (
                <div
                  key={tx.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#09090B] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#D4AF37]">{tx.txRef}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          isMpesa
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-[#D4AF37]/20 text-[#D4AF37]'
                        }`}
                      >
                        {isMpesa ? 'M-Pesa' : 'Bank'}
                      </span>
                      <span className="font-semibold text-white">{tx.skuTitle}</span>
                    </div>
                    <p className="text-[11px] text-[#A1A1AA]">
                      {tx.buyerName} · Mode: {tx.paymentMethod}
                      {tx.settlementAccountMasked ? ` · ${tx.settlementAccountMasked}` : ''}
                      {tx.mpesaPayerPhone ? ` · Payer ${tx.mpesaPayerPhone}` : ''}
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <p className="font-bold text-emerald-300">
                      {formatUsdInCurrency(tx.amountUsd, ownerCurrency)}
                    </p>
                    <p className="text-[10px] text-[#A1A1AA]">
                      Prompted: {tx.exactPromptedAmount ?? tx.amountUsd} {tx.exactPromptedCurrency || tx.currency} · {tx.status}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-[#71717A]">
            No completed payment receipts logged yet.
          </p>
        )}
      </div>

      {/* Live Language & Currency Distribution */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#111114] p-4 space-y-3">
          <p className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-cyan-300">
            <Languages className="h-3.5 w-3.5" />
            <span>Live Languages Chosen by Users</span>
          </p>
          {snapshot && snapshot.languageBreakdown.length > 0 ? (
            <div className="space-y-2">
              {snapshot.languageBreakdown.slice(0, 8).map((item) => {
                const langOpt = getLanguageOption(item.languageCode);
                return (
                  <div
                    key={item.languageCode}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-white">
                      {langOpt.nativeName} ({item.languageName || langOpt.name})
                    </span>
                    <span className="font-mono text-cyan-300 tabular-nums">{item.count} events</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#71717A]">No user language switches logged yet.</p>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111114] p-4 space-y-3">
          <p className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-amber-300">
            <Coins className="h-3.5 w-3.5" />
            <span>Live Currencies Active Across Users</span>
          </p>
          {snapshot && snapshot.currencyBreakdown.length > 0 ? (
            <div className="space-y-2">
              {snapshot.currencyBreakdown.slice(0, 8).map((item) => (
                <div
                  key={item.currencyCode}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-xs"
                >
                  <span className="font-mono font-bold text-white">{item.currencyCode}</span>
                  <span className="font-mono text-amber-300 tabular-nums">{item.count} active selections</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#71717A]">No currency switches logged yet.</p>
          )}
        </div>
      </div>

      {/* User Wallets & Current Money Table */}
      <div className="rounded-xl border border-white/10 bg-[#111114] p-4 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
            User Wallets &amp; Current Money Monitor ({filteredWallets.length})
          </p>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter wallet, user, currency..."
              className="w-full rounded-lg border border-white/15 bg-[#09090B] py-2 pr-3 pl-9 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        {filteredWallets.length > 0 ? (
          <div className="space-y-2.5">
            {filteredWallets.map((w) => (
              <div
                key={w.walletId}
                className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#09090B] p-3.5 lg:flex-row lg:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#D4AF37]">{w.walletId}</span>
                    <span className="text-sm font-semibold text-white">{w.ownerName}</span>
                    <span className="text-xs text-[#A1A1AA]">{w.ownerEmail}</span>
                    {w.frozen && (
                      <span className="rounded border border-red-500/45 bg-red-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-red-300">
                        FROZEN
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-[11px] text-[#71717A]">
                    Language: {w.preferredLanguage.toUpperCase()} · Currency: {w.preferredCurrency} · Updated{' '}
                    {new Date(w.updatedAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-sm font-bold text-emerald-300">
                      {formatUsdInCurrency(w.balanceUsd, ownerCurrency)}
                    </p>
                    <p className="text-[10px] text-[#A1A1AA]">
                      ${w.balanceUsd.toFixed(2)} USD · KSh {w.balanceKes.toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="any"
                      placeholder={`+${ownerCurrency}`}
                      value={creditAmounts[w.walletId] ?? ''}
                      onChange={(e) =>
                        setCreditAmounts((prev) => ({ ...prev, [w.walletId]: e.target.value }))
                      }
                      className="w-24 rounded-lg border border-white/15 bg-[#111114] px-2.5 py-1.5 font-mono text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleOwnerCredit(w.walletId)}
                      disabled={busyWalletId === w.walletId}
                      title="Apply Owner Balance Adjustment"
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-2.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      <span>Adjust</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleFreeze(w.walletId)}
                      disabled={busyWalletId === w.walletId}
                      className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold ${
                        w.frozen
                          ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200'
                          : 'border-red-500/45 bg-red-500/15 text-red-200'
                      }`}
                    >
                      {w.frozen ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                      <span>{w.frozen ? 'Unfreeze' : 'Freeze'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#71717A]">
            No wallets match the filter yet. Any user opening their Current Money Wallet or switching currencies appears here immediately.
          </p>
        )}
      </div>

      {/* Recent Wallet & Locale Feed */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#111114] p-4 space-y-2.5">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Recent Wallet Deposits &amp; FX Conversions
          </p>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {(snapshot?.recentTransactions || []).map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white">
                    {tx.ownerName} · {tx.txRef}
                  </p>
                  <p className="truncate text-[11px] text-[#A1A1AA]">{tx.note}</p>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <p className="font-bold text-emerald-300">
                    {tx.type === 'conversion' && tx.targetCurrency
                      ? `${tx.originalAmount} ${tx.originalCurrency} -> ${tx.convertedAmount} ${tx.targetCurrency}`
                      : `${tx.originalAmount >= 0 ? '+' : ''}${tx.originalAmount} ${tx.originalCurrency}`}
                  </p>
                  <p className="text-[10px] text-[#71717A]">{new Date(tx.createdAt).toLocaleTimeString()}</p>
                </div>
              </div>
            ))}
            {(!snapshot || snapshot.recentTransactions.length === 0) && (
              <p className="text-xs text-[#71717A]">No wallet transactions recorded yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111114] p-4 space-y-2.5">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Live Language &amp; Currency Switch Telemetry
          </p>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {(snapshot?.recentLocaleEvents || []).map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white">{ev.actorName}</p>
                  <p className="truncate text-[11px] text-[#A1A1AA]">
                    {ev.languageName} ({ev.languageCode}) · {ev.currencyCode} · #{ev.route}
                  </p>
                </div>
                <span className="font-mono text-[10px] text-[#71717A] shrink-0">
                  {new Date(ev.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
            {(!snapshot || snapshot.recentLocaleEvents.length === 0) && (
              <p className="text-xs text-[#71717A]">No live switch telemetry recorded yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
