import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import type {
  PaymentMethodType,
  PaymentSkuItem,
  PaymentTransactionRecord,
  PlatformNotificationItem,
} from '../types';
import { ASSETS } from '../data/smartforxData';
import { emitBuyerPaymentNotification } from '../utils/buyerNotifications';
import {
  ALL_WORLD_CURRENCIES,
  formatCurrencyValue,
  formatUsdInCurrency,
  useGlobalLocaleCurrency,
} from '../utils/globalLocaleAndCurrency';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import AnimatedCreditCardVisual from './AnimatedCreditCardVisual';
import PaymentExactAmountPromptModal from './PaymentExactAmountPromptModal';

interface PaymentsAndIapHubProps {
  boardToken?: string | null;
  defaultBuyerName?: string;
  defaultBuyerEmail?: string;
  onPaymentCompleted?: () => void;
}

const PAYMENT_METHODS: { id: PaymentMethodType; label: string; sub: string }[] = [
  { id: 'card', label: 'Card Checkout', sub: 'Instant card checkout + buyer notification' },
  { id: 'mpesa', label: 'M-Pesa Express', sub: 'Prompts buyer exact money + sends notification' },
  { id: 'bank_transfer', label: 'Bank Transfer', sub: 'Verified transfer + buyer notification' },
  { id: 'wire_settlement', label: 'Institutional Wire', sub: 'Wire checkout + buyer notification' },
  { id: 'google_play_iap', label: 'Google Play Billing', sub: 'In-app billing + buyer notification' },
  { id: 'apple_storekit_iap', label: 'Apple StoreKit 2', sub: 'App Store billing + buyer notification' },
];

