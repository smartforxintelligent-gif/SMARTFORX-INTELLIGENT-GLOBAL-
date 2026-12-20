import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Clapperboard,
  Copy,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Music,
  Palette,
  Sparkles,
  Wand2,
  Check,
  Clock,
  RefreshCw,
} from 'lucide-react';
import type { CreativeStudioKind, CreativeStudioOutput } from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { copyToClipboardSafely } from '../utils/qrAndExport';

interface OmniCreativeStudioPanelProps {
  compact?: boolean;
  onSendToChat?: (prompt: string) => void;
}

const STUDIO_MODES: {
  id: CreativeStudioKind;
  label: string;
  tagline: string;
  icon: typeof Music;
  placeholder: string;
  defaultStyle: string;
  defaultMood: string;
}[] = [
  {
    id: 'song',
    label: 'Song & Lyrics',
    tagline: 'Lyrics, chords, BPM & vocal arrangement',
    icon: Music,
    placeholder: 'e.g. An uplifting Afro-fusion anthem celebrating resilience and building together in Nairobi at sunrise...',
    defaultStyle: 'Afro-Fusion / Neo-Soul',
    defaultMood: 'Hopeful & Energetic',
  },
  {
    id: 'movie',
    label: 'Movie Script',
    tagline: 'Logline, scenes, dialogue & shot list',
    icon: Film,
    placeholder: 'e.g. A sharp architectural sci-fi short about an engineer restoring a coastal solar microgrid before storm season...',
    defaultStyle: 'Prestige Sci-Fi Drama',
    defaultMood: 'Suspenseful & Inspiring',
  },
  {
    id: 'animation',
    label: 'Animation Board',
    tagline: 'Keyframes, motion beats & timing sheet',
    icon: Clapperboard,
    placeholder: 'e.g. A kinetic 60-second motion-graphics explainer showing clean water routing across smart rural stations...',
    defaultStyle: '2.5D Geometric Motion Design',
    defaultMood: 'Crisp & Forward-Looking',
  },
  {
    id: 'image',
    label: 'Image Concept Pack',
    tagline: 'Art direction, palette, prompts & SVG preview',
    icon: ImageIcon,
    placeholder: 'e.g. Obsidian and brushed gold floating command atrium overlooking a rain-washed skyline at twilight...',
    defaultStyle: 'Architectural Editorial',
    defaultMood: 'Monolithic & Serene',
  },
];

const QUICK_SPARKS: Record<CreativeStudioKind, string[]> = {
  song: [
    'Uplifting gospel-brass choir chorus about unity and new beginnings',
    'Smooth late-night synthwave track about coastal highways and ambition',
    'Acoustic storyteller ballad honoring mentors and family resilience',
  ],
  movie: [
    'Two architects race to protect a historic harbor library from rising tides',
    'First-contact diplomatic drama set inside a quiet high-altitude observatory',
    'Heartwarming community ensemble centered on a midnight bakery in Nairobi',
  ],
  animation: [
    '30-second product reveal where golden precision rings assemble a glass prism',
    'Playful cel-shaded short of a curious courier robot delivering seeds',
    'Architectural infographic sequence visualizing solar grid balance over 24 hours',
  ],
  image: [
    'Minimalist luxury watch macro on dark basalt with warm amber rim light',
    'Futuristic botanical glass dome conservatory under deep indigo stars',
    'Editorial portrait silhouette inside a sunlit travertine museum gallery',
  ],
};

