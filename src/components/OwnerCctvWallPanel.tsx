import { useMemo, useState } from 'react';
import {
  Camera,
  Download,
  Pause,
  Play,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Video,
} from 'lucide-react';
import { ASSETS } from '../data/smartforxData';
import {
  ALARM_SIREN_PROFILES,
  getCombinedRobotRulesSpeech,
  SECURITY_ROBOT_RULES,
  type AlarmSirenMode,
} from '../data/securityRules';
import type {
  BackendTelemetrySnapshot,
  CctvActivityFrame,
  CctvCameraChannel,
  SecurityAlarmStatus,
} from '../types';
import {
  previewAlarmSirenProfile,
  setAlarmSirenMode,
  startSecurityAlarmLoop,
  stopSecurityAlarmLoop,
} from '../utils/biometricAndVoice';
import { downloadCsvFile, downloadPrivateFile } from '../utils/qrAndExport';
import AnimatedImage, { type AnimatedImageVariant, type AnimatedOverlayMode } from './AnimatedImage';

interface OwnerCctvWallPanelProps {
  boardToken: string;
  frames: CctvActivityFrame[];
  onFramesUpdated: (next: CctvActivityFrame[]) => void;
  securityAlarm: SecurityAlarmStatus | null;
  backendTelemetry: BackendTelemetrySnapshot | null;
  onOpenMediaVault?: () => void;
}

const CAMERA_FEEDS: {
  channel: CctvCameraChannel;
  shortCode: string;
  title: string;
  zone: string;
  image: string;
  variant: AnimatedImageVariant;
  overlayMode: AnimatedOverlayMode;
}[] = [
  {
    channel: 'CAM-01-OVERVIEW',
    shortCode: 'CAM-01',
    title: 'Overview & Solutions',
    zone: 'Front Atrium & Routes',
    image: ASSETS.heroComplex,
    variant: 'auroraDrift',
    overlayMode: 'opticScan',
  },
  {
    channel: 'CAM-02-MALL',
    shortCode: 'CAM-02',
    title: 'Market Hub Mall',
    zone: '26 Wings & Checkout',
    image: ASSETS.marketHubCombinedMall,
    variant: 'panLeft',
    overlayMode: 'specular',
  },
  {
    channel: 'CAM-03-OMNI',
    shortCode: 'CAM-03',
    title: 'OMNI CORE & Lab',
    zone: 'AI Suite & Research Hub',
    image: ASSETS.omniQuantumCore,
    variant: 'orbitPulse',
    overlayMode: 'telemetryGrid',
  },
  {
    channel: 'CAM-04-HOSPITAL',
    shortCode: 'CAM-04',
    title: 'Smart Hospital',
    zone: 'Clinical & Industries',
    image: ASSETS.hospitalCenter,
    variant: 'horizonSweep',
    overlayMode: 'opticScan',
  },
  {
    channel: 'CAM-05-CHURCH',
    shortCode: 'CAM-05',
    title: 'Church Sanctuary',
    zone: 'Worship & Outreach',
    image: ASSETS.churchSanctuary,
    variant: 'kenBurns',
    overlayMode: 'specular',
  },
  {
    channel: 'CAM-06-BROADCAST',
    shortCode: 'CAM-06',
    title: 'Broadcast 5K Studio',
    zone: 'Streams & Syndication',
    image: ASSETS.broadcastLiveControl,
    variant: 'float',
    overlayMode: 'telemetryGrid',
  },
  {
    channel: 'CAM-07-BAND',
    shortCode: 'CAM-07',
    title: 'Band Studio Stage',
    zone: 'Audio Tracks & Shows',
    image: ASSETS.bandLiveStageArena,
    variant: 'prismBreathe',
    overlayMode: 'meridianArc',
  },
  {
    channel: 'CAM-08-SECURITY',
    shortCode: 'CAM-08',
    title: 'Security & WAF Grid',
    zone: 'All-System Sentinel',
    image: ASSETS.securitySentinelCore,
    variant: 'orbitPulse',
    overlayMode: 'vaultRadar',
  },
];

