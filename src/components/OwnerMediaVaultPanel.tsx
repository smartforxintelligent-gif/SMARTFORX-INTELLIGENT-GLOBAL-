import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  Circle,
  Download,
  Film,
  HardDrive,
  Loader2,
  Mic,
  MicOff,
  Power,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
  Video,
  Volume2,
  AlertCircle,
} from 'lucide-react';
import type {
  CctvCameraChannel,
  OwnerMediaItem,
  OwnerMediaKind,
  OwnerMediaVaultSettings,
} from '../types';
import { pickSupportedRecordingMime } from '../utils/biometricAndVoice';

interface OwnerMediaVaultPanelProps {
  boardToken: string;
  onBackToLiveFeed?: () => void;
}

interface VaultStats {
  totalCount: number;
  videoCount: number;
  audioCount: number;
  totalBytes: number;
  maxBytesPerClip: number;
}

interface PendingRecording {
  blob: Blob;
  url: string;
  kind: OwnerMediaKind;
  mimeType: string;
  durationSec: number;
  hasVideoTrack: boolean;
  hasAudioTrack: boolean;
  defaultTitle: string;
}

const MAX_BYTES_FALLBACK = 25 * 1024 * 1024;

const CHANNEL_OPTIONS: { value: CctvCameraChannel; label: string }[] = [
  { value: 'CAM-01-OVERVIEW', label: 'CAM-01 · Overview & Solutions' },
  { value: 'CAM-02-MALL', label: 'CAM-02 · Market Hub Mall' },
  { value: 'CAM-03-OMNI', label: 'CAM-03 · OMNI CORE & Lab' },
  { value: 'CAM-04-HOSPITAL', label: 'CAM-04 · Smart Hospital' },
  { value: 'CAM-05-CHURCH', label: 'CAM-05 · Church Sanctuary' },
  { value: 'CAM-06-BROADCAST', label: 'CAM-06 · Broadcast 5K Studio' },
  { value: 'CAM-07-BAND', label: 'CAM-07 · Band Studio Stage' },
  { value: 'CAM-08-SECURITY', label: 'CAM-08 · Security & WAF Grid' },
];

const SUPPORTED_UPLOAD_ACCEPT =
  'video/webm,video/mp4,video/quicktime,audio/webm,audio/mp4,audio/mpeg,audio/mp3,audio/wav,audio/ogg';

const ALLOWED_MIME_SET = new Set([
  'video/webm',
  'video/mp4',
  'video/quicktime',
  'audio/webm',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
]);

function pickSupportedVideoRecordingMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate)) return candidate;
  }
  return '';
}

