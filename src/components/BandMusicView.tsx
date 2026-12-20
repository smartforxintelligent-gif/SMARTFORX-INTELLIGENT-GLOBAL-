import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  Disc3,
  Download,
  ExternalLink,
  Film,
  Globe2,
  Headphones,
  Heart,
  Layers,
  MapPin,
  Mic,
  Music2,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Send,
  Settings2,
  Share2,
  ShieldCheck,
  Sliders,
  Sparkles,
  Square,
  Ticket,
  Tv,
  Video,
  Volume2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS } from '../data/smartforxData';
import type {
  AppRoute,
  BandConcertStop,
  BandPlatformCategory,
  BandPlatformChannel,
  BandProductionResponse,
  BandReleaseDispatch,
  BandReleaseFormatId,
  BandTrackItem,
  BandVoiceLayer,
  SocialBoostCampaign,
} from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { getPublicOrigin } from '../utils/publicDomain';
import { base64AudioToBlobUrl, unlockBrowserAudioGesture } from '../utils/biometricAndVoice';
import { copyToClipboardSafely, downloadCsvFile, downloadPrivateFile, generateQrDataUrl } from '../utils/qrAndExport';
import { useSiteContent } from '../utils/siteContentConfig';
import AnimatedImage, { type AnimatedImageVariant, type AnimatedOverlayMode } from './AnimatedImage';
import AnimatedNumber from './AnimatedNumber';
import LiveBroadcastRecorder from './LiveBroadcastRecorder';
import StudioEquipmentRack from './StudioEquipmentRack';
import GlobalEquipmentTechGrid from './GlobalEquipmentTechGrid';

function safeHttpUrl(url: string): string {
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // fallback below
  }
  return '#';
}

interface BandMusicViewProps {
  onNavigate: (route: AppRoute) => void;
  boardToken?: string | null;
  allowInlineEdit?: boolean;
}

const BAND_VISUAL_SUITES: {
  id: string;
  label: string;
  caption: string;
  src: string;
  defaultVariant: AnimatedImageVariant;
  defaultOverlay: AnimatedOverlayMode;
}[] = [
  {
    id: 'dance-stage',
    label: '5K Kinetic Dance & Laser Mainstage',
    caption: 'Live contemporary & Afro-pop dance choreography synced to BPM lasers & 5120×2880 concert cameras',
    src: ASSETS.bandDanceStageMotion,
    defaultVariant: 'cinematicParallax',
    defaultOverlay: 'opticScan',
  },
  {
    id: 'turntable-mixer',
    label: 'Pro Dual-Deck DJ Turntable & Crossfader Console',
    caption: 'Motorized vinyl platters, rainbow EQ spectrum faders, analog VU meters & real-time stem blending',
    src: ASSETS.bandDjTurntableMixer,
    defaultVariant: 'prismBreathe',
    defaultOverlay: 'telemetryGrid',
  },
  {
    id: 'club-dance',
    label: 'Prism Stage Choreography & Club Groove',
    caption: 'Dynamic stage dance troupe performing live choreographed drops under multi-beam stage spotlights',
    src: ASSETS.bandClubDanceGroove,
    defaultVariant: 'orbitPulse',
    defaultOverlay: 'specular',
  },
  {
    id: 'arena',
    label: '5K Obsidian Arena Mainstage',
    caption: 'Live 5120×2880 concert lighting rig with multi-jib cinema cranes & brass risers',
    src: ASSETS.bandLiveStageArena,
    defaultVariant: 'cinematicParallax',
    defaultOverlay: 'opticScan',
  },
  {
    id: 'studio',
    label: '24-Bit Analog & Digital Mastering Suite',
    caption: 'Warm console routing & acoustic walnut vocal booth for 510 kbps spatial stems',
    src: ASSETS.bandRecordingStudio,
    defaultVariant: 'kenBurns',
    defaultOverlay: 'telemetryGrid',
  },
  {
    id: 'percussion',
    label: 'Afro-Brass & Drum Percussion Rig',
    caption: 'Dual acoustic snare, talking drum overhead condenser array & gold cymbal accents',
    src: ASSETS.bandDrumPercussionRig,
    defaultVariant: 'orbitPulse',
    defaultOverlay: 'vaultRadar',
  },
  {
    id: 'vinyl',
    label: 'Obsidian Gold Collectors Vinyl LP',
    caption: 'Limited-pressing heavyweight 180g vinyl master synced with 14 global streaming DSPs',
    src: ASSETS.bandVinylAlbumCover,
    defaultVariant: 'prismBreathe',
    defaultOverlay: 'specular',
  },
  {
    id: 'synth',
    label: 'Polyphonic Synth & Horn Section Deck',
    caption: 'Modular analog brass, obsidian keys, and orchestral sub-bass live patch bank',
    src: ASSETS.bandSynthBrassSuite,
    defaultVariant: 'panRight',
    defaultOverlay: 'meridianArc',
  },
  {
    id: 'backstage',
    label: 'VIP Backstage Green Room & Listening Bar',
    caption: 'Private tour hospitality sanctuary, press debrief lounge, and 5K monitor wall',
    src: ASSETS.bandBackstageLounge,
    defaultVariant: 'horizonSweep',
    defaultOverlay: 'specular',
  },
  {
    id: 'spatial-holo-rack',
    label: 'Spatial 3D Atmos & Holographic Rig',
    caption: 'Tactile spatial audio panning desk synchronizing stage stems to 360° arena visuals',
    src: ASSETS.tactileHoloWorkstation,
    defaultVariant: 'orbitPulse',
    defaultOverlay: 'telemetryGrid',
  },
  {
    id: 'quantum-dsp-core',
    label: 'OMNI Quantum Acoustic Compute Array',
    caption: 'Real-time 510 kbps stem separation, lossless encryption & zero-jitter global DSP streaming',
    src: ASSETS.omniQuantumCore,
    defaultVariant: 'prismBreathe',
    defaultOverlay: 'quantumMesh',
  },
];

const ANIMATION_MODES: { id: AnimatedImageVariant; label: string }[] = [
  { id: 'cinematicParallax', label: 'Stage Parallax' },
  { id: 'kenBurns', label: 'Concert Zoom' },
  { id: 'orbitPulse', label: 'Pulse Breathe' },
  { id: 'horizonSweep', label: 'Arena Sweep' },
  { id: 'prismBreathe', label: 'Vinyl Tilt' },
  { id: 'panRight', label: 'Stage Dolly' },
  { id: 'float', label: 'Acoustic Float' },
];

const OVERLAY_MODES: { id: AnimatedOverlayMode; label: string }[] = [
  { id: 'opticScan', label: '5K Optic HUD' },
  { id: 'telemetryGrid', label: 'Studio Grid' },
  { id: 'meridianArc', label: 'Tour Arcs' },
  { id: 'vaultRadar', label: 'Beat Radar' },
  { id: 'specular', label: 'Gold Sweep' },
];

const BAND_FORMAT_OPTIONS: { id: BandReleaseFormatId; label: string; badge: string }[] = [
  { id: 'omni-drop', label: 'All-Platforms Release Drop', badge: '14 DSPs' },
  { id: 'world-tour-live', label: '5K World Tour Live Concert', badge: '5120×2880' },
  { id: 'studio-album', label: '24-Bit Studio Album LP', badge: 'Spatial Audio' },
  { id: 'music-video-5k', label: '5K Official Music Video', badge: '60fps Master' },
  { id: 'stem-pack', label: 'Producer & DJ Stem Pack', badge: 'Multi-Track' },
];

const PLATFORM_CATEGORIES: ('All' | BandPlatformCategory)[] = [
  'All',
  'Streaming & Hi-Fi',
  'Live Video & Stage',
  'Social & Fanbase',
  'Independent & Direct',
];

const VOICE_OPTIONS = [
  { id: 'Charon', label: 'Charon · Arena Stage MC' },
  { id: 'Kore', label: 'Kore · Touring Hostess' },
  { id: 'Fenrir', label: 'Fenrir · Festival Headliner' },
  { id: 'Zephyr', label: 'Zephyr · Album Liner Voice' },
  { id: 'Puck', label: 'Puck · TikTok & Reels Hype' },
];

const HARMONY_VOICE_PADS: {
  id: BandVoiceLayer;
  title: string;
  rangeLabel: string;
  accentClass: string;
  wave: OscillatorType;
  freqs: number[];
}[] = [
  {
    id: 'Bass',
    title: 'Bass · Sub & 808 Anchor',
    rangeLabel: '55 Hz – 110 Hz',
    accentClass: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
    wave: 'triangle',
    freqs: [55.0, 73.42, 82.41],
  },
  {
    id: 'Tutter',
    title: 'Tutter · Stutter & Tutor Lead',
    rangeLabel: '220 Hz – 440 Hz Pulse',
    accentClass: 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200',
    wave: 'square',
    freqs: [246.94, 293.66, 369.99],
  },
  {
    id: 'Altire',
    title: 'Altire · Warm Alto Harmony',
    rangeLabel: '261 Hz – 523 Hz Brass/Pad',
    accentClass: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200',
    wave: 'sawtooth',
    freqs: [277.18, 329.63, 415.3],
  },
  {
    id: 'Soprano',
    title: 'Soprano · High Choir Shimmer',
    rangeLabel: '523 Hz – 1046 Hz',
    accentClass: 'border-fuchsia-400/45 bg-fuchsia-500/15 text-fuchsia-200',
    wave: 'sine',
    freqs: [554.37, 659.25, 830.61],
  },
];

const CHORD_PADS: { id: string; label: string; sub: string; notes: number[] }[] = [
  { id: 'obsidian-maj', label: 'Obsidian F#m9', sub: 'Soul Brass', notes: [185.0, 220.0, 277.18, 329.63, 415.3] },
  { id: 'gold-horizon', label: 'Gold Horizon Dmaj7', sub: 'Warm Pad', notes: [146.83, 220.0, 277.18, 369.99] },
  { id: 'nairobi-lift', label: 'Nairobi Lift Bm11', sub: 'Afro Synth', notes: [123.47, 185.0, 220.0, 293.66, 329.63] },
  { id: 'arena-finale', label: 'Arena Finale C#7#9', sub: 'Horn Stab', notes: [138.59, 207.65, 277.18, 349.23, 415.3] },
];

const GROOVE_SCALES: Record<BandTrackItem['audioSeed'], { root: number; pattern: number[] }> = {
  'afro-brass': { root: 185.0, pattern: [0, 3, 7, 10, 12, 10, 7, 5] },
  'obsidian-synth': { root: 146.83, pattern: [0, 4, 7, 11, 14, 11, 7, 4] },
  'arena-anthem': { root: 164.81, pattern: [0, 2, 7, 9, 12, 9, 7, 2] },
  'velvet-jazz': { root: 130.81, pattern: [0, 3, 7, 10, 14, 10, 7, 3] },
  'nairobi-groove': { root: 196.0, pattern: [0, 5, 7, 10, 12, 7, 5, 3] },
  'royal-orchestra': { root: 174.61, pattern: [0, 4, 7, 9, 12, 16, 12, 7] },
};

const SEQUENCER_LANES = [
  'Kick',
  'Snare',
  'Hi-Hat',
  'Clap/Perc',
  'Bass',
  'Tutter',
  'Altire',
  'Soprano',
] as const;