const ACTION_TYPE_LABELS: Record<CctvActivityFrame['actionType'], string> = {
  navigation: 'Page Access',
  click: 'UI Action',
  search: 'Search Query',
  form_submit: 'Form Submit',
  scroll: 'Scroll Depth',
  media_stream: 'Media Stream',
  security_probe: 'Threat Probe',
  security_sweep: 'Security Sweep',
};

export default function OwnerCctvWallPanel({
  boardToken,
  frames,
  onFramesUpdated,
  securityAlarm,
  backendTelemetry,
  onOpenMediaVault,
}: OwnerCctvWallPanelProps) {
  const [selectedChannel, setSelectedChannel] = useState<'ALL' | CctvCameraChannel>('ALL');
  const [actionFilter, setActionFilter] = useState<'all' | CctvActivityFrame['actionType']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedPaused, setFeedPaused] = useState(false);
  const [sweepBusy, setSweepBusy] = useState(false);
  const [warningBusy, setWarningBusy] = useState(false);
  const [sirenBusy, setSirenBusy] = useState(false);
  const [sirenMode, setSirenMode] = useState<AlarmSirenMode>(securityAlarm?.sirenMode || 'rotate');
  const [sweepNotice, setSweepNotice] = useState<string | null>(null);

  const channelLatestMap = useMemo(() => {
    const counts = new Map<CctvCameraChannel, number>();
    const latest = new Map<CctvCameraChannel, CctvActivityFrame>();
    for (const f of frames) {
      counts.set(f.cameraChannel, (counts.get(f.cameraChannel) ?? 0) + 1);
      if (!latest.has(f.cameraChannel)) {
        latest.set(f.cameraChannel, f);
      }
    }
    return { counts, latest };
  }, [frames]);

  const filteredFrames = useMemo(() => {
    if (feedPaused) {
      return [];
    }
    const q = searchQuery.trim().toLowerCase();
    return frames.filter((item) => {
      if (selectedChannel !== 'ALL' && item.cameraChannel !== selectedChannel) return false;
      if (actionFilter !== 'all' && item.actionType !== actionFilter) return false;
      if (!q) return true;
      return (
        item.actorName.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.route.toLowerCase().includes(q) ||
        item.cameraLabel.toLowerCase().includes(q)
      );
    });
  }, [frames, selectedChannel, actionFilter, searchQuery, feedPaused]);

  const handleRunSystemSweep = async () => {
    if (!boardToken || sweepBusy) return;
    setSweepBusy(true);
    setSweepNotice(null);
    try {
      const res = await fetch('/api/security/system-sweep', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({}),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        summary?: string;
        frame?: CctvActivityFrame;
      };
      if (res.ok && data.frame) {
        onFramesUpdated([data.frame, ...frames.filter((f) => f.id !== data.frame!.id)].slice(0, 200));
        setSweepNotice(data.summary || 'All-System Security Sweep logged to CCTV & Private Owner Activity.');
      }
    } catch {
      setSweepNotice('Could not complete manual sweep; background sentinel continues running.');
    } finally {
      setSweepBusy(false);
    }
  };

  const handleBroadcastSystemWarning = async () => {
    if (!boardToken || warningBusy) return;
    setWarningBusy(true);
    try {
      const res = await fetch('/api/security/broadcast-warning', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          title: 'SYSTEM SECURITY WARNING · LIVE CCTV ENFORCEMENT',
          message:
            'Attention all users: Live 8-channel CCTV & System Security Sentinel are active. Any tampering, unauthorized copying, or attempts against the system are logged immediately.',
          severity: 'warning',
        }),
      });
      if (res.ok) {
        setSweepNotice('Live Security Warning broadcasted to all active users & speaking Robot.');
        void handleRefreshCctv();
      }
    } catch {
      setSweepNotice('Could not broadcast system warning.');
    } finally {
      setWarningBusy(false);
    }
  };

  const handleClearSystemWarning = async () => {
    if (!boardToken || warningBusy) return;
    setWarningBusy(true);
    try {
      const res = await fetch('/api/security/clear-warning', {
        method: 'POST',
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.ok) {
        setSweepNotice('Active Security Warning cleared across all user screens.');
      }
    } catch {
      // Non-fatal
    } finally {
      setWarningBusy(false);
    }
  };

  const handleUpdateGlobalSirenMode = async (nextMode: AlarmSirenMode) => {
    setSirenMode(nextMode);
    setAlarmSirenMode(nextMode);
    if (nextMode !== 'rotate') {
      previewAlarmSirenProfile(nextMode);
    }
    if (!boardToken) return;
    setSirenBusy(true);
    try {
      const res = await fetch('/api/security/alarm/siren', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ sirenMode: nextMode }),
      });
      if (res.ok) {
        setSweepNotice(
          nextMode === 'rotate'
            ? 'Backend & Frontend Alarm Siren set to Auto-Rotate All 5 Scary Sirens.'
            : `Backend & Frontend Alarm Siren locked to ${ALARM_SIREN_PROFILES.find((p) => p.id === nextMode)?.label || nextMode}.`,
        );
      }
    } catch {
      setSweepNotice('Local siren mode updated; could not sync backend preference.');
    } finally {
      setSirenBusy(false);
    }
  };

  const handleBroadcastTightRules = async () => {
    if (!boardToken || warningBusy) return;
    setWarningBusy(true);
    try {
      const res = await fetch('/api/security/broadcast-warning', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          title: 'STRICT SECURITY RULES · ROTATING ALARM ACTIVE',
          message: getCombinedRobotRulesSpeech().slice(0, 250),
          severity: 'critical',
        }),
      });
      if (res.ok) {
        startSecurityAlarmLoop(sirenMode);
        setSweepNotice('Tight Security Rules broadcasted & scary rotating alarm started.');
        void handleRefreshCctv();
      }
    } catch {
      setSweepNotice('Could not broadcast tight rules.');
    } finally {
      setWarningBusy(false);
    }
  };

  const handleRefreshCctv = async () => {
    if (!boardToken) return;
    try {
      const res = await fetch('/api/activity/cctv-feed', {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { frames?: CctvActivityFrame[] };
        if (Array.isArray(data.frames)) {
          onFramesUpdated(data.frames);
        }
      }
    } catch {
      // Non-fatal
    }
  };

  const handleExportCsv = () => {
    downloadCsvFile(
      `smartforx-owner-cctv-feed-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Camera', 'Action', 'Severity', 'Actor', 'Role', 'Route', 'Summary', 'Detail', 'Viewport', 'Timestamp'],
      filteredFrames.map((f) => [
        f.cameraChannel,
        f.actionType,
        f.severity,
        f.actorName,
        f.actorRole,
        f.route,
        f.summary,
        f.detail,
        f.viewportLabel || 'n/a',
        f.timestamp,
      ]),
      { title: 'Owner Live CCTV Activity Log CSV', sourceRoute: 'activity' },
    );
  };

  const handleExportJson = () => {
    downloadPrivateFile({
      filename: `smartforx-owner-cctv-feed-${new Date().toISOString().slice(0, 10)}.json`,
      content: JSON.stringify({ exportedAt: new Date().toISOString(), count: filteredFrames.length, frames: filteredFrames }, null, 2),
      mimeType: 'application/json;charset=utf-8',
      title: 'Owner Live CCTV Activity Dossier JSON',
      format: 'json',
      sourceRoute: 'activity',
    });
  };

  const redAlarm = Boolean(securityAlarm?.blinkingRed || securityAlarm?.lightStatus === 'red');

  return (
    <section
      aria-label="Private Owner CCTV & All-System Security Monitor"
      className="rounded-2xl border border-[#D4AF37]/35 bg-[#0C0E14] p-5 shadow-[0_0_32px_rgba(212,175,55,0.08)] space-y-5"
    >
      {/* Header + Actions */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 lg:flex-row lg:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FCD34D]">
              <Video className="h-3.5 w-3.5" />
              <span>Private Owner CCTV · 8 Division Channels</span>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                redAlarm
                  ? 'border-red-500/50 bg-red-500/15 text-red-200'
                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
              }`}
            >
              {redAlarm ? <ShieldAlert className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
              <span>{redAlarm ? 'Security Perimeter Alert' : 'All-System Sentinel Armed'}</span>
            </span>
          </div>
          <h3 className="font-display text-lg font-bold text-[#FAFAFA]">
            Live User Activity CCTV Wall &amp; Silent System Security Feedback
          </h3>
          <p className="text-xs text-[#CBD5E1]">
            Captures route switches, interactive clicks, search queries, form submits, scroll checkpoints, in-app media streams, and WAF security sweeps in real time. Credentials and microphone audio are strictly excluded.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenMediaVault && (
            <button
              type="button"
              onClick={onOpenMediaVault}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 bg-[#D4AF37]/15 px-3 py-1.5 text-xs font-semibold text-[#FCD34D] hover:bg-[#D4AF37]/25 whitespace-nowrap"
            >
              <Video className="h-3.5 w-3.5" />
              <span>Camera, Video &amp; Audio Vault</span>
            </button>
          )}
          <button
            type="button"
            disabled={warningBusy}
            onClick={() => void handleBroadcastSystemWarning()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/55 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/25 disabled:opacity-60 whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Send Warning to All Users</span>
          </button>
          <button
            type="button"
            disabled={warningBusy}
            onClick={() => void handleClearSystemWarning()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#11131C] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-emerald-400/50 hover:text-emerald-200 whitespace-nowrap"
          >
            <span>Clear Warning</span>
          </button>
          <button
            type="button"
            disabled={sweepBusy}
            onClick={() => void handleRunSystemSweep()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${sweepBusy ? 'animate-spin' : ''}`} />
            <span>{sweepBusy ? 'Sweeping...' : 'Run Security Sweep'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleRefreshCctv()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#11131C] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]/60 whitespace-nowrap"
          >
            <Camera className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>Sync Feed</span>
          </button>
          <button
            type="button"
            onClick={() => setFeedPaused((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#11131C] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]/60 whitespace-nowrap"
          >
            {feedPaused ? <Play className="h-3.5 w-3.5 text-emerald-300" /> : <Pause className="h-3.5 w-3.5 text-amber-300" />}
            <span>{feedPaused ? 'Resume CCTV' : 'Pause View'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#11131C] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/60 hover:text-white whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#11131C] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/60 hover:text-white whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Rotating Scary Siren & Tight Robot Rules Control Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-red-500/30 bg-[#140B0F]/70 p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-0.5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-red-300">
            Backend + Frontend Rotating Scary Alarm Sirens &amp; {SECURITY_ROBOT_RULES.length} Tight Robot Rules
          </p>
          <p className="text-[11px] text-[#CBD5E1]">
            Automatically cycles 5 distinct terrifying siren sounds (Klaxon, Air-Raid, Lockdown Strobe, Sonar Screech, Phantom) while the speaking robot announces strict rules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label="Global backend and frontend siren mode"
            value={sirenMode}
            disabled={sirenBusy}
            onChange={(e) => void handleUpdateGlobalSirenMode(e.target.value as AlarmSirenMode)}
            className="rounded-lg border border-red-400/40 bg-[#0C0E14] px-2.5 py-1.5 text-xs text-[#FAFAFA] focus:border-red-400 focus:outline-none"
          >
            <option value="rotate">Auto-Rotate All 5 Scary Sirens</option>
            {ALARM_SIREN_PROFILES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => startSecurityAlarmLoop(sirenMode)}
            className="inline-flex items-center gap-1 rounded-lg border border-red-500/60 bg-red-600/20 px-2.5 py-1.5 text-xs font-semibold text-red-100 hover:bg-red-600 hover:text-white whitespace-nowrap"
          >
            <span>Test Siren 🚨</span>
          </button>

          <button
            type="button"
            onClick={stopSecurityAlarmLoop}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#11131C] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-white whitespace-nowrap"
          >
            <span>Stop Siren</span>
          </button>

          <button
            type="button"
            disabled={warningBusy}
            onClick={() => void handleBroadcastTightRules()}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-amber-300 disabled:opacity-60 whitespace-nowrap"
          >
            <span>Broadcast Tight Rules</span>
          </button>
        </div>
      </div>

      {sweepNotice && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200">
          {sweepNotice}
        </div>
      )}

      {/* Dual Animated Hero Monitor Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-[#D4AF37]/25 bg-[#09090B]">
          <AnimatedImage
            src={ASSETS.cctvCommandWall}
            alt="SMARTFORX Private Owner multi-camera CCTV surveillance command wall"
            variant="auroraDrift"
            overlayMode="telemetryGrid"
            containerClassName="aspect-[16/9] w-full"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-transparent to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3.5">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FCD34D]">
                  MULTI-CAMERA TELEMETRY MATRIX
                </p>
                <p className="text-xs font-medium text-[#FAFAFA]">
                  {frames.length} captured event frame(s) across 8 division viewports
                </p>
              </div>
              <span className="rounded border border-[#D4AF37]/40 bg-[#09090B]/85 px-2 py-0.5 font-mono text-[10px] text-[#FCD34D] tabular-nums">
                LIVE REC
              </span>
            </div>
          </AnimatedImage>
        </div>

        <div className="overflow-hidden rounded-xl border border-emerald-500/25 bg-[#09090B]">
          <AnimatedImage
            src={ASSETS.securitySentinelCore}
            alt="SMARTFORX autonomous all-system security sentinel orb and perimeter defense core"
            variant="orbitPulse"
            overlayMode="vaultRadar"
            containerClassName="aspect-[16/9] w-full"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-transparent to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3.5">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  ALL-SYSTEM SILENT SECURITY RADAR
                </p>
                <p className="text-xs font-medium text-[#FAFAFA]">
                  {backendTelemetry
                    ? `${backendTelemetry.subsystems.filter((s) => s.status === 'operational').length}/${backendTelemetry.subsystems.length} subsystems guarded · ${securityAlarm?.totalBlockedCount ?? 0} threats blocked`
                    : 'Monitoring DOM integrity, WAF, sessions & API perimeter'}
                </p>
              </div>
              <span className="rounded border border-emerald-400/40 bg-[#09090B]/85 px-2 py-0.5 font-mono text-[10px] text-emerald-300 tabular-nums">
                SENTINEL
              </span>
            </div>
          </AnimatedImage>
        </div>
      </div>

      {/* 8 Interactive Camera Channels */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {CAMERA_FEEDS.map((cam) => {
          const isSelected = selectedChannel === cam.channel;
          const count = channelLatestMap.counts.get(cam.channel) ?? 0;
          const latest = channelLatestMap.latest.get(cam.channel);
          return (
            <button
              key={cam.channel}
              type="button"
              onClick={() => setSelectedChannel((prev) => (prev === cam.channel ? 'ALL' : cam.channel))}
              className={`group overflow-hidden rounded-xl border text-left transition-all ${
                isSelected
                  ? 'border-[#D4AF37] bg-[#16140D] shadow-[0_0_20px_rgba(212,175,55,0.22)]'
                  : 'border-white/10 bg-[#09090B] hover:border-[#D4AF37]/45'
              }`}
            >
              <div className="relative h-20 w-full overflow-hidden">
                <AnimatedImage
                  src={cam.image}
                  alt={cam.title}
                  loading="lazy"
                  variant={cam.variant}
                  overlayMode={cam.overlayMode}
                  containerClassName="h-full w-full"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/30 to-transparent"
                  />
                  <div className="absolute left-2 top-1.5 flex items-center gap-1 rounded bg-[#09090B]/85 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#FCD34D]">
                    <span>{cam.shortCode}</span>
                  </div>
                  <div className="absolute right-2 top-1.5 rounded bg-[#09090B]/85 px-1.5 py-0.5 font-mono text-[9px] text-[#CBD5E1] tabular-nums">
                    {count}
                  </div>
                </AnimatedImage>
              </div>
              <div className="p-2.5 space-y-0.5">
                <p className="text-xs font-semibold text-[#FAFAFA] line-clamp-1">{cam.title}</p>
                <p className="text-[10px] text-[#94A3B8] line-clamp-1">
                  {latest ? latest.summary : cam.zone}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filter & Timeline Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#09090B] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedChannel('ALL')}
            className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold whitespace-nowrap ${
              selectedChannel === 'ALL'
                ? 'bg-[#D4AF37] text-[#09090B]'
                : 'border border-white/10 text-[#CBD5E1] hover:border-[#D4AF37]/50'
            }`}
          >
            All Cameras ({frames.length})
          </button>
          <select
            aria-label="Filter CCTV action type"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as 'all' | CctvActivityFrame['actionType'])}
            className="rounded-md border border-white/15 bg-[#11131C] px-2.5 py-1 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
          >
            <option value="all">All Activity Types</option>
            <option value="click">Clicks &amp; Buttons</option>
            <option value="navigation">Page Access</option>
            <option value="search">Search Queries</option>
            <option value="form_submit">Form Submits</option>
            <option value="scroll">Scroll Depth</option>
            <option value="media_stream">Media Streams</option>
            <option value="security_probe">Threat Probes</option>
            <option value="security_sweep">Security Sweeps</option>
          </select>
        </div>

        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter captured CCTV events..."
            aria-label="Filter captured CCTV events"
            className="w-full rounded-md border border-white/15 bg-[#11131C] py-1 pl-8 pr-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
      </div>

      {/* Live CCTV Frames Feed */}
      <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
        {feedPaused ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-center text-xs text-amber-200">
            CCTV live display paused by Owner. Background capture remains active; click &ldquo;Resume CCTV&rdquo; to inspect frames.
          </div>
        ) : filteredFrames.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#09090B] p-4 text-center text-xs text-[#A1A1AA]">
            No matching CCTV activity frames yet. As users browse, click controls, search, or trigger security checks, frames stream here immediately.
          </div>
        ) : (
          filteredFrames.slice(0, 60).map((frame) => (
            <div
              key={frame.id}
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                frame.severity === 'critical'
                  ? 'border-red-500/40 bg-red-950/20'
                  : frame.severity === 'warning'
                    ? 'border-amber-500/35 bg-amber-950/15'
                    : 'border-white/10 bg-[#09090B]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FCD34D]">
                    {frame.cameraChannel.replace(/^(CAM-\d+).*/, '$1')}
                  </span>
                  <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-[#CBD5E1]">
                    {ACTION_TYPE_LABELS[frame.actionType] || frame.actionType}
                  </span>
                  <span className="font-semibold text-[#FAFAFA]">{frame.actorName}</span>
                  <span className="text-[11px] text-[#94A3B8]">({frame.actorRole})</span>
                </div>
                <span className="font-mono text-[10px] text-[#94A3B8] tabular-nums">
                  {new Date(frame.timestamp).toLocaleTimeString()} · #{frame.route}
                </span>
              </div>
              <p className="mt-1 font-medium text-[#E2E8F0]">{frame.summary}</p>
              <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                {frame.detail}
                {frame.viewportLabel ? ` · ${frame.viewportLabel}` : ''}
                {frame.maskedIp ? ` · ${frame.maskedIp}` : ''}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
