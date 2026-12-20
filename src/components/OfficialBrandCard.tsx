import { useState } from 'react';
import { motion } from 'motion/react';
import { Crown, Download, FileCode2, Lock } from 'lucide-react';
import { BR_PRESET_IMAGES } from '../utils/brandLogoConfig';
import { downloadPrivateFile } from '../utils/qrAndExport';
import { AnimatedBrEmblem } from './SmartforxLogo';

export type BrandCardFormat = 'clean-poster' | 'facebook-cover' | 'whatsapp-banner';

const FORMAT_OPTIONS: {
  id: BrandCardFormat;
  label: string;
  dimensionsLabel: string;
  width: number;
  height: number;
}[] = [
  { id: 'clean-poster', label: 'Clean Poster', dimensionsLabel: '1080 × 1350', width: 1080, height: 1350 },
  { id: 'facebook-cover', label: 'Facebook Cover', dimensionsLabel: '1600 × 900', width: 1600, height: 900 },
  { id: 'whatsapp-banner', label: 'WhatsApp Banner', dimensionsLabel: '1600 × 800', width: 1600, height: 800 },
];

const SOCIAL_BAR_ITEMS = [
  { platform: 'Facebook', handle: '@SMARTFORX INTELLIGENT' },
  { platform: 'Instagram', handle: '@SMARTFORX INTELLIGENT' },
  { platform: 'TikTok', handle: '@SMARTFORX INTELLIGENT' },
  { platform: 'YouTube', handle: '@SMARTFORX INTELLIGENT' },
  { platform: 'X', handle: '@SMARTFORX INTELLIGENT' },
  { platform: 'LinkedIn', handle: '@SMARTFORX INTELLIGENT' },
  { platform: 'WhatsApp', handle: '@SMARTFORX INTELLIGENT' },
];

