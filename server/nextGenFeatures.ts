import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';

export type EmpatheticToneMode = 'balanced' | 'calm' | 'warm' | 'encouraging' | 'analytical';

export type CreativeStudioKind = 'song' | 'movie' | 'animation' | 'image';

export interface CreativeStudioRequest {
  kind: CreativeStudioKind;
  prompt: string;
  genreOrStyle?: string;
  mood?: string;
  durationOrRatio?: string;
}

export interface CreativeStudioOutput {
  kind: CreativeStudioKind;
  title: string;
  subtitle: string;
  genreOrStyle: string;
  mood: string;
  summary: string;
  palette: string[];
  sections: { heading: string; content: string }[];
  storyboard: { beat: string; visual: string; audioOrMotion: string; timing: string }[];
  promptPack?: string;
  negativePrompt?: string;
  vectorLayers?: {
    shape: 'circle' | 'rect' | 'ring' | 'horizon' | 'prism';
    color: string;
    x: number;
    y: number;
    size: number;
    opacity: number;
  }[];
  generatedAt: string;
  modelUsed: string;
  engineMode: 'live-gemini';
}

export interface ScenarioForecastInput {
  title: string;
  sector: string;
  baselineLabel: string;
  baselineValue: number;
  unit: string;
  horizonMonths: number;
  monthlyGrowthPct: number;
  volatilityPct: number;
  drivers: string[];
}

export interface ScenarioForecastPoint {
  month: number;
  label: string;
  conservative: number;
  base: number;
  optimistic: number;
}

export interface ScenarioForecastOutput {
  title: string;
  sector: string;
  unit: string;
  horizonMonths: number;
  disclaimer: string;
  series: ScenarioForecastPoint[];
  finalConservative: number;
  finalBase: number;
  finalOptimistic: number;
  riskSignals: string[];
  strategicActions: string[];
  executiveNarrative: string;
  generatedAt: string;
  aiEnhanced: boolean;
}

export type DirectoryGoal =
  | 'life_partner'
  | 'friendship'
  | 'business_partner'
  | 'creative_collab'
  | 'mentor';

export type DirectoryCallMode = 'phone' | 'text' | 'video';

export interface StoredDirectoryProfile {
  id: string;
  ownerKeyHash: string;
  displayName: string;
  ageRange: string;
  city: string;
  country: string;
  goal: DirectoryGoal;
  values: string[];
  interests: string[];
  communicationStyle: 'calm_deep' | 'energetic_expressive' | 'practical_direct' | 'warm_supportive';
  preferredCallModes: DirectoryCallMode[];
  bio: string;
  consentConfirmed: true;
  // Private contact fields — NEVER returned until mutual opt-in match!
  privatePhone?: string;
  privateEmail?: string;
  privateVideoLink?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredDirectoryRequest {
  id: string;
  fromProfileId: string;
  toProfileId: string;
  introMessage: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
  updatedAt: string;
}

export function normalizeToneMode(raw: unknown): EmpatheticToneMode {
  const s = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (s === 'calm' || s === 'warm' || s === 'encouraging' || s === 'analytical') {
    return s;
  }
  return 'balanced';
}

export function buildToneInstruction(tone: EmpatheticToneMode): string {
  switch (tone) {
    case 'calm':
      return 'COMMUNICATION TONE MODE (Calm): Use gentle, unhurried, reassuring, grounded phrasing. Organize thoughts cleanly to lower overwhelm. Stay honest that you are an AI adapting your writing style rather than possessing real human feelings.';
    case 'warm':
      return 'COMMUNICATION TONE MODE (Warm): Use caring, kind, personable, attentive language. Acknowledge the user’s perspective thoughtfully before offering practical help. Stay honest that you are an AI adapting your writing style rather than possessing real human feelings.';
    case 'encouraging':
      return 'COMMUNICATION TONE MODE (Encouraging): Use uplifting, motivating, constructive language that highlights clear next steps and realistic strengths without overpromising. Stay honest that you are an AI adapting your writing style rather than possessing real human feelings.';
    case 'analytical':
      return 'COMMUNICATION TONE MODE (Analytical): Use crisp, structured, evidence-first reasoning with explicit assumptions, trade-offs, and numbered verification steps.';
    default:
      return 'COMMUNICATION TONE MODE (Balanced): Be clear, respectful, empathetic in tone, and practical.';
  }
}

let cachedInteractionsAi: GoogleGenAI | null = null;

function getInteractionsClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (!cachedInteractionsAi) {
    cachedInteractionsAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedInteractionsAi;
}

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, maxLen);
}

