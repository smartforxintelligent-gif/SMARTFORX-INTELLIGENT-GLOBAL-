import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Check,
  Copy,
  Crown,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  PackageCheck,
  RotateCcw,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  Wifi,
} from 'lucide-react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { ASSETS, GLOBAL_HUBS, INDUSTRIES, VIP_TIERS } from '../data/smartforxData';
import type {
  VipCardVerifyResult,
  VipConciergeBrief,
  VipCredentialPass,
  VipPlateDeliveryMethod,
  VipPlateOrder,
  VipTierId,
} from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import {
  copyToClipboardSafely,
  downloadExecutiveBriefingHtml,
  generateQrDataUrl,
} from '../utils/qrAndExport';
import AnimatedCreditCardVisual from './AnimatedCreditCardVisual';
import SmartforxLogo from './SmartforxLogo';

type VipMode = 'pass' | 'concierge' | 'verify' | 'plate';

const FOUNDING_PLATINUM_SPECIMEN: VipCredentialPass = {
  id: 'vip-platinum-seed-1',
  passCode: 'PLT-SFX-018-9F4A',
  cardNumber: '5842 9041 7280 0017',
  validThru: '12/29',
  cardFinish: 'platinum',
  hallmarkSeal: 'PT-999.5 · RESERVE SEALED',
  seatNumber: 18,
  totalSeats: 100,
  memberName: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
  executiveTitle: 'Group Chief Executive Officer',
  organization: 'SMARTFORX Global Reserve',
  sector: 'Financial Services',
  tierId: 'platinum-vip',
  tierName: 'Genuine Platinum VIP',
  preferredHub: 'Nairobi HQ',
  slaGuarantee: 'Under 10 min Platinum Metal Concierge SLA',
  conciergeLead: 'Platinum Reserve Desk (Nairobi HQ · Upper Hill · Westlands)',
  verificationDigest: '9F4A82C1D07B3E61A904C21D',
  integritySeal: 'B4E9D2018F3C7A195204D8E1',
  issuedAt: '2026-12-01T00:00:00.000Z',
};