const RECORDING_BEAT_KITS: {
  id: string;
  name: string;
  genre: string;
  bpm: number;
  musicalKey: string;
  seed: BandTrackItem['audioSeed'];
  grid: boolean[][];
}[] = [
  {
    id: 'afro-brass-114',
    name: 'Afro-Brass Full Stage Groove',
    genre: 'Afro-Brass Fusion',
    bpm: 114,
    musicalKey: 'F# Minor',
    seed: 'afro-brass',
    grid: [
      [true, false, false, false, true, false, false, false, true, false, false, false, true, false, true, false],
      [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, true],
      [true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, true],
      [false, false, false, true, false, false, false, false, false, false, false, true, false, true, false, false],
      [true, false, false, true, false, false, true, false, true, false, false, true, false, false, true, false],
      [false, true, false, false, false, true, false, false, false, true, false, false, false, true, true, false],
      [true, false, false, false, false, false, true, false, false, false, true, false, false, false, false, false],
      [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, true],
    ],
  },
  {
    id: 'amapiano-115',
    name: 'Amapiano Log-Bass & Shimmer',
    genre: 'Amapiano Electronic',
    bpm: 115,
    musicalKey: 'A Minor',
    seed: 'nairobi-groove',
    grid: [
      [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
      [false, false, false, false, false, false, true, false, false, false, false, false, true, false, false, false],
      [true, true, true, false, true, true, true, false, true, true, true, false, true, true, true, true],
      [false, false, true, false, false, false, true, false, false, false, true, false, false, true, false, false],
      [true, false, false, true, false, true, true, false, true, false, false, true, false, true, true, true],
      [false, true, false, true, false, false, true, false, false, true, false, true, false, false, true, false],
      [true, false, false, false, false, false, false, true, true, false, false, false, false, false, true, false],
      [false, false, true, false, false, false, false, false, false, false, true, false, false, false, false, true],
    ],
  },
  {
    id: 'gospel-choir-98',
    name: 'Soul Choir Altire & Soprano Beat',
    genre: 'Symphonic Soul & Praise',
    bpm: 98,
    musicalKey: 'D Major',
    seed: 'royal-orchestra',
    grid: [
      [true, false, false, false, false, false, true, false, true, false, false, false, false, false, false, false],
      [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
      [true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, false],
      [false, false, false, false, true, false, false, true, false, false, false, false, true, false, false, false],
      [true, false, false, false, false, false, true, false, true, false, false, false, true, false, false, false],
      [false, false, true, false, false, true, false, false, false, false, true, false, false, true, false, false],
      [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
      [false, false, false, true, false, false, false, true, false, false, false, true, false, false, true, false],
    ],
  },
  {
    id: 'club-drop-128',
    name: 'Cyber Dance Club 128 Drop',
    genre: 'Electronic Arena Dance',
    bpm: 128,
    musicalKey: 'C Minor',
    seed: 'obsidian-synth',
    grid: [
      [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
      [false, false, false, false, true, false, false, false, false, false, false, false, true, false, true, true],
      [false, false, true, false, false, false, true, false, false, false, true, false, false, false, true, false],
      [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
      [true, true, false, true, true, false, true, false, true, true, false, true, true, false, true, true],
      [false, true, true, false, false, true, true, false, false, true, true, false, false, true, true, false],
      [true, false, false, false, false, false, true, false, true, false, false, false, false, false, true, false],
      [false, false, true, false, false, true, false, true, false, false, true, false, false, true, false, true],
    ],
  },
  {
    id: 'trap-808-140',
    name: 'Heavy 808 & Tutter Vocal Beat',
    genre: 'Modern Trap / Drill Mix',
    bpm: 140,
    musicalKey: 'E Minor',
    seed: 'arena-anthem',
    grid: [
      [true, false, false, false, false, false, false, true, false, false, true, false, false, false, false, false],
      [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
      [true, true, true, true, true, false, true, true, true, true, true, false, true, true, true, true],
      [false, false, false, false, true, false, false, true, false, false, false, false, true, false, true, false],
      [true, false, false, true, false, false, true, true, false, false, true, false, true, false, false, true],
      [false, true, false, true, false, true, false, false, true, false, false, true, false, true, false, true],
      [true, false, false, false, false, false, false, false, true, false, false, false, false, false, true, false],
      [false, false, false, true, false, false, false, false, false, false, false, true, false, false, false, true],
    ],
  },
];

function getPlatformIcon(category: BandPlatformCategory) {
  switch (category) {
    case 'Live Video & Stage':
      return Tv;
    case 'Streaming & Hi-Fi':
      return Headphones;
    case 'Independent & Direct':
      return Disc3;
    case 'Social & Fanbase':
    default:
      return Share2;
  }
}

function getCoverSrc(key: BandTrackItem['coverAssetKey']): string {
  return ASSETS[key] || ASSETS.bandVinylAlbumCover;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function BandMusicView({ onNavigate, boardToken = null, allowInlineEdit = false }: BandMusicViewProps) {
  const siteContent = useSiteContent();
  const [bandName, setBandName] = useState('SMARTFORX Obsidian Collective · Live Band & 5K Soundstage');
  const [tagline, setTagline] = useState('5K Ultra-HD Stage Concerts · Dual DJ Turntable Mixer · Bass/Tutter/Altire/Soprano Studio · Auto Social Boost');
  const [tracks, setTracks] = useState<BandTrackItem[]>([]);
  const [concerts, setConcerts] = useState<BandConcertStop[]>([]);
  const [platforms, setPlatforms] = useState<BandPlatformChannel[]>([]);
  const [dispatches, setDispatches] = useState<BandReleaseDispatch[]>([]);
  const [boostCampaigns, setBoostCampaigns] = useState<SocialBoostCampaign[]>([]);
  const [bookingsCount, setBookingsCount] = useState(0);
  const [stats, setStats] = useState({
    totalPlays: 0,
    totalTracks: 0,
    connectedPlatforms: 14,
    totalPlatforms: 14,
    upcomingShows: 0,
    totalDispatches: 0,
    totalSocialReach: 0,
    activeBoostsCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Stage animation gallery + Dance choreography + Show timer + Mobile QR
  const [activeSuiteId, setActiveSuiteId] = useState('dance-stage');
  const [activeAnimation, setActiveAnimation] = useState<AnimatedImageVariant>('cinematicParallax');
  const [activeOverlay, setActiveOverlay] = useState<AnimatedOverlayMode>('opticScan');
  const [autoReel, setAutoReel] = useState(true);
  const [danceStageActive, setDanceStageActive] = useState(true);
  const [stageTimerSec, setStageTimerSec] = useState(1200);
  const [stageTimerRunning, setStageTimerRunning] = useState(false);
  const [bandQrUrl, setBandQrUrl] = useState<string | null>(null);

  // Dual-Deck DJ Turntable & Pro Crossfader Mixer State
  const [deckATrackId, setDeckATrackId] = useState<string>('');
  const [deckBTrackId, setDeckBTrackId] = useState<string>('');
  const [deckAPlaying, setDeckAPlaying] = useState(false);
  const [deckBPlaying, setDeckBPlaying] = useState(false);
  const [deckAPitchPct, setDeckAPitchPct] = useState(0);
  const [deckBPitchPct, setDeckBPitchPct] = useState(0);
  const [crossfader, setCrossfader] = useState(50); // 0 = Deck A, 50 = Center Mix, 100 = Deck B
  const [eqBassGain, setEqBassGain] = useState(75);
  const [eqMidGain, setEqMidGain] = useState(65);
  const [eqTrebleGain, setEqTrebleGain] = useState(70);
  const [filterSweepHz, setFilterSweepHz] = useState(3200);
  const [scratchNotice, setScratchNotice] = useState<string | null>(null);

  // Track player + live Web Audio FFT synth + 8-lane beat & Bass/Tutter/Altire/Soprano sequencer
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [trackPlaying, setTrackPlaying] = useState(false);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [boostingTrackId, setBoostingTrackId] = useState<string | null>(null);
  const [boostBannerNotice, setBoostBannerNotice] = useState<string | null>(null);
  const [selectedBeatKitId, setSelectedBeatKitId] = useState<string>(RECORDING_BEAT_KITS[0].id);
  const [selectedVoiceLayers, setSelectedVoiceLayers] = useState<BandVoiceLayer[]>(['Bass', 'Tutter', 'Altire', 'Soprano']);
  const [seqPlaying, setSeqPlaying] = useState(false);
  const [seqBpm, setSeqBpm] = useState(114);
  const [seqStep, setSeqStep] = useState(0);
  const [seqGrid, setSeqGrid] = useState<boolean[][]>(() => RECORDING_BEAT_KITS[0].grid.map((r) => [...r]));

  // Quick live audio stem recorder & Auto-Social Boost Publish
  const [stemRecording, setStemRecording] = useState(false);
  const [stemClipUrl, setStemClipUrl] = useState<string | null>(null);
  const [stemDurationSec, setStemDurationSec] = useState(0);
  const [stemError, setStemError] = useState<string | null>(null);
  const [recordedTrackTitle, setRecordedTrackTitle] = useState('');
  const [recordedArtistName, setRecordedArtistName] = useState('');
  const [recordedTrackGenre, setRecordedTrackGenre] = useState('Afro-Brass Fusion');
  const [playBeatDuringRec, setPlayBeatDuringRec] = useState(true);
  const [autoBoostOnPublish, setAutoBoostOnPublish] = useState(true);
  const [publishingRecorded, setPublishingRecorded] = useState(false);
  const [captured5kTakes, setCaptured5kTakes] = useState<{ url: string; ext: string; sizeMb: string; durationSec: number }[]>([]);

  // Publish new track form
  const [showPublishTrack, setShowPublishTrack] = useState(false);
  const [newTrackTitle, setNewTrackTitle] = useState('');
  const [newTrackAlbum, setNewTrackAlbum] = useState('Obsidian Gold 5K Sessions');
  const [newTrackGenre, setNewTrackGenre] = useState('Afro-Brass Fusion');
  const [newTrackArtist, setNewTrackArtist] = useState('SMARTFORX Obsidian Collective');
  const [newTrackBpm, setNewTrackBpm] = useState(114);
  const [newTrackKey, setNewTrackKey] = useState('F# Minor');
  const [newTrackCover, setNewTrackCover] = useState<BandTrackItem['coverAssetKey']>('bandDjTurntableMixer');
  const [newTrackSeed, setNewTrackSeed] = useState<BandTrackItem['audioSeed']>('afro-brass');
  const [savingTrack, setSavingTrack] = useState(false);

  // Platform directory filter & owner editor
  const [categoryFilter, setCategoryFilter] = useState<'All' | BandPlatformCategory>('All');
  const [platformSearch, setPlatformSearch] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editingPlatformId, setEditingPlatformId] = useState<string | null>(null);
  const [editHandle, setEditHandle] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [savingPlatform, setSavingPlatform] = useState(false);

  // Music producer + MC teleprompter + studio voiceover
  const [format, setFormat] = useState<BandReleaseFormatId>('omni-drop');
  const [releaseTitle, setReleaseTitle] = useState('Obsidian Gold Symphony · 5K Global Live Concert');
  const [releaseGenre, setReleaseGenre] = useState('Afro-Brass Fusion & Orchestral Synth');
  const [creativeBrief, setCreativeBrief] = useState(
    'Filmed in 5K Ultra-HD @ 60fps with 24-bit spatial audio stems across Nairobi KICC, Carnivore & Uhuru Sovereign Stages.',
  );
  const [producing, setProducing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);
  const [production, setProduction] = useState<BandProductionResponse | null>(null);
  const [teleprompterText, setTeleprompterText] = useState(
    'Welcome to the SMARTFORX Obsidian Collective 5K Live Soundstage! Turn up your monitors across all 195 countries — tonight we unleash Afro-Brass Fusion fused with analog polyphonic synths, 24-bit percussion stems, and direct 5K camera feeds streaming simultaneously to 14 global music platforms.',
  );
  const [prompterPlaying, setPrompterPlaying] = useState(false);
  const [prompterWpm, setPrompterWpm] = useState(118);
  const [prompterMirror, setPrompterMirror] = useState(false);
  const [voiceName, setVoiceName] = useState('Charon');
  const [synthesizingAudio, setSynthesizingAudio] = useState(false);
  const [audioSrc, setAudioSrc] = useState<string | null>(null);
  const [audioLatencyMs, setAudioLatencyMs] = useState<number | null>(null);
  const [activePackageTab, setActivePackageTab] = useState<'teleprompter' | 'liner' | 'shots' | 'press'>('teleprompter');

  // Concert VIP reservation & band booking state
  const [reservingShowId, setReservingShowId] = useState<string | null>(null);
  const [vipGuestName, setVipGuestName] = useState('');
  const [vipGuestEmail, setVipGuestEmail] = useState('');
  const [vipSeatsCount, setVipSeatsCount] = useState(2);
  const [reservingLoading, setReservingLoading] = useState(false);
  const [reservationResult, setReservationResult] = useState<string | null>(null);

  const [bookingClientName, setBookingClientName] = useState('');
  const [bookingEmail, setBookingEmail] = useState('');
  const [bookingEventType, setBookingEventType] = useState('Arena Concert & 5K Global Livestream');
  const [bookingCity, setBookingCity] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [booking5k, setBooking5k] = useState(true);
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingConfirmation, setBookingConfirmation] = useState<string | null>(null);

  // Refs for Web Audio synth engine & FFT canvas
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const fftCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prompterBoxRef = useRef<HTMLDivElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const stemRecorderRef = useRef<MediaRecorder | null>(null);
  const stemStreamRef = useRef<MediaStream | null>(null);
  const stemChunksRef = useRef<BlobPart[]>([]);
  const trackTimerRef = useRef<number | null>(null);
  const seqTimerRef = useRef<number | null>(null);
  const seqGridRef = useRef(seqGrid);
  seqGridRef.current = seqGrid;

  const ensureAudioEngine = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtor();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume();
    }
    return { ctx: audioCtxRef.current, analyser: analyserRef.current! };
  }, []);

  const triggerSynthNote = useCallback(
    (freq: number, duration = 0.34, wave: OscillatorType = 'triangle', peakGain = 0.14, cutoffHz?: number) => {
      const eng = ensureAudioEngine();
      if (!eng) return;
      const { ctx, analyser } = eng;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now);
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(freq * 0.5, now);

      const topCutoff = Math.max(400, Math.min(8000, cutoffHz ?? filterSweepHz));
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(topCutoff, now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(220, topCutoff * 0.28), now + duration);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(filter);
      subOsc.connect(filter);
      filter.connect(gain);
      gain.connect(analyser);

      osc.start(now);
      subOsc.start(now);
      osc.stop(now + duration + 0.03);
      subOsc.stop(now + duration + 0.03);
    },
    [ensureAudioEngine, filterSweepHz],
  );

  const triggerDjScratchCue = useCallback(
    (deckLabel: 'Deck A' | 'Deck B') => {
      const eng = ensureAudioEngine();
      if (!eng) return;
      const { ctx, analyser } = eng;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const baseFreq = deckLabel === 'Deck A' ? 240 : 320;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.9, now + 0.07);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.4, now + 0.24);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
      osc.connect(gain);
      gain.connect(analyser);
      osc.start(now);
      osc.stop(now + 0.29);
      setScratchNotice(`${deckLabel} live vinyl scratch & cue punch triggered!`);
      window.setTimeout(() => setScratchNotice(null), 2200);
    },
    [ensureAudioEngine],
  );

  const triggerDrumHit = useCallback(
    (laneIndex: number) => {
      const eng = ensureAudioEngine();
      if (!eng) return;
      const { ctx, analyser } = eng;
      const now = ctx.currentTime;
      const bassScale = Math.max(0.35, eqBassGain / 75);
      const midScale = Math.max(0.35, eqMidGain / 70);
      const trebleScale = Math.max(0.35, eqTrebleGain / 70);

      if (laneIndex === 0) {
        // Kick
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
        gain.gain.setValueAtTime(0.42 * bassScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(analyser);
        osc.start(now);
        osc.stop(now + 0.24);
      } else if (laneIndex === 1) {
        // Snare noise burst
        const bufferSize = Math.floor(ctx.sampleRate * 0.14);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 1100;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.2 * midScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(analyser);
        noise.start(now);
      } else if (laneIndex === 2) {
        // Crisp Hi-Hat
        const bufferSize = Math.floor(ctx.sampleRate * 0.05);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 6200;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.12 * trebleScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(analyser);
        noise.start(now);
      } else if (laneIndex === 3) {
        // Clap / Talking Drum Percussion
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.09);
        gain.gain.setValueAtTime(0.2 * midScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.connect(gain);
        gain.connect(analyser);
        osc.start(now);
        osc.stop(now + 0.11);
      } else if (laneIndex === 4) {
        // Deep 808 / Slap Bass Voice
        triggerSynthNote(65.41, 0.32, 'triangle', 0.22 * bassScale, 520);
      } else if (laneIndex === 5) {
        // Tutter (Rhythmic Stutter / Tutor Lead Pulse)
        triggerSynthNote(293.66, 0.09, 'square', 0.08 * midScale, 2600);
        window.setTimeout(() => triggerSynthNote(369.99, 0.09, 'square', 0.075 * midScale, 2800), 68);
      } else if (laneIndex === 6) {
        // Altire (Warm Alto Harmony Chord)
        triggerSynthNote(277.18, 0.28, 'sawtooth', 0.07 * midScale, 1800);
        triggerSynthNote(329.63, 0.28, 'triangle', 0.075 * midScale, 1900);
      } else {
        // Soprano (High Shimmer Lead)
        triggerSynthNote(659.25, 0.34, 'sine', 0.085 * trebleScale, 4200);
        triggerSynthNote(830.61, 0.34, 'triangle', 0.055 * trebleScale, 4600);
      }
    },
    [ensureAudioEngine, eqBassGain, eqMidGain, eqTrebleGain, triggerSynthNote],
  );

  const playChordPad = (notes: number[]) => {
    notes.forEach((f, idx) => {
      window.setTimeout(() => {
        triggerSynthNote(f, 0.72, idx % 2 === 0 ? 'sawtooth' : 'triangle', 0.085);
      }, idx * 24);
    });
  };

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch('/api/band/overview');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load Band Music Studio.');
      if (typeof data.bandName === 'string') setBandName(data.bandName);
      if (typeof data.tagline === 'string') setTagline(data.tagline);
      const nextTracks: BandTrackItem[] = Array.isArray(data.tracks) ? data.tracks : [];
      setTracks(nextTracks);
      setActiveTrackId((prev) => prev || nextTracks[0]?.id || null);
      setDeckATrackId((prev) => prev || nextTracks[0]?.id || '');
      setDeckBTrackId((prev) => prev || nextTracks[1]?.id || nextTracks[0]?.id || '');
      setConcerts(Array.isArray(data.concerts) ? data.concerts : []);
      setPlatforms(Array.isArray(data.platforms) ? data.platforms : []);
      setDispatches(Array.isArray(data.dispatches) ? data.dispatches : []);
      setBoostCampaigns(Array.isArray(data.boostCampaigns) ? data.boostCampaigns : []);
      setBookingsCount(typeof data.bookingsCount === 'number' ? data.bookingsCount : 0);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to Band Music backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  // Generate QR for instant mobile Band & Concert Stage link
  useEffect(() => {
    if (typeof window === 'undefined') return;
    generateQrDataUrl(`${getPublicOrigin()}/#band-music`)
      .then(setBandQrUrl)
      .catch(() => {});
  }, []);

  // Auto-cycle stage visuals smoothly
  useEffect(() => {
    if (!autoReel) return;
    const timer = window.setInterval(() => {
      setActiveSuiteId((prev) => {
        const idx = BAND_VISUAL_SUITES.findIndex((s) => s.id === prev);
        const next = BAND_VISUAL_SUITES[(idx + 1) % BAND_VISUAL_SUITES.length];
        setActiveAnimation(next.defaultVariant);
        setActiveOverlay(next.defaultOverlay);
        return next.id;
      });
    }, 6200);
    return () => window.clearInterval(timer);
  }, [autoReel]);

  // Stage run-of-show timer
  useEffect(() => {
    if (!stageTimerRunning) return;
    const timer = window.setInterval(() => {
      setStageTimerSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stageTimerRunning]);

  // Rolling MC teleprompter
  useEffect(() => {
    if (!prompterPlaying) return;
    const interval = window.setInterval(() => {
      if (prompterBoxRef.current) {
        prompterBoxRef.current.scrollTop += Math.max(1, Math.round(prompterWpm / 60));
      }
    }, 45);
    return () => window.clearInterval(interval);
  }, [prompterPlaying, prompterWpm]);

  // Live FFT Analyzer loop for Band Music Deck (draws resting state once when idle, animates while active)
  useEffect(() => {
    const drawFrame = () => {
      const canvas = fftCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#09090B';
      ctx.fillRect(0, 0, w, h);

      const barCount = 32;
      const barW = Math.max(4, Math.floor((w - barCount * 3) / barCount));
      const freqData = new Uint8Array(64);
      if (analyserRef.current) {
        analyserRef.current.getByteFrequencyData(freqData);
      }
      for (let i = 0; i < barCount; i++) {
        const raw = analyserRef.current ? freqData[i] ?? 0 : 0;
        const norm = Math.max(0.06, raw / 255);
        const barH = Math.round(norm * (h - 8));
        const x = 6 + i * (barW + 3);
        const y = h - barH - 4;
        ctx.fillStyle = norm > 0.72 ? '#F59E0B' : norm > 0.4 ? '#D4AF37' : '#34D399';
        ctx.fillRect(x, y, barW, barH);
      }
    };

    drawFrame();
    if (!trackPlaying && !seqPlaying && !stemRecording && !deckAPlaying && !deckBPlaying) {
      return undefined;
    }

    let rafId = 0;
    const renderBars = () => {
      drawFrame();
      rafId = window.requestAnimationFrame(renderBars);
    };
    rafId = window.requestAnimationFrame(renderBars);
    return () => window.cancelAnimationFrame(rafId);
  }, [trackPlaying, seqPlaying, stemRecording, deckAPlaying, deckBPlaying]);

  // Dual-Deck DJ Mixer Live Crossfader Audio Synthesis
  const deckATrack = useMemo(
    () => tracks.find((t) => t.id === deckATrackId) || tracks[0] || null,
    [tracks, deckATrackId],
  );
  const deckBTrack = useMemo(
    () => tracks.find((t) => t.id === deckBTrackId) || tracks[1] || tracks[0] || null,
    [tracks, deckBTrackId],
  );

  useEffect(() => {
    if (!deckAPlaying || !deckATrack) return undefined;
    const spec = GROOVE_SCALES[deckATrack.audioSeed] || GROOVE_SCALES['afro-brass'];
    const pitchRatio = 1 + deckAPitchPct / 100;
    const effectiveBpm = Math.max(60, Math.round((deckATrack.bpm || 114) * pitchRatio));
    const stepMs = Math.max(105, Math.round((60 / effectiveBpm) * 500));
    const deckAGain = Math.max(0.05, (100 - crossfader) / 100);
    let step = 0;
    const timer = window.setInterval(() => {
      const semi = spec.pattern[step % spec.pattern.length];
      const freq = spec.root * pitchRatio * Math.pow(2, semi / 12);
      triggerSynthNote(freq, 0.26, 'sawtooth', 0.11 * deckAGain, filterSweepHz);
      if (step % 2 === 0 && deckAGain > 0.25) triggerDrumHit(0);
      step += 1;
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [deckAPlaying, deckATrack, deckAPitchPct, crossfader, filterSweepHz, triggerSynthNote, triggerDrumHit]);

  useEffect(() => {
    if (!deckBPlaying || !deckBTrack) return undefined;
    const spec = GROOVE_SCALES[deckBTrack.audioSeed] || GROOVE_SCALES['obsidian-synth'];
    const pitchRatio = 1 + deckBPitchPct / 100;
    const effectiveBpm = Math.max(60, Math.round((deckBTrack.bpm || 122) * pitchRatio));
    const stepMs = Math.max(105, Math.round((60 / effectiveBpm) * 500));
    const deckBGain = Math.max(0.05, crossfader / 100);
    let step = 0;
    const timer = window.setInterval(() => {
      const semi = spec.pattern[step % spec.pattern.length];
      const freq = spec.root * pitchRatio * Math.pow(2, semi / 12) * 1.25;
      triggerSynthNote(freq, 0.24, 'triangle', 0.11 * deckBGain, filterSweepHz);
      if (step % 4 === 2 && deckBGain > 0.25) triggerDrumHit(1);
      if (deckBGain > 0.25) triggerDrumHit(2);
      step += 1;
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [deckBPlaying, deckBTrack, deckBPitchPct, crossfader, filterSweepHz, triggerSynthNote, triggerDrumHit]);

  // Track Web Audio Synthesizer playback loop
  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === activeTrackId) || tracks[0] || null,
    [tracks, activeTrackId],
  );

  useEffect(() => {
    if (trackTimerRef.current !== null) {
      window.clearInterval(trackTimerRef.current);
      trackTimerRef.current = null;
    }
    if (!trackPlaying || !activeTrack) return;

    const spec = GROOVE_SCALES[activeTrack.audioSeed] || GROOVE_SCALES['afro-brass'];
    const stepMs = Math.max(115, Math.round((60 / (activeTrack.bpm || 112)) * 500));
    let tick = 0;
    const playStep = () => {
      const semi = spec.pattern[tick % spec.pattern.length];
      const freq = spec.root * Math.pow(2, semi / 12);
      triggerSynthNote(freq, 0.28, tick % 2 === 0 ? 'triangle' : 'sawtooth', 0.11);
      if (tick % 4 === 0) triggerDrumHit(0);
      if (tick % 4 === 2) triggerDrumHit(1);
      triggerDrumHit(2);
      tick += 1;
    };
    playStep();
    trackTimerRef.current = window.setInterval(playStep, stepMs);
    return () => {
      if (trackTimerRef.current !== null) {
        window.clearInterval(trackTimerRef.current);
        trackTimerRef.current = null;
      }
    };
  }, [trackPlaying, activeTrack, triggerSynthNote, triggerDrumHit]);

  // 16-Step Drum, Bass, Tutter, Altire & Soprano Groove Sequencer loop
  useEffect(() => {
    if (seqTimerRef.current !== null) {
      window.clearInterval(seqTimerRef.current);
      seqTimerRef.current = null;
    }
    if (!seqPlaying) return;
    const stepMs = Math.max(90, Math.round((60 / seqBpm) * 250));
    seqTimerRef.current = window.setInterval(() => {
      setSeqStep((prev) => {
        const next = (prev + 1) % 16;
        const grid = seqGridRef.current;
        for (let lane = 0; lane < grid.length; lane++) {
          if (grid[lane]?.[next]) {
            triggerDrumHit(lane);
          }
        }
        return next;
      });
    }, stepMs);
    return () => {
      if (seqTimerRef.current !== null) {
        window.clearInterval(seqTimerRef.current);
        seqTimerRef.current = null;
      }
    };
  }, [seqPlaying, seqBpm, triggerDrumHit]);

  // Elapsed timer while recording mic take
  useEffect(() => {
    if (!stemRecording) return undefined;
    const t = window.setInterval(() => {
      setStemDurationSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [stemRecording]);

  // Cleanup audio hardware & clips on unmount
  useEffect(() => {
    return () => {
      if (trackTimerRef.current !== null) window.clearInterval(trackTimerRef.current);
      if (seqTimerRef.current !== null) window.clearInterval(seqTimerRef.current);
      if (stemStreamRef.current) {
        stemStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  const handleToggleTrackPlay = async (track: BandTrackItem) => {
    if (activeTrackId === track.id && trackPlaying) {
      setTrackPlaying(false);
      return;
    }
    setActiveTrackId(track.id);
    setTrackPlaying(true);
    try {
      const res = await fetch(`/api/band/tracks/${encodeURIComponent(track.id)}/play`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && typeof data.playsCount === 'number') {
        setTracks((prev) => prev.map((t) => (t.id === track.id ? { ...t, playsCount: data.playsCount } : t)));
        setStats((prev) => ({ ...prev, totalPlays: prev.totalPlays + 1 }));
      }
    } catch {
      // Non-fatal
    }
  };

  const handleLikeTrack = async (trackId: string) => {
    try {
      const res = await fetch(`/api/band/tracks/${encodeURIComponent(trackId)}/like`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && typeof data.likesCount === 'number') {
        setLikedIds((prev) => ({ ...prev, [trackId]: true }));
        setTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, likesCount: data.likesCount } : t)));
      }
    } catch {
      // Non-fatal
    }
  };

  const handleBoostTrackOnSocials = async (track: BandTrackItem, multiplier = 2) => {
    setBoostingTrackId(track.id);
    setBoostBannerNotice(null);
    try {
      const res = await fetch(`/api/band/tracks/${encodeURIComponent(track.id)}/boost`, {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ multiplier }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not boost track across social platforms.');
      if (data.track) {
        setTracks((prev) => prev.map((t) => (t.id === track.id ? (data.track as BandTrackItem) : t)));
      }
      if (data.campaign) {
        const cmp = data.campaign as SocialBoostCampaign;
        setBoostCampaigns((prev) => {
          const exists = prev.some((c) => c.id === cmp.id);
          return exists ? prev.map((c) => (c.id === cmp.id ? cmp : c)) : [cmp, ...prev];
        });
        setBoostBannerNotice(
          `Boosted "${track.title}" across ${cmp.platformsCount} social & music channels (${cmp.impressionsCount.toLocaleString()} impressions · ${cmp.status}).`,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Social media boost failed.');
    } finally {
      setBoostingTrackId(null);
    }
  };

  const handleSelectBeatKit = (kitId: string) => {
    const kit = RECORDING_BEAT_KITS.find((k) => k.id === kitId);
    if (!kit) return;
    setSelectedBeatKitId(kit.id);
    setSeqBpm(kit.bpm);
    setSeqGrid(kit.grid.map((row) => [...row]));
    setRecordedTrackGenre(kit.genre);
    setSeqPlaying(true);
  };

  const handleToggleStemRecorder = async () => {
    setStemError(null);
    if (stemRecording && stemRecorderRef.current) {
      stemRecorderRef.current.stop();
      setStemRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { sampleRate: 48000, channelCount: 2, echoCancellation: false, noiseSuppression: true },
      });
      stemStreamRef.current = stream;
      stemChunksRef.current = [];
      const rec = new MediaRecorder(stream, { audioBitsPerSecond: 320_000 });
      stemRecorderRef.current = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) stemChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(stemChunksRef.current, { type: rec.mimeType || 'audio/webm' });
        if (stemClipUrl) URL.revokeObjectURL(stemClipUrl);
        setStemClipUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        stemStreamRef.current = null;
      };
      setStemDurationSec(0);
      rec.start(200);
      setStemRecording(true);
      if (playBeatDuringRec && !seqPlaying) {
        setSeqPlaying(true);
      }
    } catch (err) {
      setStemError(err instanceof Error ? err.message : 'Microphone access is required for quick vocal/instrument stem recording.');
    }
  };

  const handlePublishRecordedTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = recordedTrackTitle.trim();
    if (!title) return;
    const activeKit = RECORDING_BEAT_KITS.find((k) => k.id === selectedBeatKitId) || RECORDING_BEAT_KITS[0];
    setPublishingRecorded(true);
    setError(null);
    setBoostBannerNotice(null);
    try {
      const res = await fetch('/api/band/tracks', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          title,
          album: 'SMARTFORX Live Recorded Sessions',
          genre: recordedTrackGenre.trim() || activeKit.genre,
          featuredArtist: recordedArtistName.trim() || 'Independent Studio Artist',
          moodLabel: autoBoostOnPublish ? 'Recorded & All-Social Boosted' : 'Recorded Take',
          bpm: seqBpm,
          musicalKey: activeKit.musicalKey,
          coverAssetKey: 'bandDjTurntableMixer',
          audioSeed: activeKit.seed,
          durationSec: Math.max(30, stemDurationSec || 180),
          beatPackName: activeKit.name,
          voiceLayers: selectedVoiceLayers,
          isUserRecording: true,
          autoBoostSocials: autoBoostOnPublish,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not publish recorded track.');
      if (data.track) {
        setTracks((prev) => [data.track as BandTrackItem, ...prev]);
        setActiveTrackId(data.track.id);
      }
      if (data.boostCampaign) {
        setBoostCampaigns((prev) => [data.boostCampaign as SocialBoostCampaign, ...prev]);
      }
      setStats((prev) => ({
        ...prev,
        totalTracks: data.totalTracks ?? prev.totalTracks + 1,
        totalSocialReach: (prev.totalSocialReach ?? 0) + (data.boostCampaign?.impressionsCount ?? 0),
        activeBoostsCount: (prev.activeBoostsCount ?? 0) + (data.boostCampaign ? 1 : 0),
      }));
      setBoostBannerNotice(
        data.message || `Published "${title}" and launched viral social media promotion across all 14 connected platforms!`,
      );
      setRecordedTrackTitle('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish recorded track.');
    } finally {
      setPublishingRecorded(false);
    }
  };

  const handlePublishTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrackTitle.trim()) return;
    setSavingTrack(true);
    setError(null);
    try {
      const activeKit = RECORDING_BEAT_KITS.find((k) => k.id === selectedBeatKitId) || RECORDING_BEAT_KITS[0];
      const res = await fetch('/api/band/tracks', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          title: newTrackTitle.trim(),
          album: newTrackAlbum.trim(),
          genre: newTrackGenre.trim(),
          featuredArtist: newTrackArtist.trim(),
          bpm: newTrackBpm,
          musicalKey: newTrackKey.trim(),
          coverAssetKey: newTrackCover,
          audioSeed: newTrackSeed,
          beatPackName: activeKit.name,
          voiceLayers: selectedVoiceLayers,
          autoBoostSocials: true,
          durationSec: 215,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not publish master track.');
      if (data.track) {
        setTracks((prev) => [data.track as BandTrackItem, ...prev]);
        setActiveTrackId(data.track.id);
        setStats((prev) => ({ ...prev, totalTracks: data.totalTracks ?? prev.totalTracks + 1 }));
      }
      if (data.boostCampaign) {
        setBoostCampaigns((prev) => [data.boostCampaign as SocialBoostCampaign, ...prev]);
        setBoostBannerNotice(data.message);
      }
      setNewTrackTitle('');
      setShowPublishTrack(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish track.');
    } finally {
      setSavingTrack(false);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyToClipboardSafely(text);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const handleSavePlatformEdit = async (channelId: string) => {
    if (!boardToken) return;
    setSavingPlatform(true);
    setError(null);
    try {
      const res = await fetch(`/api/band/platforms/${encodeURIComponent(channelId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          handleOrEndpoint: editHandle.trim(),
          channelUrl: editUrl.trim(),
          connected: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update platform link.');
      if (data.platform) {
        setPlatforms((prev) => prev.map((p) => (p.id === channelId ? (data.platform as BandPlatformChannel) : p)));
      }
      setEditingPlatformId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save platform link.');
    } finally {
      setSavingPlatform(false);
    }
  };

  const handleProducePack = async (e: React.FormEvent) => {
    e.preventDefault();
    setProducing(true);
    setError(null);
    setPublishNotice(null);
    try {
      const res = await fetch('/api/band/produce', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          format,
          title: releaseTitle.trim(),
          genre: releaseGenre.trim(),
          keyMessage: creativeBrief.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not produce Band release package.');
      const prod = data as BandProductionResponse;
      setProduction(prod);
      setTeleprompterText(prod.mcTeleprompterScript);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Band Producer service failed.');
    } finally {
      setProducing(false);
    }
  };

  const handleGenerateVoiceover = async () => {
    unlockBrowserAudioGesture();
    setSynthesizingAudio(true);
    setError(null);
    try {
      const res = await fetch('/api/band/voice-preview', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          script: teleprompterText.slice(0, 1200),
          voiceName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Voiceover synthesis unavailable.');
      if (data.audioBase64) {
        const mime = typeof data.mimeType === 'string' ? data.mimeType : 'audio/wav';
        const blobUrl = base64AudioToBlobUrl(data.audioBase64 as string, mime);
        if (audioSrc && audioSrc.startsWith('blob:')) {
          URL.revokeObjectURL(audioSrc);
        }
        setAudioSrc(blobUrl);
        setAudioLatencyMs(typeof data.latencyMs === 'number' ? data.latencyMs : null);
        window.setTimeout(() => {
          audioElRef.current?.play().catch(() => {});
        }, 60);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Studio voiceover synthesis failed.');
    } finally {
      setSynthesizingAudio(false);
    }
  };

  const handleDispatchRelease = async () => {
    setPublishing(true);
    setError(null);
    setPublishNotice(null);
    try {
      const targetIds = production?.platformPosts.map((p) => p.channelId) || platforms.filter((p) => p.connected).map((p) => p.id);
      const res = await fetch('/api/band/dispatch', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          format,
          title: production?.title || releaseTitle.trim(),
          genre: production?.genre || releaseGenre.trim(),
          summary: production?.summary || creativeBrief.trim(),
          stageScript: teleprompterText,
          channelsTargeted: targetIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not dispatch Band release.');
      if (data.dispatch) {
        const created = data.dispatch as BandReleaseDispatch;
        setDispatches((prev) => [created, ...prev]);
        setStats((prev) => ({ ...prev, totalDispatches: data.totalDispatches ?? prev.totalDispatches + 1 }));
        setPublishNotice(`Dispatched "${created.title}" across ${created.platformsCount} music platforms (Seal ${created.digest}).`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Release dispatch failed.');
    } finally {
      setPublishing(false);
    }
  };

  const handleReserveVipSeats = async (e: React.FormEvent, showId: string) => {
    e.preventDefault();
    setReservingLoading(true);
    setError(null);
    setReservationResult(null);
    try {
      const res = await fetch('/api/band/concerts/reserve', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          showId,
          seatsCount: vipSeatsCount,
          guestName: vipGuestName.trim(),
          email: vipGuestEmail.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not reserve VIP concert passes.');
      if (data.show) {
        setConcerts((prev) => prev.map((c) => (c.id === showId ? (data.show as BandConcertStop) : c)));
      }
      setReservationResult(
        `Confirmed ${data.seatsCount} VIP seat(s) for ${data.show?.city} — Pass Ref ${data.reservationRef} ($${data.totalUsd?.toLocaleString()}).`,
      );
      setReservingShowId(null);
      setVipGuestName('');
      setVipGuestEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'VIP reservation failed.');
    } finally {
      setReservingLoading(false);
    }
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingLoading(true);
    setError(null);
    setBookingConfirmation(null);
    try {
      const res = await fetch('/api/band/booking', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          clientName: bookingClientName.trim(),
          email: bookingEmail.trim(),
          eventType: bookingEventType,
          cityCountry: bookingCity.trim(),
          eventDate: bookingDate.trim(),
          needs5kLivestream: booking5k,
          notes: bookingNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit concert booking.');
      setBookingsCount(data.bookingsCount ?? bookingsCount + 1);
      setBookingConfirmation(`Booking logged with Touring Desk — Ref ${data.booking?.bookingRef}.`);
      setBookingClientName('');
      setBookingEmail('');
      setBookingCity('');
      setBookingDate('');
      setBookingNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Concert booking inquiry failed.');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleExportEpkCsv = () => {
    downloadCsvFile(
      'smartforx-band-music-platforms-epk.csv',
      ['Platform', 'Category', 'Handle', 'Channel URL', 'Audience Reach', 'Status'],
      platforms.map((p) => [
        p.platform,
        p.category,
        p.handleOrEndpoint,
        p.channelUrl,
        p.audienceReachLabel,
        p.connected ? 'Connected' : 'Paused',
      ]),
    );
  };

  const activeSuite = useMemo(
    () => BAND_VISUAL_SUITES.find((s) => s.id === activeSuiteId) || BAND_VISUAL_SUITES[0],
    [activeSuiteId],
  );

  const visiblePlatforms = useMemo(() => {
    const q = platformSearch.trim().toLowerCase();
    return platforms.filter((p) => {
      const catMatch = categoryFilter === 'All' || p.category === categoryFilter;
      const qMatch =
        !q ||
        p.platform.toLowerCase().includes(q) ||
        p.handleOrEndpoint.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [platforms, categoryFilter, platformSearch]);

  return (
    <div className="bg-transparent text-[#FAFAFA]">
      {/* Hero Soundstage & Live 5K Animation Switcher */}
      <section className="mx-auto max-w-[1280px] px-6 pb-16 pt-12">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              <Music2 className="h-3.5 w-3.5" />
              <span>SMARTFORX Band Music &amp; 5K Soundstage</span>
            </p>
            <h1 className="font-display text-3xl font-bold tracking-[-0.025em] leading-[1.08] text-[#FAFAFA] sm:text-5xl [text-wrap:balance]">
              {bandName}
            </h1>
            <p className="text-sm leading-relaxed text-[#94A3B8] sm:text-base">
              {siteContent.bandTaglineOverride || tagline}
            </p>

            {/* Quick Stage Jump Links */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              <a
                href="#band-5k-studio"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-xs font-semibold text-[#06070B] shadow-[0_10px_28px_-10px_rgba(212,175,55,0.65)] transition-all hover:bg-[#E5C65C] whitespace-nowrap"
              >
                <Video className="h-4 w-4" />
                <span>Open 5K Concert Recorder</span>
              </a>
              <a
                href="#band-vinyl-deck"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.03] px-4 text-xs font-medium text-[#FAFAFA] backdrop-blur-md transition-colors hover:border-[#D4AF37]/50 hover:text-[#FCD34D] whitespace-nowrap"
              >
                <Disc3 className="h-4 w-4 text-[#D4AF37]" />
                <span>Vinyl Player &amp; 16-Step Synth</span>
              </a>
              <a
                href="#band-platforms"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.03] px-4 text-xs font-medium text-[#FAFAFA] backdrop-blur-md transition-colors hover:border-[#D4AF37]/50 hover:text-[#FCD34D] whitespace-nowrap"
              >
                <Globe2 className="h-4 w-4 text-[#D4AF37]" />
                <span>14 Streaming Platforms</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigate('broadcast')}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.1] bg-transparent px-4 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-white/25 hover:text-white whitespace-nowrap"
              >
                <Radio className="h-4 w-4 text-[#D4AF37]" />
                <span>Broadcast Center</span>
              </button>
            </div>

            {/* Live Stage Metrics */}
            <div className="grid grid-cols-2 gap-4 border-t border-white/[0.08] pt-6 sm:grid-cols-4 font-mono tabular-nums">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#71717A]">Total Plays</p>
                <p className="mt-1 text-xl font-bold text-[#FAFAFA]">
                  <AnimatedNumber value={stats.totalPlays} />
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#71717A]">Master Tracks</p>
                <p className="mt-1 text-xl font-bold text-[#FCD34D]">
                  <AnimatedNumber value={stats.totalTracks} />
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#71717A]">Platforms Sync</p>
                <p className="mt-1 text-xl font-bold text-emerald-300">
                  {stats.connectedPlatforms}/{stats.totalPlatforms}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#71717A]">World Shows</p>
                <p className="mt-1 text-xl font-bold text-[#FAFAFA]">
                  {stats.upcomingShows} Cities
                </p>
              </div>
            </div>
          </div>

          {/* Right: Animated Soundstage Visual Director + Run-of-Show Timer + QR */}
          <div className="lg:col-span-6 space-y-4">
            <div className="overflow-hidden rounded-2xl border border-white/[0.12] bg-[#080A11]/82 shadow-[0_32px_90px_-28px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl">
              <AnimatedImage
                src={activeSuite.src}
                alt={activeSuite.label}
                variant={activeAnimation}
                overlayMode={activeOverlay}
                showMotionToggle
                containerClassName="aspect-[16/9] w-full"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070B]/90 via-transparent to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#D4AF37]">
                      5K Stage Feed · {activeSuite.label}
                    </p>
                    <p className="mt-0.5 text-xs text-[#E4E4E7]">{activeSuite.caption}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAutoReel((v) => !v)}
                    className={`rounded border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap ${
                      autoReel
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                        : 'border-white/25 bg-[#09090B]/80 text-[#FAFAFA]'
                    }`}
                  >
                    {autoReel ? 'Auto-Reel On' : 'Auto-Reel Off'}
                  </button>
                </div>
              </AnimatedImage>

              {/* Thumbnail Strip across all Animated Band, Dance & DJ Turntable Visuals */}
              <div className="grid grid-cols-5 gap-1.5 border-t border-white/10 bg-[#09090B] p-2 sm:grid-cols-9">
                {BAND_VISUAL_SUITES.map((suite) => (
                  <button
                    key={suite.id}
                    type="button"
                    onClick={() => {
                      setActiveSuiteId(suite.id);
                      setActiveAnimation(suite.defaultVariant);
                      setActiveOverlay(suite.defaultOverlay);
                      setAutoReel(false);
                    }}
                    className={`group relative overflow-hidden rounded border transition-all ${
                      activeSuiteId === suite.id
                        ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]'
                        : 'border-white/10 opacity-75 hover:opacity-100'
                    }`}
                    title={suite.label}
                  >
                    <img
                      src={suite.src}
                      alt={suite.label}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="pointer-events-none aspect-video w-full select-none object-cover"
                    />
                  </button>
                ))}
              </div>

              {/* Stage Show Clock + Mobile QR (Animation controls locked to consistent preset) */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-3 text-[11px]">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                  5K Soundstage Motion · Locked Consistent
                </span>

                <div className="flex items-center gap-2 font-mono">
                  <span className="text-[#D4AF37] tabular-nums">Set Clock {formatClock(stageTimerSec)}</span>
                  <button
                    type="button"
                    onClick={() => setStageTimerRunning((v) => !v)}
                    className="rounded border border-white/15 px-2 py-0.5 text-[#FAFAFA] hover:border-[#D4AF37]"
                  >
                    {stageTimerRunning ? 'Pause' : 'Start'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStageTimerRunning(false);
                      setStageTimerSec(1200);
                    }}
                    className="rounded border border-white/15 px-2 py-0.5 text-[#A1A1AA] hover:text-[#FAFAFA]"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>

            {bandQrUrl && (
              <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#111114] px-4 py-3">
                <div className="text-xs">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#D4AF37]">
                    Instant Mobile Stage Pass &amp; Link Hub
                  </p>
                  <p className="mt-0.5 text-[#A1A1AA]">
                    Scan QR on phone for live backstage setlist, VIP passes, and 14 music DSP links.
                  </p>
                </div>
                <img
                  src={bandQrUrl}
                  alt="SMARTFORX Band Music QR"
                  draggable={false}
                  className="pointer-events-none h-14 w-14 shrink-0 select-none rounded border border-white/15 bg-white p-1"
                />
              </div>
            )}
          </div>
        </div>

        {/* Live Animated Dance Choreography & DJ Stage Strip */}
        <div className="mt-10 rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-[#121324] via-[#101218] to-[#1A1320] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan-300">
                Kinetic Stage Choreography · Live Motion Dance Visualizer
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">
                Animated Concert Dancers, Club Stage &amp; DJ Turntable Visual Feed
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setDanceStageActive((v) => !v)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition-colors whitespace-nowrap ${
                danceStageActive
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/20 bg-[#09090B] text-[#A1A1AA]'
              }`}
            >
              {danceStageActive ? 'Kinetic Dance Motion: ON' : 'Dance Motion: PAUSED'}
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <motion.div
              animate={danceStageActive ? { y: [0, -4, 0] } : { y: 0 }}
              transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
              className="overflow-hidden rounded-xl border border-amber-400/35 bg-[#09090B]"
            >
              <AnimatedImage
                src={ASSETS.bandDanceStageMotion}
                alt="Live synchronized concert dancers under sweeping laser beams"
                variant={danceStageActive ? 'cinematicParallax' : 'kenBurns'}
                overlayMode="opticScan"
                containerClassName="aspect-video w-full"
              >
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-transparent" />
                <div className="absolute inset-x-3 bottom-2.5">
                  <p className="font-mono text-[10px] uppercase text-[#D4AF37]">Mainstage Laser Choreography</p>
                  <p className="text-xs font-semibold text-[#FAFAFA]">BPM-Synced Afro-Pop Dance Troupe</p>
                </div>
              </AnimatedImage>
            </motion.div>

            <motion.div
              animate={danceStageActive ? { scale: [1, 1.015, 1] } : { scale: 1 }}
              transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
              className="overflow-hidden rounded-xl border border-cyan-400/35 bg-[#09090B]"
            >
              <AnimatedImage
                src={ASSETS.bandDjTurntableMixer}
                alt="Dual-deck pro DJ turntable console with glowing vinyl rings and rainbow EQ"
                variant={danceStageActive ? 'prismBreathe' : 'kenBurns'}
                overlayMode="telemetryGrid"
                containerClassName="aspect-video w-full"
              >
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-transparent" />
                <div className="absolute inset-x-3 bottom-2.5">
                  <p className="font-mono text-[10px] uppercase text-cyan-300">Dual-Deck Pro DJ Console</p>
                  <p className="text-xs font-semibold text-[#FAFAFA]">Crossfader &amp; Live Scratch Turntables</p>
                </div>
              </AnimatedImage>
            </motion.div>

            <motion.div
              animate={danceStageActive ? { y: [0, 3, -3, 0] } : { y: 0 }}
              transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
              className="overflow-hidden rounded-xl border border-fuchsia-400/35 bg-[#09090B]"
            >
              <AnimatedImage
                src={ASSETS.bandClubDanceGroove}
                alt="Vibrant concert dancers grooving under colorful prism spotlights"
                variant={danceStageActive ? 'orbitPulse' : 'kenBurns'}
                overlayMode="specular"
                containerClassName="aspect-video w-full"
              >
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-transparent" />
                <div className="absolute inset-x-3 bottom-2.5">
                  <p className="font-mono text-[10px] uppercase text-fuchsia-300">Prism Spotlights Dance Floor</p>
                  <p className="text-xs font-semibold text-[#FAFAFA]">Crowd &amp; Stage Kinetic Groove</p>
                </div>
              </AnimatedImage>
            </motion.div>
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
            {error}
          </div>
        )}
      </section>

      {/* Pro Dual-Deck DJ Turntable Mixer & Live Crossfader Console */}
      <section id="band-dj-mixer" className="mx-auto max-w-[1200px] border-t border-white/10 px-6 py-14 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
              Dual-Deck Vinyl Turntables · Full Music Live Mixing &amp; 3-Band EQ
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl">
              DJ Turntable Mixer, Crossfader &amp; Multi-Track Song Blending
            </h2>
          </div>
          {scratchNotice && (
            <span className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 font-mono text-xs text-amber-200">
              {scratchNotice}
            </span>
          )}
        </div>

        <div className="grid gap-6 rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-b from-[#13151E] to-[#0B0C11] p-5 lg:grid-cols-12">
          {/* Deck A */}
          <div className="rounded-xl border border-amber-400/35 bg-[#09090B] p-4 space-y-4 lg:col-span-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[#D4AF37]">DECK A · GOLD PLATTER</span>
              <span className="font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                {deckATrack ? `${Math.round(deckATrack.bpm * (1 + deckAPitchPct / 100))} BPM` : '114 BPM'}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-[#D4AF37]">
                <motion.img
                  src={deckATrack ? getCoverSrc(deckATrack.coverAssetKey) : ASSETS.bandDjTurntableMixer}
                  alt="DJ Deck A vinyl"
                  animate={deckAPlaying ? { rotate: 360 } : { rotate: 0 }}
                  transition={deckAPlaying ? { repeat: Infinity, duration: Math.max(1.5, 4 - deckAPitchPct / 20), ease: 'linear' } : { duration: 0.3 }}
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 m-auto h-5 w-5 rounded-full border border-[#D4AF37] bg-[#09090B]" />
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <select
                  aria-label="Select track for DJ Deck A"
                  value={deckATrackId}
                  onChange={(e) => setDeckATrackId(e.target.value)}
                  className="w-full rounded border border-white/15 bg-[#111114] px-2.5 py-1.5 text-xs text-[#FAFAFA]"
                >
                  {tracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.bpm} BPM)
                    </option>
                  ))}
                </select>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDeckAPlaying((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-semibold ${
                      deckAPlaying ? 'bg-red-500 text-white' : 'bg-[#D4AF37] text-[#09090B]'
                    }`}
                  >
                    {deckAPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{deckAPlaying ? 'Stop A' : 'Spin A'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerDjScratchCue('Deck A')}
                    className="rounded border border-amber-400/40 bg-amber-500/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20"
                  >
                    Scratch Cue
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-1 text-[11px] font-mono">
              <div className="flex justify-between text-[#A1A1AA]">
                <span>Deck A Pitch / Tempo</span>
                <span className="text-[#D4AF37] tabular-nums">{deckAPitchPct > 0 ? `+${deckAPitchPct}` : deckAPitchPct}%</span>
              </div>
              <input
                aria-label="Deck A tempo pitch"
                type="range"
                min={-20}
                max={20}
                value={deckAPitchPct}
                onChange={(e) => setDeckAPitchPct(Number(e.target.value))}
                className="w-full accent-[#D4AF37]"
              />
            </div>
          </div>

          {/* Center Crossfader & Master EQ Mixer */}
          <div className="rounded-xl border border-white/15 bg-[#111114] p-4 space-y-4 lg:col-span-4">
            <div className="text-center">
              <p className="font-mono text-[10px] uppercase tracking-widest text-emerald-300">
                Pro Mixer Console · Bass / Mid / Treble EQ
              </p>
              <p className="text-xs text-[#A1A1AA]">Blend full music streams &amp; shape live tone</p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-[11px] font-mono">
              <div>
                <div className="flex justify-between text-amber-300">
                  <span>BASS</span>
                  <span className="tabular-nums">{eqBassGain}%</span>
                </div>
                <input
                  aria-label="Master Bass EQ"
                  type="range"
                  min={10}
                  max={130}
                  value={eqBassGain}
                  onChange={(e) => setEqBassGain(Number(e.target.value))}
                  className="mt-1 w-full accent-[#D4AF37]"
                />
              </div>
              <div>
                <div className="flex justify-between text-emerald-300">
                  <span>MID</span>
                  <span className="tabular-nums">{eqMidGain}%</span>
                </div>
                <input
                  aria-label="Master Mid EQ"
                  type="range"
                  min={10}
                  max={130}
                  value={eqMidGain}
                  onChange={(e) => setEqMidGain(Number(e.target.value))}
                  className="mt-1 w-full accent-emerald-400"
                />
              </div>
              <div>
                <div className="flex justify-between text-cyan-300">
                  <span>TREBLE</span>
                  <span className="tabular-nums">{eqTrebleGain}%</span>
                </div>
                <input
                  aria-label="Master Treble EQ"
                  type="range"
                  min={10}
                  max={130}
                  value={eqTrebleGain}
                  onChange={(e) => setEqTrebleGain(Number(e.target.value))}
                  className="mt-1 w-full accent-cyan-400"
                />
              </div>
            </div>

            <div className="space-y-1 text-[11px] font-mono">
              <div className="flex justify-between text-[#A1A1AA]">
                <span>Resonant Low-Pass Filter Sweep</span>
                <span className="text-fuchsia-300 tabular-nums">{filterSweepHz} Hz</span>
              </div>
              <input
                aria-label="DJ Filter Sweep"
                type="range"
                min={450}
                max={6500}
                step={50}
                value={filterSweepHz}
                onChange={(e) => setFilterSweepHz(Number(e.target.value))}
                className="w-full accent-fuchsia-400"
              />
            </div>

            <div className="rounded-lg border border-white/10 bg-[#09090B] p-3 space-y-1.5">
              <div className="flex justify-between font-mono text-[10px]">
                <span className="text-[#D4AF37]">DECK A ({100 - crossfader}%)</span>
                <span className="font-bold text-[#FAFAFA]">CROSSFADER</span>
                <span className="text-cyan-300">DECK B ({crossfader}%)</span>
              </div>
              <input
                aria-label="DJ Crossfader"
                type="range"
                min={0}
                max={100}
                value={crossfader}
                onChange={(e) => setCrossfader(Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </div>
          </div>

          {/* Deck B */}
          <div className="rounded-xl border border-cyan-400/35 bg-[#09090B] p-4 space-y-4 lg:col-span-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-cyan-300">DECK B · CYAN PLATTER</span>
              <span className="font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                {deckBTrack ? `${Math.round(deckBTrack.bpm * (1 + deckBPitchPct / 100))} BPM` : '122 BPM'}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-cyan-400">
                <motion.img
                  src={deckBTrack ? getCoverSrc(deckBTrack.coverAssetKey) : ASSETS.bandDjTurntableMixer}
                  alt="DJ Deck B vinyl"
                  animate={deckBPlaying ? { rotate: 360 } : { rotate: 0 }}
                  transition={deckBPlaying ? { repeat: Infinity, duration: Math.max(1.5, 4 - deckBPitchPct / 20), ease: 'linear' } : { duration: 0.3 }}
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 m-auto h-5 w-5 rounded-full border border-cyan-400 bg-[#09090B]" />
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <select
                  aria-label="Select track for DJ Deck B"
                  value={deckBTrackId}
                  onChange={(e) => setDeckBTrackId(e.target.value)}
                  className="w-full rounded border border-white/15 bg-[#111114] px-2.5 py-1.5 text-xs text-[#FAFAFA]"
                >
                  {tracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.bpm} BPM)
                    </option>
                  ))}
                </select>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDeckBPlaying((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-semibold ${
                      deckBPlaying ? 'bg-red-500 text-white' : 'bg-cyan-400 text-[#09090B]'
                    }`}
                  >
                    {deckBPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{deckBPlaying ? 'Stop B' : 'Spin B'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerDjScratchCue('Deck B')}
                    className="rounded border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/20"
                  >
                    Scratch Cue
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-1 text-[11px] font-mono">
              <div className="flex justify-between text-[#A1A1AA]">
                <span>Deck B Pitch / Tempo</span>
                <span className="text-cyan-300 tabular-nums">{deckBPitchPct > 0 ? `+${deckBPitchPct}` : deckBPitchPct}%</span>
              </div>
              <input
                aria-label="Deck B tempo pitch"
                type="range"
                min={-20}
                max={20}
                value={deckBPitchPct}
                onChange={(e) => setDeckBPitchPct(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Upgraded 5K Live Stage Video & 510 kbps Band Audio Recorder */}
      <LiveBroadcastRecorder
        sectionId="band-5k-studio"
        broadcastTitle={releaseTitle}
        broadcastSector={releaseGenre}
        kickerLabel="5K Live Stage Video & 48kHz Band Mastering Recorder"
        headingTitle="Record Ultra-Sharp 5K Live Band Sets, Music Videos & 510 kbps Spatial Audio."
        description="5120×2880 supersampled concert visuals paired with 85 Hz stage rumble cut, 3.4 kHz lead instrument & vocal presence clarity, 10 kHz shimmer, and instant master export."
        bannerBrand="SMARTFORX BAND 5K"
        onCaptureReady={(clip) => setCaptured5kTakes((prev) => [clip, ...prev].slice(0, 6))}
      />

      {captured5kTakes.length > 0 && (
        <section className="mx-auto max-w-[1200px] px-6 pb-8">
          <div className="rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
              Session 5K Concert Takes ({captured5kTakes.length})
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {captured5kTakes.map((take, idx) => (
                <div key={`${take.url}-${idx}`} className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-xs">
                  <span className="font-mono text-[#FAFAFA] tabular-nums">
                    Take #{captured5kTakes.length - idx} · {formatClock(take.durationSec)} ({take.sizeMb} MB)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      downloadPrivateFile({
                        filename: `smartforx-band-5k-take-${idx + 1}.${take.ext}`,
                        hrefUrl: take.url,
                        mimeType: `video/${take.ext}`,
                        title: `Band 5K Concert Take #${captured5kTakes.length - idx}`,
                        format: take.ext,
                        sizeBytes: Math.round(Number(take.sizeMb) * 1024 * 1024) || 0,
                        sourceRoute: 'band-music',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded bg-[#D4AF37] px-2.5 py-1 text-[11px] font-semibold text-[#09090B]"
                  >
                    <Download className="h-3 w-3" />
                    <span>Save</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Multi-Stem Vinyl Player + Bass/Tutter/Altire/Soprano 8-Lane Sequencer + Recording Beats & Social Auto-Boost */}
      <section id="band-vinyl-deck" className="mx-auto max-w-[1200px] border-t border-white/10 px-6 py-16 space-y-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
              Bass · Tutter · Altire · Soprano · Recording Beats &amp; All-Social Boost
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl">
              Record Over Pro Beats, Publish Music &amp; Auto-Boost All Social Media
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleStemRecorder}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                stemRecording
                  ? 'border-red-400 bg-red-600 text-white'
                  : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
              }`}
            >
              {stemRecording ? <Square className="h-3.5 w-3.5 fill-current" /> : <Mic className="h-3.5 w-3.5 text-emerald-300" />}
              <span>
                {stemRecording
                  ? `Stop Recording (${formatClock(stemDurationSec)})`
                  : 'Record Vocals Over Beat'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowPublishTrack((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showPublishTrack ? 'Close Track Publisher' : 'Publish Master Track'}</span>
            </button>
          </div>
        </div>

        {boostBannerNotice && (
          <div className="rounded-xl border border-emerald-400/45 bg-gradient-to-r from-emerald-500/15 via-cyan-500/10 to-amber-500/15 p-4 text-xs text-emerald-200">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              All-Social Media Viral Boost Active
            </p>
            <p className="mt-1">{boostBannerNotice}</p>
          </div>
        )}

        {stemError && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">{stemError}</div>
        )}

        {/* Dedicated Music Recording Studio + Instant Publish & Social Boost Panel */}
        <form
          onSubmit={handlePublishRecordedTrack}
          className="rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-[#10181C] via-[#111114] to-[#17121E] p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                Creator Recording &amp; Instant All-Social Boost Pipeline
              </p>
              <h3 className="font-display text-base font-bold text-[#FAFAFA]">
                Pick a Recording Beat, Tag Vocal Harmonies (Bass / Tutter / Altire / Soprano) &amp; Publish Everywhere
              </h3>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#E4E4E7] cursor-pointer">
              <input
                type="checkbox"
                checked={playBeatDuringRec}
                onChange={(e) => setPlayBeatDuringRec(e.target.checked)}
                className="accent-emerald-400"
              />
              <span>Auto-play selected beat while recording</span>
            </label>
          </div>

          {stemClipUrl && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-[#09090B] p-3.5">
              <div className="text-xs">
                <p className="font-mono uppercase tracking-wider text-emerald-300">
                  Recorded Studio Take Ready ({formatClock(stemDurationSec)})
                </p>
                <audio controls src={stemClipUrl} className="mt-2 h-8" />
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadPrivateFile({
                    filename: `smartforx-band-stem-${Date.now()}.webm`,
                    hrefUrl: stemClipUrl,
                    mimeType: 'audio/webm',
                    title: recordedTrackTitle.trim() || 'Band Studio Live Mic Audio Stem',
                    format: 'webm',
                    sourceRoute: 'band-music',
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-[#09090B]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Audio Take</span>
              </button>
            </div>
          )}

          {/* Recording Beats Picker */}
          <div className="space-y-1.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
              Full Backing Beats &amp; Grooves for Recording Music
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {RECORDING_BEAT_KITS.map((kit) => {
                const selected = selectedBeatKitId === kit.id;
                return (
                  <button
                    key={kit.id}
                    type="button"
                    onClick={() => handleSelectBeatKit(kit.id)}
                    className={`rounded-lg border p-2.5 text-left transition-colors ${
                      selected
                        ? 'border-emerald-400 bg-emerald-500/15 text-[#FAFAFA]'
                        : 'border-white/10 bg-[#09090B] text-[#A1A1AA] hover:border-white/30'
                    }`}
                  >
                    <p className="truncate text-xs font-semibold">{kit.name}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-[#D4AF37]">
                      {kit.bpm} BPM · {kit.musicalKey}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              minLength={2}
              value={recordedTrackTitle}
              onChange={(e) => setRecordedTrackTitle(e.target.value)}
              placeholder="Song / Recording Title (e.g. Nairobi Starlight)"
              className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
            />
            <input
              value={recordedArtistName}
              onChange={(e) => setRecordedArtistName(e.target.value)}
              placeholder="Artist / Singer / Producer Name"
              className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
            />
            <input
              value={recordedTrackGenre}
              onChange={(e) => setRecordedTrackGenre(e.target.value)}
              placeholder="Genre (e.g. Afro-Brass / Amapiano)"
              className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
            />
            <button
              type="submit"
              disabled={publishingRecorded}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-400 via-[#D4AF37] to-cyan-400 px-4 py-2 text-xs font-bold text-[#09090B] hover:opacity-95 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{publishingRecorded ? 'Publishing & Boosting...' : 'Publish & Auto-Boost All Socials'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono text-[10px] uppercase text-[#A1A1AA]">Recorded Voices:</span>
              {(['Bass', 'Tutter', 'Altire', 'Soprano'] as BandVoiceLayer[]).map((voice) => {
                const active = selectedVoiceLayers.includes(voice);
                return (
                  <button
                    key={voice}
                    type="button"
                    onClick={() =>
                      setSelectedVoiceLayers((prev) =>
                        prev.includes(voice)
                          ? prev.length > 1
                            ? prev.filter((v) => v !== voice)
                            : prev
                          : [...prev, voice],
                      )
                    }
                    className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-white/15 bg-[#09090B] text-[#71717A]'
                    }`}
                  >
                    {voice}
                  </button>
                );
              })}
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-emerald-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoBoostOnPublish}
                onChange={(e) => setAutoBoostOnPublish(e.target.checked)}
                className="accent-emerald-400"
              />
              <span>Auto-boost across all {platforms.length || 14} connected social &amp; DSP networks</span>
            </label>
          </div>
        </form>

        {showPublishTrack && (
          <form onSubmit={handlePublishTrack} className="grid gap-4 rounded-xl border border-[#D4AF37]/35 bg-[#111114] p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="tr-title" className="block text-xs text-[#A1A1AA]">
                Track Title
              </label>
              <input
                id="tr-title"
                required
                minLength={2}
                value={newTrackTitle}
                onChange={(e) => setNewTrackTitle(e.target.value)}
                placeholder="e.g. Rift Valley Gold"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
              />
            </div>
            <div>
              <label htmlFor="tr-album" className="block text-xs text-[#A1A1AA]">
                Album / EP
              </label>
              <input
                id="tr-album"
                value={newTrackAlbum}
                onChange={(e) => setNewTrackAlbum(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
              />
            </div>
            <div>
              <label htmlFor="tr-genre" className="block text-xs text-[#A1A1AA]">
                Genre &amp; Artist
              </label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <input
                  value={newTrackGenre}
                  onChange={(e) => setNewTrackGenre(e.target.value)}
                  className="rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-2 text-xs text-[#FAFAFA]"
                />
                <input
                  value={newTrackArtist}
                  onChange={(e) => setNewTrackArtist(e.target.value)}
                  className="rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-2 text-xs text-[#FAFAFA]"
                />
              </div>
            </div>
            <div className="flex flex-col justify-between gap-2">
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="number"
                  min={60}
                  max={200}
                  value={newTrackBpm}
                  onChange={(e) => setNewTrackBpm(Number(e.target.value))}
                  aria-label="BPM"
                  className="rounded border border-white/15 bg-[#09090B] px-2 py-1.5 text-xs text-[#FAFAFA]"
                />
                <input
                  value={newTrackKey}
                  onChange={(e) => setNewTrackKey(e.target.value)}
                  aria-label="Key"
                  className="rounded border border-white/15 bg-[#09090B] px-2 py-1.5 text-xs text-[#FAFAFA]"
                />
                <select
                  value={newTrackSeed}
                  onChange={(e) => setNewTrackSeed(e.target.value as BandTrackItem['audioSeed'])}
                  aria-label="Synth sound seed"
                  className="rounded border border-white/15 bg-[#09090B] px-1.5 py-1.5 text-[11px] text-[#FAFAFA]"
                >
                  <option value="afro-brass">Afro Brass</option>
                  <option value="obsidian-synth">Synth</option>
                  <option value="arena-anthem">Anthem</option>
                  <option value="velvet-jazz">Jazz</option>
                  <option value="nairobi-groove">Groove</option>
                  <option value="royal-orchestra">Orchestra</option>
                </select>
              </div>
              <div className="flex gap-2">
                <select
                  value={newTrackCover}
                  onChange={(e) => setNewTrackCover(e.target.value as BandTrackItem['coverAssetKey'])}
                  aria-label="Track cover artwork"
                  className="flex-1 rounded border border-white/15 bg-[#09090B] px-2 py-1.5 text-[11px] text-[#FAFAFA]"
                >
                  <option value="bandDjTurntableMixer">DJ Turntable</option>
                  <option value="bandDanceStageMotion">Dance Mainstage</option>
                  <option value="bandClubDanceGroove">Club Choreography</option>
                  <option value="bandVinylAlbumCover">Vinyl LP</option>
                  <option value="bandLiveStageArena">Arena Stage</option>
                  <option value="bandRecordingStudio">Studio Desk</option>
                  <option value="bandDrumPercussionRig">Percussion Rig</option>
                  <option value="bandSynthBrassSuite">Brass &amp; Synth</option>
                  <option value="bandBackstageLounge">Backstage</option>
                </select>
                <button
                  type="submit"
                  disabled={savingTrack}
                  className="rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                >
                  {savingTrack ? 'Saving...' : 'Add Track'}
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Spinning Vinyl Active Deck + Real-Time FFT Spectrum + Track Catalogue with Social Boost */}
          <div className="lg:col-span-6 space-y-4">
            {activeTrack && (
              <div className="rounded-xl border border-[#D4AF37]/35 bg-[#111114] p-5 space-y-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-[#D4AF37]/70">
                    <motion.img
                      src={getCoverSrc(activeTrack.coverAssetKey)}
                      alt={activeTrack.title}
                      animate={trackPlaying ? { rotate: 360 } : { rotate: 0 }}
                      transition={trackPlaying ? { repeat: Infinity, duration: 5, ease: 'linear' } : { duration: 0.3 }}
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 m-auto h-5 w-5 rounded-full border border-[#D4AF37] bg-[#09090B]" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#D4AF37]">
                      {trackPlaying ? 'LIVE AUDIO DECK · PLAYING SYNTH MASTER' : 'ACTIVE VINYL DECK'} · {activeTrack.bpm} BPM · {activeTrack.musicalKey}
                    </p>
                    <h3 className="truncate font-display text-lg font-bold text-[#FAFAFA]">{activeTrack.title}</h3>
                    <p className="text-xs text-[#A1A1AA]">
                      {activeTrack.featuredArtist} · {activeTrack.album} ({activeTrack.genre})
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleTrackPlay(activeTrack)}
                    className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
                  >
                    {trackPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    <span>{trackPlaying ? 'Pause' : 'Play Master'}</span>
                  </button>
                </div>

                {/* Real-Time Web Audio FFT Analyzer Canvas */}
                <canvas
                  ref={fftCanvasRef}
                  width={560}
                  height={64}
                  className="h-16 w-full rounded-lg border border-white/10 bg-[#09090B]"
                />
              </div>
            )}

            {/* Track List + Live All-Social Boost Button */}
            <div className="space-y-2.5">
              {loading && tracks.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#111114] p-6 text-xs text-[#A1A1AA]">
                  Loading SMARTFORX Band catalog...
                </div>
              ) : (
                tracks.map((track, idx) => {
                  const isCurrent = activeTrack?.id === track.id;
                  const isPlayingThis = isCurrent && trackPlaying;
                  const isBoosted = track.boostStatus && track.boostStatus !== 'Standard' && track.boostStatus !== 'Paused';
                  return (
                    <motion.div
                      key={track.id}
                      initial={{ opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.2) }}
                      whileHover={{ x: 2 }}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors ${
                        isCurrent ? 'border-[#D4AF37]/50 bg-[#16140E]' : 'border-white/10 bg-[#111114] hover:border-white/25'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggleTrackPlay(track)}
                          aria-label={isPlayingThis ? `Pause ${track.title}` : `Play ${track.title}`}
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                            isPlayingThis
                              ? 'bg-[#D4AF37] text-[#09090B]'
                              : 'border border-white/20 bg-[#09090B] text-[#FAFAFA] hover:border-[#D4AF37]'
                          }`}
                        >
                          {isPlayingThis ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        </button>
                        <img
                          src={getCoverSrc(track.coverAssetKey)}
                          alt={track.title}
                          draggable={false}
                          referrerPolicy="no-referrer"
                          className="pointer-events-none h-10 w-10 shrink-0 select-none rounded border border-white/10 object-cover"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-semibold text-[#FAFAFA]">{track.title}</p>
                            {isBoosted && (
                              <span className="rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300">
                                {track.boostStatus}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[11px] text-[#A1A1AA]">
                            {track.genre} · {track.bpm} BPM · {track.musicalKey}
                            {track.voiceLayers?.length ? ` · ${track.voiceLayers.join('/')}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                        <span className="text-[#A1A1AA]">{track.playsCount.toLocaleString()}</span>
                        <button
                          type="button"
                          onClick={() => handleLikeTrack(track.id)}
                          className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] transition-colors ${
                            likedIds[track.id]
                              ? 'border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#D4AF37]'
                              : 'border-white/15 text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#FAFAFA]'
                          }`}
                        >
                          <Heart className="h-3 w-3" />
                          <span>{track.likesCount}</span>
                        </button>
                        <button
                          type="button"
                          disabled={boostingTrackId === track.id}
                          onClick={() => handleBoostTrackOnSocials(track, 2)}
                          className="inline-flex items-center gap-1 rounded border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
                        >
                          <Share2 className="h-3 w-3" />
                          <span>{boostingTrackId === track.id ? 'Boosting...' : 'Boost Socials'}</span>
                        </button>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: 4-Voice Bass/Tutter/Altire/Soprano Studio Pads + 8-Lane 16-Step Drum & Vocal Sequencer */}
          <div className="lg:col-span-6 rounded-xl border border-white/10 bg-[#111114] p-5 space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">
                  4-Voice Harmony Studio &amp; 8-Lane Beat Sequencer
                </p>
                <h3 className="font-display text-base font-bold text-[#FAFAFA]">
                  Bass, Tutter, Altire &amp; Soprano + Chord Pads
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSeqPlaying((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                  seqPlaying
                    ? 'bg-red-500 text-white'
                    : 'bg-[#D4AF37] text-[#09090B] hover:bg-[#E0BE4A]'
                }`}
              >
                {seqPlaying ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3" />}
                <span>{seqPlaying ? 'Stop Beat' : 'Start Beat'}</span>
              </button>
            </div>

            {/* Requested Vocal/Instrument Harmony Pads: Bass, Tutter, Altire (Alto), Soprano */}
            <div className="grid grid-cols-2 gap-2">
              {HARMONY_VOICE_PADS.map((pad) => (
                <button
                  key={pad.id}
                  type="button"
                  onClick={() => {
                    pad.freqs.forEach((f, i) => {
                      window.setTimeout(() => triggerSynthNote(f, 0.36, pad.wave, 0.12), i * 32);
                    });
                  }}
                  className={`rounded-lg border px-3 py-2 text-left transition-transform active:scale-[0.98] ${pad.accentClass}`}
                >
                  <p className="text-xs font-bold">{pad.title}</p>
                  <p className="font-mono text-[10px] opacity-85">{pad.rangeLabel} · Tap Voice</p>
                </button>
              ))}
            </div>

            {/* 4 Polyphonic Live Stage Chords */}
            <div className="grid grid-cols-2 gap-2">
              {CHORD_PADS.map((pad) => (
                <button
                  key={pad.id}
                  type="button"
                  onClick={() => playChordPad(pad.notes)}
                  className="rounded-lg border border-[#D4AF37]/30 bg-[#09090B] px-3 py-2 text-left transition-all hover:border-[#D4AF37] active:scale-[0.98]"
                >
                  <p className="text-xs font-semibold text-[#FAFAFA]">{pad.label}</p>
                  <p className="font-mono text-[10px] text-[#D4AF37]">{pad.sub} · Tap Chord</p>
                </button>
              ))}
            </div>

            {/* Tempo Slider */}
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between font-mono">
                <span className="text-[#A1A1AA]">Sequencer Tempo</span>
                <span className="text-[#D4AF37] tabular-nums">{seqBpm} BPM</span>
              </div>
              <input
                aria-label="Sequencer BPM"
                type="range"
                min={70}
                max={175}
                value={seqBpm}
                onChange={(e) => setSeqBpm(Number(e.target.value))}
                className="w-full accent-[#D4AF37]"
              />
            </div>

            {/* 8-Lane 16-Step Matrix */}
            <div className="space-y-2 overflow-x-auto pb-1">
              {SEQUENCER_LANES.map((lane, laneIdx) => (
                <div key={lane} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => triggerDrumHit(laneIdx)}
                    className={`w-16 shrink-0 text-left font-mono text-[10px] font-semibold hover:text-white ${
                      lane === 'Bass'
                        ? 'text-amber-300'
                        : lane === 'Tutter'
                          ? 'text-cyan-300'
                          : lane === 'Altire'
                            ? 'text-emerald-300'
                            : lane === 'Soprano'
                              ? 'text-fuchsia-300'
                              : 'text-[#A1A1AA]'
                    }`}
                  >
                    {lane}
                  </button>
                  <div className="grid flex-1 grid-cols-8 gap-1 sm:grid-cols-16">
                    {(seqGrid[laneIdx] || Array(16).fill(false)).map((active, stepIdx) => {
                      const isPlayhead = seqPlaying && seqStep === stepIdx;
                      return (
                        <button
                          key={stepIdx}
                          type="button"
                          aria-label={`${lane} step ${stepIdx + 1}`}
                          onClick={() =>
                            setSeqGrid((prev) =>
                              prev.map((row, r) => (r === laneIdx ? row.map((v, c) => (c === stepIdx ? !v : v)) : row)),
                            )
                          }
                          className={`h-5 rounded-sm border transition-colors ${
                            active
                              ? isPlayhead
                                ? 'border-white bg-[#FAFAFA]'
                                : laneIdx >= 4
                                  ? 'border-cyan-400 bg-cyan-400/80'
                                  : 'border-[#D4AF37] bg-[#D4AF37]/85'
                              : isPlayhead
                                ? 'border-emerald-400 bg-emerald-500/20'
                                : stepIdx % 4 === 0
                                  ? 'border-white/20 bg-[#18181D]'
                                  : 'border-white/10 bg-[#09090B]'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Multi-Platform Social Boost Feed */}
        {boostCampaigns.length > 0 && (
          <div className="rounded-2xl border border-fuchsia-400/30 bg-gradient-to-r from-[#12111F] via-[#101820] to-[#1A111C] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-fuchsia-300">
                  Live Social Media Music Promotion Engine
                </p>
                <h3 className="font-display text-base font-bold text-[#FAFAFA]">
                  Active All-Social Boost Campaigns ({boostCampaigns.length})
                </h3>
              </div>
              <span className="font-mono text-xs font-bold text-emerald-300 tabular-nums">
                {stats.totalSocialReach?.toLocaleString() ||
                  boostCampaigns.reduce((s, c) => s + c.impressionsCount, 0).toLocaleString()}{' '}
                Total Social Impressions
              </span>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {boostCampaigns.slice(0, 6).map((cmp) => (
                <div
                  key={cmp.id}
                  className="rounded-xl border border-white/10 bg-[#09090B] p-3.5 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="font-bold text-emerald-300">{cmp.status}</span>
                    <span className="text-cyan-300 tabular-nums">{cmp.platformsCount} Socials &amp; DSPs</span>
                  </div>
                  <p className="truncate font-semibold text-[#FAFAFA]">{cmp.trackTitle}</p>
                  <p className="truncate text-[11px] text-[#A1A1AA]">
                    {cmp.artistName} · {cmp.voiceLayers.join(' / ')}
                  </p>
                  <p className="font-mono text-[10px] text-[#D4AF37] tabular-nums">
                    {cmp.impressionsCount.toLocaleString()} reach · {cmp.sharesCount.toLocaleString()} shares
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <StudioEquipmentRack mode="band" boardToken={boardToken} />

      {/* 14-Platform Music & Live Stage Link Hub */}
      <section id="band-platforms" className="mx-auto max-w-[1200px] border-t border-white/10 px-6 py-16 space-y-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
              All-Platforms Music &amp; Stage Network
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl">
              Direct Links to Every Streaming, Stage &amp; Fan Platform
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={platformSearch}
              onChange={(e) => setPlatformSearch(e.target.value)}
              placeholder="Search Spotify, TIDAL, YouTube..."
              className="rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleExportEpkCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
            >
              <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Export Links CSV</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {PLATFORM_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                    : 'border border-white/15 bg-[#111114] text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>Verified Safe HTTPS DSP Links</span>
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePlatforms.map((ch, idx) => {
            const Icon = getPlatformIcon(ch.category);
            const isEditing = editingPlatformId === ch.id;
            return (
              <motion.div
                key={ch.id}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.2) }}
                whileHover={{ y: -2 }}
                className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#111114] p-4 transition-colors hover:border-[#D4AF37]/40"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4AF37]/30 bg-[#09090B] text-[#D4AF37]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#FAFAFA]">{ch.platform}</p>
                        <p className="font-mono text-[10px] text-[#71717A]">{ch.category}</p>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-emerald-400">{ch.audienceReachLabel}</span>
                  </div>

                  {isEditing ? (
                    <div className="space-y-2 border-t border-white/10 pt-2">
                      <input
                        value={editHandle}
                        onChange={(e) => setEditHandle(e.target.value)}
                        placeholder="Handle / Endpoint"
                        className="w-full rounded border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-xs text-[#FAFAFA]"
                      />
                      <input
                        value={editUrl}
                        onChange={(e) => setEditUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full rounded border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-xs text-[#FAFAFA]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={savingPlatform}
                          onClick={() => handleSavePlatformEdit(ch.id)}
                          className="rounded bg-[#D4AF37] px-3 py-1 text-[11px] font-semibold text-[#09090B]"
                        >
                          {savingPlatform ? 'Saving...' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPlatformId(null)}
                          className="rounded border border-white/15 px-3 py-1 text-[11px] text-[#A1A1AA]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="truncate font-mono text-xs text-[#D4AF37]">{ch.handleOrEndpoint}</p>
                      <p className="truncate text-[11px] text-[#71717A]">{ch.channelUrl}</p>
                    </>
                  )}
                </div>

                {!isEditing && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                    <div className="flex items-center gap-1.5">
                      <a
                        href={safeHttpUrl(ch.channelUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2.5 py-1 text-[11px] font-medium text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>Open Link</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(ch.id, ch.channelUrl)}
                        className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-[11px] text-[#E4E4E7] hover:border-[#D4AF37]"
                      >
                        {copiedKey === ch.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        <span>{copiedKey === ch.id ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    {allowInlineEdit && boardToken && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPlatformId(ch.id);
                          setEditHandle(ch.handleOrEndpoint);
                          setEditUrl(ch.channelUrl);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] text-[#A1A1AA] hover:text-[#D4AF37]"
                      >
                        <Settings2 className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* AI Music Release Producer + Rolling MC Teleprompter + Studio Voiceover */}
      <section className="mx-auto max-w-[1200px] border-t border-white/10 px-6 py-16 space-y-8">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
            Executive Music Producer · Rolling MC Stage Teleprompter &amp; 14-DSP Dispatch
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl">
            Produce Album Packages, Synthesize Stage Intros &amp; Push Across All Channels
          </h2>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Producer Form */}
          <form onSubmit={handleProducePack} className="lg:col-span-5 rounded-xl border border-white/10 bg-[#111114] p-6 space-y-4">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#D4AF37]">
              <Sparkles className="h-4 w-4" />
              <span>Release Brief</span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {BAND_FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormat(opt.id)}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    format === opt.id
                      ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FAFAFA]'
                      : 'border-white/10 bg-[#09090B] text-[#A1A1AA] hover:border-white/25'
                  }`}
                >
                  <span className="font-medium">{opt.label}</span>
                  <span className="font-mono text-[10px] text-[#D4AF37]">{opt.badge}</span>
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="band-rel-title" className="block text-xs font-medium text-[#A1A1AA]">
                Release / Concert Title
              </label>
              <input
                id="band-rel-title"
                required
                value={releaseTitle}
                onChange={(e) => setReleaseTitle(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="band-rel-genre" className="block text-xs font-medium text-[#A1A1AA]">
                Musical Genre &amp; Sonic Direction
              </label>
              <input
                id="band-rel-genre"
                required
                value={releaseGenre}
                onChange={(e) => setReleaseGenre(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="band-rel-brief" className="block text-xs font-medium text-[#A1A1AA]">
                Creative Notes &amp; Tour Highlights
              </label>
              <textarea
                id="band-rel-brief"
                rows={3}
                value={creativeBrief}
                onChange={(e) => setCreativeBrief(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={producing}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap"
              >
                <Sliders className="h-3.5 w-3.5" />
                <span>{producing ? 'Producing Pack...' : 'Generate Release Pack'}</span>
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={handleDispatchRelease}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-4 py-2.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-60 whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{publishing ? 'Dispatching...' : 'Push All 14 DSPs'}</span>
              </button>
            </div>

            {publishNotice && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                {publishNotice}
              </div>
            )}
          </form>

          {/* Right: MC Teleprompter + Studio Voiceover + Produced Assets */}
          <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#111114] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'teleprompter', label: 'MC Stage Teleprompter' },
                    { id: 'liner', label: 'Album Liner Notes' },
                    { id: 'shots', label: '5K Camera Shot List' },
                    { id: 'press', label: 'Press Wire Lead' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActivePackageTab(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                      activePackageTab === tab.id
                        ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                        : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {activePackageTab === 'teleprompter' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPrompterPlaying((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 font-semibold text-[#09090B]"
                    >
                      {prompterPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      <span>{prompterPlaying ? 'Pause Scroll' : 'Roll Prompt'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPrompterPlaying(false);
                        if (prompterBoxRef.current) prompterBoxRef.current.scrollTop = 0;
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-[#A1A1AA] hover:text-[#FAFAFA]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Top</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrompterMirror((v) => !v)}
                      className={`rounded-lg border px-2.5 py-1.5 ${
                        prompterMirror ? 'border-[#D4AF37] text-[#D4AF37]' : 'border-white/15 text-[#A1A1AA]'
                      }`}
                    >
                      Mirror
                    </button>
                  </div>

                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-[#A1A1AA] tabular-nums">{prompterWpm} WPM</span>
                    <input
                      aria-label="Teleprompter speed"
                      type="range"
                      min={60}
                      max={200}
                      value={prompterWpm}
                      onChange={(e) => setPrompterWpm(Number(e.target.value))}
                      className="w-24 accent-[#D4AF37]"
                    />
                  </div>
                </div>

                <div
                  ref={prompterBoxRef}
                  className={`h-44 overflow-y-auto rounded-lg border border-[#D4AF37]/30 bg-[#09090B] p-4 text-lg leading-relaxed text-[#FAFAFA] ${
                    prompterMirror ? '-scale-x-100' : ''
                  }`}
                >
                  {teleprompterText}
                </div>

                <textarea
                  rows={2}
                  value={teleprompterText}
                  onChange={(e) => setTeleprompterText(e.target.value)}
                  aria-label="Edit stage MC script"
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#E4E4E7] focus:border-[#D4AF37] focus:outline-none"
                />

                {/* Studio Voiceover Synthesis Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#09090B] p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Volume2 className="h-4 w-4 text-[#D4AF37]" />
                    <select
                      aria-label="Studio stage voice"
                      value={voiceName}
                      onChange={(e) => setVoiceName(e.target.value)}
                      className="rounded border border-white/15 bg-[#111114] px-2.5 py-1.5 text-xs text-[#FAFAFA]"
                    >
                      {VOICE_OPTIONS.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={synthesizingAudio}
                      onClick={handleGenerateVoiceover}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                    >
                      <Headphones className="h-3.5 w-3.5" />
                      <span>{synthesizingAudio ? 'Synthesizing...' : 'Generate MC Voiceover'}</span>
                    </button>
                  </div>
                  {audioLatencyMs !== null && (
                    <span className="font-mono text-[10px] text-emerald-400 tabular-nums">
                      Mastered in {audioLatencyMs}ms
                    </span>
                  )}
                </div>

                {audioSrc && <audio ref={audioElRef} controls src={audioSrc} className="w-full h-9" />}
              </div>
            )}

            {activePackageTab === 'liner' && (
              <pre className="whitespace-pre-wrap rounded-lg border border-white/10 bg-[#09090B] p-4 font-mono text-xs leading-relaxed text-[#E4E4E7]">
                {production?.albumLinerNotes ||
                  `Release: ${releaseTitle}\nGenre: ${releaseGenre}\nSpec: 5K UHD Video + 48kHz / 510 kbps Spatial Audio\nClick "Generate Release Pack" to compose custom liner notes.`}
              </pre>
            )}

            {activePackageTab === 'shots' && (
              <ul className="space-y-2 text-xs text-[#E4E4E7]">
                {(
                  production?.stageShotList || [
                    '00:00–00:10 | Wide 5K cinema crane glide across illuminated obsidian brass stage',
                    '00:10–00:28 | Macro drumstick rim-shot & dual vocal condenser close-up',
                    '00:28–00:50 | Full band horn drop with arena crowd sweep in 60fps 5K',
                    '00:50–01:10 | Direct QR overlay & 14 music platform release card',
                  ]
                ).map((shot, idx) => (
                  <li key={idx} className="flex items-start gap-2 rounded-lg border border-white/10 bg-[#09090B] p-3">
                    <Film className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                    <span>{shot}</span>
                  </li>
                ))}
              </ul>
            )}

            {activePackageTab === 'press' && (
              <div className="space-y-3 rounded-lg border border-white/10 bg-[#09090B] p-4 text-xs text-[#E4E4E7]">
                <p className="leading-relaxed">
                  {production?.pressPitchLead ||
                    `FOR IMMEDIATE RELEASE — SMARTFORX Obsidian Collective launches "${releaseTitle}" (${releaseGenre}) worldwide in 5K Ultra-HD and 24-bit spatial audio across 14 streaming & touring networks.`}
                </p>
                {production?.platformPosts && production.platformPosts.length > 0 && (
                  <div className="border-t border-white/10 pt-3">
                    <p className="font-mono text-[10px] uppercase text-[#D4AF37]">
                      Queued Platform Captions ({production.platformPosts.length})
                    </p>
                    <div className="mt-2 max-h-40 space-y-2 overflow-y-auto">
                      {production.platformPosts.slice(0, 6).map((post) => (
                        <div key={post.channelId} className="rounded border border-white/10 bg-[#111114] p-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#D4AF37]">{post.platform}</span>
                            <a
                              href={safeHttpUrl(post.launchShareUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[10px] text-[#FAFAFA] hover:text-[#D4AF37]"
                            >
                              <span>Launch Share</span>
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          </div>
                          <p className="mt-1 text-[11px] text-[#D4D4D8]">{post.caption}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* World Tour VIP Seat Reservations & Live Concert Booking */}
      <section className="mx-auto max-w-[1200px] border-t border-white/10 px-6 py-16 space-y-8">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
            World Tour Dates · VIP Backstage Reservations &amp; Event Booking
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl">
            Live Arena Tour Schedule &amp; Book SMARTFORX Obsidian Collective
          </h2>
        </div>

        {reservationResult && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
            {reservationResult}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Tour Dates */}
          <div className="lg:col-span-7 space-y-3">
            {concerts.map((show, idx) => (
              <motion.div
                key={show.id}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
                whileHover={{ y: -2 }}
                className="rounded-xl border border-white/10 bg-[#111114] p-4 space-y-3 transition-colors hover:border-[#D4AF37]/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" />
                      <h3 className="font-display text-base font-bold text-[#FAFAFA]">
                        {show.city}, {show.country}
                      </h3>
                      {show.livestream5kReady && (
                        <span className="rounded border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2 py-0.5 font-mono text-[10px] text-[#D4AF37]">
                          5K Simulcast
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#A1A1AA]">
                      {show.venue} · {show.tourLeg} · {show.dateLabel}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-right">
                    <div className="font-mono text-xs tabular-nums">
                      <p className="font-bold text-[#D4AF37]">${show.ticketPriceUsd} VIP</p>
                      <p className="text-[10px] text-[#A1A1AA]">{show.vipSeatsRemaining} seats left</p>
                    </div>
                    <button
                      type="button"
                      disabled={show.vipSeatsRemaining <= 0}
                      onClick={() => setReservingShowId((prev) => (prev === show.id ? null : show.id))}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50 whitespace-nowrap"
                    >
                      <Ticket className="h-3.5 w-3.5" />
                      <span>Reserve VIP</span>
                    </button>
                  </div>
                </div>

                {reservingShowId === show.id && (
                  <form
                    onSubmit={(e) => handleReserveVipSeats(e, show.id)}
                    className="grid gap-2.5 border-t border-white/10 pt-3 sm:grid-cols-4"
                  >
                    <input
                      required
                      value={vipGuestName}
                      onChange={(e) => setVipGuestName(e.target.value)}
                      placeholder="Guest full name"
                      className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
                    />
                    <input
                      type="email"
                      required
                      value={vipGuestEmail}
                      onChange={(e) => setVipGuestEmail(e.target.value)}
                      placeholder="VIP email"
                      className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
                    />
                    <input
                      type="number"
                      min={1}
                      max={Math.min(8, show.vipSeatsRemaining)}
                      value={vipSeatsCount}
                      onChange={(e) => setVipSeatsCount(Number(e.target.value))}
                      className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
                    />
                    <button
                      type="submit"
                      disabled={reservingLoading}
                      className="rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-[#09090B] hover:bg-emerald-300"
                    >
                      {reservingLoading ? 'Confirming...' : 'Confirm Pass'}
                    </button>
                  </form>
                )}
              </motion.div>
            ))}
          </div>

          {/* Right: Live Band Booking Form */}
          <form onSubmit={handleSubmitBooking} className="lg:col-span-5 rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#FAFAFA]">
                <Calendar className="h-4 w-4 text-[#D4AF37]" />
                <span>Book Band for Summit or Concert</span>
              </h3>
              <span className="font-mono text-[10px] text-[#A1A1AA] tabular-nums">{bookingsCount} In Queue</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={bookingClientName}
                onChange={(e) => setBookingClientName(e.target.value)}
                placeholder="Organizer / Brand Name"
                className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
              />
              <input
                type="email"
                required
                value={bookingEmail}
                onChange={(e) => setBookingEmail(e.target.value)}
                placeholder="Booking email"
                className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={bookingCity}
                onChange={(e) => setBookingCity(e.target.value)}
                placeholder="City & Country (e.g. Kigali, Rwanda)"
                className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
              />
              <input
                type="date"
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
              />
            </div>

            <select
              value={bookingEventType}
              onChange={(e) => setBookingEventType(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
            >
              <option>Arena Concert &amp; 5K Global Livestream</option>
              <option>Executive Summit Gala Headline Set</option>
              <option>International Cultural &amp; Music Festival</option>
              <option>Private Sovereign &amp; Diplomatic Reception</option>
            </select>

            <textarea
              rows={2}
              value={bookingNotes}
              onChange={(e) => setBookingNotes(e.target.value)}
              placeholder="Stage size, acoustic ensemble count, or broadcast rider notes..."
              className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
            />

            <label className="flex items-center gap-2 text-xs text-[#E4E4E7] cursor-pointer">
              <input
                type="checkbox"
                checked={booking5k}
                onChange={(e) => setBooking5k(e.target.checked)}
                className="accent-[#D4AF37]"
              />
              <span>Include 5K Multi-Cam Mobile Broadcast &amp; 510 kbps Mix Truck</span>
            </label>

            {bookingConfirmation && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">
                {bookingConfirmation}
              </div>
            )}

            <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-400" />
              <span>
                Event &amp; Venue Safety Verified: Organizer contact details are encrypted and routed solely to SMARTFORX Tour Operations.
              </span>
            </div>

            <button
              type="submit"
              disabled={bookingLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{bookingLoading ? 'Sending Inquiry...' : 'Submit Concert Booking Request'}</span>
            </button>
          </form>
        </div>

        {/* All-Platform Release Dispatch Ledger */}
        {dispatches.length > 0 && (
          <div className="rounded-xl border border-white/10 bg-[#111114] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#D4AF37]">
                <Layers className="h-3.5 w-3.5" />
                <span>Band Music Global Release Ledger ({dispatches.length})</span>
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {dispatches.slice(0, 6).map((disp) => (
                <div key={disp.id} className="rounded-lg border border-white/10 bg-[#09090B] p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-[#D4AF37]">{disp.formatLabel}</span>
                    <span className="font-mono text-[10px] text-emerald-400">
                      {disp.platformsCount} DSPs · {disp.digest}
                    </span>
                  </div>
                  <p className="font-semibold text-[#FAFAFA]">{disp.title}</p>
                  <p className="text-[#A1A1AA] line-clamp-2">{disp.summary}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <GlobalEquipmentTechGrid
        variant="compact"
        focusDomain="Spatial & Studio Hardware"
        onNavigate={onNavigate}
        heading="Live Concert Stage Rigging & Spatial Audio Hardware"
        subheading="Explore holographic stage directors, 510 kbps DSP racks, and clean megawatt tour power rigs keeping every global venue concert-ready."
      />
    </div>
  );
}
