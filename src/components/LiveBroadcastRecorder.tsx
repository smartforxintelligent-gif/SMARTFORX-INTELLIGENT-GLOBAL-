import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Check,
  Download,
  Image as ImageIcon,
  Lock,
  Mic,
  Pause,
  Play,
  Radio,
  Sliders,
  Square,
  Volume2,
} from 'lucide-react';
import { useOwnerAuthStatus } from '../utils/ownerAuthMemory';
import { downloadPrivateFile } from '../utils/qrAndExport';

interface LiveBroadcastRecorderProps {
  broadcastTitle: string;
  broadcastSector: string;
  sectionId?: string;
  kickerLabel?: string;
  headingTitle?: string;
  description?: string;
  bannerBrand?: string;
  onCaptureReady?: (clip: { url: string; ext: string; sizeMb: string; durationSec: number }) => void;
}

type ResolutionPreset = 'uhd-5k' | 'uhd-4k' | 'fhd-1080p60' | 'hd-720p60';
type BitratePreset = 25_000_000 | 18_000_000 | 12_000_000 | 8_000_000;

const RESOLUTION_PRESETS: Record<
  ResolutionPreset,
  { label: string; width: number; height: number; fps: number }
> = {
  'uhd-5k': { label: '5K UHD Cinema (5120×2880)', width: 5120, height: 2880, fps: 60 },
  'uhd-4k': { label: '4K UHD (3840×2160)', width: 3840, height: 2160, fps: 60 },
  'fhd-1080p60': { label: '1080p60 Master HD', width: 1920, height: 1080, fps: 60 },
  'hd-720p60': { label: '720p60 Fast HD', width: 1280, height: 720, fps: 60 },
};

const BITRATE_OPTIONS: { value: BitratePreset; label: string }[] = [
  { value: 25_000_000, label: '25 Mbps · 5K Cinema Master' },
  { value: 18_000_000, label: '18 Mbps · 4K/5K Broadcast' },
  { value: 12_000_000, label: '12 Mbps · Studio HD' },
  { value: 8_000_000, label: '8 Mbps · Compact Stream' },
];