export default function VipConciergeSection({ isOwnerAuthenticated = false }: { isOwnerAuthenticated?: boolean }) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedTierId, setSelectedTierId] = useState<VipTierId>('platinum-vip');
  const [mode, setMode] = useState<VipMode>('pass');
  const [remainingSeats, setRemainingSeats] = useState<number>(82);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [serialRevealed, setSerialRevealed] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedSerial, setCopiedSerial] = useState(false);

  // Shared Executive Inputs
  const [memberName, setMemberName] = useState('');
  const [executiveTitle, setExecutiveTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [sector, setSector] = useState('');
  const [sectorFocused, setSectorFocused] = useState(false);
  const [preferredHub, setPreferredHub] = useState('');
  const [hubFocused, setHubFocused] = useState(false);
  const [directive, setDirective] = useState(
    'Unify 12 regional treasury and supply depots inside an isolated enclave with 14-day risk safeguards and Conflict Accord escalation.',
  );

  // Pass issuance state
  const [passLoading, setPassLoading] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);
  const [issuedPass, setIssuedPass] = useState<VipCredentialPass | null>(null);

  // Concierge brief state
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefError, setBriefError] = useState(null as string | null);
  const [conciergeBrief, setConciergeBrief] = useState<VipConciergeBrief | null>(null);

  // Genuine Card Registry Verification state
  const [verifyCode, setVerifyCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<VipCardVerifyResult | null>(null);

  // Physical Metal Plate Delivery Request state
  const [platePassCode, setPlatePassCode] = useState('');
  const [plateEngravingName, setPlateEngravingName] = useState('');
  const [plateCompanyName, setPlateCompanyName] = useState('');
  const [plateRecipient, setPlateRecipient] = useState('');
  const [plateEmail, setPlateEmail] = useState('');
  const [platePhone, setPlatePhone] = useState('');
  const [plateMethod, setPlateMethod] = useState<VipPlateDeliveryMethod>('courier');
  const [plateAddress, setPlateAddress] = useState('');
  const [plateHub, setPlateHub] = useState(`${GLOBAL_HUBS[1].city} HQ`);
  const [plateLoading, setPlateLoading] = useState(false);
  const [plateError, setPlateError] = useState<string | null>(null);
  const [plateOrder, setPlateOrder] = useState<VipPlateOrder | null>(null);
  const [plateEditToken, setPlateEditToken] = useState<string | null>(null);
  const [plateEditingOpen, setPlateEditingOpen] = useState(false);
  const [lookupEditOpen, setLookupEditOpen] = useState(false);
  const [editOrderCode, setEditOrderCode] = useState('');
  const [editTrackingEmail, setEditTrackingEmail] = useState('');
  const [editEngravingInput, setEditEngravingInput] = useState('');
  const [editCompanyInput, setEditCompanyInput] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editNotice, setEditNotice] = useState<string | null>(null);

  const selectedTier = VIP_TIERS.find((t) => t.id === selectedTierId) ?? VIP_TIERS[1];

  const activeFinish: 'platinum' | 'obsidian' | 'sovereign' = issuedPass
    ? issuedPass.cardFinish || (issuedPass.tierId === 'platinum-vip' ? 'platinum' : 'obsidian')
    : selectedTierId === 'platinum-vip'
      ? 'platinum'
      : selectedTierId === 'sovereign-chairman'
        ? 'sovereign'
        : 'obsidian';

  const isPlatinumCard = activeFinish === 'platinum';

  const baseDisplayCard = issuedPass
    ? issuedPass
    : selectedTierId === 'platinum-vip'
      ? {
          ...FOUNDING_PLATINUM_SPECIMEN,
          memberName: memberName.trim() || FOUNDING_PLATINUM_SPECIMEN.memberName,
          executiveTitle: executiveTitle.trim() || FOUNDING_PLATINUM_SPECIMEN.executiveTitle,
          organization: organization.trim() || FOUNDING_PLATINUM_SPECIMEN.organization,
          preferredHub: preferredHub || `${GLOBAL_HUBS[1].city} HQ`,
        }
      : {
          ...FOUNDING_PLATINUM_SPECIMEN,
          passCode: `VIP-SFX-${String(101 - remainingSeats).padStart(3, '0')}-AUTH`,
          cardNumber: selectedTierId === 'sovereign-chairman' ? '5990 8820 4100 0018' : '5418 7702 3190 0018',
          cardFinish: activeFinish,
          hallmarkSeal: selectedTierId === 'sovereign-chairman' ? 'SOV-999.9 · RESERVE SEALED' : 'AU-999.9 · RESERVE SEALED',
          tierId: selectedTierId,
          tierName: selectedTier.name,
          slaGuarantee: selectedTier.slaResponse,
          memberName: memberName.trim() || 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
          executiveTitle: executiveTitle.trim() || 'Group Chief Executive Officer',
          organization: organization.trim() || 'SMARTFORX Global Reserve',
          preferredHub: preferredHub || `${GLOBAL_HUBS[1].city} HQ`,
        };

  const displayCard =
    mode === 'plate'
      ? {
          ...baseDisplayCard,
          passCode: platePassCode.trim() || baseDisplayCard.passCode,
          memberName: plateEngravingName.trim() || baseDisplayCard.memberName,
          organization: plateCompanyName.trim() || baseDisplayCard.organization,
          preferredHub: plateHub || baseDisplayCard.preferredHub,
        }
      : baseDisplayCard;

  // Subtle metallic card tilt for VIP card preview
  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const rotateY = useSpring(useTransform(pointerX, [0, 1], [-5, 5]), { stiffness: 160, damping: 24 });
  const rotateX = useSpring(useTransform(pointerY, [0, 1], [4, -4]), { stiffness: 160, damping: 24 });

  useEffect(() => {
    let active = true;
    fetch('/api/vip/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.remainingSeats === 'number') {
          setRemainingSeats(data.remainingSeats);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const qrPayload = isOwnerAuthenticated
      ? `SMARTFORX-VIP|${displayCard.passCode}|${displayCard.cardNumber}|${displayCard.tierName}|${displayCard.integritySeal}`
      : `SMARTFORX-VIP|${displayCard.tierName}|${displayCard.preferredHub}|PRIVATE-ENCLAVE`;
    generateQrDataUrl(qrPayload)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOwnerAuthenticated, displayCard.passCode, displayCard.cardNumber, displayCard.tierName, displayCard.integritySeal, displayCard.preferredHub]);

  const handleIssuePass = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassLoading(true);
    setPassError(null);
    try {
      const res = await fetch('/api/vip/pass', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          memberName: memberName.trim() || 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
          executiveTitle: executiveTitle.trim() || 'Group Chief Executive Officer',
          organization: organization.trim() || 'International',
          sector: sector || INDUSTRIES[0].name,
          preferredHub: preferredHub || `${GLOBAL_HUBS[1].city} HQ`,
          tierId: selectedTierId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not issue VIP credential.');
      if (data.pass) {
        const minted = data.pass as VipCredentialPass;
        setIssuedPass(minted);
        setVerifyCode(minted.passCode);
        setPlatePassCode(minted.passCode);
        setPlateEngravingName(minted.memberName);
        setPlateCompanyName(minted.organization);
        setPlateRecipient(minted.memberName);
        setPlateHub(minted.preferredHub);
        setCardFlipped(false);
      }
      if (typeof data.remainingSeats === 'number') setRemainingSeats(data.remainingSeats);
    } catch (err) {
      setPassError(err instanceof Error ? err.message : 'Unable to issue credential.');
    } finally {
      setPassLoading(false);
    }
  };

  const handleRequestPhysicalPlate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlateLoading(true);
    setPlateError(null);
    setPlateOrder(null);
    setEditNotice(null);
    setEditError(null);
    try {
      const res = await fetch('/api/vip/physical-plate', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          passCode: platePassCode.trim(),
          engravingName: plateEngravingName.trim() || plateRecipient.trim() || memberName.trim(),
          companyName: plateCompanyName.trim() || organization.trim(),
          recipientName: plateRecipient.trim() || plateEngravingName.trim(),
          contactEmail: plateEmail.trim(),
          contactPhone: platePhone.trim(),
          deliveryMethod: plateMethod,
          deliveryAddress: plateAddress.trim(),
          hubLocation: plateHub,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit physical plate fabrication request.');
      if (typeof data.editToken === 'string') {
        setPlateEditToken(data.editToken);
      }
      if (data.plateOrder) {
        const created = data.plateOrder as VipPlateOrder;
        setPlateOrder(created);
        setEditOrderCode(created.orderCode);
        setEditEngravingInput(created.engravingName);
        setEditCompanyInput(created.companyName);
        setEditTrackingEmail(plateEmail.trim());
        setPlateEditingOpen(false);
      }
    } catch (err) {
      setPlateError(err instanceof Error ? err.message : 'Unable to request physical plate right now.');
    } finally {
      setPlateLoading(false);
    }
  };

  const handleSavePlateEngraving = async (source: 'inline' | 'lookup') => {
    const targetCode = (source === 'inline' ? plateOrder?.orderCode : editOrderCode)?.trim().toUpperCase();
    const nextName = editEngravingInput.trim();
    const nextCompany = editCompanyInput.trim();
    if (!targetCode) {
      setEditError('Enter your Physical Plate Order Code (e.g. PLT-MINT-XXXXXX).');
      return;
    }
    if (nextName.length < 2) {
      setEditError('Engraved cardholder name must be at least 2 characters.');
      return;
    }
    setEditSaving(true);
    setEditError(null);
    setEditNotice(null);
    try {
      const res = await fetch(`/api/vip/physical-plate/${encodeURIComponent(targetCode)}/engraving`, {
        method: 'PATCH',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          engravingName: nextName,
          companyName: nextCompany || undefined,
          editToken: source === 'inline' ? plateEditToken || undefined : undefined,
          contactEmail: editTrackingEmail.trim() || plateEmail.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to update engraved name.');
      if (data.plateOrder) {
        const updated = data.plateOrder as VipPlateOrder;
        setPlateOrder(updated);
        setPlateEngravingName(updated.engravingName);
        setPlateCompanyName(updated.companyName);
        setPlatePassCode(updated.passCode);
        setEditEngravingInput(updated.engravingName);
        setEditCompanyInput(updated.companyName);
        setPlateEditingOpen(false);
        setEditNotice(
          `Engraved name updated to "${updated.engravingName}" (${updated.orderCode}) and submitted for C.E.O THE FOUNDER approval.`,
        );
      }
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Unable to update engraved name.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleDispatchConcierge = async (e: React.FormEvent) => {
    e.preventDefault();
    setBriefLoading(true);
    setBriefError(null);
    try {
      const res = await fetch('/api/vip/concierge', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          organization: organization.trim() || 'International',
          tierName: selectedTier.name,
          sector: sector || INDUSTRIES[0].name,
          preferredHub: preferredHub || `${GLOBAL_HUBS[1].city} HQ`,
          directive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not synthesize VIP dossier.');
      setConciergeBrief(data as VipConciergeBrief);
    } catch (err) {
      setBriefError(err instanceof Error ? err.message : 'Unable to reach VIP concierge desk.');
    } finally {
      setBriefLoading(false);
    }
  };

  const handleVerifyCard = async (e?: React.FormEvent, explicitCode?: string) => {
    if (e) e.preventDefault();
    const targetCode = (explicitCode ?? verifyCode).trim();
    if (!targetCode) {
      setVerifyError('Enter a VIP serial code or 16-digit card number to verify.');
      return;
    }
    setVerifying(true);
    setVerifyError(null);
    setVerifyResult(null);
    try {
      const res = await fetch(`/api/vip/verify?code=${encodeURIComponent(targetCode)}`);
      const data = (await res.json()) as VipCardVerifyResult;
      setVerifyResult(data);
      if (!res.ok && !data.statusLabel) {
        setVerifyError('Verification check failed.');
      }
    } catch {
      setVerifyError('Unable to reach VIP card verification registry.');
    } finally {
      setVerifying(false);
    }
  };

  const handleCopyCardSerial = async () => {
    const ok = await copyToClipboardSafely(`${displayCard.passCode} | ${displayCard.cardNumber}`);
    if (ok) {
      setCopiedSerial(true);
      setTimeout(() => setCopiedSerial(false), 2000);
    }
  };

  const handleExportPass = () => {
    if (!isOwnerAuthenticated) return;
    const targetPass = issuedPass ?? displayCard;
    downloadExecutiveBriefingHtml({
      title: `${targetPass.tierName} Plate · ${targetPass.passCode}`,
      organization: targetPass.organization,
      subtitle: `${targetPass.hallmarkSeal} · Seat #${targetPass.seatNumber}/${targetPass.totalSeats} · ${targetPass.preferredHub}`,
      metrics: [
        { label: 'Engraved Serial Number', value: targetPass.passCode },
        { label: 'Engraved Company Name', value: targetPass.organization },
        { label: 'Platinum / Reserve PAN', value: targetPass.cardNumber },
        { label: 'Private Registry Seal', value: targetPass.integritySeal },
      ],
      sections: [
        {
          heading: 'Engraved Cardholder & Company Details',
          body: `Name: ${targetPass.memberName} (${targetPass.executiveTitle}) · Company: ${targetPass.organization} · Serial Number: ${targetPass.passCode} · Valid Thru: ${targetPass.validThru} · Sector: ${targetPass.sector}`,
        },
        {
          heading: 'Assigned Concierge & Cryptographic Verification',
          body: `${targetPass.conciergeLead} via ${targetPass.preferredHub}. HMAC Digest: ${targetPass.verificationDigest}. Verify online at /api/vip/verify?code=${targetPass.passCode}.`,
        },
      ],
      filename: `${targetPass.passCode}-${targetPass.organization}-VIP-Card.html`,
    });
  };

  const handleExportConciergeBrief = () => {
    if (!conciergeBrief) return;
    downloadExecutiveBriefingHtml({
      title: conciergeBrief.protocolTitle,
      organization: conciergeBrief.organization,
      subtitle: `${conciergeBrief.briefingId} · ${conciergeBrief.tierName} · Digest ${conciergeBrief.digest}`,
      metrics: [
        { label: 'Assigned Architect', value: conciergeBrief.architectAssigned },
        { label: 'Response SLA', value: `< ${conciergeBrief.responseSlaMinutes} min` },
        { label: 'Protocol Digest', value: conciergeBrief.digest },
      ],
      sections: [
        { heading: 'Executive Briefing Summary', body: conciergeBrief.executiveSummary },
        ...conciergeBrief.roadmap48h.map((step) => ({
          heading: `${step.hourWindow} · ${step.action}`,
          body: step.deliverable,
        })),
        {
          heading: 'Sovereign Guarantees',
          body: conciergeBrief.sovereignGuarantees.join(' | '),
        },
      ],
      filename: `${conciergeBrief.briefingId}-VIP-Protocol.html`,
    });
  };

  return (
    <section id="vip-sanctum" className="mx-auto max-w-[1200px] px-6 py-20 border-t border-white/10">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-[#D4AF37]">
            <Crown className="h-4 w-4" />
            <span>VIP Founding Circle · Genuine Platinum Card &amp; Executive Reserve</span>
          </div>
          <h2
            className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]"
            style={{ textWrap: 'balance' }}
          >
            Serialized Platinum VIP metal cards, Principal Architect access, and priority rollout.
          </h2>
        </div>
        <p className="font-mono text-xs text-[#D4AF37] tabular-nums whitespace-nowrap shrink-0">
          {remainingSeats} / 100 Founding Seats Available
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Genuine Platinum Hardware Showcase + Interactive Front/Back Metallic Card */}
        <div className="space-y-6 lg:col-span-5">
          <AnimatedCreditCardVisual
            imageSrc={isPlatinumCard ? ASSETS.platinumVipCard : ASSETS.creditCardGoldObsidian}
            title={isPlatinumCard ? 'PT-999.5 Brushed Platinum Reserve Card' : 'SMARTFORX 24K Gold & Obsidian Executive Card'}
            subtitle={
              isPlatinumCard
                ? 'Engraved Luhn PAN · Reserve Sealed · Nairobi HQ Sovereign Vault'
                : 'Private C-Suite Credit Reserve · Golden-White Shielded'
            }
          />

          {/* Interactive Front/Back Metallic Genuine Platinum / Reserve VIP Card */}
          <div className="space-y-3">
            <motion.div
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                pointerX.set((e.clientX - rect.left) / rect.width);
                pointerY.set((e.clientY - rect.top) / rect.height);
              }}
              onPointerLeave={() => {
                pointerX.set(0.5);
                pointerY.set(0.5);
              }}
              animate={
                prefersReducedMotion
                  ? undefined
                  : {
                      y: [0, -4, 0],
                    }
              }
              transition={
                prefersReducedMotion
                  ? undefined
                  : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
              }
              style={{ rotateX, rotateY, transformPerspective: 950 }}
              className={`relative overflow-hidden rounded-xl border p-6 shadow-2xl transition-colors duration-300 ${
                isPlatinumCard
                  ? 'border-[#FCD34D]/80 bg-[linear-gradient(135deg,#F3F5F8_0%,#CFD5DD_28%,#ECEFF3_52%,#A6B0BC_78%,#E5E9EF_100%)] text-[#0B0C0F]'
                  : 'border-[#FCD34D]/65 bg-gradient-to-br from-[#16161B] via-[#0C0C0F] to-[#1A160B] text-[#FAFAFA]'
              }`}
            >
              {/* Subtle brushed metallic hairline sheen */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 ${
                  isPlatinumCard
                    ? 'bg-[radial-gradient(circle_at_22%_18%,rgba(255,255,255,0.65),transparent_50%),repeating-linear-gradient(115deg,rgba(15,23,42,0.03)_0px,rgba(15,23,42,0.03)_1px,transparent_1px,transparent_4px)]'
                    : 'bg-[radial-gradient(circle_at_85%_12%,rgba(252,211,77,0.18),transparent_48%)]'
                }`}
              />

              {/* Continuous Golden-White Shimmer Sweep */}
              {!prefersReducedMotion && (
                <>
                  <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 -left-1/2 z-0 w-[65%] -skew-x-12 bg-gradient-to-r from-transparent via-[#FCD34D]/25 to-transparent"
                    animate={{ x: ['-40%', '280%'] }}
                    transition={{ duration: 2.8, repeat: Infinity, repeatDelay: 1.8, ease: 'easeInOut' }}
                  />
                  <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 -left-1/2 z-0 w-[35%] -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                    animate={{ x: ['-30%', '340%'] }}
                    transition={{ duration: 2.8, repeat: Infinity, repeatDelay: 1.8, delay: 0.12, ease: 'easeInOut' }}
                  />
                  <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0 rounded-xl border border-white/40"
                    animate={{
                      opacity: [0.22, 0.8, 0.22],
                      boxShadow: [
                        'inset 0 0 14px rgba(252,211,77,0.16)',
                        'inset 0 0 26px rgba(255,255,255,0.36)',
                        'inset 0 0 14px rgba(252,211,77,0.16)',
                      ],
                    }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  />
                </>
              )}

              {!cardFlipped ? (
                /* FRONT FACE */
                <div className="relative z-10">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p
                        className={`font-mono text-[10px] tracking-[0.2em] uppercase ${
                          isPlatinumCard ? 'text-slate-700 font-semibold' : 'text-[#D4AF37]'
                        }`}
                      >
                        SMARTFORX INTELLIGENT · C.E.O THE FOUNDER
                      </p>
                      <h3
                        className={`mt-1 font-display text-lg font-bold tracking-tight ${
                          isPlatinumCard ? 'text-[#0B0C0F]' : 'text-[#FAFAFA]'
                        }`}
                      >
                        {displayCard.tierName}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <motion.span
                        animate={
                          prefersReducedMotion
                            ? undefined
                            : { scale: [1, 1.18, 1], opacity: [0.75, 1, 0.75] }
                        }
                        transition={
                          prefersReducedMotion
                            ? undefined
                            : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                        }
                        className="inline-flex items-center justify-center"
                      >
                        <Wifi
                          aria-hidden="true"
                          className={`h-4 w-4 rotate-90 ${isPlatinumCard ? 'text-slate-700' : 'text-[#FCD34D]'}`}
                        />
                      </motion.span>
                      <SmartforxLogo
                        size={40}
                        tone={isPlatinumCard ? 'platinum' : 'gold'}
                        decorative
                        className="shrink-0"
                      />
                    </div>
                  </div>

                  {/* Recessed EMV Chip & Hallmark Seal */}
                  <div className="mt-5 flex items-center justify-between gap-3">
                    <div
                      aria-hidden="true"
                      className={`relative h-8 w-11 overflow-hidden rounded-md border flex items-center justify-center ${
                        isPlatinumCard
                          ? 'border-amber-700/40 bg-gradient-to-br from-[#FFF6D6] via-[#FCD34D] to-[#B48A22]'
                          : 'border-white/50 bg-gradient-to-br from-[#FFF8DC] via-[#FCD34D] to-[#9C7A1F]'
                      }`}
                    >
                      {!prefersReducedMotion && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/60 to-transparent sfx-anim-specular"
                        />
                      )}
                      <div className="relative z-10 grid h-5 w-7 grid-cols-3 gap-0.5 opacity-60">
                        <span className="border border-black/40 rounded-[1px]" />
                        <span className="border border-black/40 rounded-[1px]" />
                        <span className="border border-black/40 rounded-[1px]" />
                        <span className="border border-black/40 rounded-[1px]" />
                        <span className="border border-black/40 rounded-[1px]" />
                        <span className="border border-black/40 rounded-[1px]" />
                      </div>
                    </div>

                    <span
                      className={`font-mono text-[11px] font-semibold tracking-wider tabular-nums ${
                        isPlatinumCard ? 'text-slate-800' : 'text-[#FCD34D]'
                      }`}
                    >
                      {displayCard.hallmarkSeal}
                    </span>
                  </div>

                  {/* Engraved 16-Digit Luhn Card Number */}
                  <p
                    className={`mt-5 font-mono text-base font-bold tracking-[0.16em] tabular-nums sm:text-lg ${
                      isPlatinumCard ? 'text-[#0B0C0F]' : 'text-[#FAFAFA]'
                    }`}
                  >
                    {displayCard.cardNumber}
                  </p>

                  {/* Authorized Principal, Group Chief Executive Officer, Company Name & Valid Thru */}
                  <div
                    className={`mt-5 grid grid-cols-3 gap-3 border-t pt-4 ${
                      isPlatinumCard ? 'border-slate-900/15' : 'border-[#D4AF37]/25'
                    }`}
                  >
                    <div className="col-span-2 min-w-0 space-y-2">
                      <div>
                        <p
                          className={`font-mono text-[10px] uppercase ${
                            isPlatinumCard ? 'text-slate-600' : 'text-[#71717A]'
                          }`}
                        >
                          Authorized Principal
                        </p>
                        <p
                          className={`mt-0.5 truncate font-display text-sm font-bold uppercase tracking-wide ${
                            isPlatinumCard ? 'text-[#0B0C0F]' : 'text-[#FAFAFA]'
                          }`}
                        >
                          {displayCard.memberName}
                        </p>
                        <p
                          className={`mt-0.5 truncate text-[11px] font-semibold ${
                            isPlatinumCard ? 'text-slate-800' : 'text-[#D4AF37]'
                          }`}
                        >
                          {displayCard.executiveTitle}
                        </p>
                      </div>
                      <div>
                        <p
                          className={`font-mono text-[10px] uppercase ${
                            isPlatinumCard ? 'text-slate-600' : 'text-[#71717A]'
                          }`}
                        >
                          Company Name
                        </p>
                        <p
                          className={`mt-0.5 truncate text-xs font-semibold uppercase tracking-wide ${
                            isPlatinumCard ? 'text-slate-900' : 'text-[#E4E4E7]'
                          }`}
                        >
                          {displayCard.organization}
                        </p>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <p
                        className={`text-[10px] uppercase ${
                          isPlatinumCard ? 'text-slate-600' : 'text-[#71717A]'
                        }`}
                      >
                        Valid Thru
                      </p>
                      <p
                        className={`mt-0.5 text-sm font-bold ${
                          isPlatinumCard ? 'text-[#0B0C0F]' : 'text-[#FAFAFA]'
                        }`}
                      >
                        {displayCard.validThru}
                      </p>
                    </div>
                  </div>

                  {/* Hidden Internal Serial / Seat Enclave & Corridor (Owner-Only Reveal) */}
                  <div
                    className={`mt-4 grid grid-cols-2 gap-4 border-t pt-3 font-mono text-xs tabular-nums ${
                      isPlatinumCard ? 'border-slate-900/15' : 'border-white/10'
                    }`}
                  >
                    {isOwnerAuthenticated ? (
                      <button
                        type="button"
                        onClick={() => setSerialRevealed((v) => !v)}
                        title={serialRevealed ? 'Hide serial & seat inside card' : 'Reveal hidden serial & seat'}
                        className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                      >
                        <p className={`flex items-center gap-1 text-[10px] ${isPlatinumCard ? 'text-slate-600' : 'text-[#71717A]'}`}>
                          <Lock className="h-2.5 w-2.5 shrink-0" />
                          <span>SERIAL / SEAT (OWNER)</span>
                        </p>
                        <p
                          className={`mt-0.5 font-semibold ${
                            isPlatinumCard ? 'text-[#0B0C0F]' : 'text-[#D4AF37]'
                          }`}
                        >
                          {serialRevealed
                            ? `${displayCard.passCode} · #${String(displayCard.seatNumber).padStart(3, '0')}`
                            : 'ENCLAVE SEALED · ••••-•••'}
                        </p>
                      </button>
                    ) : (
                      <div className="text-left">
                        <p className={`flex items-center gap-1 text-[10px] ${isPlatinumCard ? 'text-slate-600' : 'text-[#71717A]'}`}>
                          <Lock className="h-2.5 w-2.5 shrink-0" />
                          <span>PRIVATE ENCLAVE</span>
                        </p>
                        <p
                          className={`mt-0.5 font-semibold ${
                            isPlatinumCard ? 'text-[#0B0C0F]' : 'text-[#D4AF37]'
                          }`}
                        >
                          SEALED · OWNER ONLY
                        </p>
                      </div>
                    )}
                    <div className="text-right">
                      <p className={`text-[10px] ${isPlatinumCard ? 'text-slate-600' : 'text-[#71717A]'}`}>
                        PRIORITY HUB
                      </p>
                      <p className={`mt-0.5 font-medium ${isPlatinumCard ? 'text-[#0B0C0F]' : 'text-[#FAFAFA]'}`}>
                        {displayCard.preferredHub}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* BACK FACE (Complex SMARTFORX Crest + Security Strip + Hidden Internal Serial/Seat + QR Seal) */
                <div className="relative z-10 space-y-4">
                  <div
                    className={`-mx-6 flex items-center justify-between gap-2 px-6 py-2 font-mono text-[10px] tracking-[0.2em] uppercase ${
                      isPlatinumCard ? 'bg-[#121418] text-slate-200' : 'bg-black/80 text-[#D4AF37]'
                    }`}
                  >
                    <span className="truncate">SOVEREIGN ENCLAVE · {displayCard.hallmarkSeal}</span>
                    <SmartforxLogo size={26} tone="gold" decorative className="shrink-0" />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-2 min-w-0 font-mono text-[11px] tabular-nums">
                      <div>
                        <p className={isPlatinumCard ? 'text-slate-600' : 'text-[#71717A]'}>
                          AUTHORIZED PRINCIPAL &amp; COMPANY
                        </p>
                        <p className={`truncate font-bold ${isPlatinumCard ? 'text-[#0B0C0F]' : 'text-[#FAFAFA]'}`}>
                          {displayCard.memberName}
                        </p>
                        <p className={`truncate text-[10px] font-semibold ${isPlatinumCard ? 'text-slate-800' : 'text-[#D4AF37]'}`}>
                          {displayCard.executiveTitle} · {displayCard.organization}
                        </p>
                      </div>
                      {isOwnerAuthenticated ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setSerialRevealed((v) => !v)}
                            className="block text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                          >
                            <p className={`flex items-center gap-1 ${isPlatinumCard ? 'text-slate-600' : 'text-[#71717A]'}`}>
                              <Lock className="h-2.5 w-2.5 shrink-0" />
                              <span>PRIVATE SERIAL / SEAT</span>
                            </p>
                            <p className={`font-bold ${isPlatinumCard ? 'text-[#0B0C0F]' : 'text-[#FAFAFA]'}`}>
                              {serialRevealed
                                ? `${displayCard.passCode} · Seat #${String(displayCard.seatNumber).padStart(3, '0')}`
                                : 'SEALED INSIDE CARD · ••••-•••'}
                            </p>
                          </button>
                          <div>
                            <p className={isPlatinumCard ? 'text-slate-600' : 'text-[#71717A]'}>OWNER REGISTRY SEAL</p>
                            <p className={`truncate font-semibold ${isPlatinumCard ? 'text-emerald-900' : 'text-emerald-400'}`}>
                              {displayCard.integritySeal}
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="block text-left">
                            <p className={`flex items-center gap-1 ${isPlatinumCard ? 'text-slate-600' : 'text-[#71717A]'}`}>
                              <Lock className="h-2.5 w-2.5 shrink-0" />
                              <span>PRIVATE ENCLAVE</span>
                            </p>
                            <p className={`font-bold ${isPlatinumCard ? 'text-[#0B0C0F]' : 'text-[#FAFAFA]'}`}>
                              SEALED · OWNER ONLY
                            </p>
                          </div>
                          <div>
                            <p className={isPlatinumCard ? 'text-slate-600' : 'text-[#71717A]'}>VERIFIED HALLMARK</p>
                            <p className={`truncate font-semibold ${isPlatinumCard ? 'text-emerald-900' : 'text-emerald-400'}`}>
                              {displayCard.hallmarkSeal}
                            </p>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-col items-center gap-2">
                      <SmartforxLogo
                        size={38}
                        tone={isPlatinumCard ? 'platinum' : 'gold'}
                        decorative
                        className="shrink-0"
                      />
                      {qrDataUrl && (
                        <div className="rounded-lg border border-slate-900/20 bg-white p-1.5">
                          <img
                            src={qrDataUrl}
                            alt={`Cryptographic QR seal for ${displayCard.passCode}`}
                            draggable={false}
                            referrerPolicy="no-referrer"
                            className="pointer-events-none block h-16 w-16 select-none"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <p
                    className={`border-t pt-3 text-[11px] leading-relaxed ${
                      isPlatinumCard ? 'border-slate-900/15 text-slate-700' : 'border-white/10 text-[#A1A1AA]'
                    }`}
                  >
                    Concierge Desk: {displayCard.conciergeLead} · {displayCard.slaGuarantee}. Serial &amp; Seat encrypted inside internal enclave strip.
                  </p>
                </div>
              )}
            </motion.div>

            {/* Card Utility Action Bar (Serial/Copy/Export restricted to Authenticated Owner) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCardFlipped((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>{cardFlipped ? 'Show Card Front' : 'Inspect Card Reverse'}</span>
                </button>

                {isOwnerAuthenticated && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSerialRevealed((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
                    >
                      {serialRevealed ? (
                        <EyeOff className="h-3.5 w-3.5 text-[#D4AF37]" />
                      ) : (
                        <Eye className="h-3.5 w-3.5 text-[#D4AF37]" />
                      )}
                      <span>{serialRevealed ? 'Hide Serial / Seat' : 'Reveal Serial / Seat'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyCardSerial}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
                    >
                      {copiedSerial ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-[#D4AF37]" />
                      )}
                      <span>{copiedSerial ? 'Copied Serial & PAN' : 'Copy Serial'}</span>
                    </button>
                  </>
                )}
              </div>

              {isOwnerAuthenticated ? (
                <button
                  type="button"
                  onClick={handleExportPass}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export VIP Card</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#71717A] whitespace-nowrap shrink-0">
                  <Lock className="h-3 w-3 text-[#D4AF37]" />
                  <span>Serial &amp; Export Locked to Owner</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Tier Selector + Credential Issuance / Dossier / Registry Verifier */}
        <div className="rounded-xl border border-white/10 bg-[#111114] p-7 lg:col-span-7 space-y-6">
          {/* Tier Selector Grid (4 Tiers including Genuine Platinum VIP) */}
          <div className="grid gap-3 sm:grid-cols-2">
            {VIP_TIERS.map((tier) => {
              const active = tier.id === selectedTierId;
              const isPlat = tier.id === 'platinum-vip';
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setSelectedTierId(tier.id)}
                  className={`rounded-lg border p-4 text-left transition-colors ${
                    active
                      ? isPlat
                        ? 'border-slate-300 bg-slate-200/10'
                        : 'border-[#D4AF37] bg-[#19160E]'
                      : 'border-white/10 bg-[#09090B] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-xs font-semibold ${
                        active ? (isPlat ? 'text-slate-100' : 'text-[#D4AF37]') : 'text-[#FAFAFA]'
                      }`}
                    >
                      {tier.name}
                    </p>
                    <span className="font-mono text-[10px] text-[#71717A] whitespace-nowrap">
                      {isPlat ? 'PT-999.5 Metal' : 'Reserve Tier'}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold text-[#FAFAFA] tabular-nums">{tier.priceLabel}</p>
                  <p className="mt-0.5 text-[11px] text-[#71717A]">{tier.cadence}</p>
                </button>
              );
            })}
          </div>

          {/* Selected Tier Entitlements */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-y border-white/10 py-3 text-xs">
            <span className={selectedTierId === 'platinum-vip' ? 'font-medium text-slate-200' : 'font-medium text-[#D4AF37]'}>
              {selectedTier.slaResponse}
            </span>
            <span className="text-[#A1A1AA]">{selectedTier.allocationScope}</span>
          </div>

          <ul className="space-y-1.5 text-xs text-[#D4D4D8]">
            {selectedTier.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <ShieldCheck
                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                    selectedTierId === 'platinum-vip' ? 'text-slate-200' : 'text-[#D4AF37]'
                  }`}
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {/* Mode Toggle */}
          <div className="flex flex-wrap gap-1.5 rounded-lg border border-white/10 bg-[#09090B] p-1">
            <button
              type="button"
              onClick={() => setMode('pass')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'pass' ? 'bg-[#D4AF37] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              01. Issue VIP Card
            </button>
            <button
              type="button"
              onClick={() => setMode('plate')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'plate' ? 'bg-[#D4AF37] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              02. Get Physical Plate
            </button>
            <button
              type="button"
              onClick={() => setMode('concierge')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'concierge' ? 'bg-[#D4AF37] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              03. 48h Dossier
            </button>
            <button
              type="button"
              onClick={() => setMode('verify')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'verify' ? 'bg-[#D4AF37] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              04. Verify Card
            </button>
          </div>

          {mode === 'pass' && (
            <form onSubmit={handleIssuePass} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="vip-name" className="block text-xs font-medium text-[#A1A1AA]">
                    Executive Principal Name
                  </label>
                  <input
                    id="vip-name"
                    type="text"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="SMARTFORX INTELLIGENT · C.E.O THE FOUNDER"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] placeholder:transition-opacity placeholder:duration-200 focus:placeholder:opacity-0 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="vip-title" className="block text-xs font-medium text-[#A1A1AA]">
                    Executive Title
                  </label>
                  <input
                    id="vip-title"
                    type="text"
                    value={executiveTitle}
                    onChange={(e) => setExecutiveTitle(e.target.value)}
                    placeholder="Group Chief Executive Officer"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] placeholder:transition-opacity placeholder:duration-200 focus:placeholder:opacity-0 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="vip-org" className="block text-xs font-medium text-[#A1A1AA]">
                    Organisation / Institution
                  </label>
                  <input
                    id="vip-org"
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="International"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] placeholder:transition-opacity placeholder:duration-200 focus:placeholder:opacity-0 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="vip-sector" className="block text-xs font-medium text-[#A1A1AA]">
                    Primary Sector
                  </label>
                  <select
                    id="vip-sector"
                    value={sector}
                    onFocus={() => setSectorFocused(true)}
                    onBlur={() => setSectorFocused(false)}
                    onChange={(e) => setSector(e.target.value)}
                    className={`mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm transition-colors duration-200 focus:border-[#D4AF37] focus:outline-none ${
                      sector ? 'text-[#FAFAFA]' : sectorFocused ? 'text-transparent' : 'text-[#71717A]'
                    }`}
                  >
                    <option value="" className="bg-[#09090B] text-[#71717A]">
                      {sectorFocused && !sector ? '' : 'Hospital'}
                    </option>
                    {INDUSTRIES.map((ind) => (
                      <option key={ind.id} value={ind.name} className="bg-[#09090B] text-[#FAFAFA]">
                        {ind.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="vip-hub" className="block text-xs font-medium text-[#A1A1AA]">
                    Priority Sovereign Hub
                  </label>
                  <select
                    id="vip-hub"
                    value={preferredHub}
                    onFocus={() => setHubFocused(true)}
                    onBlur={() => setHubFocused(false)}
                    onChange={(e) => setPreferredHub(e.target.value)}
                    className={`mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm transition-colors duration-200 focus:border-[#D4AF37] focus:outline-none ${
                      preferredHub ? 'text-[#FAFAFA]' : hubFocused ? 'text-transparent' : 'text-[#71717A]'
                    }`}
                  >
                    <option value="" className="bg-[#09090B] text-[#71717A]">
                      {hubFocused && !preferredHub ? '' : `${GLOBAL_HUBS[1].city} (${GLOBAL_HUBS[1].latencyMs} ms)`}
                    </option>
                    {GLOBAL_HUBS.map((hub) => (
                      <option key={hub.id} value={`${hub.city} HQ`} className="bg-[#09090B] text-[#FAFAFA]">
                        {hub.city} ({hub.latencyMs} ms)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {passError && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                  {passError}
                </div>
              )}

              {issuedPass && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <div>
                    <span className="font-semibold">Minted &amp; Registry-Sealed:</span> {issuedPass.passCode} · PAN{' '}
                    <span className="font-mono tabular-nums">{issuedPass.cardNumber}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPlatePassCode(issuedPass.passCode);
                      setPlateEngravingName(issuedPass.memberName);
                      setPlateCompanyName(issuedPass.organization);
                      setPlateRecipient(issuedPass.memberName);
                      setPlateHub(issuedPass.preferredHub);
                      setMode('plate');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/50 bg-[#09090B]/60 px-2.5 py-1 font-semibold text-emerald-200 hover:bg-emerald-400 hover:text-[#09090B] whitespace-nowrap shrink-0"
                  >
                    <PackageCheck className="h-3.5 w-3.5" />
                    Request Physical Plate
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={passLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap"
              >
                {passLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sealing VIP Card Credential...
                  </>
                ) : (
                  <>
                    <Crown className="h-4 w-4" />
                    Issue Signed {selectedTier.name} Card
                  </>
                )}
              </button>
            </form>
          )}

          {mode === 'concierge' && (
            <form onSubmit={handleDispatchConcierge} className="space-y-4">
              <div>
                <label htmlFor="vip-directive" className="block text-xs font-medium text-[#A1A1AA]">
                  Urgent Executive Directive for Chief of Staff
                </label>
                <textarea
                  id="vip-directive"
                  rows={3}
                  value={directive}
                  onChange={(e) => setDirective(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              {briefError && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                  {briefError}
                </div>
              )}

              <button
                type="submit"
                disabled={briefLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap"
              >
                {briefLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Compiling 48-Hour VIP Protocol...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Private 48-Hour Concierge Protocol
                  </>
                )}
              </button>

              {conciergeBrief && (
                <div className="mt-4 space-y-4 border-t border-white/10 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs text-[#D4AF37]">
                        {conciergeBrief.briefingId} · {conciergeBrief.architectAssigned}
                      </p>
                      <h4 className="mt-1 font-display text-base font-bold text-[#FAFAFA]">
                        {conciergeBrief.protocolTitle}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportConciergeBrief}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export Dossier
                    </button>
                  </div>

                  <p className="text-xs leading-relaxed text-[#D4D4D8]">{conciergeBrief.executiveSummary}</p>

                  <div className="grid gap-3 sm:grid-cols-3">
                    {conciergeBrief.roadmap48h.map((step) => (
                      <div key={step.hourWindow} className="border-t border-white/10 pt-3">
                        <p className="font-mono text-[11px] font-semibold text-[#D4AF37]">{step.hourWindow}</p>
                        <p className="mt-1 text-xs font-medium text-[#FAFAFA]">{step.action}</p>
                        <p className="mt-1 text-[11px] text-[#A1A1AA]">{step.deliverable}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </form>
          )}

          {mode === 'verify' && (
            <form onSubmit={(e) => handleVerifyCard(e)} className="space-y-4">
              <div>
                <label htmlFor="vip-verify-code" className="block text-xs font-medium text-[#A1A1AA]">
                  Enter VIP Card Serial or 16-Digit Card Number
                </label>
                <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="vip-verify-code"
                    type="text"
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                    placeholder="Enter issued serial or 16-digit PAN"
                    className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={verifying}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {verifying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <SearchCheck className="h-3.5 w-3.5" />}
                    <span>{verifying ? 'Verifying...' : 'Verify Card'}</span>
                  </button>
                </div>
              </div>

              {(isOwnerAuthenticated || issuedPass) && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#A1A1AA]">
                  <span>Quick check:</span>
                  <button
                    type="button"
                    onClick={() => {
                      const code = issuedPass?.passCode || FOUNDING_PLATINUM_SPECIMEN.passCode;
                      setVerifyCode(code);
                      handleVerifyCard(undefined, code);
                    }}
                    className="font-mono text-[#D4AF37] underline-offset-2 hover:underline whitespace-nowrap"
                  >
                    {issuedPass?.passCode || FOUNDING_PLATINUM_SPECIMEN.passCode}
                  </button>
                </div>
              )}

              {verifyError && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                  {verifyError}
                </div>
              )}

              {verifyResult && (
                <div
                  className={`rounded-lg border p-4 text-xs space-y-2 ${
                    verifyResult.verified && verifyResult.integrityValid
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                      : 'border-red-500/40 bg-red-500/10 text-red-200'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    <BadgeCheck className="h-4 w-4 shrink-0" />
                    <span>
                      {isOwnerAuthenticated
                        ? verifyResult.statusLabel
                        : verifyResult.statusLabel.replace(/SHA-256\s*/gi, '')}
                    </span>
                  </div>
                  {verifyResult.pass && (
                    <div className="grid gap-2 border-t border-white/10 pt-2.5 sm:grid-cols-2 font-mono text-[11px] tabular-nums">
                      <div>
                        <span className="text-[#A1A1AA]">Holder: </span>
                        <span className="text-[#FAFAFA]">{verifyResult.pass.memberName}</span>
                      </div>
                      <div>
                        <span className="text-[#A1A1AA]">Edition: </span>
                        <span className="text-[#FAFAFA]">{verifyResult.pass.tierName}</span>
                      </div>
                      <div>
                        <span className="text-[#A1A1AA]">Card PAN: </span>
                        <span className="text-[#FAFAFA]">{verifyResult.pass.cardNumber}</span>
                      </div>
                      <div>
                        <span className="text-[#A1A1AA]">Seat / Hub: </span>
                        <span className="text-[#FAFAFA]">
                          #{verifyResult.pass.seatNumber} · {verifyResult.pass.preferredHub}
                        </span>
                      </div>
                    </div>
                  )}
                  {verifyResult.plateOrder && (
                    <div className="border-t border-white/10 pt-2 font-mono text-[11px] text-[#D4AF37] space-y-0.5">
                      <p>
                        Physical Plate Dispatch: {verifyResult.plateOrder.orderCode} · {verifyResult.plateOrder.status} ·{' '}
                        {verifyResult.plateOrder.approvalStatus}
                      </p>
                      <p className="text-[#FAFAFA]">
                        Engraving: {verifyResult.plateOrder.engravingName} · {verifyResult.plateOrder.companyName} · Serial{' '}
                        {verifyResult.plateOrder.passCode}
                      </p>
                      <p className="text-[#A1A1AA]">
                        Destination: {verifyResult.plateOrder.deliveryDestination}
                        {verifyResult.plateOrder.approvedBy ? ` · Approved by ${verifyResult.plateOrder.approvedBy}` : ''}
                      </p>
                      {verifyResult.plateOrder.ceoNote && (
                        <p className="text-[#D4AF37]">CEO Note: {verifyResult.plateOrder.ceoNote}</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </form>
          )}

          {mode === 'plate' && (
            <div className="space-y-5">
              {/* 3-Step Physical Metal Plate Acquisition Guide */}
              <div className="grid gap-3 border-b border-white/10 pb-5 sm:grid-cols-3">
                <div className="space-y-1">
                  <p className="font-mono text-[11px] font-semibold text-[#D4AF37]">01. Mint Card Serial</p>
                  <p className="text-xs leading-relaxed text-[#A1A1AA]">
                    Issue a signed VIP credential first so your Luhn PAN, seat number, and private hallmark are registered.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-mono text-[11px] font-semibold text-[#D4AF37]">02. PT-999.5 Engraving</p>
                  <p className="text-xs leading-relaxed text-[#A1A1AA]">
                    Submit your engraving details and destination below to queue the brushed metal EMV plate at our Mint desk.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-mono text-[11px] font-semibold text-[#D4AF37]">03. Courier or Hub Pickup</p>
                  <p className="text-xs leading-relaxed text-[#A1A1AA]">
                    Receive in 3–5 business days via DHL Express Sovereign Seal, or collect directly at Nairobi HQ (Upper Hill, Westlands, or JKIA Lounge).
                  </p>
                </div>
              </div>

              <form onSubmit={handleRequestPhysicalPlate} className="space-y-4">
                <div className="rounded-lg border border-white/10 bg-[#09090B] px-3.5 py-2.5 font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                  Live Plate Engraving:{' '}
                  <span className="font-semibold text-[#FAFAFA]">
                    {plateEngravingName.trim() || 'Executive Principal Name'}
                  </span>{' '}
                  ·{' '}
                  <span className="font-semibold text-[#D4AF37]">
                    {plateCompanyName.trim() || 'Company Name'}
                  </span>{' '}
                  ·{' '}
                  <span className="text-slate-200">
                    {isOwnerAuthenticated
                      ? platePassCode.trim() || FOUNDING_PLATINUM_SPECIMEN.passCode
                      : platePassCode.trim() || 'PRIVATE-SERIAL'}
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="plate-engraving-name" className="block text-xs font-medium text-[#A1A1AA]">
                      Engraved Name on Plate (Person&apos;s Full Name)
                    </label>
                    <input
                      id="plate-engraving-name"
                      type="text"
                      value={plateEngravingName}
                      onChange={(e) => setPlateEngravingName(e.target.value)}
                      placeholder="Dr. Miriam Kilonzo"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="plate-company-name" className="block text-xs font-medium text-[#A1A1AA]">
                      Engraved Company Name
                    </label>
                    <input
                      id="plate-company-name"
                      type="text"
                      value={plateCompanyName}
                      onChange={(e) => setPlateCompanyName(e.target.value)}
                      placeholder="SMARTFORX Global Reserve"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="plate-serial" className="block text-xs font-medium text-[#A1A1AA]">
                      Issued VIP Serial Number
                    </label>
                    <input
                      id="plate-serial"
                      type="text"
                      value={platePassCode}
                      onChange={(e) => setPlatePassCode(e.target.value)}
                      placeholder="Enter issued VIP serial"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="plate-recipient" className="block text-xs font-medium text-[#A1A1AA]">
                      Recipient Legal Name (Courier Handover ID)
                    </label>
                    <input
                      id="plate-recipient"
                      type="text"
                      value={plateRecipient}
                      onChange={(e) => setPlateRecipient(e.target.value)}
                      placeholder="Full legal name"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="plate-email" className="block text-xs font-medium text-[#A1A1AA]">
                      Executive Tracking Email
                    </label>
                    <input
                      id="plate-email"
                      type="email"
                      value={plateEmail}
                      onChange={(e) => setPlateEmail(e.target.value)}
                      placeholder="executive@organization.com"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="plate-phone" className="block text-xs font-medium text-[#A1A1AA]">
                      Direct Telephone (Courier Security)
                    </label>
                    <input
                      id="plate-phone"
                      type="tel"
                      value={platePhone}
                      onChange={(e) => setPlatePhone(e.target.value)}
                      placeholder="+254 700 000 000"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <span className="block text-xs font-medium text-[#A1A1AA]">Handover Method</span>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg border border-white/15 bg-[#09090B] p-1">
                      <button
                        type="button"
                        onClick={() => setPlateMethod('courier')}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          plateMethod === 'courier'
                            ? 'bg-[#D4AF37] text-[#09090B]'
                            : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                        }`}
                      >
                        Armored Courier
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlateMethod('hub_pickup')}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          plateMethod === 'hub_pickup'
                            ? 'bg-[#D4AF37] text-[#09090B]'
                            : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                        }`}
                      >
                        Hub Desk Pickup
                      </button>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="plate-hub" className="block text-xs font-medium text-[#A1A1AA]">
                      Dispatch / Collection Hub
                    </label>
                    <select
                      id="plate-hub"
                      value={plateHub}
                      onChange={(e) => setPlateHub(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    >
                      {GLOBAL_HUBS.map((hub) => (
                        <option key={hub.id} value={`${hub.city} HQ`} className="bg-[#09090B] text-[#FAFAFA]">
                          {hub.city} HQ
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {plateMethod === 'courier' && (
                  <div>
                    <label htmlFor="plate-address" className="block text-xs font-medium text-[#A1A1AA]">
                      Delivery Street Address, City &amp; Country
                    </label>
                    <input
                      id="plate-address"
                      type="text"
                      value={plateAddress}
                      onChange={(e) => setPlateAddress(e.target.value)}
                      placeholder="Westlands Executive Suites, Nairobi, Kenya"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                )}

                {plateError && (
                  <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                    {plateError}
                  </div>
                )}

                {plateOrder && (
                  <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-100 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold">
                        <PackageCheck className="h-4 w-4 shrink-0" />
                        <span className="font-mono tabular-nums">
                          {plateOrder.orderCode} · {plateOrder.status}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditEngravingInput(plateOrder.engravingName);
                          setEditCompanyInput(plateOrder.companyName);
                          setEditError(null);
                          setPlateEditingOpen((v) => !v);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#D4AF37]/60 bg-[#09090B]/70 px-2.5 py-1 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
                      >
                        <Edit3 className="h-3 w-3" />
                        <span>{plateEditingOpen ? 'Cancel Edit' : 'Edit Engraved Name'}</span>
                      </button>
                    </div>

                    <p className="font-mono text-[11px] text-[#FAFAFA] tabular-nums">
                      Engraved Name: {plateOrder.engravingName} · Company: {plateOrder.companyName} · Serial:{' '}
                      {plateOrder.passCode}
                    </p>
                    <p className="font-mono text-[11px] text-[#D4AF37]">
                      C.E.O Approval Status: {plateOrder.approvalStatus}
                      {plateOrder.approvedBy ? ` · Signed by ${plateOrder.approvedBy}` : ''}
                    </p>
                    {plateOrder.ceoNote && (
                      <p className="text-[11px] text-amber-200">C.E.O THE FOUNDER Note: {plateOrder.ceoNote}</p>
                    )}
                    <p className="text-[#D4D4D8]">
                      Material: {plateOrder.plateMaterial} · Card {plateOrder.cardNumberMasked} ·{' '}
                      {plateOrder.dispatchWindow}
                    </p>
                    <p className="font-mono text-[11px] text-emerald-300 tabular-nums">
                      Destination: {plateOrder.deliveryDestination} ·{' '}
                      {isOwnerAuthenticated ? `Seal ${plateOrder.fabricationSeal}` : 'Seal Registered Privately'}
                    </p>

                    {plateEditingOpen && (
                      <div className="mt-2 space-y-3 border-t border-emerald-400/25 pt-3">
                        <p className="text-[11px] text-[#D4D4D8]">
                          Correct your engraved cardholder or company name below. Editing after submission automatically queues the revised plate for{' '}
                          <strong className="text-[#FAFAFA]">C.E.O THE FOUNDER</strong> approval.
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label htmlFor="inline-edit-engraving" className="block text-[11px] text-[#A1A1AA]">
                              Updated Engraved Name
                            </label>
                            <input
                              id="inline-edit-engraving"
                              type="text"
                              value={editEngravingInput}
                              onChange={(e) => setEditEngravingInput(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label htmlFor="inline-edit-company" className="block text-[11px] text-[#A1A1AA]">
                              Updated Company Name
                            </label>
                            <input
                              id="inline-edit-company"
                              type="text"
                              value={editCompanyInput}
                              onChange={(e) => setEditCompanyInput(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                            />
                          </div>
                        </div>
                        {editError && <p className="text-[11px] text-red-300">{editError}</p>}
                        <button
                          type="button"
                          disabled={editSaving}
                          onClick={() => handleSavePlateEngraving('inline')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap shrink-0"
                        >
                          {editSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                          <span>{editSaving ? 'Saving Engraving...' : 'Save Updated Engraving for CEO Approval'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {editNotice && (
                  <div className="rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-3 text-xs text-[#F5D67B]">
                    {editNotice}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={plateLoading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap"
                >
                  {plateLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Scheduling Metal Plate Fabrication...
                    </>
                  ) : (
                    <>
                      <PackageCheck className="h-4 w-4" />
                      Submit Plate Application for C.E.O Approval
                    </>
                  )}
                </button>
              </form>

              {/* Returning Applicant Lookup: Edit Engraved Name by Order Code & Tracking Email */}
              <div className="border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setEditError(null);
                    setLookupEditOpen((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37] hover:underline"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>
                    {lookupEditOpen
                      ? 'Hide Post-Application Engraving Editor'
                      : 'Already Applied? Edit Your Engraved Name for C.E.O Approval'}
                  </span>
                </button>

                {lookupEditOpen && (
                  <div className="mt-3 rounded-lg border border-white/10 bg-[#09090B] p-4 space-y-3">
                    <p className="text-xs text-[#A1A1AA]">
                      Enter your Physical Plate Order Code and the executive tracking email you applied with to modify your engraved cardholder or company name before <strong className="text-[#FAFAFA]">C.E.O THE FOUNDER</strong> approval.
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="lookup-order-code" className="block text-[11px] text-[#A1A1AA]">
                          Plate Order Code
                        </label>
                        <input
                          id="lookup-order-code"
                          type="text"
                          value={editOrderCode}
                          onChange={(e) => setEditOrderCode(e.target.value)}
                          placeholder="PLT-MINT-XXXXXX"
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="lookup-tracking-email" className="block text-[11px] text-[#A1A1AA]">
                          Registered Tracking Email
                        </label>
                        <input
                          id="lookup-tracking-email"
                          type="email"
                          value={editTrackingEmail}
                          onChange={(e) => setEditTrackingEmail(e.target.value)}
                          placeholder="executive@organization.com"
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="lookup-new-engraving" className="block text-[11px] text-[#A1A1AA]">
                          New Engraved Cardholder Name
                        </label>
                        <input
                          id="lookup-new-engraving"
                          type="text"
                          value={editEngravingInput}
                          onChange={(e) => setEditEngravingInput(e.target.value)}
                          placeholder="Corrected Full Name"
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="lookup-new-company" className="block text-[11px] text-[#A1A1AA]">
                          Company Name (Optional Update)
                        </label>
                        <input
                          id="lookup-new-company"
                          type="text"
                          value={editCompanyInput}
                          onChange={(e) => setEditCompanyInput(e.target.value)}
                          placeholder="SMARTFORX Global Reserve"
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                    </div>
                    {editError && <p className="text-xs text-red-300">{editError}</p>}
                    <button
                      type="button"
                      disabled={editSaving}
                      onClick={() => handleSavePlateEngraving('lookup')}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      {editSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                      <span>{editSaving ? 'Updating...' : 'Update Engraved Name'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