function renderVectorLayer(
  layer: NonNullable<CreativeStudioOutput['vectorLayers']>[number],
  idx: number,
) {
  const cx = Math.max(5, Math.min(95, layer.x)) * 4;
  const cy = Math.max(5, Math.min(95, layer.y)) * 2.2;
  const size = Math.max(8, Math.min(180, layer.size * 1.4));
  const opacity = Math.max(0.1, Math.min(1, layer.opacity));
  const color = /^#[0-9a-fA-F]{3,8}$/.test(layer.color) ? layer.color : '#D4AF37';

  if (layer.shape === 'circle') {
    return <circle key={idx} cx={cx} cy={cy} r={size * 0.5} fill={color} opacity={opacity} />;
  }
  if (layer.shape === 'ring') {
    return (
      <circle
        key={idx}
        cx={cx}
        cy={cy}
        r={size * 0.55}
        fill="none"
        stroke={color}
        strokeWidth={Math.max(1.5, size * 0.06)}
        opacity={opacity}
      />
    );
  }
  if (layer.shape === 'rect') {
    return (
      <rect
        key={idx}
        x={cx - size * 0.5}
        y={cy - size * 0.3}
        width={size}
        height={size * 0.6}
        rx={6}
        fill={color}
        opacity={opacity}
      />
    );
  }
  if (layer.shape === 'horizon') {
    return (
      <g key={idx} opacity={opacity}>
        <line x1={0} y1={cy} x2={400} y2={cy} stroke={color} strokeWidth={2} />
        <rect x={0} y={cy} width={400} height={Math.max(4, 220 - cy)} fill={color} opacity={0.18} />
      </g>
    );
  }
  // prism
  const points = `${cx},${cy - size * 0.55} ${cx + size * 0.52},${cy + size * 0.4} ${cx - size * 0.52},${cy + size * 0.4}`;
  return <polygon key={idx} points={points} fill={color} opacity={opacity} />;
}