export function buildCleanBrandHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>SMARTFORX INTELLIGENT - Official Brand</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:#000;font-family:Georgia,serif;display:flex;justify-content:center;padding:20px}
  .brand-card{
    width:100%;max-width:480px;
    background:radial-gradient(circle at 50% 15%, #1a1a1a 0%, #000 60%);
    border:2px solid #D4AF37;
    border-radius:24px;
    overflow:hidden;
    text-align:center;
    position:relative;
    box-shadow:0 0 40px rgba(212,175,55,.4);
  }
  .top-row{display:flex;justify-content:space-between;align-items:flex-start;padding:22px 22px 0;position:relative;z-index:2}
  .boss{text-align:left;line-height:1;color:#D4AF37}
  .boss b{font-size:64px;letter-spacing:2px;color:#111;-webkit-text-stroke:2.5px #D4AF37}
  .boss span{display:block;font-size:28px;letter-spacing:6px;font-weight:bold;color:#D4AF37;margin-top:2px}
  .boss small{display:block;font-size:7px;letter-spacing:2px;color:#C9A227;margin-top:4px}
  .leaf{font-size:46px;color:#D4AF37}
  .crown{font-size:54px;margin:4px 0 0;filter:drop-shadow(0 0 12px gold);position:relative;z-index:2}
  .sunburst{
    position:absolute;top:85px;left:50%;transform:translateX(-50%);
    width:330px;height:330px;border-radius:50%;
    background:repeating-conic-gradient(from 0deg, rgba(212,175,55,.30) 0 2deg, transparent 2deg 6deg);
    z-index:0;
  }
  .circle{
    width:300px;height:300px;margin:0 auto;
    border:3px solid #D4AF37;border-radius:50%;
    background:#0a0a0a;position:relative;z-index:1;
    display:flex;align-items:center;justify-content:center;
  }
  .diamond-s{
    font-size:190px;font-weight:900;line-height:1;
    background:linear-gradient(135deg,#fff 0%, #D4AF37 25%, #fff 50%, #D4AF37 75%, #fff 100%);
    -webkit-background-clip:text;-webkit-text-fill-color:transparent;
    filter:drop-shadow(0 0 18px rgba(212,175,55,.8));
    transform:skewX(-4deg);
  }
  .brand-name{font-size:38px;letter-spacing:4px;color:#D4AF37;margin-top:18px;position:relative;z-index:2}
  .brand-sub{
    font-size:16px;letter-spacing:10px;color:#E8C766;font-weight:400;
    margin-top:4px;display:flex;align-items:center;gap:12px;justify-content:center;position:relative;z-index:2;
  }
  .brand-sub:before,.brand-sub:after{content:"";width:40px;height:1px;background:#D4AF37}
  .waves{
    height:95px;margin-top:16px;
    background:linear-gradient(90deg,#000,#D4AF37,#FFF8C5,#D4AF37,#000,#D4AF37,#000);
    background-size:200% 100%;animation:wave 4s linear infinite;position:relative;overflow:hidden;
  }
  .waves:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg, transparent 0 20px, rgba(255,255,255,.18) 20px 22px)}
  @keyframes wave{to{background-position:200% 0}}
  .social{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:14px;background:#0a0a0a;border-top:1px solid #333}
  .social a{color:#D4AF37;text-decoration:none;background:#111;border:1px solid #333;padding:7px 10px;border-radius:10px;font-size:11px;font-family:Arial,sans-serif}
  .social a b{color:#fff}
</style>
</head>
<body>
<div class="brand-card">
  <div class="sunburst"></div>
  <div class="top-row">
    <div class="boss"><b>B</b><span>BOSS</span><small>BUILDING LEGACIES</small></div>
    <div class="leaf">&#127811;</div>
  </div>
  <div class="crown">&#128081;</div>
  <div class="circle"><div class="diamond-s">S</div></div>
  <div class="brand-name">SMARTFORX</div>
  <div class="brand-sub">INTELLIGENT</div>
  <div class="waves"></div>
  <div class="social">
    <a href="https://smartforxintelligent.com/#broadcast" target="_blank" rel="noopener noreferrer">Facebook <b>@SMARTFORX INTELLIGENT</b></a>
    <a href="https://smartforxintelligent.com/#broadcast" target="_blank" rel="noopener noreferrer">Instagram <b>@SMARTFORX INTELLIGENT</b></a>
    <a href="https://smartforxintelligent.com/#broadcast" target="_blank" rel="noopener noreferrer">TikTok <b>@SMARTFORX INTELLIGENT</b></a>
    <a href="https://smartforxintelligent.com/#broadcast" target="_blank" rel="noopener noreferrer">YouTube <b>@SMARTFORX INTELLIGENT</b></a>
    <a href="https://smartforxintelligent.com/#broadcast" target="_blank" rel="noopener noreferrer">X <b>@SMARTFORX INTELLIGENT</b></a>
    <a href="https://smartforxintelligent.com/#broadcast" target="_blank" rel="noopener noreferrer">LinkedIn <b>@SMARTFORX INTELLIGENT</b></a>
    <a href="https://smartforxintelligent.com/#broadcast" target="_blank" rel="noopener noreferrer">WhatsApp <b>@SMARTFORX INTELLIGENT</b></a>
  </div>
</div>
</body>
</html>`;
}

export function drawLiquidGoldCardToCanvas(format: BrandCardFormat): string | null {
  if (typeof document === 'undefined') return null;
  const spec = FORMAT_OPTIONS.find((f) => f.id === format) ?? FORMAT_OPTIONS[0];
  const { width, height } = spec;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Radial dark obsidian background (#1a1a1a -> #000)
  const bgGrad = ctx.createRadialGradient(width * 0.5, height * 0.24, 24, width * 0.5, height * 0.45, Math.max(width, height) * 0.65);
  bgGrad.addColorStop(0, '#1A1A1A');
  bgGrad.addColorStop(0.6, '#050507');
  bgGrad.addColorStop(1, '#000000');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Gold Frame Border
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, width - 6, height - 6);

  const cx = width / 2;
  const isPoster = format === 'clean-poster';
  const circleCy = isPoster ? height * 0.38 : height * 0.36;
  const circleR = isPoster ? 220 : 128;

  // Sunburst Rays Behind Circle
  ctx.save();
  ctx.translate(cx, circleCy);
  for (let deg = 0; deg < 360; deg += 6) {
    const startRad = (deg * Math.PI) / 180;
    const endRad = ((deg + 2.2) * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, circleR * 1.28, startRad, endRad);
    ctx.closePath();
    ctx.fillStyle = 'rgba(212, 175, 55, 0.25)';
    ctx.fill();
  }
  ctx.restore();

  // Top-Left BOSS Lockup
  ctx.save();
  const padX = isPoster ? 56 : 64;
  const padY = isPoster ? 48 : 42;
  ctx.textAlign = 'left';
  ctx.font = `700 ${isPoster ? 112 : 76}px Georgia, serif`;
  ctx.fillStyle = '#111111';
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = isPoster ? 4.5 : 3.2;
  ctx.fillText('B', padX, padY + (isPoster ? 86 : 58));
  ctx.strokeText('B', padX, padY + (isPoster ? 86 : 58));

  ctx.fillStyle = '#D4AF37';
  ctx.font = `700 ${isPoster ? 44 : 28}px Georgia, serif`;
  ctx.fillText('BOSS', padX, padY + (isPoster ? 132 : 90));
  ctx.fillStyle = '#C9A227';
  ctx.font = `600 ${isPoster ? 14 : 11}px Georgia, serif`;
  ctx.fillText('BUILDING LEGACIES', padX, padY + (isPoster ? 154 : 108));
  ctx.restore();

  // Top-Right Botanical Gold Leaf
  ctx.save();
  const lx = width - padX - 28;
  const ly = padY + 34;
  const leafGrad = ctx.createLinearGradient(lx - 26, ly - 26, lx + 26, ly + 26);
  leafGrad.addColorStop(0, '#FFF8C5');
  leafGrad.addColorStop(0.5, '#D4AF37');
  leafGrad.addColorStop(1, '#8F6A10');
  ctx.fillStyle = leafGrad;
  ctx.beginPath();
  ctx.moveTo(lx + 24, ly - 24);
  ctx.quadraticCurveTo(lx - 22, ly - 22, lx - 24, ly + 22);
  ctx.quadraticCurveTo(lx + 22, ly + 20, lx + 24, ly - 24);
  ctx.fill();
  ctx.restore();

  // Royal Crown Above Circle
  const crownY = circleCy - circleR - (isPoster ? 34 : 22);
  const crownW = isPoster ? 104 : 68;
  const crownH = isPoster ? 52 : 36;
  const crownGrad = ctx.createLinearGradient(cx - crownW / 2, crownY - crownH, cx + crownW / 2, crownY);
  crownGrad.addColorStop(0, '#FFF8C5');
  crownGrad.addColorStop(0.5, '#D4AF37');
  crownGrad.addColorStop(1, '#9E7817');
  ctx.save();
  ctx.fillStyle = crownGrad;
  ctx.beginPath();
  ctx.moveTo(cx - crownW / 2, crownY);
  ctx.lineTo(cx - crownW * 0.42, crownY - crownH * 0.72);
  ctx.lineTo(cx - crownW * 0.18, crownY - crownH * 0.36);
  ctx.lineTo(cx, crownY - crownH);
  ctx.lineTo(cx + crownW * 0.18, crownY - crownH * 0.36);
  ctx.lineTo(cx + crownW * 0.42, crownY - crownH * 0.72);
  ctx.lineTo(cx + crownW / 2, crownY);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - crownW / 2, crownY + 4, crownW, 7);
  ctx.restore();

  // Circle & Metallic Diamond S
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, circleCy, circleR, 0, Math.PI * 2);
  ctx.fillStyle = '#0A0A0A';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#D4AF37';
  ctx.stroke();

  const sGrad = ctx.createLinearGradient(cx - circleR * 0.5, circleCy - circleR * 0.6, cx + circleR * 0.5, circleCy + circleR * 0.6);
  sGrad.addColorStop(0, '#FFFFFF');
  sGrad.addColorStop(0.25, '#D4AF37');
  sGrad.addColorStop(0.5, '#FFFFFF');
  sGrad.addColorStop(0.75, '#D4AF37');
  sGrad.addColorStop(1, '#FFFFFF');

  ctx.translate(cx, circleCy + (isPoster ? 72 : 44));
  ctx.transform(1, 0, -0.07, 1, 0, 0);
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(212, 175, 55, 0.78)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = sGrad;
  ctx.font = `900 ${isPoster ? 290 : 176}px Georgia, serif`;
  ctx.fillText('S', 0, 0);
  ctx.restore();

  // Brand Name & Subtext
  const nameY = circleCy + circleR + (isPoster ? 88 : 56);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#D4AF37';
  ctx.font = `700 ${isPoster ? 72 : 52}px Georgia, serif`;
  ctx.fillText('SMARTFORX', cx, nameY);

  const subY = nameY + (isPoster ? 44 : 34);
  ctx.fillStyle = '#E8C766';
  ctx.font = `400 ${isPoster ? 30 : 22}px Georgia, serif`;
  ctx.fillText('INTELLIGENT', cx, subY);
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 210, subY - 10);
  ctx.lineTo(cx - 135, subY - 10);
  ctx.moveTo(cx + 135, subY - 10);
  ctx.lineTo(cx + 210, subY - 10);
  ctx.stroke();

  // Pure Liquid Gold Silk Waves at Bottom (No VIP)
  const socialH = isPoster ? 148 : 88;
  const waveTop = height - socialH - (isPoster ? 150 : 108);
  const silkGrad = ctx.createLinearGradient(0, waveTop, width, waveTop);
  silkGrad.addColorStop(0, '#000000');
  silkGrad.addColorStop(0.22, '#D4AF37');
  silkGrad.addColorStop(0.45, '#FFF8C5');
  silkGrad.addColorStop(0.68, '#D4AF37');
  silkGrad.addColorStop(0.85, '#09090B');
  silkGrad.addColorStop(1, '#D4AF37');

  ctx.fillStyle = silkGrad;
  ctx.fillRect(0, waveTop, width, height - socialH - waveTop);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 3;
  for (let x = -height; x < width + height; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, waveTop);
    ctx.lineTo(x + 90, height - socialH);
    ctx.stroke();
  }

  // Bottom Dark Social Bar
  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(0, height - socialH, width, socialH);
  ctx.strokeStyle = '#333333';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, height - socialH);
  ctx.lineTo(width, height - socialH);
  ctx.stroke();

  ctx.fillStyle = '#D4AF37';
  ctx.font = `600 ${isPoster ? 20 : 18}px Arial, sans-serif`;
  ctx.fillText(
    'Facebook | Instagram | TikTok | YouTube | X | LinkedIn | WhatsApp  ·  @SMARTFORX INTELLIGENT',
    cx,
    height - socialH / 2 + 7,
  );

  return canvas.toDataURL('image/png');
}

export default function OfficialBrandCard({ isOwnerAuthenticated = false }: { isOwnerAuthenticated?: boolean }) {
  const [format, setFormat] = useState<BrandCardFormat>('clean-poster');

  const activeSpec = FORMAT_OPTIONS.find((f) => f.id === format) ?? FORMAT_OPTIONS[0];

  const handleDownloadPng = () => {
    const dataUrl = drawLiquidGoldCardToCanvas(format);
    if (!dataUrl) return;
    downloadPrivateFile({
      filename: `SMARTFORX-Clean-Brand-Card-${format}.png`,
      content: dataUrl,
      mimeType: 'image/png',
      title: `Official Brand Card (${format})`,
      format: 'png',
    });
  };

  const handleDownloadHtml = () => {
    downloadPrivateFile({
      filename: 'clean-brand.html',
      content: buildCleanBrandHtml(),
      mimeType: 'text/html;charset=utf-8',
      title: 'Official Clean Brand Card HTML',
      format: 'html',
    });
  };

  return (
    <div className="mt-8 rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-6 space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
            Official Brand Card · Animated BR Emblem + Crown + Diamond S
          </p>
          <h3 className="mt-1 font-display text-lg font-bold text-[#FAFAFA]">
            Animated Crest Corners · Crown &amp; Diamond S Circle · Pure Liquid Gold Silk Waves
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#09090B] p-1">
            {FORMAT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFormat(opt.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  format === opt.id
                    ? 'bg-[#D4AF37] text-[#09090B]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {isOwnerAuthenticated ? (
            <>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download {activeSpec.dimensionsLabel} PNG</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadHtml}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
              >
                <FileCode2 className="h-3.5 w-3.5" />
                <span>Save clean-brand.html</span>
              </button>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-[11px] font-medium text-[#A1A1AA] whitespace-nowrap shrink-0">
              <Lock className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Downloads &amp; Save Brand: Owner Only</span>
            </span>
          )}
        </div>
      </div>

      {/* Live Preview: Animated BR Crest + Crown + Sunburst + Diamond S Circle + Pure Liquid Gold Waves + Social Bar */}
      <div
        className={`relative mx-auto overflow-hidden rounded-3xl border-2 border-[#D4AF37] text-center shadow-[0_0_40px_rgba(212,175,55,0.35)] ${
          format === 'clean-poster'
            ? 'max-w-[480px]'
            : format === 'whatsapp-banner'
              ? 'w-full'
              : 'w-full max-w-[780px]'
        }`}
        style={{
          background: 'radial-gradient(circle at 50% 15%, #1a1a1a 0%, #000000 62%)',
        }}
      >
        {/* Sunburst Conic Glow Behind Circle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-20 h-[330px] w-[330px] -translate-x-1/2 rounded-full opacity-95"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, rgba(212,175,55,0.28) 0deg 2deg, transparent 2deg 6deg)',
          }}
        />

        {/* Top Row: Animated BR Crest Left + Sovereign Laurel Emblem Right */}
        <div className="relative z-10 flex items-center justify-between px-6 pt-5">
          <div className="flex items-center gap-3 text-left">
            <AnimatedBrEmblem size={60} rounded="xl" />
            <div className="leading-tight">
              <div className="font-serif text-xs font-bold tracking-[0.28em] text-[#D4AF37]">
                SOVEREIGN
              </div>
              <div className="mt-1 font-serif text-[8px] font-semibold tracking-[0.22em] text-[#C9A227]">
                BUILDING LEGACIES
              </div>
            </div>
          </div>

          <AnimatedBrEmblem
            size={48}
            rounded="full"
            decorative
            overrideImageUrl={BR_PRESET_IMAGES[2].url}
            overrideStyle="orbital-pulse"
          />
        </div>

        {/* Royal Crown */}
        <div className="relative z-10 -mt-2 flex justify-center">
          <Crown
            className="h-12 w-12 text-[#D4AF37] drop-shadow-[0_0_12px_rgba(212,175,55,0.85)]"
            strokeWidth={1.75}
            fill="rgba(212,175,55,0.28)"
          />
        </div>

        {/* Circle + Metallic Diamond S */}
        <div
          className={`relative z-10 mx-auto mt-1 flex items-center justify-center rounded-full border-[3px] border-[#D4AF37] bg-[#0a0a0a] shadow-[0_0_32px_rgba(212,175,55,0.22)] ${
            format === 'clean-poster' ? 'h-60 w-60 sm:h-[260px] sm:w-[260px]' : 'h-48 w-48 sm:h-52 sm:w-52'
          }`}
        >
          <span
            className={`select-none font-serif font-black leading-none -skew-x-3 ${
              format === 'clean-poster' ? 'text-[148px] sm:text-[168px]' : 'text-[118px] sm:text-[130px]'
            }`}
            style={{
              backgroundImage:
                'linear-gradient(135deg, #ffffff 0%, #D4AF37 25%, #ffffff 50%, #D4AF37 75%, #ffffff 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 0 18px rgba(212,175,55,0.8))',
            }}
          >
            S
          </span>
        </div>

        {/* Brand Name + Subline */}
        <div className="relative z-10 mt-5 px-4">
          <p className="font-serif text-3xl font-bold tracking-[0.22em] text-[#D4AF37] sm:text-4xl">
            SMARTFORX
          </p>
          <div className="mt-1.5 flex items-center justify-center gap-3 font-serif text-sm tracking-[0.45em] text-[#E8C766] sm:text-base">
            <span className="h-px w-10 bg-[#D4AF37]" />
            <span>INTELLIGENT</span>
            <span className="h-px w-10 bg-[#D4AF37]" />
          </div>
        </div>

        {/* Pure Liquid Gold Silk Waves at Bottom (No VIP) */}
        <div className="relative mt-5 h-24 w-full overflow-hidden">
          <motion.div
            aria-hidden="true"
            animate={{ backgroundPosition: ['0% 0%', '200% 0%'] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(90deg, #000000, #D4AF37, #FFF8C5, #D4AF37, #000000, #D4AF37, #000000)',
              backgroundSize: '200% 100%',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'repeating-linear-gradient(115deg, transparent 0 20px, rgba(255,255,255,0.2) 20px 22px)',
            }}
          />
        </div>

        {/* Official Social Bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 border-t border-[#333333] bg-[#0a0a0a] px-3.5 py-3.5">
          {SOCIAL_BAR_ITEMS.map((item) => (
            <span
              key={item.platform}
              className="rounded-lg border border-[#333333] bg-[#111111] px-2.5 py-1.5 text-[11px] font-medium text-[#D4AF37]"
            >
              {item.platform} <strong className="text-[#FFFFFF]">{item.handle}</strong>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