function normalizeMime(raw: string, fallbackKind: OwnerMediaKind): string {
  const base = raw.split(';')[0]?.trim().toLowerCase() || '';
  if (base && ALLOWED_MIME_SET.has(base)) return base;
  return fallbackKind === 'video' ? 'video/webm' : 'audio/webm';
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.round(sec || 0));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function formatTimestamp(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function extensionForMime(mime: string, kind: OwnerMediaKind): string {
  if (mime.includes('mp4')) return kind === 'video' ? '.mp4' : '.m4a';
  if (mime.includes('quicktime')) return '.mov';
  if (mime.includes('mpeg') || mime.includes('mp3')) return '.mp3';
  if (mime.includes('wav')) return '.wav';
  if (mime.includes('ogg')) return '.ogg';
  if (mime.includes('m4a')) return '.m4a';
  return '.webm';
}

export default function OwnerMediaVaultPanel({
  boardToken,
  onBackToLiveFeed,
}: OwnerMediaVaultPanelProps) {
  const [items, setItems] = useState<OwnerMediaItem[]>([]);
  const [settings, setSettings] = useState<OwnerMediaVaultSettings>({
    cameraEnabled: false,
    audioEnabled: false,
    autoSaveRecordings: true,
    defaultChannel: 'CAM-01-OVERVIEW',
    updatedAt: '',
  });
  const [stats, setStats] = useState<VaultStats>({
    totalCount: 0,
    videoCount: 0,
    audioCount: 0,
    totalBytes: 0,
    maxBytesPerClip: MAX_BYTES_FALLBACK,
  });

  const [loadingVault, setLoadingVault] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  // Live Owner local device state
  const [liveCameraActive, setLiveCameraActive] = useState(false);
  const [liveAudioActive, setLiveAudioActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [deviceBusy, setDeviceBusy] = useState(false);

  // Recording state
  const [recordingMode, setRecordingMode] = useState<OwnerMediaKind | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingTitle, setRecordingTitle] = useState('');
  const [recordingNotes, setRecordingNotes] = useState('');
  const [pendingRecording, setPendingRecording] = useState<PendingRecording | null>(null);

  // Library viewer state
  const [kindFilter, setKindFilter] = useState<'all' | OwnerMediaKind>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [playerUrl, setPlayerUrl] = useState<string | null>(null);
  const [playerLoading, setPlayerLoading] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Refs for cleanup
  const streamRef = useRef<MediaStream | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRafRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartMsRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUrlRef = useRef<string | null>(null);
  const playerUrlRef = useRef<string | null>(null);

  const stopMicMeter = useCallback(() => {
    if (analyserRafRef.current !== null) {
      cancelAnimationFrame(analyserRafRef.current);
      analyserRafRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        void audioCtxRef.current.close();
      } catch {
        // ignore close errors
      }
      audioCtxRef.current = null;
    }
    setMicLevel(0);
  }, []);

  const startMicMeter = useCallback(
    (stream: MediaStream) => {
      stopMicMeter();
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) return;
      try {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return;
        const ctx = new AudioCtor();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i += 1) {
            sum += data[i];
          }
          const avg = sum / Math.max(1, data.length);
          setMicLevel(Math.min(100, Math.round((avg / 140) * 100)));
          analyserRafRef.current = requestAnimationFrame(tick);
        };
        analyserRafRef.current = requestAnimationFrame(tick);
      } catch {
        setMicLevel(0);
      }
    },
    [stopMicMeter],
  );

  const stopRecordTimer = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
  }, []);

  const stopAllLiveTracks = useCallback(() => {
    stopMicMeter();
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    stopRecordTimer();
    setRecordingMode(null);
    setRecordingSeconds(0);

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (previewVideoRef.current) {
      previewVideoRef.current.srcObject = null;
    }
    setLiveCameraActive(false);
    setLiveAudioActive(false);
  }, [stopMicMeter, stopRecordTimer]);

  const attachPreviewStream = useCallback((stream: MediaStream | null) => {
    const videoEl = previewVideoRef.current;
    if (!videoEl) return;
    if (stream && stream.getVideoTracks().length > 0) {
      videoEl.srcObject = stream;
      void videoEl.play().catch(() => {
        // browser may defer play briefly
      });
    } else {
      videoEl.srcObject = null;
    }
  }, []);

  const fetchVault = useCallback(async () => {
    if (!boardToken) return;
    setLoadingVault(true);
    try {
      const res = await fetch('/api/owner/media-vault', {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setNotice({ tone: 'err', text: err.error || 'Could not load Owner Media Vault.' });
        return;
      }
      const data = (await res.json()) as {
        items?: OwnerMediaItem[];
        settings?: OwnerMediaVaultSettings;
        stats?: VaultStats;
      };
      const nextItems = Array.isArray(data.items) ? data.items : [];
      setItems(nextItems);
      if (data.settings) setSettings(data.settings);
      if (data.stats) setStats(data.stats);
      setSelectedId((prev) => {
        if (prev && nextItems.some((item) => item.id === prev)) return prev;
        return nextItems[0]?.id ?? null;
      });
    } catch {
      setNotice({ tone: 'err', text: 'Network error while loading Owner Media Vault.' });
    } finally {
      setLoadingVault(false);
    }
  }, [boardToken]);

  useEffect(() => {
    void fetchVault();
  }, [fetchVault]);

  // Attach preview element when liveCameraActive flips true
  useEffect(() => {
    if (liveCameraActive && streamRef.current) {
      attachPreviewStream(streamRef.current);
    }
  }, [liveCameraActive, attachPreviewStream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAllLiveTracks();
      if (pendingUrlRef.current) {
        URL.revokeObjectURL(pendingUrlRef.current);
        pendingUrlRef.current = null;
      }
      if (playerUrlRef.current) {
        URL.revokeObjectURL(playerUrlRef.current);
        playerUrlRef.current = null;
      }
    };
  }, [stopAllLiveTracks]);

  const persistSettings = useCallback(
    async (patch: Partial<Pick<OwnerMediaVaultSettings, 'cameraEnabled' | 'audioEnabled' | 'autoSaveRecordings' | 'defaultChannel'>>) => {
      if (!boardToken) return;
      setSavingSettings(true);
      try {
        const res = await fetch('/api/owner/media-vault/settings', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${boardToken}`,
          },
          body: JSON.stringify(patch),
        });
        if (res.ok) {
          const data = (await res.json()) as { settings?: OwnerMediaVaultSettings };
          if (data.settings) setSettings(data.settings);
        }
      } catch {
        // local state stays accurate for UX
      } finally {
        setSavingSettings(false);
      }
    },
    [boardToken],
  );

  const applyDeviceState = useCallback(
    async (wantCamera: boolean, wantAudio: boolean) => {
      setDeviceBusy(true);
      setNotice(null);

      try {
        if (!wantCamera && !wantAudio) {
          stopAllLiveTracks();
          setSettings((prev) => ({ ...prev, cameraEnabled: false, audioEnabled: false }));
          await persistSettings({ cameraEnabled: false, audioEnabled: false });
          setNotice({ tone: 'ok', text: 'Camera and audio are now OFF. All local tracks released.' });
          return;
        }

        if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
          setNotice({
            tone: 'err',
            text: 'Your browser does not support camera/microphone capture in this context. You can still upload videos and audios below.',
          });
          return;
        }

        // Stop existing stream cleanly before requesting updated constraints
        stopAllLiveTracks();

        const stream = await navigator.mediaDevices.getUserMedia({
          video: wantCamera ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
          audio: wantAudio ? { echoCancellation: true, noiseSuppression: true } : false,
        });

        streamRef.current = stream;
        const hasVideo = stream.getVideoTracks().length > 0;
        const hasAudio = stream.getAudioTracks().length > 0;

        setLiveCameraActive(hasVideo);
        setLiveAudioActive(hasAudio);
        attachPreviewStream(stream);
        if (hasAudio) {
          startMicMeter(stream);
        } else {
          stopMicMeter();
        }

        setSettings((prev) => ({ ...prev, cameraEnabled: hasVideo, audioEnabled: hasAudio }));
        await persistSettings({ cameraEnabled: hasVideo, audioEnabled: hasAudio });

        const label =
          hasVideo && hasAudio
            ? 'Camera + Audio are now LIVE.'
            : hasVideo
              ? 'Camera is LIVE (Audio OFF).'
              : 'Audio / Microphone is LIVE (Camera OFF).';
        setNotice({ tone: 'ok', text: `${label} Only your explicit Owner session can record.` });
      } catch (err) {
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Permission denied. Please allow camera/microphone access in your browser prompt to turn them ON.'
            : err instanceof Error && err.name === 'NotFoundError'
              ? 'No camera or microphone device was detected on this machine.'
              : 'Could not start camera/audio device. You can still upload existing video or audio files to the vault.';
        setNotice({ tone: 'warn', text: msg });
        setLiveCameraActive(false);
        setLiveAudioActive(false);
      } finally {
        setDeviceBusy(false);
      }
    },
    [attachPreviewStream, persistSettings, startMicMeter, stopAllLiveTracks, stopMicMeter],
  );

  const handleToggleMaster = () => {
    const anyOn = liveCameraActive || liveAudioActive;
    void applyDeviceState(!anyOn, !anyOn);
  };

  const handleToggleCamera = () => {
    void applyDeviceState(!liveCameraActive, liveAudioActive);
  };

  const handleToggleAudio = () => {
    void applyDeviceState(liveCameraActive, !liveAudioActive);
  };

  const uploadMediaBlob = useCallback(
    async (payload: {
      blob: Blob;
      kind: OwnerMediaKind;
      title: string;
      notes: string;
      channel: CctvCameraChannel;
      durationSec: number;
      hasVideoTrack: boolean;
      hasAudioTrack: boolean;
      source: 'live-capture' | 'upload';
    }) => {
      if (!boardToken) return false;
      const maxBytes = stats.maxBytesPerClip || MAX_BYTES_FALLBACK;
      if (payload.blob.size > maxBytes) {
        setNotice({
          tone: 'err',
          text: `File is ${formatBytes(payload.blob.size)}, which exceeds the ${formatBytes(maxBytes)} per-clip limit.`,
        });
        return false;
      }
      if (payload.blob.size < 16) {
        setNotice({ tone: 'err', text: 'Recording is empty or too short to save.' });
        return false;
      }

      const normalizedMime = normalizeMime(payload.blob.type, payload.kind);
      setUploading(true);
      try {
        const res = await fetch('/api/owner/media-vault/upload', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${boardToken}`,
            'Content-Type': normalizedMime,
            'X-Media-Mime': normalizedMime,
            'X-Media-Kind': payload.kind,
            'X-Media-Title': encodeURIComponent(payload.title.trim()),
            'X-Media-Notes': encodeURIComponent(payload.notes.trim()),
            'X-Media-Channel': payload.channel,
            'X-Media-Duration': String(Math.max(0, Math.round(payload.durationSec))),
            'X-Media-Has-Video': String(payload.hasVideoTrack),
            'X-Media-Has-Audio': String(payload.hasAudioTrack),
            'X-Media-Source': payload.source,
          },
          body: payload.blob,
        });

        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          item?: OwnerMediaItem;
          error?: string;
        };
        if (!res.ok || !data.item) {
          setNotice({ tone: 'err', text: data.error || 'Failed to save recording to backend vault.' });
          return false;
        }

        const saved = data.item;
        setItems((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
        setStats((prev) => ({
          ...prev,
          totalCount: prev.totalCount + 1,
          videoCount: prev.videoCount + (saved.kind === 'video' ? 1 : 0),
          audioCount: prev.audioCount + (saved.kind === 'audio' ? 1 : 0),
          totalBytes: prev.totalBytes + saved.sizeBytes,
        }));
        setSelectedId(saved.id);
        setRecordingTitle('');
        setRecordingNotes('');
        setNotice({
          tone: 'ok',
          text: `Saved ${saved.kind === 'video' ? 'video' : 'audio'} "${saved.title}" (${formatBytes(saved.sizeBytes)}) to the Owner Backend Vault.`,
        });
        return true;
      } catch {
        setNotice({ tone: 'err', text: 'Upload failed due to a network error.' });
        return false;
      } finally {
        setUploading(false);
      }
    },
    [boardToken, stats.maxBytesPerClip],
  );

  const handleDiscardPending = useCallback(() => {
    if (pendingUrlRef.current) {
      URL.revokeObjectURL(pendingUrlRef.current);
      pendingUrlRef.current = null;
    }
    setPendingRecording(null);
  }, []);

  const handleStartRecording = async (mode: OwnerMediaKind) => {
    if (recordingMode || uploading) return;
    setNotice(null);

    if (typeof MediaRecorder === 'undefined') {
      setNotice({
        tone: 'err',
        text: 'MediaRecorder is unavailable in this browser. Please use Upload Video / Audio File instead.',
      });
      return;
    }

    let activeStream = streamRef.current;

    // Ensure required tracks exist
    const needVideo = mode === 'video';
    const hasVideo = Boolean(activeStream && activeStream.getVideoTracks().length > 0);
    const hasAudio = Boolean(activeStream && activeStream.getAudioTracks().length > 0);

    if ((needVideo && !hasVideo) || (!needVideo && !hasAudio)) {
      await applyDeviceState(needVideo ? true : liveCameraActive, true);
      activeStream = streamRef.current;
    }

    if (!activeStream) return;

    const recordStream = new MediaStream();
    if (mode === 'video') {
      activeStream.getVideoTracks().forEach((t) => recordStream.addTrack(t));
      activeStream.getAudioTracks().forEach((t) => recordStream.addTrack(t));
    } else {
      activeStream.getAudioTracks().forEach((t) => recordStream.addTrack(t));
    }

    if (recordStream.getTracks().length === 0) {
      setNotice({ tone: 'warn', text: `Turn on the ${mode === 'video' ? 'camera' : 'microphone'} before recording.` });
      return;
    }

    const mimeCandidate = mode === 'video' ? pickSupportedVideoRecordingMime() : pickSupportedRecordingMime();
    try {
      const recorder = mimeCandidate
        ? new MediaRecorder(recordStream, { mimeType: mimeCandidate })
        : new MediaRecorder(recordStream);

      recordedChunksRef.current = [];
      recordStartMsRef.current = Date.now();
      setRecordingSeconds(0);
      setRecordingMode(mode);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        stopRecordTimer();
        const elapsedSec = Math.max(1, Math.round((Date.now() - recordStartMsRef.current) / 1000));
        const rawMime = recorder.mimeType || mimeCandidate || (mode === 'video' ? 'video/webm' : 'audio/webm');
        const normalizedMime = normalizeMime(rawMime, mode);
        const blob = new Blob(recordedChunksRef.current, { type: normalizedMime });
        recordedChunksRef.current = [];
        setRecordingMode(null);
        setRecordingSeconds(0);

        if (blob.size < 16) return;

        const hasV = mode === 'video' && recordStream.getVideoTracks().length > 0;
        const hasA = recordStream.getAudioTracks().length > 0;
        const fallbackTitle = `${mode === 'video' ? 'Camera Video' : 'Audio Recording'} · ${new Date().toLocaleTimeString()}`;
        const chosenTitle = recordingTitle.trim() || fallbackTitle;

        if (settings.autoSaveRecordings) {
          void uploadMediaBlob({
            blob,
            kind: mode,
            title: chosenTitle,
            notes: recordingNotes,
            channel: settings.defaultChannel,
            durationSec: elapsedSec,
            hasVideoTrack: hasV,
            hasAudioTrack: hasA,
            source: 'live-capture',
          });
        } else {
          handleDiscardPending();
          const url = URL.createObjectURL(blob);
          pendingUrlRef.current = url;
          setPendingRecording({
            blob,
            url,
            kind: mode,
            mimeType: normalizedMime,
            durationSec: elapsedSec,
            hasVideoTrack: hasV,
            hasAudioTrack: hasA,
            defaultTitle: chosenTitle,
          });
          setNotice({ tone: 'ok', text: 'Recording ready for review. Click "Save to Backend Vault" to store it.' });
        }
      };

      recorderRef.current = recorder;
      recorder.start(500);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds(Math.floor((Date.now() - recordStartMsRef.current) / 1000));
      }, 250);
    } catch {
      setRecordingMode(null);
      setNotice({ tone: 'err', text: 'Unable to start MediaRecorder for the selected device.' });
    }
  };

  const handleStopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handleSavePending = async () => {
    if (!pendingRecording) return;
    const ok = await uploadMediaBlob({
      blob: pendingRecording.blob,
      kind: pendingRecording.kind,
      title: recordingTitle.trim() || pendingRecording.defaultTitle,
      notes: recordingNotes,
      channel: settings.defaultChannel,
      durationSec: pendingRecording.durationSec,
      hasVideoTrack: pendingRecording.hasVideoTrack,
      hasAudioTrack: pendingRecording.hasAudioTrack,
      source: 'live-capture',
    });
    if (ok) {
      handleDiscardPending();
    }
  };

  const handleUploadFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const rawMime = (file.type || '').split(';')[0]?.trim().toLowerCase() || '';
    const isVideo = rawMime.startsWith('video/') || /\.(webm|mp4|mov)$/i.test(file.name);
    const isAudio = rawMime.startsWith('audio/') || /\.(mp3|wav|m4a|ogg)$/i.test(file.name);
    if (!isVideo && !isAudio) {
      setNotice({
        tone: 'err',
        text: 'Unsupported file type. Upload WebM, MP4, MOV, M4A, MP3, WAV, or OGG files.',
      });
      return;
    }

    const kind: OwnerMediaKind = rawMime.startsWith('audio/') || (!rawMime.startsWith('video/') && isAudio) ? 'audio' : 'video';
    const guessedMime =
      rawMime && ALLOWED_MIME_SET.has(rawMime)
        ? rawMime
        : /\.mp4$/i.test(file.name)
          ? 'video/mp4'
          : /\.mov$/i.test(file.name)
            ? 'video/quicktime'
            : /\.m4a$/i.test(file.name)
              ? 'audio/mp4'
              : /\.mp3$/i.test(file.name)
                ? 'audio/mpeg'
                : /\.wav$/i.test(file.name)
                  ? 'audio/wav'
                  : /\.ogg$/i.test(file.name)
                    ? 'audio/ogg'
                    : kind === 'video'
                      ? 'video/webm'
                      : 'audio/webm';

    const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 120);
    const typedBlob = new Blob([file], { type: guessedMime });

    await uploadMediaBlob({
      blob: typedBlob,
      kind,
      title: recordingTitle.trim() || cleanName || `Uploaded ${kind}`,
      notes: recordingNotes || `Uploaded file: ${file.name}`,
      channel: settings.defaultChannel,
      durationSec: 0,
      hasVideoTrack: kind === 'video',
      hasAudioTrack: true,
      source: 'upload',
    });
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q) ||
        item.cameraChannel.toLowerCase().includes(q) ||
        item.recordedBy.toLowerCase().includes(q)
      );
    });
  }, [items, kindFilter, searchQuery]);

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) ?? null,
    [items, selectedId],
  );

  // Authenticated blob fetch for selected video/audio playback (keeps Owner token out of URLs)
  useEffect(() => {
    let cancelled = false;
    if (playerUrlRef.current) {
      URL.revokeObjectURL(playerUrlRef.current);
      playerUrlRef.current = null;
    }
    setPlayerUrl(null);
    setPlayerError(null);

    if (!selectedItem || !boardToken) {
      setPlayerLoading(false);
      return;
    }

    setPlayerLoading(true);
    void (async () => {
      try {
        const res = await fetch(`/api/owner/media-vault/files/${encodeURIComponent(selectedItem.id)}`, {
          headers: { Authorization: `Bearer ${boardToken}` },
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          if (!cancelled) {
            setPlayerError(data.error || 'Could not load this recording from the backend vault.');
          }
          return;
        }
        const blob = await res.blob();
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        playerUrlRef.current = url;
        setPlayerUrl(url);
      } catch {
        if (!cancelled) {
          setPlayerError('Network error while streaming this recording.');
        }
      } finally {
        if (!cancelled) setPlayerLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedItem, boardToken]);

  const handleDownloadSelected = () => {
    if (!selectedItem || !playerUrl) return;
    const safeSlug = selectedItem.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60);
    const link = document.createElement('a');
    link.href = playerUrl;
    link.download = `${safeSlug || selectedItem.id}${extensionForMime(selectedItem.mimeType, selectedItem.kind)}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDeleteItem = async (item: OwnerMediaItem) => {
    if (!boardToken || deletingId) return;
    setDeletingId(item.id);
    try {
      const res = await fetch(`/api/owner/media-vault/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setNotice({ tone: 'err', text: data.error || 'Failed to delete recording.' });
        return;
      }
      setItems((prev) => {
        const remaining = prev.filter((entry) => entry.id !== item.id);
        if (selectedId === item.id) {
          setSelectedId(remaining[0]?.id ?? null);
        }
        return remaining;
      });
      setStats((prev) => ({
        ...prev,
        totalCount: Math.max(0, prev.totalCount - 1),
        videoCount: Math.max(0, prev.videoCount - (item.kind === 'video' ? 1 : 0)),
        audioCount: Math.max(0, prev.audioCount - (item.kind === 'audio' ? 1 : 0)),
        totalBytes: Math.max(0, prev.totalBytes - item.sizeBytes),
      }));
      setConfirmDeleteId(null);
      setNotice({ tone: 'ok', text: `Deleted "${item.title}" from the Owner Backend Vault.` });
    } catch {
      setNotice({ tone: 'err', text: 'Network error while deleting recording.' });
    } finally {
      setDeletingId(null);
    }
  };

  const masterLive = liveCameraActive || liveAudioActive;

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-[#D4AF37]/35 bg-[#0C0E14] p-5 shadow-[0_0_32px_rgba(212,175,55,0.08)] space-y-5">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FCD34D]">
                <Film className="h-3.5 w-3.5" />
                <span>Private Owner Media Vault</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Owner Sign-In Required · Consent Capture</span>
              </span>
            </div>
            <h3 className="font-display text-xl font-bold text-[#FAFAFA]">
              Backend Videos, Audios &amp; Camera / Mic ON-OFF Studio
            </h3>
            <p className="text-xs text-[#CBD5E1] max-w-3xl">
              View, play, upload, download, and delete private videos and audio recordings stored securely on the backend. Turn your own studio camera and microphone ON or OFF anytime — visitors are never secretly recorded.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onBackToLiveFeed && (
              <button
                type="button"
                onClick={onBackToLiveFeed}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#11131C] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/60 hover:text-white whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to CCTV Wall</span>
              </button>
            )}
            <button
              type="button"
              disabled={loadingVault}
              onClick={() => void fetchVault()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#11131C] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]/60 disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#D4AF37] ${loadingVault ? 'animate-spin' : ''}`} />
              <span>Refresh Vault</span>
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#11131C] p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-medium text-[#94A3B8]">
              <HardDrive className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Total Clips</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-[#FAFAFA] tabular-nums">{stats.totalCount}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#11131C] p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-medium text-[#94A3B8]">
              <Video className="h-3.5 w-3.5 text-sky-400" />
              <span>Saved Videos</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-[#FAFAFA] tabular-nums">{stats.videoCount}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#11131C] p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-medium text-[#94A3B8]">
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>Saved Audios</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-[#FAFAFA] tabular-nums">{stats.audioCount}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#11131C] p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-medium text-[#94A3B8]">
              <Save className="h-3.5 w-3.5 text-amber-300" />
              <span>Vault Storage</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-[#FAFAFA] tabular-nums">{formatBytes(stats.totalBytes)}</p>
          </div>
        </div>

        {/* Status Notice */}
        {notice && (
          <div
            role="status"
            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
              notice.tone === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                : notice.tone === 'warn'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-100'
                  : 'border-red-500/45 bg-red-500/10 text-red-100'
            }`}
          >
            {notice.tone === 'ok' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            ) : (
              <AlertCircle className={`mt-0.5 h-4 w-4 shrink-0 ${notice.tone === 'warn' ? 'text-amber-300' : 'text-red-300'}`} />
            )}
            <span className="flex-1">{notice.text}</span>
          </div>
        )}
      </section>

      {/* Camera & Audio Control Deck */}
      <section
        aria-label="Camera and Audio ON/OFF Controls"
        className="rounded-2xl border border-white/10 bg-[#0C0E14] p-5 space-y-5"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center border-b border-white/10 pb-4">
          <div>
            <h4 className="font-display text-base font-bold text-[#FAFAFA]">
              Camera &amp; Audio ON / OFF Control Deck
            </h4>
            <p className="text-xs text-[#94A3B8]">
              Toggle your local camera and microphone together or independently, monitor mic level, and record straight into the backend vault.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={deviceBusy}
              onClick={handleToggleMaster}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap disabled:opacity-60 ${
                masterLive
                  ? 'border border-red-500/50 bg-red-500/15 text-red-100 hover:bg-red-500/25'
                  : 'bg-[#D4AF37] text-[#09090B] hover:bg-[#E0BE4A]'
              }`}
            >
              {deviceBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Power className="h-3.5 w-3.5" />}
              <span>{masterLive ? 'Turn OFF Camera + Audio' : 'Turn ON Camera + Audio'}</span>
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left: Live Preview & Mic Level */}
          <div className="lg:col-span-6 space-y-3">
            <div className="relative aspect-video overflow-hidden rounded-xl border border-white/10 bg-[#050609] flex items-center justify-center">
              <video
                ref={previewVideoRef}
                muted
                playsInline
                autoPlay
                className={`h-full w-full object-cover ${liveCameraActive ? 'block' : 'hidden'}`}
              />
              {!liveCameraActive && (
                <div className="flex flex-col items-center justify-center gap-2 px-6 text-center">
                  {liveAudioActive ? (
                    <>
                      <Mic className="h-9 w-9 text-emerald-400" />
                      <p className="text-sm font-semibold text-[#FAFAFA]">Audio Microphone LIVE (Camera OFF)</p>
                      <p className="text-[11px] text-[#94A3B8]">
                        Your camera is turned off. Speak into your mic and click &ldquo;Record Audio Only&rdquo; when ready.
                      </p>
                    </>
                  ) : (
                    <>
                      <CameraOff className="h-9 w-9 text-[#64748B]" />
                      <p className="text-sm font-semibold text-[#CBD5E1]">Camera &amp; Audio are OFF</p>
                      <p className="text-[11px] text-[#64748B]">
                        Press &ldquo;Turn ON Camera + Audio&rdquo; or use the individual switches to start your local Owner studio feed.
                      </p>
                    </>
                  )}
                </div>
              )}

              {/* Live status indicator inside preview */}
              <div className="absolute left-3 top-3 flex items-center gap-2">
                {recordingMode ? (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-red-600/90 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                    <Circle className="h-2.5 w-2.5 fill-current animate-pulse" />
                    <span>REC {recordingMode.toUpperCase()} · {formatDuration(recordingSeconds)}</span>
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                      masterLive
                        ? 'bg-emerald-950/85 border border-emerald-500/40 text-emerald-200'
                        : 'bg-black/70 border border-white/15 text-[#94A3B8]'
                    }`}
                  >
                    <span>{liveCameraActive && liveAudioActive ? 'CAM + MIC LIVE' : liveCameraActive ? 'CAM LIVE' : liveAudioActive ? 'MIC LIVE' : 'STANDBY'}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Mic Level Meter */}
            <div className="rounded-xl border border-white/10 bg-[#11131C] px-3.5 py-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#CBD5E1]">
                  {liveAudioActive ? (
                    <Mic className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <MicOff className="h-3.5 w-3.5 text-[#64748B]" />
                  )}
                  <span>Microphone Input Level</span>
                </span>
                <span className="font-mono text-[#94A3B8] tabular-nums">
                  {liveAudioActive ? `${micLevel}%` : 'OFF'}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-100 ${
                    micLevel > 75 ? 'bg-red-400' : micLevel > 45 ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${liveAudioActive ? micLevel : 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: Switches, Recording Actions & File Upload */}
          <div className="lg:col-span-6 space-y-4">
            {/* Separate Camera & Audio Toggles */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={deviceBusy}
                onClick={handleToggleCamera}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                  liveCameraActive
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-100'
                    : 'border-white/15 bg-[#11131C] text-[#CBD5E1] hover:border-[#D4AF37]/50'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {liveCameraActive ? (
                    <Camera className="h-4 w-4 text-emerald-300" />
                  ) : (
                    <CameraOff className="h-4 w-4 text-[#94A3B8]" />
                  )}
                  <div>
                    <p className="text-xs font-semibold">Camera Video</p>
                    <p className="text-[10px] opacity-80">Saved pref: {settings.cameraEnabled ? 'ON' : 'OFF'}</p>
                  </div>
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                    liveCameraActive ? 'bg-emerald-500/25 text-emerald-200' : 'bg-white/10 text-[#94A3B8]'
                  }`}
                >
                  {liveCameraActive ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                disabled={deviceBusy}
                onClick={handleToggleAudio}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                  liveAudioActive
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-100'
                    : 'border-white/15 bg-[#11131C] text-[#CBD5E1] hover:border-[#D4AF37]/50'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {liveAudioActive ? (
                    <Mic className="h-4 w-4 text-emerald-300" />
                  ) : (
                    <MicOff className="h-4 w-4 text-[#94A3B8]" />
                  )}
                  <div>
                    <p className="text-xs font-semibold">Audio / Mic</p>
                    <p className="text-[10px] opacity-80">Saved pref: {settings.audioEnabled ? 'ON' : 'OFF'}</p>
                  </div>
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                    liveAudioActive ? 'bg-emerald-500/25 text-emerald-200' : 'bg-white/10 text-[#94A3B8]'
                  }`}
                >
                  {liveAudioActive ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>

            {/* Metadata & Channel Settings */}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-[11px] text-[#CBD5E1]">
                <span>Recording / Clip Title (optional)</span>
                <input
                  type="text"
                  maxLength={120}
                  value={recordingTitle}
                  onChange={(e) => setRecordingTitle(e.target.value)}
                  placeholder="e.g. Executive Briefing Check"
                  className="w-full rounded-lg border border-white/15 bg-[#11131C] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#64748B] focus:border-[#D4AF37]/60 focus:outline-none"
                />
              </label>
              <label className="block space-y-1 text-[11px] text-[#CBD5E1]">
                <span>Assigned Camera Channel</span>
                <select
                  value={settings.defaultChannel}
                  disabled={savingSettings}
                  onChange={(e) => {
                    const nextCh = e.target.value as CctvCameraChannel;
                    setSettings((prev) => ({ ...prev, defaultChannel: nextCh }));
                    void persistSettings({ defaultChannel: nextCh });
                  }}
                  className="w-full rounded-lg border border-white/15 bg-[#11131C] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37]/60 focus:outline-none"
                >
                  {CHANNEL_OPTIONS.map((ch) => (
                    <option key={ch.value} value={ch.value}>
                      {ch.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-[11px] text-[#CBD5E1]">
              <span>Notes (optional)</span>
              <input
                type="text"
                maxLength={360}
                value={recordingNotes}
                onChange={(e) => setRecordingNotes(e.target.value)}
                placeholder="Context for this video or audio clip..."
                className="w-full rounded-lg border border-white/15 bg-[#11131C] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#64748B] focus:border-[#D4AF37]/60 focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={settings.autoSaveRecordings}
                disabled={savingSettings}
                onChange={(e) => {
                  const nextVal = e.target.checked;
                  setSettings((prev) => ({ ...prev, autoSaveRecordings: nextVal }));
                  void persistSettings({ autoSaveRecordings: nextVal });
                }}
                className="h-4 w-4 accent-[#D4AF37]"
              />
              <span>Automatically save finished recordings directly to the Backend Vault</span>
            </label>

            {/* Record & Upload Action Bar */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {recordingMode ? (
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500 whitespace-nowrap"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Stop Recording ({formatDuration(recordingSeconds)})</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={uploading || deviceBusy}
                    onClick={() => void handleStartRecording('video')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-[#050609] hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap"
                  >
                    <Video className="h-3.5 w-3.5" />
                    <span>Record Video + Audio</span>
                  </button>
                  <button
                    type="button"
                    disabled={uploading || deviceBusy}
                    onClick={() => void handleStartRecording('audio')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-[#050609] hover:bg-emerald-400 disabled:opacity-60 whitespace-nowrap"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    <span>Record Audio Only</span>
                  </button>
                </>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept={SUPPORTED_UPLOAD_ACCEPT}
                className="hidden"
                onChange={(e) => void handleUploadFileChange(e)}
              />
              <button
                type="button"
                disabled={uploading || Boolean(recordingMode)}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#11131C] px-3.5 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]/60 disabled:opacity-60 whitespace-nowrap"
              >
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4AF37]" /> : <Upload className="h-3.5 w-3.5 text-[#D4AF37]" />}
                <span>{uploading ? 'Uploading...' : 'Upload Video / Audio'}</span>
              </button>
            </div>

            <p className="text-[10px] text-[#64748B]">
              Allowed formats: WebM, MP4, MOV, M4A, MP3, WAV, OGG · Max {formatBytes(stats.maxBytesPerClip || MAX_BYTES_FALLBACK)} per clip.
            </p>
          </div>
        </div>

        {/* Pending Unsaved Review Card */}
        {pendingRecording && (
          <div className="rounded-xl border border-[#D4AF37]/45 bg-[#11131C] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#FCD34D]">
                Ready to Save: {pendingRecording.kind === 'video' ? 'Video' : 'Audio'} Recording ({formatDuration(pendingRecording.durationSec)} · {formatBytes(pendingRecording.blob.size)})
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => void handleSavePending()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                >
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  <span>Save to Backend Vault</span>
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleDiscardPending}
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#CBD5E1] hover:border-red-400/50 hover:text-red-200"
                >
                  Discard
                </button>
              </div>
            </div>
            {pendingRecording.kind === 'video' ? (
              <video src={pendingRecording.url} controls className="max-h-72 w-full rounded-lg bg-black" />
            ) : (
              <audio src={pendingRecording.url} controls className="w-full" />
            )}
          </div>
        )}
      </section>

      {/* Saved Videos & Audios Library Viewer */}
      <section
        aria-label="Saved Videos and Audios Backend Library"
        className="rounded-2xl border border-white/10 bg-[#0C0E14] p-5 space-y-4"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'video', 'audio'] as const).map((tab) => {
              const active = kindFilter === tab;
              const label =
                tab === 'all'
                  ? `All (${items.length})`
                  : tab === 'video'
                    ? `Videos (${stats.videoCount})`
                    : `Audios (${stats.audioCount})`;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setKindFilter(tab)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#D4AF37] text-[#09090B]'
                      : 'border border-white/15 bg-[#11131C] text-[#CBD5E1] hover:border-[#D4AF37]/50'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles, notes, channels..."
              className="w-full rounded-lg border border-white/15 bg-[#11131C] pl-8 pr-3 py-1.5 text-xs text-[#FAFAFA] placeholder:text-[#64748B] focus:border-[#D4AF37]/60 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Clips List */}
          <div className="lg:col-span-5 max-h-[480px] space-y-2 overflow-y-auto pr-1">
            {loadingVault ? (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#11131C] py-12 text-xs text-[#94A3B8]">
                <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
                <span>Loading backend recordings...</span>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#11131C] px-4 py-12 text-center space-y-2">
                <Film className="mx-auto h-7 w-7 text-[#64748B]" />
                <p className="text-xs font-semibold text-[#CBD5E1]">No saved recordings match this filter yet.</p>
                <p className="text-[11px] text-[#64748B]">
                  Record a video or audio clip above, or upload an existing file to populate your private backend vault.
                </p>
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSelected = selectedItem?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setConfirmDeleteId(null);
                    }}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-[#D4AF37]/65 bg-[#D4AF37]/10'
                        : 'border-white/10 bg-[#11131C] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              item.kind === 'video'
                                ? 'bg-sky-500/20 text-sky-200'
                                : 'bg-emerald-500/20 text-emerald-200'
                            }`}
                          >
                            {item.kind === 'video' ? <Video className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                            <span>{item.kind}</span>
                          </span>
                          <span className="font-mono text-[10px] text-[#94A3B8]">{item.cameraChannel}</span>
                        </div>
                        <p className="truncate text-xs font-semibold text-[#FAFAFA]">{item.title}</p>
                        <p className="font-mono text-[10px] text-[#94A3B8] tabular-nums">
                          {formatTimestamp(item.createdAt)} · {formatBytes(item.sizeBytes)}
                          {item.durationSec > 0 ? ` · ${formatDuration(item.durationSec)}` : ''}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Authenticated Player Stage */}
          <div className="lg:col-span-7">
            {!selectedItem ? (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#11131C] p-6 text-center space-y-2">
                <Video className="h-8 w-8 text-[#64748B]" />
                <p className="text-sm font-semibold text-[#CBD5E1]">Select a Video or Audio Clip to Play</p>
                <p className="text-xs text-[#64748B]">
                  Recordings stream securely using your authenticated Owner session token.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-[#11131C] p-4 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          selectedItem.kind === 'video'
                            ? 'bg-sky-500/20 text-sky-200'
                            : 'bg-emerald-500/20 text-emerald-200'
                        }`}
                      >
                        {selectedItem.kind === 'video' ? <Video className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                        <span>{selectedItem.kind === 'video' ? 'Video Recording' : 'Audio Recording'}</span>
                      </span>
                      <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] text-[#CBD5E1]">
                        {selectedItem.source === 'upload' ? 'Uploaded File' : 'Live Capture'}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-[#FAFAFA] break-words">{selectedItem.title}</h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!playerUrl || playerLoading}
                      onClick={handleDownloadSelected}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0C0E14] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]/60 disabled:opacity-50"
                    >
                      <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
                      <span>Download</span>
                    </button>

                    {confirmDeleteId === selectedItem.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingId === selectedItem.id}
                          onClick={() => void handleDeleteItem(selectedItem)}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-60"
                        >
                          {deletingId === selectedItem.id && <Loader2 className="h-3 w-3 animate-spin" />}
                          <span>Confirm Delete</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-[#CBD5E1] hover:text-white"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(selectedItem.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-200 hover:bg-red-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Media Player */}
                <div className="overflow-hidden rounded-xl border border-white/10 bg-[#050609] min-h-[180px] flex items-center justify-center p-3">
                  {playerLoading ? (
                    <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                      <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
                      <span>Decrypting &amp; loading media stream...</span>
                    </div>
                  ) : playerError ? (
                    <div className="flex items-center gap-2 text-xs text-red-200 px-4 text-center">
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                      <span>{playerError}</span>
                    </div>
                  ) : playerUrl && selectedItem.kind === 'video' ? (
                    <video
                      key={selectedItem.id}
                      src={playerUrl}
                      controls
                      playsInline
                      className="max-h-[360px] w-full rounded-lg bg-black"
                    />
                  ) : playerUrl ? (
                    <div className="w-full space-y-4 py-6 px-3">
                      <div className="flex flex-col items-center gap-2 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/15">
                          <Volume2 className="h-7 w-7 text-emerald-300" />
                        </div>
                        <p className="text-xs font-semibold text-[#FAFAFA]">{selectedItem.title}</p>
                        <p className="font-mono text-[10px] text-[#94A3B8]">{selectedItem.mimeType}</p>
                      </div>
                      <audio key={selectedItem.id} src={playerUrl} controls className="w-full" />
                    </div>
                  ) : null}
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 gap-2.5 text-[11px] sm:grid-cols-4">
                  <div className="rounded-lg border border-white/10 bg-[#0C0E14] p-2.5">
                    <span className="text-[#64748B]">Channel</span>
                    <p className="mt-0.5 font-mono text-[#FAFAFA]">{selectedItem.cameraChannel}</p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#0C0E14] p-2.5">
                    <span className="text-[#64748B]">Size / Duration</span>
                    <p className="mt-0.5 font-mono text-[#FAFAFA] tabular-nums">
                      {formatBytes(selectedItem.sizeBytes)}
                      {selectedItem.durationSec > 0 ? ` · ${formatDuration(selectedItem.durationSec)}` : ''}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#0C0E14] p-2.5">
                    <span className="text-[#64748B]">Tracks</span>
                    <p className="mt-0.5 font-mono text-[#FAFAFA]">
                      {selectedItem.hasVideoTrack ? 'Video' : ''}{selectedItem.hasVideoTrack && selectedItem.hasAudioTrack ? ' + ' : ''}{selectedItem.hasAudioTrack ? 'Audio' : (!selectedItem.hasVideoTrack ? 'n/a' : '')}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#0C0E14] p-2.5">
                    <span className="text-[#64748B]">Recorded By</span>
                    <p className="mt-0.5 truncate text-[#FAFAFA]">{selectedItem.recordedBy}</p>
                  </div>
                </div>

                {selectedItem.notes && (
                  <p className="rounded-lg border border-white/10 bg-[#0C0E14] px-3 py-2 text-xs text-[#CBD5E1]">
                    {selectedItem.notes}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