export async function generateCreativeAsset(req: CreativeStudioRequest): Promise<CreativeStudioOutput> {
  const ai = getInteractionsClient();
  if (!ai) {
    throw new Error('Creative Studio requires the server Gemini API key in Settings > Secrets.');
  }
  const kind = req.kind;
  const prompt = cleanStr(req.prompt, 1200);
  if (prompt.length < 3) {
    throw new Error('Please describe what you want to create (at least 3 characters).');
  }
  const genreOrStyle = cleanStr(req.genreOrStyle, 80) || 'Modern Cinematic';
  const mood = cleanStr(req.mood, 60) || 'Inspiring';
  const durationOrRatio = cleanStr(req.durationOrRatio, 40) || (kind === 'image' ? '16:9' : '3 minutes');

  const rolePrompt =
    kind === 'song'
      ? `Create a complete original song blueprint including tempo/key, chord progression, full structured lyrics (Verse 1, Chorus, Verse 2, Chorus, Bridge, Outro), and production/arrangement notes. Return JSON matching the schema.`
      : kind === 'movie'
        ? `Create a compelling original movie pitch, character list, formatted key screenplay scene, detailed camera/lighting shot list (4-6 beats in storyboard), and sound design cues. Return JSON matching the schema.`
        : kind === 'animation'
          ? `Create a rich animation concept with visual art style, characters, color palette hex codes, and a 5-6 frame scene-by-scene storyboard describing visual framing, motion cues, audio cues, and timing. Return JSON matching the schema.`
          : `Create a high-craft visual art-direction & image concept blueprint with composition notes, lighting specification, 4-5 hex palette colors, a detailed ready-to-copy image generation promptPack, a negativePrompt, and 5-7 abstract geometric vectorLayers (coordinates 0..100, size 8..50, opacity 0.15..0.9) for an instant vector composition preview. Return JSON matching the schema.`;

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: [
      rolePrompt,
      `Creative Brief: "${prompt}"`,
      `Genre / Visual Style: ${genreOrStyle}`,
      `Mood: ${mood}`,
      `Target Duration / Aspect Ratio: ${durationOrRatio}`,
    ].join('\n'),
    system_instruction:
      'You are the Ask OMNI CORE Creative Studio Director. Produce original, tasteful, vivid, production-ready creative blueprints strictly matching the requested JSON schema.',
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          subtitle: { type: 'string' },
          summary: { type: 'string' },
          palette: { type: 'array', items: { type: 'string' } },
          sections: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                heading: { type: 'string' },
                content: { type: 'string' },
              },
              required: ['heading', 'content'],
            },
          },
          storyboard: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                beat: { type: 'string' },
                visual: { type: 'string' },
                audioOrMotion: { type: 'string' },
                timing: { type: 'string' },
              },
              required: ['beat', 'visual', 'audioOrMotion', 'timing'],
            },
          },
          promptPack: { type: 'string' },
          negativePrompt: { type: 'string' },
          vectorLayers: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                shape: { type: 'string', enum: ['circle', 'rect', 'ring', 'horizon', 'prism'] },
                color: { type: 'string' },
                x: { type: 'number' },
                y: { type: 'number' },
                size: { type: 'number' },
                opacity: { type: 'number' },
              },
              required: ['shape', 'color', 'x', 'y', 'size', 'opacity'],
            },
          },
        },
        required: ['title', 'subtitle', 'summary', 'palette', 'sections', 'storyboard'],
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Creative Studio received an empty response. Please try again.');
  }
  const parsed = JSON.parse(rawText) as {
    title?: string;
    subtitle?: string;
    summary?: string;
    palette?: string[];
    sections?: { heading?: string; content?: string }[];
    storyboard?: { beat?: string; visual?: string; audioOrMotion?: string; timing?: string }[];
    promptPack?: string;
    negativePrompt?: string;
    vectorLayers?: {
      shape?: string;
      color?: string;
      x?: number;
      y?: number;
      size?: number;
      opacity?: number;
    }[];
  };

  const validHex = (hex: string, fallback: string) =>
    /^#[0-9a-fA-F]{6}$/.test(hex.trim()) ? hex.trim() : fallback;

  const palette = Array.isArray(parsed.palette)
    ? parsed.palette.slice(0, 6).map((c, i) => validHex(String(c), ['#D4AF37', '#0F172A', '#38BDF8', '#FAFAFA', '#10B981'][i % 5]))
    : ['#D4AF37', '#0F172A', '#38BDF8', '#FAFAFA'];

  const allowedShapes = new Set(['circle', 'rect', 'ring', 'horizon', 'prism']);

  return {
    kind,
    title: cleanStr(parsed.title, 120) || 'Untitled Creation',
    subtitle: cleanStr(parsed.subtitle, 160) || `${genreOrStyle} · ${mood}`,
    genreOrStyle,
    mood,
    summary: cleanStr(parsed.summary, 600),
    palette,
    sections: Array.isArray(parsed.sections)
      ? parsed.sections.slice(0, 8).map((s) => ({
          heading: cleanStr(s.heading, 80) || 'Section',
          content: cleanStr(s.content, 4000),
        }))
      : [],
    storyboard: Array.isArray(parsed.storyboard)
      ? parsed.storyboard.slice(0, 10).map((b, idx) => ({
          beat: cleanStr(b.beat, 60) || `Beat ${idx + 1}`,
          visual: cleanStr(b.visual, 400),
          audioOrMotion: cleanStr(b.audioOrMotion, 300),
          timing: cleanStr(b.timing, 40) || `${idx * 15}s`,
        }))
      : [],
    promptPack: parsed.promptPack ? cleanStr(parsed.promptPack, 1500) : undefined,
    negativePrompt: parsed.negativePrompt ? cleanStr(parsed.negativePrompt, 600) : undefined,
    vectorLayers: Array.isArray(parsed.vectorLayers)
      ? parsed.vectorLayers.slice(0, 8).map((l, i) => ({
          shape: (allowedShapes.has(String(l.shape)) ? l.shape : 'circle') as
            | 'circle'
            | 'rect'
            | 'ring'
            | 'horizon'
            | 'prism',
          color: validHex(String(l.color || ''), palette[i % palette.length]),
          x: Math.max(5, Math.min(95, Number(l.x) || 50)),
          y: Math.max(5, Math.min(95, Number(l.y) || 50)),
          size: Math.max(6, Math.min(55, Number(l.size) || 24)),
          opacity: Math.max(0.12, Math.min(0.95, Number(l.opacity) || 0.5)),
        }))
      : undefined,
    generatedAt: new Date().toISOString(),
    modelUsed: 'gemini-helium',
    engineMode: 'live-gemini',
  };
}