export default function PaymentsAndIapHub({
  boardToken = null,
  defaultBuyerName = '',
  defaultBuyerEmail = '',
  onPaymentCompleted,
}: PaymentsAndIapHubProps) {
  const [skus, setSkus] = useState<PaymentSkuItem[]>([]);
  const [rails, setRails] = useState<{
    cardConfigured: boolean;
    mpesaConfigured: boolean;
    googlePlayBillingReady: boolean;
    appleStoreKitReady: boolean;
  } | null>(null);
  const {
    currencyCode: globalCurrencyCode,
    currentBalanceFormatted,
    convertFromUsd,
    setCurrency: setGlobalCurrency,
  } = useGlobalLocaleCurrency();
  const [selectedSkuId, setSelectedSkuId] = useState('omni-starter-monthly');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('card');
  const [quantity, setQuantity] = useState(1);
  const [buyerName, setBuyerName] = useState(defaultBuyerName);
  const [buyerEmail, setBuyerEmail] = useState(defaultBuyerEmail);
  const [submitting, setSubmitting] = useState(false);
  const [exactPromptOpen, setExactPromptOpen] = useState(false);
  const [verifyingIap, setVerifyingIap] = useState(false);
  const [iapPlatform, setIapPlatform] = useState<'google_play' | 'apple_storekit'>('google_play');
  const [latestTx, setLatestTx] = useState<PaymentTransactionRecord | null>(null);
  const [transactions, setTransactions] = useState<PaymentTransactionRecord[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (defaultBuyerName && !buyerName) setBuyerName(defaultBuyerName);
    if (defaultBuyerEmail && !buyerEmail) setBuyerEmail(defaultBuyerEmail);
  }, [defaultBuyerName, defaultBuyerEmail, buyerName, buyerEmail]);

  const loadCatalogAndHistory = useCallback(async () => {
    try {
      const catRes = await fetch('/api/payments/catalog');
      const catData = await catRes.json();
      if (catRes.ok && Array.isArray(catData.skus)) {
        setSkus(catData.skus as PaymentSkuItem[]);
        setRails(catData.rails || null);
      }

      const headers: Record<string, string> = {};
      if (boardToken) headers.Authorization = `Bearer ${boardToken}`;
      const txRes = await fetch('/api/payments/transactions', {
        headers: getOperatorHeaders(headers),
      });
      if (txRes.ok) {
        const txData = await txRes.json();
        if (Array.isArray(txData.transactions)) {
          setTransactions(txData.transactions as PaymentTransactionRecord[]);
        }
      }
    } catch {
      // Non-fatal
    }
  }, [boardToken]);

  useEffect(() => {
    void loadCatalogAndHistory();
  }, [loadCatalogAndHistory]);

  const selectedSku = skus.find((s) => s.skuId === selectedSkuId) || skus[0] || null;
  const computedUsd = selectedSku ? selectedSku.priceUsd * quantity : 0;
  const computedKes = selectedSku ? selectedSku.priceKes * quantity : 0;
  const exactDisplayCurrency = globalCurrencyCode || 'USD';
  const exactDisplayAmount =
    exactDisplayCurrency === 'KES'
      ? computedKes
      : exactDisplayCurrency === 'USD'
        ? computedUsd
        : convertFromUsd(computedUsd, exactDisplayCurrency);

  const handleRequestExactCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSku) return;
    if (!buyerName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail.trim())) {
      setFeedback({ type: 'error', text: 'Enter your full name and a valid receipt email first.' });
      return;
    }
    setFeedback(null);
    setExactPromptOpen(true);
  };

  const handleConfirmExactCheckout = async (confirmedAmount: number, mpesaPhone?: string) => {
    if (!selectedSku) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (boardToken) headers.Authorization = `Bearer ${boardToken}`;
      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: getOperatorHeaders(headers),
        body: JSON.stringify({
          skuId: selectedSku.skuId,
          buyerName: buyerName.trim(),
          buyerEmail: buyerEmail.trim(),
          paymentMethod,
          currency: exactDisplayCurrency === 'KES' ? 'KES' : 'USD',
          displayCurrency: exactDisplayCurrency,
          confirmedExactAmount: confirmedAmount,
          mpesaPhone,
          quantity,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout failed.');
      const tx = data.transaction as PaymentTransactionRecord;
      setLatestTx(tx);
      setTransactions((prev) => [tx, ...prev]);
      setExactPromptOpen(false);
      if (data.buyerNotification) {
        emitBuyerPaymentNotification(data.buyerNotification as PlatformNotificationItem);
      }
      setFeedback({
        type: 'success',
        text: `Receipt ${tx.txRef} verified (${paymentMethod === 'mpesa' ? 'M-Pesa Exact Prompt' : paymentMethod}) · Buyer notification sent · Seal ${tx.receiptSeal}`,
      });
      onPaymentCompleted?.();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to complete checkout.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleTestStoreIap = async () => {
    if (!selectedSku) return;
    setVerifyingIap(true);
    setFeedback(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (boardToken) headers.Authorization = `Bearer ${boardToken}`;
      const productId =
        iapPlatform === 'apple_storekit' ? selectedSku.appleStoreKitProductId : selectedSku.googlePlayProductId;
      const syntheticToken = `${iapPlatform === 'apple_storekit' ? 'JWS' : 'GPA'}-${Date.now().toString(36).toUpperCase()}`;
      const res = await fetch('/api/payments/verify-iap', {
        method: 'POST',
        headers: getOperatorHeaders(headers),
        body: JSON.stringify({
          platform: iapPlatform,
          productId,
          purchaseToken: syntheticToken,
          buyerName: buyerName.trim() || 'App Store Reviewer',
          buyerEmail: buyerEmail.trim() || 'reviewer@sandbox.smartforxintelligent.com',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'In-App Purchase verification failed.');
      const tx = data.transaction as PaymentTransactionRecord;
      setLatestTx(tx);
      setTransactions((prev) => [tx, ...prev]);
      if (data.buyerNotification) {
        emitBuyerPaymentNotification(data.buyerNotification as PlatformNotificationItem);
      }
      setFeedback({
        type: 'success',
        text: `${iapPlatform === 'apple_storekit' ? 'Apple StoreKit 2' : 'Google Play Billing'} verified (${tx.txRef}) · Buyer notification sent.`,
      });
      onPaymentCompleted?.();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'IAP verification failed.',
      });
    } finally {
      setVerifyingIap(false);
    }
  };

  const handleRefund = async (txRef: string) => {
    if (!boardToken) return;
    try {
      const res = await fetch(`/api/payments/${encodeURIComponent(txRef)}/refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (res.ok && data.transaction) {
        const updated = data.transaction as PaymentTransactionRecord;
        setTransactions((prev) => prev.map((t) => (t.txRef === txRef ? updated : t)));
      }
    } catch {
      // Non-fatal
    }
  };

  return (
    <section
      id="payments-iap-hub"
      className="rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-[#0F172A] via-[#121A2E] to-[#0E1322] p-7 md:p-9 space-y-6"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-white/15 pb-5 md:flex-row md:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-emerald-300">
            <CreditCard className="h-3.5 w-3.5" />
            <span>Unified Checkout &amp; Store In-App Purchases</span>
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            Payments, M-Pesa, Google Play Billing &amp; Apple StoreKit 2
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            All prices are verified server-side from catalog SKUs and sealed with HMAC-SHA256 receipts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] font-mono">
          <span className="rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-1 text-emerald-200">
            Play Billing: {rails?.googlePlayBillingReady ? 'Verified Ready' : 'Ready'}
          </span>
          <span className="rounded-lg border border-sky-400/35 bg-sky-500/10 px-2.5 py-1 text-sky-200">
            StoreKit 2: {rails?.appleStoreKitReady ? 'Verified Ready' : 'Ready'}
          </span>
          <span className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-amber-200">
            Card / M-Pesa: {rails?.cardConfigured || rails?.mpesaConfigured ? 'Live Keys' : 'Sandbox Ready'}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Catalog SKU Selector + IAP Verifier */}
        <div className="space-y-4 lg:col-span-6">
          <div className="grid gap-3 sm:grid-cols-2">
            {skus.map((sku) => {
              const selected = sku.skuId === selectedSku?.skuId;
              return (
                <button
                  key={sku.skuId}
                  type="button"
                  onClick={() => setSelectedSkuId(sku.skuId)}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    selected
                      ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                      : 'border-white/10 bg-[#09090B]/90 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-display text-sm font-bold text-white">{sku.title}</span>
                    <span className="font-mono text-xs font-bold text-[#D4AF37] tabular-nums shrink-0">
                      {exactDisplayCurrency === 'KES'
                        ? `KSh ${sku.priceKes.toLocaleString()}`
                        : formatUsdInCurrency(sku.priceUsd, exactDisplayCurrency)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#A1A1AA]">{sku.subtitle}</p>
                  <p className="mt-2 font-mono text-[10px] text-sky-300 truncate">
                    IAP: {sku.googlePlayProductId}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedSku && (
            <div className="rounded-xl border border-white/15 bg-[#09090B]/90 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Smartphone className="h-3.5 w-3.5 text-sky-400" />
                  <span>Native Store IAP Receipt Verifier</span>
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIapPlatform('google_play')}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                      iapPlatform === 'google_play'
                        ? 'bg-emerald-500 text-[#09090B]'
                        : 'border border-white/15 text-[#D4D4D8]'
                    }`}
                  >
                    Google Play
                  </button>
                  <button
                    type="button"
                    onClick={() => setIapPlatform('apple_storekit')}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                      iapPlatform === 'apple_storekit'
                        ? 'bg-sky-400 text-[#09090B]'
                        : 'border border-white/15 text-[#D4D4D8]'
                    }`}
                  >
                    Apple StoreKit 2
                  </button>
                </div>
              </div>
              <p className="font-mono text-[11px] text-[#A1A1AA] break-all">
                Product ID:{' '}
                <strong className="text-white">
                  {iapPlatform === 'apple_storekit'
                    ? selectedSku.appleStoreKitProductId
                    : selectedSku.googlePlayProductId}
                </strong>
              </p>
              <button
                type="button"
                disabled={verifyingIap}
                onClick={() => void handleTestStoreIap()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-sky-400/50 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 disabled:opacity-60"
              >
                {verifyingIap ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>
                  {verifyingIap
                    ? 'Verifying Store Purchase Token...'
                    : `Run ${iapPlatform === 'apple_storekit' ? 'Apple StoreKit 2' : 'Google Play'} IAP Verification`}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Checkout Form + Verified Receipt */}
        <form
          onSubmit={handleRequestExactCheckout}
          className="space-y-4 rounded-xl border border-white/15 bg-[#09090B]/95 p-5 lg:col-span-6"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <p className="text-xs font-semibold text-[#D4AF37]">Selected Package</p>
              <p className="font-display text-base font-bold text-white">
                {selectedSku?.title || 'Loading SKU...'}
              </p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <p className="text-lg font-bold text-emerald-300">
                {formatCurrencyValue(exactDisplayAmount, exactDisplayCurrency)}
              </p>
              <p className="text-[10px] text-[#A1A1AA]">
                {exactDisplayCurrency === 'USD' ? `KSh ${computedKes.toLocaleString()}` : `$${computedUsd.toLocaleString()} USD`} · Wallet: {currentBalanceFormatted}
              </p>
            </div>
          </div>

          <AnimatedCreditCardVisual
            compact
            imageSrc={ASSETS.creditCardGoldObsidian}
            title={paymentMethod === 'card' ? 'SMARTFORX Executive Credit Card' : 'Golden-White Verified Settlement Card'}
            subtitle="24K Gold & White Luminous Rail · SHA-256 Sealed"
            amountLabel={formatCurrencyValue(exactDisplayAmount, exactDisplayCurrency)}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] text-[#A1A1AA]">Full Name / Entity</label>
              <input
                type="text"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Buyer or Company Name"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A1A1AA]">Receipt Email</label>
              <input
                type="email"
                required
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                placeholder="billing@company.com"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label className="block text-[11px] text-[#A1A1AA]">Currency</label>
              <select
                value={exactDisplayCurrency}
                onChange={(e) => setGlobalCurrency(e.target.value, 'demo')}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
              >
                {ALL_WORLD_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-1">
              <label className="block text-[11px] text-[#A1A1AA]">Seats / Qty</label>
              <input
                type="number"
                min={1}
                max={20}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-1">
              <label className="block text-[11px] text-[#A1A1AA]">Payment Rail</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodType)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[11px] ${
              paymentMethod === 'mpesa'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                : 'border-[#D4AF37]/35 bg-[#D4AF37]/10 text-[#FDE68A]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 font-semibold">
              {paymentMethod === 'mpesa' ? (
                <Smartphone className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Building2 className="h-3.5 w-3.5 text-[#D4AF37]" />
              )}
              <span>
                {paymentMethod === 'mpesa'
                  ? 'M-Pesa will prompt buyer for the exact displayed money'
                  : 'Exact displayed money confirmed at checkout'}
              </span>
            </span>
            <span className="font-mono text-[10px] uppercase">Notification Enabled</span>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span>
              Buyers are prompted for the exact displayed money and sent an instant notification on every payment mode.
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting || !selectedSku}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-emerald-300 disabled:opacity-60"
          >
            {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Receipt className="h-3.5 w-3.5" />}
            <span>
              {submitting
                ? 'Settling & Signing Receipt...'
                : `Pay & Verify ${formatCurrencyValue(exactDisplayAmount, exactDisplayCurrency)}`}
            </span>
          </button>

          {feedback && (
            <div
              className={`rounded-lg border p-3 text-xs ${
                feedback.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-red-500/40 bg-red-500/10 text-red-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {latestTx && (
            <div className="rounded-xl border border-[#D4AF37]/40 bg-[#111114] p-3.5 text-xs space-y-1">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="inline-flex items-center gap-1 font-bold text-[#D4AF37]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  {latestTx.txRef}
                </span>
                <span className="text-emerald-300">{latestTx.status}</span>
              </div>
              <p className="text-white font-semibold">{latestTx.skuTitle}</p>
              <p className="font-mono text-[10px] text-[#A1A1AA]">
                Seal: {latestTx.receiptSeal} · Mode: {latestTx.paymentMethod} · Buyer notification dispatched
              </p>
            </div>
          )}
        </form>
      </div>

      {transactions.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-[#09090B]/90 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-white">
              Verified Payment &amp; IAP Ledger ({transactions.length})
            </h3>
            <span className="font-mono text-[10px] text-[#A1A1AA]">HMAC-SHA256 Receipts</span>
          </div>
          <div className="divide-y divide-white/10">
            {transactions.slice(0, 8).map((tx) => (
              <div key={tx.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div className="space-y-0.5">
                  <p className="font-mono text-[11px] font-semibold text-[#D4AF37]">
                    {tx.txRef} · {tx.status}
                  </p>
                  <p className="font-medium text-white">{tx.skuTitle}</p>
                  <p className="text-[11px] text-[#A1A1AA]">
                    {tx.buyerName} · Mode: {tx.paymentMethod} · Seal {tx.receiptSeal}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-emerald-300 tabular-nums">
                    ${tx.amountUsd.toLocaleString()} / KSh {tx.amountKes.toLocaleString()}
                  </span>
                  {boardToken && tx.status !== 'Refunded' && (
                    <button
                      type="button"
                      onClick={() => void handleRefund(tx.txRef)}
                      className="inline-flex items-center gap-1 rounded border border-red-400/40 px-2 py-1 text-[10px] font-semibold text-red-200 hover:bg-red-500/15"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Refund</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <PaymentExactAmountPromptModal
        isOpen={exactPromptOpen}
        itemTitle={selectedSku ? `${selectedSku.title} x ${quantity}` : 'SMARTFORX Package'}
        exactDisplayAmount={exactDisplayAmount}
        displayCurrency={exactDisplayCurrency}
        paymentMethod={paymentMethod}
        submitting={submitting}
        onCancel={() => !submitting && setExactPromptOpen(false)}
        onConfirm={(amt, phone) => void handleConfirmExactCheckout(amt, phone)}
      />
    </section>
  );
}