export default function OmniCreativeStudioPanel({
  compact = false,
  onSendToChat,
}: OmniCreativeStudioPanelProps) {
  const [kind, setKind] = useState<CreativeStudioKind>('song');
  const [prompt, setPrompt] = useState('');
  const [genreOrStyle, setGenreOrStyle] = useState(STUDIO_MODES[0].defaultStyle);
  const [mood, setMood] = useState(STUDIO_MODES[0].defaultMood);
  const [durationOrFormat, setDurationOrFormat] = useState('3m 20s');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreativeStudioOutput | null>(null);
  const [history, setHistory] = useState<CreativeStudioOutput[]>([]);
  const [copiedTag, setCopiedTag] = useState<string | null>(null);
  const [showGridOverlay, setShowGridOverlay] = useState(true);

  const activeModeMeta = STUDIO_MODES.find((m) => m.id === kind) ?? STUDIO_MODES[0];

  const switchMode = (nextKind: CreativeStudioKind) => {
    setKind(nextKind);
    const meta = STUDIO_MODES.find((m) => m.id === nextKind) ?? STUDIO_MODES[0];
    setGenreOrStyle(meta.defaultStyle);
    setMood(meta.defaultMood);
    setDurationOrFormat(
      nextKind === 'song'
        ? '3m 20s'
        : nextKind === 'movie'
          ? '5-min Short'
          : nextKind === 'animation'
            ? '60s 24fps'
            : '16:9 Cinema',
    );
    setError(null);
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanPrompt = prompt.trim();
    if (cleanPrompt.length < 4 || loading) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/omni/creative-studio', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          kind,
          prompt: cleanPrompt,
          genreOrStyle: genreOrStyle.trim(),
          mood: mood.trim(),
          durationOrFormat: durationOrFormat.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.output) {
        throw new Error(data?.error || 'Could not generate creative blueprint right now.');
      }
      const output = data.output as CreativeStudioOutput;
      setResult(output);
      setHistory((prev) => [output, ...prev].slice(0, 8));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Creative Studio.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string, label: string, tag: string) => {
    const ok = await copyToClipboardSafely(text, {
      title: `Creative Studio · ${label}`,
      format: 'creative-studio',
      sourceRoute: 'omni-core',
    });
    if (ok) {
      setCopiedTag(tag);
      window.setTimeout(() => setCopiedTag(null), 1800);
    }
  };

  const copyFullPackage = () => {
    if (!result) return;
    const bundle = [
      `OMNI CORE CREATIVE STUDIO — ${result.kind.toUpperCase()}`,
      `Title: ${result.title}`,
      `Subtitle: ${result.subtitle}`,
      `Style: ${result.genreOrStyle} | Mood: ${result.mood}`,
      '',
      result.summary,
      '',
      ...result.sections.map((s) => `## ${s.heading}\n${s.content}`),
      '',
      result.storyboard.length
        ? `## Storyboard / Beat Sheet\n${result.storyboard
            .map((b) => `- [${b.timing}] ${b.beat}: ${b.visual} (${b.audioOrMotion})`)
            .join('\n')}`
        : '',
      result.promptPack ? `\n## Ready-to-Use Prompt\n${result.promptPack}` : '',
      result.negativePrompt ? `\n## Avoid / Negative Prompt\n${result.negativePrompt}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    void handleCopy(bundle, result.title, 'full');
  };

  return (
    <div className={compact ? 'space-y-4' : 'space-y-6'}>
      {!compact && (
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              <Wand2 className="h-3.5 w-3.5" />
              <span>Ask OMNI CORE · Creative Studio</span>
            </p>
            <h2 className="font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl">
              Songs, Movie Scripts, Animation &amp; Visual Concept Packs
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-[#94A3B8]">
              Generate structured lyrics and chord progressions, film shot lists, keyframe storyboards, and art-direction prompt packs with honest vector composition previews powered live by Gemini.
            </p>
          </div>
          {history.length > 0 && (
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#94A3B8]">
              <Clock className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span className="tabular-nums">{history.length} saved in session</span>
            </div>
          )}
        </div>
      )}

      {/* Mode Selector */}
      <div className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'}`}>
        {STUDIO_MODES.map((m) => {
          const Icon = m.icon;
          const active = kind === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => switchMode(m.id)}
              className={`group rounded-2xl border p-3.5 text-left transition-all ${
                active
                  ? 'border-[#D4AF37]/70 bg-[#D4AF37]/[0.12] shadow-[0_12px_32px_-18px_rgba(212,175,55,0.65)]'
                  : 'border-white/[0.08] bg-[#080A11]/82 hover:border-white/25'
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 ${active ? 'text-[#FCD34D]' : 'text-[#94A3B8] group-hover:text-[#D4AF37]'}`} />
                <span className={`font-display text-xs font-semibold ${active ? 'text-[#FAFAFA]' : 'text-[#CBD5E1]'}`}>
                  {m.label}
                </span>
              </div>
              {!compact && <p className="mt-1.5 text-[11px] text-[#94A3B8]">{m.tagline}</p>}
            </button>
          );
        })}
      </div>

      {/* Prompt & Controls */}
      <form
        onSubmit={handleGenerate}
        className="space-y-4 rounded-2xl border border-white/[0.1] bg-[#080A11]/82 p-5 backdrop-blur-2xl"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="creative-studio-prompt" className="text-xs font-medium text-[#E4E4E7]">
              Creative Brief for {activeModeMeta.label}
            </label>
            <span className="font-mono text-[10px] text-[#71717A] tabular-nums">{prompt.length}/600</span>
          </div>
          <textarea
            id="creative-studio-prompt"
            rows={compact ? 2 : 3}
            maxLength={600}
            required
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={activeModeMeta.placeholder}
            className="w-full rounded-xl border border-white/[0.12] bg-[#06070B]/90 px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        {/* Quick Sparks */}
        <div className="flex flex-wrap gap-1.5">
          {QUICK_SPARKS[kind].map((spark) => (
            <button
              key={spark}
              type="button"
              onClick={() => setPrompt(spark)}
              className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-2.5 py-1 text-left text-[11px] text-[#CBD5E1] transition-colors hover:border-[#D4AF37]/50 hover:text-[#FCD34D]"
            >
              {spark.length > 54 ? `${spark.slice(0, 54)}...` : spark}
            </button>
          ))}
        </div>

        <div className={`grid gap-3 ${compact ? 'grid-cols-2' : 'sm:grid-cols-3'}`}>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
              Genre / Style
            </label>
            <input
              type="text"
              value={genreOrStyle}
              onChange={(e) => setGenreOrStyle(e.target.value)}
              maxLength={80}
              className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
              Emotional Mood
            </label>
            <input
              type="text"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              maxLength={80}
              className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div className={compact ? 'col-span-2' : ''}>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
              Duration / Format
            </label>
            <input
              type="text"
              value={durationOrFormat}
              onChange={(e) => setDurationOrFormat(e.target.value)}
              maxLength={60}
              className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-[#71717A]">
            Live AI generation · Vector previews are schematic geometric compositions.
          </p>
          <button
            type="submit"
            disabled={loading || prompt.trim().length < 4}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-xs font-semibold text-[#06070B] shadow-[0_10px_28px_-10px_rgba(212,175,55,0.65)] transition-all hover:bg-[#E5C65C] disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>{loading ? 'Composing Blueprint...' : `Generate ${activeModeMeta.label}`}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Session History Switcher */}
      {history.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">Session Drafts:</span>
          {history.map((item, idx) => (
            <button
              key={`${item.generatedAt}-${idx}`}
              type="button"
              onClick={() => setResult(item)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors ${
                result === item
                  ? 'border-[#D4AF37]/70 bg-[#D4AF37]/15 text-[#FCD34D]'
                  : 'border-white/[0.08] bg-white/[0.02] text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              {item.kind.toUpperCase()} · {item.title.slice(0, 22)}
            </button>
          ))}
        </div>
      )}

      {/* Result View */}
      {result && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5 rounded-3xl border border-white/[0.12] bg-[#080A11]/88 p-6 shadow-[0_32px_90px_-28px_rgba(0,0,0,0.92)] backdrop-blur-2xl"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4AF37]">
                <span>{result.kind}</span>
                <span className="text-[#52525B]">·</span>
                <span>{result.genreOrStyle}</span>
                <span className="text-[#52525B]">·</span>
                <span>{result.mood}</span>
              </div>
              <h3 className="font-display text-2xl font-bold text-[#FAFAFA]">{result.title}</h3>
              <p className="text-xs text-[#CBD5E1]">{result.subtitle}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onSendToChat && (
                <button
                  type="button"
                  onClick={() =>
                    onSendToChat(
                      `Refine and expand my ${result.kind} concept "${result.title}" (${result.genreOrStyle}, ${result.mood}): ${result.summary}`,
                    )
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.03] px-3 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]/50"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>Iterate in Chat</span>
                </button>
              )}
              <button
                type="button"
                onClick={copyFullPackage}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 text-xs font-semibold text-[#06070B] hover:bg-[#E5C65C]"
              >
                {copiedTag === 'full' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedTag === 'full' ? 'Copied' : 'Copy Package'}</span>
              </button>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[#E2E8F0]">{result.summary}</p>

          {/* Palette Swatches */}
          {result.palette?.length > 0 && (
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
                <Palette className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>Color Direction Palette</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {result.palette.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => void handleCopy(hex, `Color ${hex}`, hex)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#06070B]/80 px-2.5 py-1.5 text-[11px] font-mono text-[#E4E4E7] hover:border-[#D4AF37]/50"
                  >
                    <span
                      className="h-4 w-4 rounded-md border border-white/20"
                      style={{ backgroundColor: /^#[0-9a-fA-F]{3,8}$/.test(hex) ? hex : '#D4AF37' }}
                    />
                    <span>{copiedTag === hex ? 'Copied' : hex}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Vector Composition Preview (honest schematic preview for image mode) */}
          {result.kind === 'image' && result.vectorLayers && result.vectorLayers.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-white/[0.08] bg-[#06070B]/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#D4AF37]">
                  <Layers className="h-3.5 w-3.5" />
                  <span>Vector Composition Preview (Schematic Layout)</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowGridOverlay((v) => !v)}
                  className="rounded-md border border-white/[0.1] px-2 py-0.5 font-mono text-[10px] text-[#A1A1AA] hover:text-[#FAFAFA]"
                >
                  {showGridOverlay ? 'Hide Rule-of-Thirds' : 'Show Rule-of-Thirds'}
                </button>
              </div>
              <svg
                viewBox="0 0 400 220"
                className="aspect-[16/9] w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#090B12]"
                role="img"
                aria-label={`Vector layout composition preview for ${result.title}`}
              >
                <defs>
                  <radialGradient id="cs-bg-glow" cx="50%" cy="38%" r="70%">
                    <stop offset="0%" stopColor={result.palette?.[1] || '#1E293B'} stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#06070B" stopOpacity="1" />
                  </radialGradient>
                </defs>
                <rect width={400} height={220} fill="url(#cs-bg-glow)" />
                {result.vectorLayers.map((layer, idx) => renderVectorLayer(layer, idx))}
                {showGridOverlay && (
                  <g stroke="#FFFFFF" strokeOpacity="0.14" strokeDasharray="3 4" strokeWidth={0.8}>
                    <line x1={133} y1={0} x2={133} y2={220} />
                    <line x1={266} y1={0} x2={266} y2={220} />
                    <line x1={0} y1={73} x2={400} y2={73} />
                    <line x1={0} y1={146} x2={400} y2={146} />
                  </g>
                )}
              </svg>
              <p className="text-[11px] text-[#71717A]">
                Abstract SVG blocking preview showing focal balance and palette placement. Use the prompt pack below with your preferred renderer for final photorealistic art.
              </p>
            </div>
          )}

          {/* Structured Sections */}
          <div className={`grid gap-4 ${compact ? 'grid-cols-1' : 'lg:grid-cols-2'}`}>
            {result.sections.map((section, idx) => (
              <div
                key={`${section.heading}-${idx}`}
                className="space-y-2 rounded-2xl border border-white/[0.08] bg-[#06070B]/70 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FCD34D]">
                    {section.heading}
                  </h4>
                  <button
                    type="button"
                    onClick={() => void handleCopy(section.content, section.heading, `sec-${idx}`)}
                    className="inline-flex items-center gap-1 font-mono text-[10px] text-[#94A3B8] hover:text-[#D4AF37]"
                  >
                    {copiedTag === `sec-${idx}` ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedTag === `sec-${idx}` ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#E2E8F0]">
                  {section.content}
                </pre>
              </div>
            ))}
          </div>

          {/* Storyboard / Beat Sheet */}
          {result.storyboard?.length > 0 && (
            <div className="space-y-3 border-t border-white/[0.08] pt-4">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                Storyboard &amp; Shot / Beat Sheet ({result.storyboard.length})
              </p>
              <div className="grid gap-3 md:grid-cols-2">
                {result.storyboard.map((beat, idx) => (
                  <div
                    key={`${beat.beat}-${idx}`}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="font-semibold text-[#FCD34D]">{beat.beat}</span>
                      <span className="text-[#94A3B8] tabular-nums">{beat.timing}</span>
                    </div>
                    <p className="mt-1.5 text-[#E2E8F0]">{beat.visual}</p>
                    <p className="mt-1 text-[11px] text-[#94A3B8]">{beat.audioOrMotion}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Prompt Pack */}
          {(result.promptPack || result.negativePrompt) && (
            <div className="grid gap-3 border-t border-white/[0.08] pt-4 md:grid-cols-2">
              {result.promptPack && (
                <div className="rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/[0.06] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FCD34D]">
                      Production Prompt Pack
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(result.promptPack || '', 'Prompt Pack', 'prompt-pack')}
                      className="font-mono text-[10px] text-[#FCD34D] hover:underline"
                    >
                      {copiedTag === 'prompt-pack' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-[#FAFAFA]">{result.promptPack}</p>
                </div>
              )}
              {result.negativePrompt && (
                <div className="rounded-xl border border-white/[0.08] bg-[#06070B]/70 p-4 space-y-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Avoid / Negative Prompt
                  </span>
                  <p className="text-xs leading-relaxed text-[#CBD5E1]">{result.negativePrompt}</p>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