export async function computeScenarioForecast(input: ScenarioForecastInput): Promise<ScenarioForecastOutput> {
  const title = cleanStr(input.title, 120) || 'Forward Scenario Model';
  const sector = cleanStr(input.sector, 60) || 'Enterprise Operations';
  const unit = cleanStr(input.unit, 20) || 'USD';
  const baseline = Number.isFinite(input.baselineValue) && input.baselineValue > 0 ? input.baselineValue : 100000;
  const horizonMonths = Math.max(3, Math.min(36, Math.round(Number(input.horizonMonths) || 12)));
  const monthlyGrowthPct = Math.max(-20, Math.min(40, Number(input.monthlyGrowthPct) || 4));
  const volatilityPct = Math.max(1, Math.min(35, Number(input.volatilityPct) || 8));
  const drivers = Array.isArray(input.drivers)
    ? input.drivers.map((d) => cleanStr(d, 80)).filter(Boolean).slice(0, 6)
    : [];

  // Deterministic compound trajectory with widening uncertainty bands
  const series: ScenarioForecastPoint[] = [];
  const baseRate = monthlyGrowthPct / 100;
  const bandHalf = (volatilityPct / 100) * 0.45;
  const step = horizonMonths > 18 ? 3 : horizonMonths > 12 ? 2 : 1;

  for (let m = 0; m <= horizonMonths; m += step) {
    const spreadFactor = Math.sqrt(m / Math.max(1, horizonMonths));
    const base = baseline * Math.pow(1 + baseRate, m);
    const conservative = Math.max(0, baseline * Math.pow(1 + baseRate - bandHalf * 0.45, m) * (1 - bandHalf * 0.35 * spreadFactor));
    const optimistic = baseline * Math.pow(1 + baseRate + bandHalf * 0.45, m) * (1 + bandHalf * 0.35 * spreadFactor);
    series.push({
      month: m,
      label: m === 0 ? 'Now' : `M${m}`,
      conservative: Math.round(conservative),
      base: Math.round(base),
      optimistic: Math.round(optimistic),
    });
  }
  if (series[series.length - 1]?.month !== horizonMonths) {
    const m = horizonMonths;
    const base = baseline * Math.pow(1 + baseRate, m);
    const conservative = Math.max(0, baseline * Math.pow(1 + baseRate - bandHalf * 0.45, m) * (1 - bandHalf * 0.35));
    const optimistic = baseline * Math.pow(1 + baseRate + bandHalf * 0.45, m) * (1 + bandHalf * 0.35);
    series.push({
      month: m,
      label: `M${m}`,
      conservative: Math.round(conservative),
      base: Math.round(base),
      optimistic: Math.round(optimistic),
    });
  }

  const last = series[series.length - 1];
  let riskSignals = [
    `Volatility spread of ±${volatilityPct}% widens uncertainty over ${horizonMonths} months.`,
    `Downside scenario drops ${Math.round(((last.base - last.conservative) / Math.max(1, last.base)) * 100)}% below the base projection.`,
    'Re-check assumptions monthly against actual operational telemetry.',
  ];
  let strategicActions = [
    `Protect cash/buffer reserves aligned to the conservative band (${last.conservative.toLocaleString()} ${unit}).`,
    `Track leading indicators tied to ${drivers[0] || `${sector} demand velocity`}.`,
    'Set an automated review trigger if actuals drift more than 10% below Base for two consecutive months.',
  ];
  let executiveNarrative = `Based on a starting baseline of ${baseline.toLocaleString()} ${unit}, ${monthlyGrowthPct}% monthly momentum, and ${volatilityPct}% volatility over ${horizonMonths} months, the modeled range spans ${last.conservative.toLocaleString()} to ${last.optimistic.toLocaleString()} ${unit} with a central base estimate of ${last.base.toLocaleString()} ${unit}.`;
  let aiEnhanced = false;

  const ai = getInteractionsClient();
  if (ai) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          `Analyze this data-based scenario forecast (explicitly frame as an estimate based on assumptions, never a guaranteed future prediction):`,
          `Title: ${title} | Sector: ${sector} | Horizon: ${horizonMonths} months`,
          `Baseline: ${baseline.toLocaleString()} ${unit} | Monthly Growth: ${monthlyGrowthPct}% | Volatility: ${volatilityPct}%`,
          `Computed End Range: Conservative ${last.conservative.toLocaleString()}, Base ${last.base.toLocaleString()}, Optimistic ${last.optimistic.toLocaleString()} ${unit}`,
          `Key Drivers: ${drivers.join(', ') || 'General market conditions'}`,
        ].join('\n'),
        system_instruction:
          'You are a pragmatic strategic forecaster. Write grounded, concise scenario commentary based only on the supplied inputs and assumptions.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              executiveNarrative: { type: 'string' },
              riskSignals: { type: 'array', items: { type: 'string' } },
              strategicActions: { type: 'array', items: { type: 'string' } },
            },
            required: ['executiveNarrative', 'riskSignals', 'strategicActions'],
          },
        },
      });
      const text = interaction.output_text?.trim();
      if (text) {
        const parsed = JSON.parse(text) as {
          executiveNarrative?: string;
          riskSignals?: string[];
          strategicActions?: string[];
        };
        if (parsed.executiveNarrative) executiveNarrative = cleanStr(parsed.executiveNarrative, 600);
        if (Array.isArray(parsed.riskSignals) && parsed.riskSignals.length > 0) {
          riskSignals = parsed.riskSignals.slice(0, 4).map((r) => cleanStr(r, 220));
        }
        if (Array.isArray(parsed.strategicActions) && parsed.strategicActions.length > 0) {
          strategicActions = parsed.strategicActions.slice(0, 4).map((a) => cleanStr(a, 220));
        }
        aiEnhanced = true;
      }
    } catch {
      // Fall back gracefully to mathematical summary when AI commentary is temporarily unavailable
    }
  }

  return {
    title,
    sector,
    unit,
    horizonMonths,
    disclaimer:
      'Data-based scenario estimate calculated from your assumptions — not a guaranteed prediction of the future.',
    series,
    finalConservative: last.conservative,
    finalBase: last.base,
    finalOptimistic: last.optimistic,
    riskSignals,
    strategicActions,
    executiveNarrative,
    generatedAt: new Date().toISOString(),
    aiEnhanced,
  };
}