function pickBestRecorderMime(): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return { mimeType: '', ext: 'webm' };
  }
  const candidates = [
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=h264,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const item of candidates) {
    if (MediaRecorder.isTypeSupported(item.mimeType)) return item;
  }
  return { mimeType: '', ext: 'webm' };
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function LiveBroadcastRecorder({
  broadcastTitle,
  broadcastSector,
  sectionId = 'live-studio-recorder',
  kickerLabel = '5K Live Studio Video & Audio Mastering Recorder',
  headingTitle = 'Ultra-sharp 5K UHD camera capture & 510 kbps studio vocal mastering.',
  description = '5120×2880 supersampled optical sharpening piped with 85 Hz rumble elimination, 3.4 kHz vocal presence clarity, 10 kHz high-definition air shelf, and broadcast dynamics leveling.',
  bannerBrand = 'SMARTFORX 5K STUDIO',
  onCaptureReady,
}: LiveBroadcastRecorderProps) {
  const [devicesVideo, setDevicesVideo] = useState<MediaDeviceInfo[]>([]);
  const [devicesAudio, setDevicesAudio] = useState<MediaDeviceInfo[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState<string>('');
  const [selectedAudioId, setSelectedAudioId] = useState<string>('');
  const [resolution, setResolution] = useState<ResolutionPreset>('uhd-5k');
  const [videoBitrate, setVideoBitrate] = useState<BitratePreset>(25_000_000);
  const [supersample5k, setSupersample5k] = useState<boolean>(true);

  // Studio mastering parameters
  const [contrastPct, setContrastPct] = useState<number>(114);
  const [brightnessPct, setBrightnessPct] = useState<number>(104);
  const [saturatePct, setSaturatePct] = useState<number>(110);
  const [micGain, setMicGain] = useState<number>(1.4);
  const [vocalPresenceDb, setVocalPresenceDb] = useState<number>(4.5);
  const [audioAirDb, setAudioAirDb] = useState<number>(2.5);
  const [noiseGateOn, setNoiseGateOn] = useState<boolean>(true);
  const [burnLowerThird, setBurnLowerThird] = useState<boolean>(true);
  const [lowerThirdTheme, setLowerThirdTheme] = useState<'gold' | 'crimson' | 'emerald'>('gold');

  // Live capture & recording states
  const [studioArmed, setStudioArmed] = useState(false);
  const [arming, setArming] = useState(false);
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [actualStreamStats, setActualStreamStats] = useState<{
    width: number;
    height: number;
    masterWidth: number;
    masterHeight: number;
    fps: number;
    sampleRate: number;
  } | null>(null);
  const [audioLevels, setAudioLevels] = useState<number[]>(() => Array(20).fill(4));
  const [peakDb, setPeakDb] = useState<number>(-60);
  const [recorderError, setRecorderError] = useState<string | null>(null);
  const [recordedClip, setRecordedClip] = useState<{
    url: string;
    ext: string;
    sizeMb: string;
    durationSec: number;
    capturedAt: string;
  } | null>(null);
  const [snapshotNotice, setSnapshotNotice] = useState<string | null>(null);

  const rawVideoRef = useRef<HTMLVideoElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rawStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const presenceFilterRef = useRef<BiquadFilterNode | null>(null);
  const airFilterRef = useRef<BiquadFilterNode | null>(null);
  const highpassFilterRef = useRef<BiquadFilterNode | null>(null);
  const audioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);
  const rafFrameRef = useRef<number | null>(null);

  // Latest visual grading refs for 60fps canvas loop
  const gradingRef = useRef({
    contrastPct,
    brightnessPct,
    saturatePct,
    burnLowerThird,
    lowerThirdTheme,
    supersample5k,
    resolution,
    broadcastTitle,
    broadcastSector,
    bannerBrand,
    recordingState,
  });
  gradingRef.current = {
    contrastPct,
    brightnessPct,
    saturatePct,
    burnLowerThird,
    lowerThirdTheme,
    supersample5k,
    resolution,
    broadcastTitle,
    broadcastSector,
    bannerBrand,
    recordingState,
  };

  // Sync live audio DSP nodes cleanly when sliders move
  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = micGain;
    }
    if (presenceFilterRef.current) {
      presenceFilterRef.current.gain.value = vocalPresenceDb;
    }
    if (airFilterRef.current) {
      airFilterRef.current.gain.value = audioAirDb;
    }
    if (highpassFilterRef.current) {
      highpassFilterRef.current.frequency.value = noiseGateOn ? 85 : 20;
    }
  }, [micGain, vocalPresenceDb, audioAirDb, noiseGateOn]);

  // Recording timer
  useEffect(() => {
    if (recordingState !== 'recording') return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recordingState]);

  const stopAllHardware = useCallback(() => {
    if (rafFrameRef.current !== null) {
      window.cancelAnimationFrame(rafFrameRef.current);
      rafFrameRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop race
      }
    }
    mediaRecorderRef.current = null;
    if (rawStreamRef.current) {
      rawStreamRef.current.getTracks().forEach((track) => track.stop());
      rawStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    gainNodeRef.current = null;
    presenceFilterRef.current = null;
    airFilterRef.current = null;
    highpassFilterRef.current = null;
    audioDestRef.current = null;
    analyserRef.current = null;
    setStudioArmed(false);
    setRecordingState('idle');
    setActualStreamStats(null);
    setAudioLevels(Array(20).fill(4));
    setPeakDb(-60);
  }, []);

  useEffect(() => {
    return () => {
      stopAllHardware();
      if (recordedClip?.url) {
        URL.revokeObjectURL(recordedClip.url);
      }
    };
  }, [stopAllHardware]);

  const refreshDevices = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const vids = list.filter((d) => d.kind === 'videoinput');
      const auds = list.filter((d) => d.kind === 'audioinput');
      setDevicesVideo(vids);
      setDevicesAudio(auds);
      if (!selectedVideoId && vids[0]?.deviceId) setSelectedVideoId(vids[0].deviceId);
      if (!selectedAudioId && auds[0]?.deviceId) setSelectedAudioId(auds[0].deviceId);
    } catch {
      // Ignored if permissions pending
    }
  }, [selectedVideoId, selectedAudioId]);

  const startStudioMonitorLoop = useCallback(() => {
    if (rafFrameRef.current !== null) {
      window.cancelAnimationFrame(rafFrameRef.current);
    }

    const freqData = new Uint8Array(32);
    let lastMeterSyncAt = 0;

    const drawFrame = () => {
      const videoEl = rawVideoRef.current;
      const canvasEl = previewCanvasRef.current;
      const g = gradingRef.current;

      if (videoEl && canvasEl && videoEl.readyState >= 2) {
        const srcW = videoEl.videoWidth || 1920;
        const srcH = videoEl.videoHeight || 1080;
        const targetPreset = RESOLUTION_PRESETS[g.resolution];
        const vw = g.supersample5k && g.resolution === 'uhd-5k' ? Math.max(srcW, 5120) : Math.max(srcW, targetPreset.width);
        const vh = g.supersample5k && g.resolution === 'uhd-5k' ? Math.max(srcH, 2880) : Math.max(srcH, targetPreset.height);
        if (canvasEl.width !== vw || canvasEl.height !== vh) {
          canvasEl.width = vw;
          canvasEl.height = vh;
        }
        const ctx = canvasEl.getContext('2d', { alpha: false });
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.filter = `contrast(${g.contrastPct}%) brightness(${g.brightnessPct}%) saturate(${g.saturatePct}%)`;
          ctx.drawImage(videoEl, 0, 0, vw, vh);
          ctx.filter = 'none';

          // Optional Crisp Studio Lower-Third Graphic baked cleanly into master stream
          if (g.burnLowerThird) {
            const accentColor =
              g.lowerThirdTheme === 'crimson'
                ? '#EF4444'
                : g.lowerThirdTheme === 'emerald'
                  ? '#10B981'
                  : '#D4AF37';
            const barHeight = Math.max(68, Math.round(vh * 0.088));
            const marginX = Math.max(24, Math.round(vw * 0.025));
            const marginY = Math.max(22, Math.round(vh * 0.032));
            const boxY = vh - barHeight - marginY;
            const boxW = Math.min(vw - marginX * 2, Math.round(vw * 0.72));

            ctx.fillStyle = 'rgba(9, 9, 11, 0.84)';
            ctx.fillRect(marginX, boxY, boxW, barHeight);

            ctx.fillStyle = accentColor;
            ctx.fillRect(marginX, boxY, 6, barHeight);

            const labelSize = Math.max(12, Math.round(vh * 0.017));
            const titleSize = Math.max(16, Math.round(vh * 0.025));
            ctx.font = `600 ${labelSize}px ui-monospace, SFMono-Regular, monospace`;
            ctx.fillStyle = accentColor;
            ctx.fillText(
              `${g.recordingState === 'recording' ? 'REC · 5K LIVE' : g.bannerBrand} · ${g.broadcastSector.toUpperCase()}`,
              marginX + 18,
              boxY + Math.round(barHeight * 0.37),
            );

            ctx.font = `700 ${titleSize}px system-ui, -apple-system, sans-serif`;
            ctx.fillStyle = '#FAFAFA';
            const cleanTitle =
              g.broadcastTitle.length > 68 ? `${g.broadcastTitle.slice(0, 65)}...` : g.broadcastTitle;
            ctx.fillText(cleanTitle, marginX + 18, boxY + Math.round(barHeight * 0.78));
          }
        }
      }

      const now = performance.now();
      if (analyserRef.current && now - lastMeterSyncAt >= 85) {
        lastMeterSyncAt = now;
        analyserRef.current.getByteFrequencyData(freqData);
        let maxVal = 0;
        const bars: number[] = [];
        for (let i = 0; i < 20; i++) {
          const val = freqData[i] ?? 0;
          if (val > maxVal) maxVal = val;
          bars.push(Math.max(6, Math.round((val / 255) * 100)));
        }
        setAudioLevels(bars);
        const db = maxVal > 0 ? Math.round((20 * Math.log10(maxVal / 255)) * 10) / 10 : -60;
        setPeakDb(Math.max(-60, db));
      }

      rafFrameRef.current = window.requestAnimationFrame(drawFrame);
    };

    rafFrameRef.current = window.requestAnimationFrame(drawFrame);
  }, []);

  const handleArmStudio = async () => {
    setRecorderError(null);
    setArming(true);
    try {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera and microphone recording require a modern browser over HTTPS.');
      }
      stopAllHardware();

      const preset = RESOLUTION_PRESETS[resolution];
      const videoConstraints: MediaTrackConstraints = {
        width: { ideal: preset.width, min: 1280 },
        height: { ideal: preset.height, min: 720 },
        frameRate: { ideal: preset.fps, min: 24 },
        ...(selectedVideoId ? { deviceId: { exact: selectedVideoId } } : { facingMode: 'user' }),
      };

      const audioConstraints: MediaTrackConstraints = {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: 48000,
        channelCount: 2,
        ...(selectedAudioId ? { deviceId: { exact: selectedAudioId } } : {}),
      };

      const rawStream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: audioConstraints,
      });

      rawStreamRef.current = rawStream;

      const vTrack = rawStream.getVideoTracks()[0];
      const vSettings = vTrack?.getSettings();
      const aTrack = rawStream.getAudioTracks()[0];
      const aSettings = aTrack?.getSettings();

      const srcW = vSettings?.width || preset.width;
      const srcH = vSettings?.height || preset.height;
      const masterW = supersample5k && resolution === 'uhd-5k' ? Math.max(srcW, 5120) : Math.max(srcW, preset.width);
      const masterH = supersample5k && resolution === 'uhd-5k' ? Math.max(srcH, 2880) : Math.max(srcH, preset.height);

      setActualStreamStats({
        width: srcW,
        height: srcH,
        masterWidth: masterW,
        masterHeight: masterH,
        fps: Math.round(vSettings?.frameRate || preset.fps),
        sampleRate: aSettings?.sampleRate || 48000,
      });

      if (rawVideoRef.current) {
        rawVideoRef.current.srcObject = rawStream;
        await rawVideoRef.current.play();
      }

      // Build 5K Broadcast Web Audio Studio Mastering Pipeline (Warmth + Presence + High-Def Air + Dynamics)
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx({ sampleRate: 48000, latencyHint: 'interactive' });
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      audioCtxRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(rawStream);

      const highpass = audioCtx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = noiseGateOn ? 85 : 20;
      highpass.Q.value = 0.7;
      highpassFilterRef.current = highpass;

      const warmth = audioCtx.createBiquadFilter();
      warmth.type = 'lowshelf';
      warmth.frequency.value = 180;
      warmth.gain.value = 1.5;

      const presence = audioCtx.createBiquadFilter();
      presence.type = 'peaking';
      presence.frequency.value = 3400;
      presence.Q.value = 1.1;
      presence.gain.value = vocalPresenceDb;
      presenceFilterRef.current = presence;

      const airShelf = audioCtx.createBiquadFilter();
      airShelf.type = 'highshelf';
      airShelf.frequency.value = 10000;
      airShelf.gain.value = audioAirDb;
      airFilterRef.current = airShelf;

      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 10;
      compressor.ratio.value = 4.5;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.16;

      const gain = audioCtx.createGain();
      gain.gain.value = micGain;
      gainNodeRef.current = gain;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.75;
      analyserRef.current = analyser;

      const dest = audioCtx.createMediaStreamDestination();
      audioDestRef.current = dest;

      source.connect(highpass);
      highpass.connect(warmth);
      warmth.connect(presence);
      presence.connect(airShelf);
      airShelf.connect(compressor);
      compressor.connect(gain);
      gain.connect(analyser);
      gain.connect(dest);

      setStudioArmed(true);
      await refreshDevices();
      startStudioMonitorLoop();
    } catch (err) {
      setRecorderError(
        err instanceof Error
          ? err.message
          : 'Could not access camera/microphone. Please grant browser media permissions and retry.',
      );
      stopAllHardware();
    } finally {
      setArming(false);
    }
  };

  const handleStartRecording = () => {
    setRecorderError(null);
    const canvasEl = previewCanvasRef.current;
    const audioDest = audioDestRef.current;
    if (!studioArmed || !canvasEl || !audioDest) {
      setRecorderError('Arm the studio camera and microphone first before starting broadcast capture.');
      return;
    }

    try {
      const targetFps = RESOLUTION_PRESETS[resolution].fps;
      const canvasStream = canvasEl.captureStream(targetFps);
      const composedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...audioDest.stream.getAudioTracks(),
      ]);

      const { mimeType, ext } = pickBestRecorderMime();
      const options: MediaRecorderOptions = {
        videoBitsPerSecond: videoBitrate,
        audioBitsPerSecond: 510_000,
        ...(mimeType ? { mimeType } : {}),
      };

      const recorder = new MediaRecorder(composedStream, options);
      recordedChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, {
          type: mimeType || 'video/webm',
        });
        if (recordedClip?.url) {
          URL.revokeObjectURL(recordedClip.url);
        }
        const objectUrl = URL.createObjectURL(blob);
        const sizeMb = (blob.size / (1024 * 1024)).toFixed(2);
        const readyClip = {
          url: objectUrl,
          ext,
          sizeMb,
          durationSec: elapsedSec,
        };
        onCaptureReady?.(readyClip);
        setRecordedClip((prevClip) => {
          if (prevClip?.url) URL.revokeObjectURL(prevClip.url);
          return {
            ...readyClip,
            capturedAt: new Date().toLocaleTimeString(),
          };
        });
        setRecordingState('idle');
      };

      mediaRecorderRef.current = recorder;
      setElapsedSec(0);
      recorder.start(250);
      setRecordingState('recording');
    } catch (err) {
      setRecorderError(err instanceof Error ? err.message : 'Unable to start MediaRecorder session.');
    }
  };

  const handleTogglePause = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      setRecordingState('paused');
    } else if (rec.state === 'paused') {
      rec.resume();
      setRecordingState('recording');
    }
  };

  const handleStopRecording = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
  };

  const isOwnerAuthenticated = useOwnerAuthStatus();

  const handleCaptureStillFrame = () => {
    const canvasEl = previewCanvasRef.current;
    if (!canvasEl || !studioArmed) return;
    const pngUrl = canvasEl.toDataURL('image/png', 1.0);
    const saved = downloadPrivateFile({
      filename: `smartforx-broadcast-still-${Date.now()}.png`,
      content: pngUrl,
      mimeType: 'image/png',
      title: `${broadcastTitle} · Studio Still Frame`,
      format: 'png',
    });
    if (saved) {
      setSnapshotNotice('Saved full-resolution PNG studio frame & archived in Private Owner Live Activity.');
      window.setTimeout(() => setSnapshotNotice(null), 2800);
    }
  };

  const codecSummary = useMemo(() => {
    const { ext } = pickBestRecorderMime();
    const bitrateMbps = Math.round(videoBitrate / 1_000_000);
    const masterLabel = actualStreamStats
      ? `Master ${actualStreamStats.masterWidth}×${actualStreamStats.masterHeight} @ ${actualStreamStats.fps}fps`
      : RESOLUTION_PRESETS[resolution].label;
    return `${masterLabel} · ${bitrateMbps} Mbps ${ext.toUpperCase()} · 48kHz / 510 kbps Studio Audio`;
  }, [actualStreamStats, resolution, videoBitrate]);

  return (
    <section
      id={sectionId}
      className="mx-auto max-w-[1200px] border-t border-white/10 px-6 py-16"
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
            {kickerLabel}
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl">
            {headingTitle}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
            {description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!studioArmed ? (
            <button
              type="button"
              disabled={arming}
              onClick={handleArmStudio}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <Camera className="h-4 w-4" />
              <span>{arming ? 'Calibrating Camera & Mic...' : 'Arm Studio Camera & Mic'}</span>
            </button>
          ) : (
            <>
              {recordingState === 'idle' ? (
                <button
                  type="button"
                  onClick={handleStartRecording}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-red-500 transition-colors whitespace-nowrap shrink-0"
                >
                  <Radio className="h-4 w-4" />
                  <span>Start Live Recording</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37] bg-[#18181D] px-3.5 py-2.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] transition-colors whitespace-nowrap shrink-0"
                  >
                    {recordingState === 'paused' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    <span>{recordingState === 'paused' ? 'Resume' : 'Pause'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStopRecording}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAFAFA] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span>Stop &amp; Master</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handleCaptureStillFrame}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-2.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>Still PNG</span>
              </button>

              <button
                type="button"
                onClick={stopAllHardware}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2.5 text-xs text-[#A1A1AA] hover:border-red-400/50 hover:text-red-300 transition-colors whitespace-nowrap shrink-0"
              >
                <CameraOff className="h-3.5 w-3.5" />
                <span>Disarm</span>
              </button>
            </>
          )}
        </div>
      </div>

      {recorderError && (
        <div className="mt-5 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
          {recorderError}
        </div>
      )}

      {snapshotNotice && (
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
          <Check className="h-3.5 w-3.5" />
          {snapshotNotice}
        </p>
      )}

      {/* Hidden source video tag feeding the GPU-filtered Canvas mastering monitor */}
      <video ref={rawVideoRef} muted playsInline className="hidden" />

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Live Mastering Canvas Monitor */}
        <div className="lg:col-span-8 space-y-4">
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#09090B]/90 px-4 py-2.5 text-xs font-mono">
              <span className="text-[#D4AF37]">
                {recordingState === 'recording'
                  ? `ON AIR · RECORDING ${formatClock(elapsedSec)}`
                  : recordingState === 'paused'
                    ? `PAUSED · ${formatClock(elapsedSec)}`
                    : studioArmed
                      ? 'STUDIO ARMED · READY TO RECORD'
                      : 'STUDIO STANDBY · CLICK ARM CAMERA & MIC'}
              </span>
              <span className="text-[#A1A1AA] tabular-nums">{codecSummary}</span>
            </div>

            <div className="relative aspect-video w-full bg-[#09090B]">
              <canvas
                ref={previewCanvasRef}
                className={`h-full w-full object-contain ${studioArmed ? 'block' : 'hidden'}`}
              />

              {!studioArmed && (
                <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                  <Camera className="h-10 w-10 text-[#D4AF37]" />
                  <p className="mt-3 font-display text-lg font-semibold text-[#FAFAFA]">
                    5K UHD Camera &amp; Studio Voice Mastering Deck Ready
                  </p>
                  <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#A1A1AA]">
                    Click &ldquo;Arm Studio Camera &amp; Mic&rdquo; to activate 5K (5120×2880) supersampled video sharpening, rumble noise removal, high-definition vocal air, and broadcast leveling.
                  </p>
                  <button
                    type="button"
                    disabled={arming}
                    onClick={handleArmStudio}
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>{arming ? 'Calibrating...' : 'Arm Studio Camera & Mic'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Real-Time Studio Audio Clarity Meter */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 bg-[#09090B]/90 px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-mono text-[#A1A1AA]">
                <Mic className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>Studio Mic Peak:</span>
                <span
                  className={`font-semibold tabular-nums ${
                    peakDb > -3 ? 'text-red-400' : peakDb > -24 ? 'text-emerald-400' : 'text-[#FAFAFA]'
                  }`}
                >
                  {peakDb.toFixed(1)} dB
                </span>
              </div>

              <div className="flex h-5 flex-1 max-w-md items-end gap-1" aria-label="Live microphone frequency meter">
                {audioLevels.map((lvl, idx) => (
                  <div
                    key={idx}
                    className={`flex-1 rounded-t-sm transition-all duration-75 ${
                      lvl > 86 ? 'bg-red-400' : lvl > 52 ? 'bg-[#D4AF37]' : 'bg-emerald-400/85'
                    }`}
                    style={{ height: `${lvl}%` }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Recorded Master Playback & Instant Download */}
          {recordedClip && (
            <div className="rounded-xl border border-[#D4AF37]/40 bg-[#111114] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-[#D4AF37]">
                    Master Broadcast Recording Ready · {recordedClip.capturedAt}
                  </p>
                  <p className="mt-0.5 text-xs text-[#A1A1AA] tabular-nums">
                    Duration {formatClock(recordedClip.durationSec)} · {recordedClip.sizeMb} MB ·{' '}
                    {recordedClip.ext.toUpperCase()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadPrivateFile({
                      filename: `smartforx-broadcast-${Date.now()}.${recordedClip.ext}`,
                      hrefUrl: recordedClip.url,
                      mimeType: `video/${recordedClip.ext}`,
                      title: `${broadcastTitle} · Master Recording (.${recordedClip.ext})`,
                      format: recordedClip.ext,
                      sizeBytes: Math.round(Number(recordedClip.sizeMb) * 1024 * 1024) || 0,
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
                >
                  {isOwnerAuthenticated ? <Download className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  <span>
                    {isOwnerAuthenticated
                      ? `Download Crisp Master (.${recordedClip.ext})`
                      : `Owner Private Download (.${recordedClip.ext})`}
                  </span>
                </button>
              </div>
              <video
                controls
                src={recordedClip.url}
                className="aspect-video w-full rounded-lg border border-white/10 bg-[#09090B]"
              />
            </div>
          )}
        </div>

        {/* Right Optical & Audio DSP Tuning Rack */}
        <div className="lg:col-span-4 space-y-4 rounded-xl border border-white/10 bg-[#111114] p-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3 text-xs font-mono uppercase tracking-wider text-[#D4AF37]">
            <Sliders className="h-4 w-4" />
            <span>Video &amp; Audio Clarity Rack</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label htmlFor="rec-res" className="block text-[#A1A1AA]">
                Capture Resolution
              </label>
              <select
                id="rec-res"
                value={resolution}
                disabled={recordingState !== 'idle'}
                onChange={(e) => setResolution(e.target.value as ResolutionPreset)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                {(Object.keys(RESOLUTION_PRESETS) as ResolutionPreset[]).map((key) => (
                  <option key={key} value={key}>
                    {RESOLUTION_PRESETS[key].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rec-bitrate" className="block text-[#A1A1AA]">
                Recording Bitrate Quality
              </label>
              <select
                id="rec-bitrate"
                value={videoBitrate}
                disabled={recordingState !== 'idle'}
                onChange={(e) => setVideoBitrate(Number(e.target.value) as BitratePreset)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                {BITRATE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {devicesVideo.length > 0 && (
              <div>
                <label htmlFor="rec-cam" className="block text-[#A1A1AA]">
                  Camera Input
                </label>
                <select
                  id="rec-cam"
                  value={selectedVideoId}
                  disabled={recordingState !== 'idle'}
                  onChange={(e) => setSelectedVideoId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {devicesVideo.map((d, i) => (
                    <option key={d.deviceId || i} value={d.deviceId}>
                      {d.label || `Studio Camera ${i + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {devicesAudio.length > 0 && (
              <div>
                <label htmlFor="rec-mic" className="block text-[#A1A1AA]">
                  Microphone Input
                </label>
                <select
                  id="rec-mic"
                  value={selectedAudioId}
                  disabled={recordingState !== 'idle'}
                  onChange={(e) => setSelectedAudioId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {devicesAudio.map((d, i) => (
                    <option key={d.deviceId || i} value={d.deviceId}>
                      {d.label || `Studio Microphone ${i + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-white/10 pt-4 text-xs">
            <div className="flex items-center justify-between text-[#FAFAFA]">
              <span>Optical Sharpness / Contrast</span>
              <span className="font-mono text-[#D4AF37] tabular-nums">{contrastPct}%</span>
            </div>
            <input
              aria-label="Optical Sharpness and Contrast"
              type="range"
              min={90}
              max={140}
              value={contrastPct}
              onChange={(e) => setContrastPct(Number(e.target.value))}
              className="w-full accent-[#D4AF37]"
            />

            <div className="flex items-center justify-between text-[#FAFAFA]">
              <span>Studio Key Brightness</span>
              <span className="font-mono text-[#D4AF37] tabular-nums">{brightnessPct}%</span>
            </div>
            <input
              aria-label="Studio Key Brightness"
              type="range"
              min={80}
              max={130}
              value={brightnessPct}
              onChange={(e) => setBrightnessPct(Number(e.target.value))}
              className="w-full accent-[#D4AF37]"
            />

            <div className="flex items-center justify-between text-[#FAFAFA]">
              <span>Color Crispness</span>
              <span className="font-mono text-[#D4AF37] tabular-nums">{saturatePct}%</span>
            </div>
            <input
              aria-label="Color Crispness"
              type="range"
              min={85}
              max={135}
              value={saturatePct}
              onChange={(e) => setSaturatePct(Number(e.target.value))}
              className="w-full accent-[#D4AF37]"
            />
          </div>

          <div className="space-y-3 border-t border-white/10 pt-4 text-xs">
            <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
              <Volume2 className="h-3.5 w-3.5" />
              <span>Audio Vocal DSP Chain</span>
            </div>

            <div className="flex items-center justify-between text-[#FAFAFA]">
              <span>Studio Mic Gain</span>
              <span className="font-mono text-emerald-400 tabular-nums">{micGain.toFixed(2)}x</span>
            </div>
            <input
              aria-label="Studio Mic Gain"
              type="range"
              min={0.6}
              max={2.2}
              step={0.05}
              value={micGain}
              onChange={(e) => setMicGain(Number(e.target.value))}
              className="w-full accent-emerald-400"
            />

            <div className="flex items-center justify-between text-[#FAFAFA]">
              <span>Vocal Presence Clarity (3.4 kHz)</span>
              <span className="font-mono text-emerald-400 tabular-nums">+{vocalPresenceDb} dB</span>
            </div>
            <input
              aria-label="Vocal Presence Clarity"
              type="range"
              min={0}
              max={8}
              step={0.5}
              value={vocalPresenceDb}
              onChange={(e) => setVocalPresenceDb(Number(e.target.value))}
              className="w-full accent-emerald-400"
            />

            <div className="flex items-center justify-between text-[#FAFAFA]">
              <span>Studio High-Def Air (10 kHz)</span>
              <span className="font-mono text-emerald-400 tabular-nums">+{audioAirDb} dB</span>
            </div>
            <input
              aria-label="Studio High-Def Air"
              type="range"
              min={0}
              max={6}
              step={0.5}
              value={audioAirDb}
              onChange={(e) => setAudioAirDb(Number(e.target.value))}
              className="w-full accent-emerald-400"
            />

            <label className="flex items-center justify-between gap-2 pt-1 text-[#D4D4D8] cursor-pointer">
              <span>5K Supersampled Master Canvas</span>
              <input
                type="checkbox"
                checked={supersample5k}
                disabled={recordingState !== 'idle'}
                onChange={(e) => setSupersample5k(e.target.checked)}
                className="accent-[#D4AF37]"
              />
            </label>

            <label className="flex items-center justify-between gap-2 text-[#D4D4D8] cursor-pointer">
              <span>85 Hz Rumble &amp; Hum Filter</span>
              <input
                type="checkbox"
                checked={noiseGateOn}
                onChange={(e) => setNoiseGateOn(e.target.checked)}
                className="accent-[#D4AF37]"
              />
            </label>

            <label className="flex items-center justify-between gap-2 text-[#D4D4D8] cursor-pointer">
              <span>Embed Live Broadcast Lower-Third</span>
              <input
                type="checkbox"
                checked={burnLowerThird}
                onChange={(e) => setBurnLowerThird(e.target.checked)}
                className="accent-[#D4AF37]"
              />
            </label>

            {burnLowerThird && (
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[#A1A1AA]">Banner Accent</span>
                <div className="inline-flex gap-1">
                  {(
                    [
                      { id: 'gold', label: 'Gold' },
                      { id: 'crimson', label: 'On-Air' },
                      { id: 'emerald', label: 'Live' },
                    ] as const
                  ).map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => setLowerThirdTheme(th.id)}
                      className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                        lowerThirdTheme === th.id
                          ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                          : 'border border-white/15 text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {th.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
