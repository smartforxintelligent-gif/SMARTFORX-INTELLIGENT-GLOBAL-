import { useEffect, useState } from 'react';
import {
  BellRing,
  Camera,
  ChevronDown,
  ChevronUp,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Square,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ASSETS } from '../data/smartforxData';
import {
  ALARM_SIREN_PROFILES,
  getCombinedRobotRulesSpeech,
  getRotatingAlarmWarningSpeech,
  type AlarmSirenMode,
  type AlarmSirenProfileId,
} from '../data/securityRules';
import type { AppRoute, SystemSecurityWarning } from '../types';
import {
  getActiveAlarmSirenProfile,
  getAlarmSirenMode,
  getRobotVoiceTelemetrySnapshot,
  isSecurityAlarmPlaying,
  previewAlarmSirenProfile,
  ROBOT_VOICE_TELEMETRY_EVENT,
  SECURITY_ALARM_STATE_EVENT,
  setAlarmSirenMode,
  startSecurityAlarmLoop,
  stopAllRobotSpeech,
  stopSecurityAlarmLoop,
  unlockBrowserAudioGesture,
  type RobotVoiceTelemetryDetail,
} from '../utils/biometricAndVoice';
import {
  CCTV_LOCAL_TICK_EVENT,
  requestRobotSpeak,
  type LocalCctvTickDetail,
} from '../utils/visitorTelemetry';
import AnimatedImage from './AnimatedImage';

interface CornerLiveCctvHudProps {
  currentRoute: AppRoute;
  alarmLightStatus: 'red' | 'green';
  activeWarning: SystemSecurityWarning | null;
  isOwnerAuthenticated: boolean;
  onNavigate: (route: AppRoute) => void;
}

const ROUTE_CAM_META: Record<AppRoute, { code: string; label: string }> = {
  overview: { code: 'CAM-01', label: 'Overview Atrium' },
  'market-mall': { code: 'CAM-02', label: 'Market Hub Mall' },
  'omni-core': { code: 'CAM-03', label: 'OMNI CORE AI' },
  'research-hub': { code: 'CAM-03', label: 'Research Hub' },
  'partner-directory': { code: 'CAM-01', label: 'Partner Directory' },
  lab: { code: 'CAM-03', label: 'Intelligence Lab' },
  industries: { code: 'CAM-04', label: 'Smart Hospital' },
  'church-activities': { code: 'CAM-05', label: 'Church Sanctuary' },
  broadcast: { code: 'CAM-06', label: 'Broadcast 5K' },
  'band-music': { code: 'CAM-07', label: 'Band Studio' },
  activity: { code: 'CAM-08', label: 'Owner Security' },
  solutions: { code: 'CAM-01', label: 'Solutions Grid' },
  demo: { code: 'CAM-01', label: 'Store Portal' },
};