export function hashProfileOwnerKey(secret: string): string {
  return crypto.createHash('sha256').update(`sfx-dir-v1:${secret}`).digest('hex');
}

export function sanitizePublicDirectoryProfile(profile: StoredDirectoryProfile) {
  return {
    id: profile.id,
    displayName: profile.displayName,
    ageRange: profile.ageRange,
    city: profile.city,
    country: profile.country,
    goal: profile.goal,
    values: profile.values,
    interests: profile.interests,
    communicationStyle: profile.communicationStyle,
    preferredCallModes: profile.preferredCallModes,
    bio: profile.bio,
    createdAt: profile.createdAt,
  };
}

export function computeGenuineCompatibility(
  me: StoredDirectoryProfile | null,
  candidate: StoredDirectoryProfile,
): { scorePct: number; reasons: string[]; sharedValues: string[]; sharedInterests: string[] } {
  if (!me || me.id === candidate.id) {
    return {
      scorePct: 0,
      reasons: ['Create your opt-in profile to unlock personalized compatibility scoring.'],
      sharedValues: [],
      sharedInterests: [],
    };
  }

  const myVals = new Set(me.values.map((v) => v.toLowerCase()));
  const sharedValues = candidate.values.filter((v) => myVals.has(v.toLowerCase()));

  const myInts = new Set(me.interests.map((i) => i.toLowerCase()));
  const sharedInterests = candidate.interests.filter((i) => myInts.has(i.toLowerCase()));

  const goalPoints = me.goal === candidate.goal ? 30 : 10;
  const valRatio = Math.min(1, sharedValues.length / Math.max(1, Math.min(me.values.length, candidate.values.length)));
  const valuePoints = Math.round(valRatio * 30);
  const intRatio = Math.min(1, sharedInterests.length / Math.max(1, Math.min(me.interests.length, candidate.interests.length)));
  const interestPoints = Math.round(intRatio * 20);
  const regionPoints =
    me.city.toLowerCase() === candidate.city.toLowerCase()
      ? 10
      : me.country.toLowerCase() === candidate.country.toLowerCase()
        ? 7
        : 3;
  const commPoints = me.communicationStyle === candidate.communicationStyle ? 10 : 5;
  const sharedModes = me.preferredCallModes.filter((m) => candidate.preferredCallModes.includes(m));

  const scorePct = Math.max(10, Math.min(99, goalPoints + valuePoints + interestPoints + regionPoints + commPoints));
  const reasons: string[] = [];
  if (me.goal === candidate.goal) {
    reasons.push(`Matching goal: ${candidate.goal.replace(/_/g, ' ')}`);
  }
  if (sharedValues.length > 0) {
    reasons.push(`Shared values: ${sharedValues.slice(0, 4).join(', ')}`);
  }
  if (sharedInterests.length > 0) {
    reasons.push(`Shared interests: ${sharedInterests.slice(0, 4).join(', ')}`);
  }
  if (sharedModes.length > 0) {
    reasons.push(`Mutual call preference: ${sharedModes.join(' / ')}`);
  }
  if (me.country.toLowerCase() === candidate.country.toLowerCase()) {
    reasons.push(
      me.city.toLowerCase() === candidate.city.toLowerCase()
        ? `Same city (${candidate.city})`
        : `Same country (${candidate.country})`,
    );
  }
  if (reasons.length === 0) {
    reasons.push('Complementary perspectives across distinct backgrounds.');
  }

  return { scorePct, reasons, sharedValues, sharedInterests };
}

export function sanitizeSafeVideoUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.href.slice(0, 260);
    }
  } catch {
    return undefined;
  }
  return undefined;
}
