import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  Check,
  Coins,
  Copy,
  Globe2,
  Languages,
  Loader2,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import type { PaymentMethodType } from '../types';
import { copyToClipboardSafely } from '../utils/qrAndExport';
import {
  forceRetranslateDom,
  subscribeDomTranslationStatus,
  type DomTranslationStatus,
} from '../utils/domTranslationEngine';
import {
  ALL_WORLD_CURRENCIES,
  ALL_WORLD_LANGUAGES,
  formatCurrencyValue,
  getLanguageOption,
  useGlobalLocaleCurrency,
} from '../utils/globalLocaleAndCurrency';
import PaymentExactAmountPromptModal from './PaymentExactAmountPromptModal';

export type GlobalModalTab = 'languages' | 'currencies' | 'wallet';

interface GlobalLanguageMoneyModalProps {
  isOpen: boolean;
  initialTab?: GlobalModalTab;
  onClose: () => void;
  currentRoute?: string;
  boardToken?: string | null;
}

export default function GlobalLanguageMoneyModal({
  isOpen,
  initialTab = 'wallet',
  onClose,
  currentRoute = 'overview',
  boardToken = null,
}: GlobalLanguageMoneyModalProps) {
  const {
    languageCode,
    language,
    currencyCode,
    currency,
    wallet,
    walletLoading,
    currentBalanceUsd,
    currentBalanceFormatted,
    t,
    setLanguage,
    setCurrency,
    refreshWallet,
    topUpWallet,
    convertWalletCurrency,
    convertFromUsd,
    convertBetweenCurrencies,
    translateTextDetailed,
  } = useGlobalLocaleCurrency();

  const [tab, setTab] = useState<GlobalModalTab>(initialTab);
  const [langSearch, setLangSearch] = useState('');
  const [curSearch, setCurSearch] = useState('');

  // Instant AI Translator inside Languages tab
  const [translateSource, setTranslateSource] = useState(
    'Welcome to SMARTFORX INTELLIGENT. Select any language and currency to explore the platform and monitor your current money.',
  );
  const [translatorTargetCode, setTranslatorTargetCode] = useState<string>(languageCode);
  const [translatedPreview, setTranslatedPreview] = useState('');
  const [translatorWarning, setTranslatorWarning] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);
  const [copiedTranslation, setCopiedTranslation] = useState(false);
  const [domStatus, setDomStatus] = useState<DomTranslationStatus | null>(null);

  // Wallet Top-Up & FX Converter state
  const [topUpAmount, setTopUpAmount] = useState('250');
  const [topUpCurrency, setTopUpCurrency] = useState(currencyCode);
  const [topUpPayMethod, setTopUpPayMethod] = useState<PaymentMethodType>('card');
  const [topUpNote, setTopUpNote] = useState('');
  const [topUpBusy, setTopUpBusy] = useState(false);
  const [topUpPromptOpen, setTopUpPromptOpen] = useState(false);

  const [fxAmount, setFxAmount] = useState('100');
  const [fxFrom, setFxFrom] = useState('USD');
  const [fxTo, setFxTo] = useState(currencyCode === 'USD' ? 'KES' : currencyCode);
  const [fxBusy, setFxBusy] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    return subscribeDomTranslationStatus((next) => setDomStatus(next));
  }, []);

  useEffect(() => {
    setTranslatorTargetCode(languageCode);
  }, [languageCode]);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setTopUpCurrency(currencyCode);
      void refreshWallet(boardToken);
    }
  }, [isOpen, initialTab, currencyCode, boardToken, refreshWallet]);

  const filteredLanguages = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    if (!q) return ALL_WORLD_LANGUAGES;
    return ALL_WORLD_LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q),
    );
  }, [langSearch]);

  const filteredCurrencies = useMemo(() => {
    const q = curSearch.trim().toLowerCase();
    if (!q) return ALL_WORLD_CURRENCIES;
    return ALL_WORLD_CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q),
    );
  }, [curSearch]);

  if (!isOpen) return null;

  const translatorTargetLang = getLanguageOption(translatorTargetCode);

  const handleRunAiTranslation = async () => {
    if (!translateSource.trim() || translating) return;
    setTranslating(true);
    setTranslatorWarning(null);
    const out = await translateTextDetailed(translateSource, translatorTargetCode);
    setTranslatedPreview(out.translatedText);
    if (out.fallback) {
      setTranslatorWarning(
        out.error || 'Live translation engine could not complete this request right now. Please try again.',
      );
    }
    setTranslating(false);
  };

  const handleCopyTranslation = async () => {
    if (!translatedPreview) return;
    const ok = await copyToClipboardSafely(translatedPreview, {
      title: `Translation Copy · ${translatorTargetLang.name}`,
      format: 'text',
    });
    if (ok) {
      setCopiedTranslation(true);
      window.setTimeout(() => setCopiedTranslation(false), 1800);
    }
  };

  const handleTopUp = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(topUpAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFeedback({ type: 'error', text: 'Enter a valid positive deposit amount.' });
      return;
    }
    setFeedback(null);
    setTopUpPromptOpen(true);
  };

  const handleConfirmExactTopUp = async (confirmedAmount: number, mpesaPhone?: string) => {
    setTopUpBusy(true);
    setFeedback(null);
    const res = await topUpWallet({
      amount: confirmedAmount,
      currency: topUpCurrency,
      note: topUpNote.trim() || `Wallet Deposit (${topUpCurrency})`,
      paymentMethod: topUpPayMethod,
      mpesaPhone,
      confirmedExactAmount: confirmedAmount,
      boardToken,
    });
    setTopUpBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error || 'Could not top up wallet.' });
      return;
    }
    setTopUpPromptOpen(false);
    setTopUpNote('');
    setFeedback({
      type: 'success',
      text: `Deposited exact ${formatCurrencyValue(confirmedAmount, topUpCurrency)} via ${topUpPayMethod === 'mpesa' ? 'M-Pesa Express' : topUpPayMethod}. Payment notification sent & Current Money updated.`,
    });
  };

  const handleFxConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(fxAmount);
    if (!Number.isFinite(amt) || amt <= 0 || fxFrom === fxTo) {
      setFeedback({ type: 'error', text: 'Enter a positive amount and pick two different currencies.' });
      return;
    }
    setFxBusy(true);
    setFeedback(null);
    const res = await convertWalletCurrency({
      amount: amt,
      fromCurrency: fxFrom,
      toCurrency: fxTo,
      boardToken,
    });
    setFxBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error || 'Currency conversion failed.' });
      return;
    }
    setFeedback({
      type: 'success',
      text: `Converted ${formatCurrencyValue(amt, fxFrom)} -> ${formatCurrencyValue(
        convertBetweenCurrencies(amt, fxFrom, fxTo),
        fxTo,
      )} with verified SHA-256 receipt.`,
    });
  };

  const fxPreviewOut = convertBetweenCurrencies(Number(fxAmount) || 0, fxFrom, fxTo);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Languages, All World Currencies, and Current Money Wallet"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030408]/78 p-4 backdrop-blur-md"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/[0.12] bg-[#070910]/92 text-[#FAFAFA] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#06070B]/65 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#D4AF37]">
              <Globe2 className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#D4AF37]">
                SMARTFORX GLOBAL COMMAND · {ALL_WORLD_LANGUAGES.length} LANGUAGES · {ALL_WORLD_CURRENCIES.length} CURRENCIES
              </p>
              <h2 className="font-display text-lg font-bold text-white">
                {t('nav.langMoney', 'Global Languages, All Currencies & Current Money')}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-right">
              <p className="font-mono text-[9px] uppercase tracking-wider text-emerald-300">
                {t('wallet.currentMoney', 'Current Money')}
              </p>
              <p className="font-mono text-sm font-bold text-white tabular-nums">{currentBalanceFormatted}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Global Languages and Money Wallet"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#09090B] text-[#A1A1AA] hover:border-[#D4AF37] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 gap-2 border-b border-white/10 bg-[#0D0D10] px-6 py-3">
          <button
            type="button"
            onClick={() => setTab('wallet')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
              tab === 'wallet'
                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                : 'border-white/10 bg-[#111114] text-[#D4D4D8] hover:border-white/25'
            }`}
          >
            <Wallet className="h-4 w-4" />
            <span>My Current Money ({currency.code})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('languages')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
              tab === 'languages'
                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                : 'border-white/10 bg-[#111114] text-[#D4D4D8] hover:border-white/25'
            }`}
          >
            <Languages className="h-4 w-4" />
            <span>All Languages ({language.nativeName})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('currencies')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
              tab === 'currencies'
                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                : 'border-white/10 bg-[#111114] text-[#D4D4D8] hover:border-white/25'
            }`}
          >
            <Coins className="h-4 w-4" />
            <span>All Currencies ({currency.code})</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {feedback && (
            <div
              className={`rounded-lg border px-4 py-3 text-xs ${
                feedback.type === 'success'
                  ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-200'
                  : 'border-red-500/45 bg-red-500/10 text-red-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {tab === 'wallet' && (
            <div className="space-y-5">
              {/* Current Money Overview Strip */}
              <div className="grid gap-4 rounded-xl border border-[#D4AF37]/35 bg-[#111114] p-5 sm:grid-cols-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                    Your Current Money ({currency.code})
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#FAFAFA] tabular-nums">
                    {currentBalanceFormatted}
                  </p>
                  <p className="mt-1 text-[11px] text-[#71717A]">
                    Wallet ID: <span className="font-mono text-[#D4AF37]">{wallet?.walletId || 'Initializing...'}</span>
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                    Global USD &amp; KES Valuation
                  </p>
                  <p className="mt-1 font-mono text-base font-semibold text-emerald-300 tabular-nums">
                    ${currentBalanceUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[#D4D4D8] tabular-nums">
                    KSh {convertFromUsd(currentBalanceUsd, 'KES').toLocaleString()} KES
                  </p>
                </div>
                <div className="flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
                    <span>Active Language:</span>
                    <span className="font-semibold text-white">{language.nativeName}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
                    <span>Wallet Status:</span>
                    <span
                      className={
                        wallet?.frozen
                          ? 'font-semibold text-red-400'
                          : wallet?.isGuestPreview
                            ? 'font-semibold text-amber-300'
                            : 'font-semibold text-emerald-300'
                      }
                    >
                      {wallet?.frozen ? 'FROZEN BY OWNER' : wallet?.isGuestPreview ? 'SIGN IN FOR WALLET' : 'ACTIVE & PROTECTED'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void refreshWallet(boardToken)}
                    disabled={walletLoading}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 text-xs font-medium text-[#D4D4D8] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${walletLoading ? 'animate-spin' : ''}`} />
                    <span>Sync Live Balance</span>
                  </button>
                </div>
              </div>

              {wallet?.isGuestPreview && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                  Preview mode active. Sign in via <strong className="text-white">Account / Team Session</strong> or{' '}
                  <strong className="text-white">Owner Access</strong> to store balances, convert funds, and keep persistent receipts.
                </div>
              )}

              {/* Add Money + Instant FX Converter */}
              <div className="grid gap-5 lg:grid-cols-2">
                <form onSubmit={handleTopUp} className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-4">
                  <p className="flex items-center gap-2 font-display text-sm font-bold text-white">
                    <PlusCircle className="h-4 w-4 text-emerald-400" />
                    <span>{t('wallet.topUp', 'Add Money to Current Balance')}</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-[#A1A1AA]">Amount</label>
                      <input
                        type="number"
                        step="any"
                        min="0.01"
                        required
                        value={topUpAmount}
                        onChange={(e) => setTopUpAmount(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#A1A1AA]">Deposit Currency</label>
                      <select
                        data-no-translate="true"
                        value={topUpCurrency}
                        onChange={(e) => setTopUpCurrency(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                      >
                        {ALL_WORLD_CURRENCIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code} — {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#A1A1AA]">Mode of Payment</label>
                    <select
                      value={topUpPayMethod}
                      onChange={(e) => setTopUpPayMethod(e.target.value as PaymentMethodType)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                    >
                      <option value="card">Card Checkout</option>
                      <option value="mpesa">M-Pesa Express (Exact Money Prompt)</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="wire_settlement">Wire Settlement</option>
                    </select>
                    <p className="mt-1 flex items-center gap-1 font-mono text-[10px] text-[#A1A1AA]">
                      {topUpPayMethod === 'mpesa' ? (
                        <Smartphone className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Building2 className="h-3 w-3 text-[#D4AF37]" />
                      )}
                      <span>
                        {topUpPayMethod === 'mpesa'
                          ? 'M-Pesa prompts exact money + sends buyer notification'
                          : 'Exact amount verified + instant payment notification'}
                      </span>
                    </p>
                  </div>
                  <input
                    type="text"
                    value={topUpNote}
                    onChange={(e) => setTopUpNote(e.target.value)}
                    placeholder="Optional reference note (e.g. Treasury Allocation)"
                    className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={topUpBusy || Boolean(wallet?.frozen)}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                  >
                    {topUpBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlusCircle className="h-4 w-4" />}
                    <span>Deposit Exact {formatCurrencyValue(Number(topUpAmount) || 0, topUpCurrency)}</span>
                  </button>
                </form>

                <form onSubmit={handleFxConvert} className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-4">
                  <p className="flex items-center gap-2 font-display text-sm font-bold text-white">
                    <ArrowLeftRight className="h-4 w-4 text-cyan-400" />
                    <span>{t('wallet.convert', 'Live Multi-Currency FX Converter')}</span>
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] text-[#A1A1AA]">Amount</label>
                      <input
                        type="number"
                        step="any"
                        min="0.01"
                        required
                        value={fxAmount}
                        onChange={(e) => setFxAmount(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-2 font-mono text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#A1A1AA]">From</label>
                      <select
                        data-no-translate="true"
                        value={fxFrom}
                        onChange={(e) => setFxFrom(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-2 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                      >
                        {ALL_WORLD_CURRENCIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#A1A1AA]">To</label>
                      <select
                        data-no-translate="true"
                        value={fxTo}
                        onChange={(e) => setFxTo(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-2 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                      >
                        {ALL_WORLD_CURRENCIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 font-mono text-xs text-[#E4E4D7]">
                    Estimated Output:{' '}
                    <span className="font-bold text-cyan-300">{formatCurrencyValue(fxPreviewOut, fxTo)}</span>
                  </div>
                  <button
                    type="submit"
                    disabled={fxBusy || Boolean(wallet?.frozen)}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-4 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-60"
                  >
                    {fxBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowLeftRight className="h-4 w-4" />}
                    <span>Convert Balance Now</span>
                  </button>
                </form>
              </div>

              {/* Recent Verified Wallet Transactions */}
              <div className="rounded-xl border border-white/10 bg-[#111114] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Verified Wallet Ledger ({wallet?.transactions.length ?? 0})</span>
                  </p>
                  <span className="text-[11px] text-[#71717A]">Synced live with Private Owner Live Activity</span>
                </div>
                {wallet && wallet.transactions.length > 0 ? (
                  <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                    {wallet.transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-white">
                            {tx.txRef} · {tx.note}
                          </p>
                          <p className="font-mono text-[10px] text-[#71717A]">
                            Seal {tx.receiptSeal} · {new Date(tx.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <p className="font-bold text-emerald-300">
                            {tx.type === 'conversion' && tx.targetCurrency
                              ? `${tx.originalAmount.toLocaleString()} ${tx.originalCurrency} -> ${tx.convertedAmount?.toLocaleString()} ${tx.targetCurrency}`
                              : `+${tx.originalAmount.toLocaleString()} ${tx.originalCurrency}`}
                          </p>
                          <p className="text-[10px] text-[#A1A1AA]">${tx.amountUsd.toFixed(2)} USD</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#71717A]">
                    No wallet transactions yet. Add money above or switch currencies to see live verified ledger receipts.
                  </p>
                )}
              </div>
            </div>
          )}

          {tab === 'languages' && (
            <div className="space-y-5">
              {/* Full-Website Live Translation Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-400/30 bg-[#111114] px-4 py-3">
                <div className="text-xs">
                  <p className="font-semibold text-white">
                    Active Platform Language:{' '}
                    <span data-no-translate="true" className="text-[#D4AF37]">
                      {language.nativeName} ({language.name})
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#A1A1AA]">
                    {languageCode === 'en'
                      ? 'Displaying native English across all pages.'
                      : domStatus?.state === 'translating'
                        ? `Translating website into ${language.name} (${domStatus.pendingCount} remaining)...`
                        : domStatus?.state === 'partial'
                          ? `Translated ${domStatus.translatedCount} items (${domStatus.failedCount} could not finish — click Re-translate to retry).`
                          : `Full-website live translation active for ${language.name} (${language.dir.toUpperCase()}).`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {languageCode !== 'en' && (
                    <>
                      <button
                        type="button"
                        onClick={() => forceRetranslateDom(language.code, language.name)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-sky-400/45 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${domStatus?.state === 'translating' ? 'animate-spin' : ''}`} />
                        <span>Re-translate Page</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setLanguage('en', currentRoute)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs font-medium text-[#D4D4D8] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>English</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    type="text"
                    value={langSearch}
                    onChange={(e) => setLangSearch(e.target.value)}
                    placeholder="Search any world language (e.g. Swahili, Arabic, French, Chinese, Hindi, Yoruba, Zulu)..."
                    className="w-full rounded-lg border border-white/15 bg-[#111114] py-2.5 pr-4 pl-10 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div className="text-xs text-[#A1A1AA]">
                  Active: <span data-no-translate="true" className="font-bold text-[#D4AF37]">{language.nativeName} ({language.code})</span>
                </div>
              </div>

              <div data-no-translate="true" className="grid max-h-[260px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                {filteredLanguages.map((lang) => {
                  const active = lang.code === languageCode;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        setLanguage(lang.code, currentRoute);
                        setFeedback({
                          type: 'success',
                          text: `Platform language switched to ${lang.name} (${lang.nativeName}). Full site & Ask OMNI CORE will now run in ${lang.name}.`,
                        });
                      }}
                      className={`flex min-h-[52px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-white'
                          : 'border-white/10 bg-[#111114] text-[#D4D4D8] hover:border-white/25'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-white">{lang.nativeName}</p>
                        <p className="truncate text-[11px] text-[#A1A1AA]">
                          {lang.name} · {lang.region} {lang.dir === 'rtl' ? '· RTL' : ''}
                        </p>
                      </div>
                      {active ? (
                        <Check className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                      ) : (
                        <span className="font-mono text-[10px] text-[#71717A] uppercase">{lang.code}</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Instant AI Multilingual Translator (Any Language -> Any Language including English) */}
              <div className="rounded-xl border border-white/10 bg-[#111114] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-xs font-bold text-[#D4AF37]">
                    <Sparkles className="h-4 w-4" />
                    <span>Ask OMNI CORE Instant Translator (Auto-Detect Source)</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      data-no-translate="true"
                      aria-label="Target language for Instant Translator"
                      value={translatorTargetCode}
                      onChange={(e) => {
                        setTranslatorTargetCode(e.target.value);
                        setTranslatorWarning(null);
                      }}
                      className="max-w-[190px] rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-xs font-medium text-white focus:border-[#D4AF37] focus:outline-none"
                    >
                      {ALL_WORLD_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          Into: {l.name} ({l.nativeName})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleRunAiTranslation()}
                      disabled={translating || !translateSource.trim()}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                    >
                      {translating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Languages className="h-3.5 w-3.5" />}
                      <span>Translate to {translatorTargetLang.nativeName}</span>
                    </button>
                  </div>
                </div>
                <textarea
                  rows={3}
                  value={translateSource}
                  onChange={(e) => {
                    setTranslateSource(e.target.value);
                    if (translatorWarning) setTranslatorWarning(null);
                  }}
                  placeholder="Type or paste text in any world language to translate into your chosen language (including English)..."
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] p-3 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
                {translatorWarning && (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                    {translatorWarning}
                  </div>
                )}
                {translatedPreview && (
                  <div
                    data-no-translate="true"
                    dir={translatorTargetLang.dir}
                    className="space-y-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 text-sm text-emerald-100"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-emerald-300" dir="ltr">
                      <span>
                        {translatorTargetLang.name} ({translatorTargetLang.nativeName})
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyTranslation}
                        className="inline-flex items-center gap-1 rounded border border-emerald-400/35 bg-[#09090B]/60 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 hover:border-emerald-300"
                      >
                        {copiedTranslation ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        <span>{copiedTranslation ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="whitespace-pre-wrap">{translatedPreview}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'currencies' && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    type="text"
                    value={curSearch}
                    onChange={(e) => setCurSearch(e.target.value)}
                    placeholder="Search any world currency or country (e.g. KES, USD, EUR, GBP, NGN, AED, JPY, INR)..."
                    className="w-full rounded-lg border border-white/15 bg-[#111114] py-2.5 pr-4 pl-10 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div className="text-xs text-[#A1A1AA]">
                  Active Currency: <span className="font-bold text-[#D4AF37]">{currency.code} ({currency.symbol})</span>
                </div>
              </div>

              <div className="grid max-h-[410px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                {filteredCurrencies.map((cur) => {
                  const active = cur.code === currencyCode;
                  return (
                    <button
                      key={cur.code}
                      type="button"
                      onClick={() => {
                        setCurrency(cur.code, currentRoute);
                        setFeedback({
                          type: 'success',
                          text: `Platform currency switched to ${cur.code} — ${cur.name}. Your Current Money & store pricing now convert live to ${cur.code}.`,
                        });
                      }}
                      className={`flex min-h-[56px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-white'
                          : 'border-white/10 bg-[#111114] text-[#D4D4D8] hover:border-white/25'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-bold text-white">
                          {cur.code} · {cur.symbol}
                        </p>
                        <p className="truncate text-[11px] text-[#A1A1AA]">
                          {cur.name} ({cur.country})
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-[10px] text-[#D4AF37] tabular-nums">1 USD = {cur.usdRate}</p>
                        {active && <Check className="ml-auto h-3.5 w-3.5 text-[#D4AF37]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <PaymentExactAmountPromptModal
        isOpen={topUpPromptOpen}
        itemTitle={`Current Money Wallet Deposit (${topUpCurrency})`}
        exactDisplayAmount={Number(topUpAmount) || 0}
        displayCurrency={topUpCurrency}
        paymentMethod={topUpPayMethod}
        submitting={topUpBusy}
        onCancel={() => !topUpBusy && setTopUpPromptOpen(false)}
        onConfirm={(amt, phone) => void handleConfirmExactTopUp(amt, phone)}
      />
    </div>
  );
}