export default function CornerLiveCctvHud({
  currentRoute,
  alarmLightStatus,
  activeWarning,
  isOwnerAuthenticated,
  onNavigate,
}: CornerLiveCctvHudProps) {
  const [minimized, setMinimized] = useState(false);
  const [clockText, setClockText] = useState(() => new Date().toLocaleTimeString());
  const [alarmWithSpeech, setAlarmWithSpeech] = useState(true);
  const [alarmActive, setAlarmActive] = useState(() => isSecurityAlarmPlaying());
  const [sirenMode, setSirenMode] = useState<AlarmSirenMode>(() => getAlarmSirenMode());
  const [activeSirenLabel, setActiveSirenLabel] = useState<string>(() => {
    const id = getActiveAlarmSirenProfile();
    return ALARM_SIREN_PROFILES.find((p) => p.id === id)?.shortLabel || 'KLAXON';
  });
  const [ruleCursor, setRuleCursor] = useState(0);
  const [voiceTelemetry, setVoiceTelemetry] = useState<RobotVoiceTelemetryDetail>(() =>
    getRobotVoiceTelemetrySnapshot(),
  );
  const [latestTick, setLatestTick] = useState<LocalCctvTickDetail>(() => ({
    route: currentRoute,
    actionType: 'navigation',
    summary: `Monitoring #${currentRoute} viewport`,
    detail: 'Live security & activity shield active',
    timestamp: new Date().toISOString(),
  }));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockText(new Date().toLocaleTimeString());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setLatestTick({
      route: currentRoute,
      actionType: 'navigation',
      summary: `Live feed locked on #${currentRoute}`,
      detail: 'Sentinel Perimeter Armed',
      timestamp: new Date().toISOString(),
    });
  }, [currentRoute]);

  useEffect(() => {
    const onTick = (evt: Event) => {
      const detail = (evt as CustomEvent<LocalCctvTickDetail>).detail;
      if (detail?.summary) {
        setLatestTick(detail);
      }
    };
    const onVoiceTelemetry = (evt: Event) => {
      const detail = (evt as CustomEvent<RobotVoiceTelemetryDetail>).detail;
      if (detail) {
        setVoiceTelemetry(detail);
        setAlarmActive(detail.alarmActive);
      }
    };
    const onAlarmChange = (evt: Event) => {
      const detail = (
        evt as CustomEvent<{
          active?: boolean;
          mode?: AlarmSirenMode;
          currentProfile?: AlarmSirenProfileId;
          profileLabel?: string;
        }>
      ).detail;
      if (typeof detail?.active === 'boolean') {
        setAlarmActive(detail.active);
      }
      if (detail?.mode) {
        setSirenMode(detail.mode);
      }
      if (detail?.profileLabel) {
        setActiveSirenLabel(detail.profileLabel);
      }
    };
    window.addEventListener(CCTV_LOCAL_TICK_EVENT, onTick);
    window.addEventListener(ROBOT_VOICE_TELEMETRY_EVENT, onVoiceTelemetry);
    window.addEventListener(SECURITY_ALARM_STATE_EVENT, onAlarmChange);
    return () => {
      window.removeEventListener(CCTV_LOCAL_TICK_EVENT, onTick);
      window.removeEventListener(ROBOT_VOICE_TELEMETRY_EVENT, onVoiceTelemetry);
      window.removeEventListener(SECURITY_ALARM_STATE_EVENT, onAlarmChange);
    };
  }, []);

  const cam = ROUTE_CAM_META[currentRoute] || { code: 'CAM-01', label: 'Executive Grid' };
  const isAlert = Boolean(activeWarning || alarmLightStatus === 'red' || alarmActive);
  const isSpeakingNow = voiceTelemetry.speaking || voiceTelemetry.synthesizing;

  const handleToggleRobotSpeak = () => {
    unlockBrowserAudioGesture();
    if (isSpeakingNow) {
      stopAllRobotSpeech(false);
      return;
    }
    const speechText = activeWarning
      ? `Security warning active on ${cam.label}. ${activeWarning.message}`
      : getRotatingAlarmWarningSpeech(cam.code, cam.label, ruleCursor);
    setRuleCursor((c) => (c + 1) % 6);
    requestRobotSpeak(speechText, Boolean(activeWarning), alarmWithSpeech);
  };

  const handleSpeakTightRules = () => {
    unlockBrowserAudioGesture();
    const rulesSpeech = getCombinedRobotRulesSpeech(cam.code, cam.label);
    requestRobotSpeak(rulesSpeech, true, alarmWithSpeech);
  };

  const handleToggleAlarmApart = () => {
    unlockBrowserAudioGesture();
    if (alarmActive) {
      stopSecurityAlarmLoop();
    } else {
      startSecurityAlarmLoop(sirenMode);
    }
  };

  const handleSirenModeChange = (nextMode: AlarmSirenMode) => {
    unlockBrowserAudioGesture();
    setSirenMode(nextMode);
    setAlarmSirenMode(nextMode);
    if (!alarmActive && nextMode !== 'rotate') {
      previewAlarmSirenProfile(nextMode);
    }
  };

  if (minimized) {
    return (
      <div className="fixed bottom-20 left-3 z-40 sm:bottom-4 sm:left-4">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          aria-label="Expand live corner CCTV feed"
          className={`flex items-center gap-2.5 rounded-xl border bg-[#07080D]/86 p-1.5 pr-3 shadow-[0_18px_48px_-16px_rgba(0,0,0,0.88)] backdrop-blur-2xl transition-colors ${
            isAlert
              ? 'border-red-500/75 shadow-[0_0_26px_rgba(239,68,68,0.4)]'
              : 'border-white/[0.12] hover:border-[#D4AF37]/55'
          }`}
        >
          <div className="h-9 w-12 overflow-hidden rounded-lg border border-white/10">
            <AnimatedImage
              src={isAlert ? ASSETS.securitySentinelCore : ASSETS.cctvCommandWall}
              alt="Live Corner CCTV Camera Feed"
              variant="auroraDrift"
              overlayMode={isAlert ? 'vaultRadar' : 'telemetryGrid'}
              containerClassName="h-full w-full"
            />
          </div>
          <div className="text-left">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FCD34D]">
              {alarmActive ? '🚨 ALARM · LIVE CCTV' : `${cam.code} · LIVE CCTV`}
            </p>
            <p className="font-mono text-[10px] text-[#CBD5E1] tabular-nums">{clockText}</p>
          </div>
          <ChevronUp className="h-3.5 w-3.5 text-[#D4AF37]" />
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Live System CCTV Corner Monitor"
      className={`fixed bottom-20 left-3 z-40 w-[256px] max-w-[calc(100vw-1.5rem)] sm:bottom-4 sm:left-4 sm:w-[292px] overflow-hidden rounded-2xl border bg-[#07080D]/86 shadow-[0_28px_72px_-20px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-2xl transition-colors ${
        isAlert
          ? 'border-red-500/80 shadow-[0_0_36px_rgba(239,68,68,0.4)]'
          : 'border-white/[0.12]'
      }`}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#06070B]/70 px-3 py-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Video className={`h-3.5 w-3.5 shrink-0 ${isAlert ? 'text-red-400 animate-pulse' : 'text-[#FCD34D]'}`} />
          <span className="truncate font-mono text-[10px] font-bold uppercase tracking-wider text-[#FAFAFA]">
            {alarmActive ? '🚨 ALARM · LIVE CCTV' : `${cam.code} · LIVE CCTV`}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className="font-mono text-[10px] text-[#94A3B8] tabular-nums">{clockText}</span>
          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label="Minimize corner CCTV feed"
            className="rounded p-0.5 text-[#94A3B8] hover:text-white"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Live Animated CCTV Image Viewport */}
      <div className="relative h-28 w-full overflow-hidden">
        <AnimatedImage
          src={isAlert ? ASSETS.securitySentinelCore : ASSETS.cctvCommandWall}
          alt="SMARTFORX Live Corner CCTV & Security Sentinel Feed"
          variant={isAlert ? 'orbitPulse' : 'auroraDrift'}
          overlayMode={isAlert ? 'vaultRadar' : 'telemetryGrid'}
          containerClassName="h-full w-full"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/20 to-transparent"
          />
          <div className="absolute left-2.5 top-2 flex items-center gap-1.5 rounded bg-[#09090B]/85 px-2 py-0.5 font-mono text-[9px] font-bold text-[#FCD34D] border border-[#D4AF37]/35">
            <Camera className="h-3 w-3" />
            <span>{cam.label}</span>
          </div>
          <div
            className={`absolute right-2.5 top-2 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold border ${
              isAlert
                ? 'border-red-500/80 bg-red-950/95 text-red-100 animate-pulse'
                : 'border-emerald-500/50 bg-emerald-950/85 text-emerald-200'
            }`}
          >
            {isAlert ? <ShieldAlert className="h-2.5 w-2.5" /> : <ShieldCheck className="h-2.5 w-2.5" />}
            <span>{alarmActive ? `🚨 ${activeSirenLabel}` : activeWarning ? 'WARNING' : 'REC LIVE'}</span>
          </div>

          {isSpeakingNow && (
            <div className="absolute bottom-7 left-2.5 flex items-end gap-0.5 rounded bg-[#09090B]/85 px-2 py-1 border border-emerald-400/45">
              {[0.5, 0.9, 0.7, 1, 0.65, 0.85].map((f, idx) => (
                <span
                  key={idx}
                  className="w-0.5 rounded-full bg-emerald-300 transition-all duration-75"
                  style={{
                    height: `${Math.round(5 + f * Math.max(0.35, voiceTelemetry.voiceLevel) * 10)}px`,
                  }}
                />
              ))}
              <span className="ml-1 font-mono text-[9px] font-bold text-emerald-300">
                {voiceTelemetry.synthesizing ? 'VOICE INIT' : 'SPEAKING'}
              </span>
            </div>
          )}

          <p className="absolute inset-x-2.5 bottom-1.5 truncate font-mono text-[10px] font-medium text-[#FAFAFA]">
            {activeWarning ? activeWarning.title : latestTick.summary}
          </p>
        </AnimatedImage>
      </div>

      {/* Footer Actions: Robot Speak + Separate Alarm Control */}
      <div className="space-y-1.5 px-3 py-2 text-[10px]">
        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={handleToggleRobotSpeak}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-semibold whitespace-nowrap shrink-0 transition-colors ${
              isSpeakingNow
                ? 'border-emerald-400 bg-emerald-500 text-[#09090B]'
                : 'border-[#D4AF37]/55 bg-[#D4AF37]/15 text-[#FCD34D] hover:bg-[#D4AF37] hover:text-[#09090B]'
            }`}
          >
            {voiceTelemetry.synthesizing ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : isSpeakingNow ? (
              <Square className="h-3 w-3" />
            ) : (
              <Volume2 className="h-3 w-3" />
            )}
            <span>{isSpeakingNow ? 'Stop Voice' : 'Robot Speak'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleAlarmApart}
            aria-label={alarmActive ? 'Stop security alarm siren' : 'Raise security alarm siren apart'}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-semibold whitespace-nowrap shrink-0 transition-colors ${
              alarmActive
                ? 'border-red-400 bg-red-600 text-white animate-pulse'
                : 'border-red-500/45 bg-red-500/15 text-red-200 hover:bg-red-500 hover:text-white'
            }`}
          >
            {alarmActive ? <VolumeX className="h-3 w-3" /> : <BellRing className="h-3 w-3" />}
            <span>{alarmActive ? 'Stop Alarm 🚨' : 'Raise Alarm 🚨'}</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <select
            aria-label="Select scary alarm siren sound"
            value={sirenMode}
            onChange={(e) => handleSirenModeChange(e.target.value as AlarmSirenMode)}
            className="min-w-0 flex-1 rounded border border-white/15 bg-[#11131C] px-1.5 py-1 font-mono text-[9px] text-[#FAFAFA] focus:border-red-400/70 focus:outline-none"
          >
            <option value="rotate">Rotate All 5 Scary Sirens</option>
            {ALARM_SIREN_PROFILES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleSpeakTightRules}
            className="inline-flex items-center gap-1 rounded border border-amber-400/50 bg-amber-500/15 px-2 py-1 font-mono text-[9px] font-bold uppercase text-amber-200 hover:bg-amber-400 hover:text-[#09090B] whitespace-nowrap shrink-0"
          >
            <span>Speak Rules</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 text-[9px] text-[#94A3B8]">
          <label className="inline-flex cursor-pointer items-center gap-1.5 select-none hover:text-[#FAFAFA]">
            <input
              type="checkbox"
              checked={alarmWithSpeech}
              onChange={(e) => setAlarmWithSpeech(e.target.checked)}
              className="h-3 w-3 accent-red-500"
            />
            <span>Rise 🚨 alarm apart while speaking</span>
          </label>

          {isOwnerAuthenticated && (
            <button
              type="button"
              onClick={() => onNavigate('activity')}
              className="rounded border border-white/15 bg-[#11131C] px-1.5 py-0.5 font-semibold text-[#FAFAFA] hover:border-[#D4AF37]/60 whitespace-nowrap shrink-0"
            >
              Owner CCTV
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
