import { useEffect, useState } from 'react';
import {
  BellRing,
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { ASSETS } from '../data/smartforxData';
import type { PaymentMethodType, PublicSettlementRoutingInfo } from '../types';
import { formatCurrencyValue } from '../utils/globalLocaleAndCurrency';
import AnimatedCreditCardVisual from './AnimatedCreditCardVisual';

interface PaymentExactAmountPromptModalProps {
  isOpen: boolean;
  itemTitle: string;
  exactDisplayAmount: number;
  displayCurrency: string;
  paymentMethod: PaymentMethodType;
  routingInfo?: PublicSettlementRoutingInfo | null;
  submitting?: boolean;
  onCancel: () => void;
  onConfirm: (confirmedAmount: number, mpesaPhone?: string) => void;
}

function describeMethodLabel(method: PaymentMethodType): string {
  switch (method) {
    case 'mpesa':
      return 'M-Pesa Express';
    case 'card':
      return 'Card Checkout';
    case 'bank_transfer':
      return 'Bank Transfer';
    case 'wire_settlement':
      return 'Institutional Wire';
    case 'google_play_iap':
      return 'Google Play Billing';
    case 'apple_storekit_iap':
      return 'Apple StoreKit 2';
    default:
      return 'Standard Payment';
  }
}

export default function PaymentExactAmountPromptModal({
  isOpen,
  itemTitle,
  exactDisplayAmount,
  displayCurrency,
  paymentMethod,
  submitting = false,
  onCancel,
  onConfirm,
}: PaymentExactAmountPromptModalProps) {
  const [confirmedInput, setConfirmedInput] = useState('');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const roundedExact = Math.round(exactDisplayAmount * 100) / 100;
  const formattedExact = formatCurrencyValue(roundedExact, displayCurrency);
  const isMpesa = paymentMethod === 'mpesa';

  useEffect(() => {
    if (isOpen) {
      setConfirmedInput('');
      setLocalError(null);
    }
  }, [isOpen, roundedExact, displayCurrency, paymentMethod]);

  if (!isOpen) return null;

  const parsedConfirmed = Number(confirmedInput);
  const tolerance = Math.max(0.5, roundedExact * 0.005);
  const exactMatches =
    confirmedInput.trim() !== '' &&
    Number.isFinite(parsedConfirmed) &&
    Math.abs(parsedConfirmed - roundedExact) <= tolerance;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!exactMatches) {
      setLocalError(`Please enter the exact money displayed: ${roundedExact} ${displayCurrency}`);
      return;
    }

    if (isMpesa && mpesaPhone.replace(/[^\d+]/g, '').length < 9) {
      setLocalError('Enter a valid M-Pesa phone number (e.g. +254712345678) to receive the exact money prompt.');
      return;
    }

    onConfirm(roundedExact, isMpesa ? mpesaPhone.trim() : undefined);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Confirm Exact Displayed Payment Amount"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#D4AF37]/55 bg-[#09090B] text-[#FAFAFA] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#111114] px-5 py-4">
          <div className="flex items-center gap-2.5">
            {isMpesa ? (
              <Smartphone className="h-5 w-5 text-emerald-400" />
            ) : (
              <Building2 className="h-5 w-5 text-[#D4AF37]" />
            )}
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#D4AF37]">
                {isMpesa ? 'M-PESA EXACT MONEY PROMPT' : 'EXACT MONEY PAYMENT PROMPT'}
              </p>
              <h3 className="font-display text-base font-bold text-white">
                {isMpesa ? 'M-Pesa Exact Amount Authorization' : 'Authorize Exact Displayed Amount'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            aria-label="Cancel payment prompt"
            className="rounded-lg border border-white/15 p-1.5 text-[#A1A1AA] hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Exact Money Box */}
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-center">
            <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
              Paying For: {itemTitle}
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold text-white tabular-nums">
              {formattedExact}
            </p>
            <p className="mt-1 font-mono text-xs text-emerald-200 tabular-nums">
              Exact Required Money: {roundedExact} {displayCurrency}
            </p>
          </div>

          {!isMpesa && (
            <AnimatedCreditCardVisual
              compact
              imageSrc={ASSETS.creditCardGoldObsidian}
              title={describeMethodLabel(paymentMethod)}
              subtitle="Golden-White Encrypted Checkout Card"
              amountLabel={formattedExact}
            />
          )}

          {/* Payment Mode Card (zero destination directions) */}
          <div
            className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
              isMpesa
                ? 'border-emerald-400/45 bg-[#0D1914]'
                : 'border-[#D4AF37]/40 bg-[#14120B]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                {isMpesa ? (
                  <Smartphone className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <CreditCard className="h-3.5 w-3.5 text-[#D4AF37]" />
                )}
                <span>Mode: {describeMethodLabel(paymentMethod)}</span>
              </span>
              <span
                className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                  isMpesa ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#D4AF37]/20 text-[#D4AF37]'
                }`}
              >
                {isMpesa ? 'M-Pesa Exact Prompt' : 'Exact Amount Verified'}
              </span>
            </div>
            <p className="text-[11px] text-[#D4D4D8]">
              {isMpesa
                ? `M-Pesa will prompt your phone for the exact displayed money (${formattedExact}). Enter your M-Pesa phone number and confirm the exact amount below.`
                : `Confirm the exact displayed money (${formattedExact}) to complete payment via ${describeMethodLabel(paymentMethod)}.`}
            </p>
          </div>

          {isMpesa && (
            <div>
              <label htmlFor="exact-prompt-mpesa-phone" className="block text-xs font-medium text-[#D4D4D8]">
                Your M-Pesa Phone Number (to Prompt Exact {formattedExact})
              </label>
              <input
                id="exact-prompt-mpesa-phone"
                type="tel"
                required
                value={mpesaPhone}
                onChange={(e) => setMpesaPhone(e.target.value)}
                placeholder="+254712345678"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3.5 py-2.5 font-mono text-sm text-white focus:border-emerald-400 focus:outline-none"
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="exact-prompt-amount" className="block text-xs font-medium text-[#D4D4D8]">
                {isMpesa
                  ? `Confirm Exact M-Pesa Prompt Money (${displayCurrency})`
                  : `Confirm Exact Displayed Amount (${displayCurrency})`}
              </label>
              <button
                type="button"
                onClick={() => setConfirmedInput(String(roundedExact))}
                className="font-mono text-[11px] font-semibold text-[#D4AF37] hover:underline"
              >
                Match Exact ({roundedExact} {displayCurrency})
              </button>
            </div>
            <input
              id="exact-prompt-amount"
              type="number"
              step="any"
              required
              value={confirmedInput}
              onChange={(e) => setConfirmedInput(e.target.value)}
              placeholder={`Enter ${roundedExact} to authorize exact money`}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          {localError && (
            <p className="rounded-lg border border-red-500/45 bg-red-500/10 px-3 py-2 text-xs text-red-200">
              {localError}
            </p>
          )}

          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#111114] px-3 py-2 text-[11px] text-[#A1A1AA]">
            <BellRing className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
            <span>
              An instant payment notification and verified HMAC-SHA256 receipt are sent automatically once paid.
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 text-[11px] text-emerald-200">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span>Protected server checkout with exact displayed money verification.</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="min-h-[42px] rounded-xl border border-white/15 bg-[#111114] px-4 text-xs font-semibold text-[#D4D4D8] hover:text-white disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !exactMatches}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 text-xs font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50"
            >
              {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              <span>
                {submitting
                  ? 'Processing...'
                  : isMpesa
                    ? `Prompt Exact ${formattedExact}`
                    : `Pay Exact ${formattedExact}`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
