import { useEffect, useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Building2, Check, Compass, Edit3, Layers, RotateCcw, Sparkles, Store } from 'lucide-react';
import { ASSETS } from '../data/smartforxData';
import type { AppRoute } from '../types';
import AnimatedImage from './AnimatedImage';
import SmartforxLogo from './SmartforxLogo';

export interface CombinedMallFloorRow {
  id: string;
  floors: string;
  section: string;
  zone: 'Tower' | 'Base';
  capacity: string;
  highlight: string;
}

export const COMBINED_MALL_STATS = [
  { label: 'Total Floors', value: '28' },
  { label: 'Doors', value: '3,240' },
  { label: 'Rooms', value: '2,185' },
  { label: 'Floor Area', value: '200,000 m²' },
  { label: 'Site Campus', value: '35–40 Acres' },
  { label: 'Parking Bays', value: '2,200 Cars' },
] as const;

export const COMBINED_MALL_FLOORS: CombinedMallFloorRow[] = [
  {
    id: 'helipad',
    floors: 'F28 · Roof',
    section: 'Helipad & SMARTFORX Crown',
    zone: 'Tower',
    capacity: 'Twin VTOL Pads',
    highlight: 'Executive helipad deck, aviation beacon, and illuminated SMARTFORX pinnacle spire',
  },
  {
    id: 'skylounge',
    floors: 'F26 – F27',
    section: 'Sky Lounge & Observatory',
    zone: 'Tower',
    capacity: '480 Guests',
    highlight: '360° International skyline dining, private VIP sky deck, and summit terrace',
  },
  {
    id: 'offices',
    floors: 'F23 – F25',
    section: 'Corporate Offices',
    zone: 'Tower',
    capacity: '1,200 Workstations',
    highlight: 'Command suites, global partner floors, diplomatic lounges, and boardrooms',
  },
  {
    id: 'apartments',
    floors: 'F16 – F22',
    section: 'Serviced Apartments',
    zone: 'Tower',
    capacity: '280 Residences',
    highlight: 'Private luxury residences with biometric elevator access and concierge',
  },
  {
    id: 'hotel',
    floors: 'F6 – F15',
    section: '5-Star Hotel & Side Wings',
    zone: 'Tower',
    capacity: '640 Luxury Keys',
    highlight: 'Central tower suites plus East and West architectural hotel wings',
  },
  {
    id: 'wellness',
    floors: 'F5',
    section: 'Gym, Spa, Pool & Clinic',
    zone: 'Base',
    capacity: '1,100 m² Deck',
    highlight: 'Olympic infinity pool, medical wellness center, and rooftop garden',
  },
  {
    id: 'finance',
    floors: 'F4',
    section: 'Banks, Forex & SMARTFORX Desk',
    zone: 'Base',
    capacity: '18 Banking Halls',
    highlight: 'Multi-currency treasury counters, global forex, and SMARTFORX customer suite',
  },
  {
    id: 'cinema',
    floors: 'F3',
    section: 'Cinema, Gaming & Bowling',
    zone: 'Base',
    capacity: '12 IMAX/3D Halls',
    highlight: 'Multiplex theaters, VR esports arena, and championship bowling lanes',
  },
  {
    id: 'dining',
    floors: 'F2',
    section: 'Food Court & 35 Restaurants',
    zone: 'Base',
    capacity: '35 Kitchens',
    highlight: 'International cuisine pavilions, artisan bakery, and specialty coffee bars',
  },
  {
    id: 'retail',
    floors: 'F1',
    section: 'Fashion, Electronics & Phones',
    zone: 'Base',
    capacity: '140 Boutiques',
    highlight: 'Flagship fashion houses, consumer tech showrooms, and fine jewellery',
  },
  {
    id: 'ground',
    floors: 'Ground',
    section: 'Grand Entrance & Supermarket',
    zone: 'Base',
    capacity: '45 Shops + Hypermarket',
    highlight: 'Twin illuminated turquoise fountains, central atrium, and flagship supermarket',
  },
  {
    id: 'parking',
    floors: 'B1 – B2',
    section: 'Underground Parking',
    zone: 'Base',
    capacity: '2,200 Vehicles',
    highlight: 'Dual-level automated EV and valet parking with direct mall lift cores',
  },
];

function CombinedBuildingSvg({
  variant = 'backdrop',
  reducedMotion,
  selectedZoneId,
  onSelectZone,
}: {
  variant?: 'backdrop' | 'blueprint';
  reducedMotion: boolean;
  selectedZoneId?: string;
  onSelectZone?: (id: string) => void;
}) {
  const rawUid = useId().replace(/:/g, '');
  const gradSky = `${rawUid}-sky`;
  const gradTower = `${rawUid}-tower`;
  const gradFountain = `${rawUid}-fountain`;
  const gradElevator = `${rawUid}-elevator`;

  const isBlueprint = variant === 'blueprint';
  const isZoneHighlighted = (id: string) => isBlueprint && selectedZoneId === id;

  return (
    <svg
      viewBox="0 0 720 620"
      className={
        isBlueprint
          ? 'h-full w-full select-none'
          : 'h-full w-full object-cover opacity-55 select-none mix-blend-screen'
      }
      role={isBlueprint ? 'img' : undefined}
      aria-label={
        isBlueprint
          ? 'Interactive architectural elevation of Market Hub Mall Combined Building showing Tall Tower Floors 6 to 28 on top of Wide Base Basement to Floor 5 in International Hub, Nairobi HQ'
          : undefined
      }
      aria-hidden={!isBlueprint}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={gradSky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#041226" />
          <stop offset="65%" stopColor="#061a33" />
          <stop offset="100%" stopColor="#091f3d" />
        </linearGradient>
        <linearGradient id={gradTower} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0e4a80" />
          <stop offset="50%" stopColor="#0b3d6b" />
          <stop offset="100%" stopColor="#072747" />
        </linearGradient>
        <linearGradient id={gradFountain} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#00bfff" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id={gradElevator} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FCD34D" stopOpacity="0.1" />
          <stop offset="50%" stopColor="#FCD34D" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0.2" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="720" height="620" fill={`url(#${gradSky})`} rx={isBlueprint ? 12 : 0} />

      {/* Horizon & Atmospheric Depth Glow */}
      <ellipse cx="360" cy="435" rx="340" ry="65" fill="#d4af37" opacity="0.06" />

      {/* Twilight Stars */}
      <g fill="#fff">
        <motion.circle
          cx="80"
          cy="44"
          r="2"
          animate={reducedMotion ? undefined : { opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.circle
          cx="650"
          cy="60"
          r="2.2"
          animate={reducedMotion ? undefined : { opacity: [0.9, 0.35, 0.9] }}
          transition={{ duration: 4.1, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.circle
          cx="580"
          cy="34"
          r="1.8"
          fill="#d4af37"
          animate={reducedMotion ? undefined : { opacity: [0.35, 1, 0.35] }}
          transition={{ duration: 2.9, repeat: Infinity, ease: 'easeInOut' }}
        />
        <circle cx="150" cy="82" r="1.6" opacity="0.85" />
        <circle cx="215" cy="36" r="1.4" opacity="0.7" />
        <circle cx="510" cy="72" r="1.5" fill="#d4af37" opacity="0.8" />
        <circle cx="115" cy="140" r="1.4" opacity="0.65" />
        <circle cx="590" cy="155" r="1.6" opacity="0.7" />
      </g>

      {/* Subtle Shooting Star */}
      {!reducedMotion && (
        <motion.line
          x1="120"
          y1="52"
          x2="165"
          y2="68"
          stroke="#ffe27a"
          strokeWidth="1.2"
          strokeLinecap="round"
          initial={{ opacity: 0, x: -40, y: -15 }}
          animate={{ opacity: [0, 0.85, 0], x: [-40, 120, 180], y: [-15, 35, 55] }}
          transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 7.5, ease: 'easeOut' }}
        />
      )}

      {/* Crescent Moon */}
      <circle cx="640" cy="95" r="28" fill="#d4af37" opacity="0.92" />
      <circle cx="630" cy="88" r="24" fill="#061a33" />

      {/* Building 1: Tall Tower - Center Top (Floors 6-28) */}
      <path
        d="M 285 410 L 285 95 Q 285 55 360 55 Q 435 55 435 410 Z"
        fill={`url(#${gradTower})`}
        stroke="#d4af37"
        strokeWidth="3"
      />

      {/* Tower Horizontal & Vertical Structural Mullions */}
      <g stroke="#d4af37" strokeWidth="1" opacity="0.65">
        <line x1="285" y1="120" x2="435" y2="120" />
        <line x1="285" y1="160" x2="435" y2="160" />
        <line x1="285" y1="200" x2="435" y2="200" />
        <line x1="285" y1="240" x2="435" y2="240" />
        <line x1="285" y1="280" x2="435" y2="280" />
        <line x1="285" y1="320" x2="435" y2="320" />
        <line x1="285" y1="360" x2="435" y2="360" />
        <line x1="320" y1="58" x2="320" y2="410" />
        <line x1="360" y1="55" x2="360" y2="410" />
        <line x1="400" y1="58" x2="400" y2="410" />
      </g>

      {/* Dual High-Speed Illuminated Elevator Shafts */}
      {!reducedMotion && (
        <g pointerEvents="none">
          <motion.rect
            x="356"
            y="380"
            width="3"
            height="28"
            rx="1.5"
            fill={`url(#${gradElevator})`}
            animate={{ y: [385, 68, 385] }}
            transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.rect
            x="362"
            y="85"
            width="3"
            height="28"
            rx="1.5"
            fill="#7dd3fc"
            opacity="0.85"
            animate={{ y: [75, 385, 75] }}
            transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        </g>
      )}

      {/* Shimmering Tower Window Suites */}
      <g fill="#ffe27a" pointerEvents="none">
        <motion.g
          animate={reducedMotion ? undefined : { opacity: [0.65, 1, 0.65] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <rect x="295" y="105" width="18" height="10" rx="2" />
          <rect x="375" y="145" width="18" height="10" rx="2" />
          <rect x="335" y="185" width="18" height="10" rx="2" />
          <rect x="295" y="265" width="18" height="10" rx="2" />
          <rect x="375" y="305" width="18" height="10" rx="2" />
          <rect x="335" y="345" width="18" height="10" rx="2" />
        </motion.g>
        <motion.g
          animate={reducedMotion ? undefined : { opacity: [1, 0.55, 1] }}
          transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <rect x="335" y="105" width="18" height="10" rx="2" />
          <rect x="375" y="105" width="18" height="10" rx="2" />
          <rect x="295" y="145" width="18" height="10" rx="2" />
          <rect x="295" y="185" width="18" height="10" rx="2" />
          <rect x="375" y="185" width="18" height="10" rx="2" />
          <rect x="295" y="225" width="18" height="10" rx="2" />
          <rect x="375" y="225" width="18" height="10" rx="2" />
          <rect x="335" y="265" width="18" height="10" rx="2" />
          <rect x="295" y="305" width="18" height="10" rx="2" />
          <rect x="295" y="345" width="18" height="10" rx="2" />
          <rect x="375" y="345" width="18" height="10" rx="2" />
        </motion.g>
      </g>

      {/* Top Crown: SMARTFORX + Clickable Helipad Zone */}
      <g
        onClick={onSelectZone ? () => onSelectZone('helipad') : undefined}
        className={onSelectZone ? 'cursor-pointer' : ''}
      >
        <rect
          x="285"
          y="35"
          width="150"
          height="22"
          rx="4"
          fill="#d4af37"
          stroke={isZoneHighlighted('helipad') ? '#fff' : 'none'}
          strokeWidth="2"
        />
        <text
          x="360"
          y="50"
          fontSize="11"
          fontWeight="900"
          fill="#000"
          textAnchor="middle"
          letterSpacing="1.4"
        >
          SMARTFORX
        </text>

        <motion.ellipse
          cx="360"
          cy="22"
          rx="48"
          ry="10"
          fill="none"
          stroke="#d4af37"
          strokeWidth="1.2"
          animate={reducedMotion ? undefined : { opacity: [0.2, 0.85, 0.2], scale: [0.95, 1.07, 0.95] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '360px 22px' }}
        />
        <ellipse cx="360" cy="22" rx="42" ry="7" fill="#18181B" stroke="#fff" strokeWidth="1" />
        <text x="360" y="25" fontSize="8" fontWeight="900" fill="#fff" textAnchor="middle">
          H • HELIPAD
        </text>
      </g>

      {/* Interactive Tower Zone Hit Areas (Sky Lounge, Offices, Apartments, Hotel) */}
      {[
        { id: 'skylounge', y: 95, h: 65, textY: 135, label: 'SKY LOUNGE - F26-27' },
        { id: 'offices', y: 160, h: 80, textY: 215, label: 'OFFICES - F23-25' },
        { id: 'apartments', y: 240, h: 80, textY: 295, label: 'APARTMENTS - F16-22' },
        { id: 'hotel', y: 320, h: 90, textY: 375, label: 'HOTEL - F6-15' },
      ].map((tier) => (
        <g
          key={tier.id}
          onClick={onSelectZone ? () => onSelectZone(tier.id) : undefined}
          className={onSelectZone ? 'cursor-pointer' : ''}
        >
          <rect
            x="287"
            y={tier.y}
            width="146"
            height={tier.h}
            fill={isZoneHighlighted(tier.id) ? '#D4AF37' : 'transparent'}
            fillOpacity={isZoneHighlighted(tier.id) ? 0.22 : 0}
            stroke={isZoneHighlighted(tier.id) ? '#FCD34D' : 'transparent'}
            strokeWidth="1.5"
          />
          <text
            x="360"
            y={tier.textY}
            fontSize="10"
            fontWeight="900"
            fill={isZoneHighlighted(tier.id) ? '#FCD34D' : '#fff'}
            textAnchor="middle"
          >
            {tier.label}
          </text>
        </g>
      ))}

      {/* Hotel Side Wings connecting Tower to Base */}
      <g
        onClick={onSelectZone ? () => onSelectZone('hotel') : undefined}
        className={onSelectZone ? 'cursor-pointer' : ''}
      >
        <rect
          x="225"
          y="260"
          width="60"
          height="150"
          rx="6"
          fill="#0a3358"
          stroke={isZoneHighlighted('hotel') ? '#FCD34D' : '#d4af37'}
          strokeWidth={isZoneHighlighted('hotel') ? '3' : '2'}
        />
        <rect
          x="435"
          y="260"
          width="60"
          height="150"
          rx="6"
          fill="#0a3358"
          stroke={isZoneHighlighted('hotel') ? '#FCD34D' : '#d4af37'}
          strokeWidth={isZoneHighlighted('hotel') ? '3' : '2'}
        />
        <text x="255" y="334" fontSize="9" fontWeight="700" fill="#fff" textAnchor="middle">
          HOTEL
        </text>
        <text x="465" y="334" fontSize="9" fontWeight="700" fill="#fff" textAnchor="middle">
          HOTEL
        </text>
      </g>

      {/* Building 2: Wide Wavy Base (Basement to Floor 5) */}
      <path
        d="M 30 410 Q 180 385 360 410 Q 540 385 690 410 L 690 530 L 30 530 Z"
        fill="#0e2a4d"
        stroke="#d4af37"
        strokeWidth="3"
      />
      <g stroke="#d4af37" strokeWidth="1" opacity="0.55">
        <line x1="30" y1="450" x2="690" y2="450" />
        <line x1="30" y1="485" x2="690" y2="485" />
      </g>

      {/* Base Retail Facade Windows */}
      <g fill="#ffe27a" opacity="0.92" pointerEvents="none">
        <rect x="50" y="425" width="30" height="18" rx="3" />
        <rect x="95" y="425" width="30" height="18" rx="3" />
        <rect x="140" y="425" width="30" height="18" rx="3" />
        <rect x="550" y="425" width="30" height="18" rx="3" />
        <rect x="595" y="425" width="30" height="18" rx="3" />
        <rect x="640" y="425" width="30" height="18" rx="3" />
        <rect x="50" y="460" width="30" height="18" rx="3" />
        <rect x="95" y="460" width="30" height="18" rx="3" />
        <rect x="550" y="460" width="30" height="18" rx="3" />
        <rect x="595" y="460" width="30" height="18" rx="3" />
      </g>

      {/* Base Interactive Labels */}
      <g
        onClick={onSelectZone ? () => onSelectZone('dining') : undefined}
        className={onSelectZone ? 'cursor-pointer' : ''}
      >
        <text
          x="110"
          y="500"
          fontSize="10"
          fontWeight="900"
          fill={isZoneHighlighted('dining') ? '#FCD34D' : '#fff'}
          textAnchor="middle"
        >
          SHOPS • FOOD
        </text>
      </g>
      <g
        onClick={onSelectZone ? () => onSelectZone('cinema') : undefined}
        className={onSelectZone ? 'cursor-pointer' : ''}
      >
        <text
          x="360"
          y="500"
          fontSize="10"
          fontWeight="900"
          fill={isZoneHighlighted('cinema') ? '#fff' : '#d4af37'}
          textAnchor="middle"
        >
          CINEMA • GYM • BANK
        </text>
      </g>
      <g
        onClick={onSelectZone ? () => onSelectZone('retail') : undefined}
        className={onSelectZone ? 'cursor-pointer' : ''}
      >
        <text
          x="605"
          y="500"
          fontSize="10"
          fontWeight="900"
          fill={isZoneHighlighted('retail') ? '#FCD34D' : '#fff'}
          textAnchor="middle"
        >
          SUPERMARKET
        </text>
      </g>
      <g
        onClick={onSelectZone ? () => onSelectZone('parking') : undefined}
        className={onSelectZone ? 'cursor-pointer' : ''}
      >
        <text
          x="360"
          y="520"
          fontSize="9"
          fill={isZoneHighlighted('parking') ? '#FCD34D' : '#e4e4e7'}
          textAnchor="middle"
        >
          BASEMENT 1 &amp; 2 — PARKING 2,200 CARS
        </text>
      </g>

      {/* Grand Entrance Arch */}
      <g
        onClick={onSelectZone ? () => onSelectZone('ground') : undefined}
        className={onSelectZone ? 'cursor-pointer' : ''}
      >
        <rect
          x="308"
          y="422"
          width="104"
          height="54"
          rx="8"
          fill="#d4af37"
          opacity="0.96"
          stroke={isZoneHighlighted('ground') ? '#fff' : 'none'}
          strokeWidth="2"
        />
        <text x="360" y="446" fontSize="10" fontWeight="900" fill="#000" textAnchor="middle">
          MARKET HUB
        </text>
        <text x="360" y="462" fontSize="8" fontWeight="900" fill="#000" textAnchor="middle">
          GRAND ENTRANCE
        </text>
      </g>

      {/* Animated Glowing Turquoise Water Fountains Left & Right */}
      <motion.g
        animate={
          reducedMotion
            ? undefined
            : {
                y: [0, -4, 0],
                opacity: [0.78, 1, 0.78],
              }
        }
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <ellipse cx="180" cy="555" rx="52" ry="12" fill={`url(#${gradFountain})`} />
        <ellipse cx="540" cy="555" rx="52" ry="12" fill={`url(#${gradFountain})`} />
        <path
          d="M 162 555 Q 180 510 198 555 M 148 555 Q 180 525 212 555"
          fill="none"
          stroke="#7dd3fc"
          strokeWidth="2"
          opacity="0.85"
        />
        <path
          d="M 522 555 Q 540 510 558 555 M 508 555 Q 540 525 572 555"
          fill="none"
          stroke="#7dd3fc"
          strokeWidth="2"
          opacity="0.85"
        />
      </motion.g>

      {/* Ground Plaza & International Subtitle */}
      <rect x="0" y="576" width="720" height="44" fill="#070b14" />
      <line x1="0" y1="576" x2="720" y2="576" stroke="#d4af37" strokeWidth="1.5" opacity="0.6" />
      <text x="360" y="596" fontSize="11" fontWeight="800" fill="#d4af37" textAnchor="middle">
        COMBINED BUILDING: 28 FLOORS · 3,240 DOORS · 2,185 ROOMS · 200,000 M² · INTERNATIONAL
      </text>
      <text x="360" y="611" fontSize="8.5" fill="#94a3b8" textAnchor="middle">
        BUILDING 1 (TALL TOWER F6–28) + BUILDING 2 (WIDE BASE B2–F5) — BY SMARTFORX INTELLIGENT
      </text>
    </svg>
  );
}

export function CombinedMallHeroBackground() {
  const reducedMotion = Boolean(useReducedMotion());
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden bg-[#061a33]">
      {/* Layer 1: Photorealistic Market Hub Mall Combined Building twilight render with Ken Burns animation */}
      {!imgFailed && (
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 1.04 }}
          animate={
            reducedMotion
              ? { scale: 1.03 }
              : {
                  scale: [1.03, 1.09, 1.05, 1.03],
                  x: ['0%', '-1.2%', '1%', '0%'],
                  y: ['0%', '-0.8%', '0.6%', '0%'],
                }
          }
          transition={
            reducedMotion
              ? { duration: 0 }
              : {
                  duration: 24,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
        >
          <img
            src={ASSETS.marketHubCombinedMall}
            alt=""
            draggable={false}
            loading="eager"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="pointer-events-none h-full w-full select-none object-cover object-center opacity-55"
          />
        </motion.div>
      )}

      {/* Layer 2: Animated SVG Elevation Overlay (Twin fountains glow, elevators, helipad sweep, gold mullions) */}
      <div className="absolute inset-0 flex items-center justify-end lg:justify-center">
        <div className="h-full w-full max-w-[1440px]">
          <CombinedBuildingSvg variant="backdrop" reducedMotion={reducedMotion} />
        </div>
      </div>

      {/* Layer 3: Subtle moving golden architectural beam sweep */}
      {!reducedMotion && (
        <motion.div
          className="absolute inset-y-0 -left-1/3 w-1/2 bg-gradient-to-r from-transparent via-[#D4AF37]/12 to-transparent"
          animate={{ x: ['0%', '260%'] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut', repeatDelay: 4 }}
        />
      )}

      {/* Layer 4: High-contrast directional scrim preserving text legibility across all screen widths */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/92 via-[#09090B]/70 to-[#061a33]/50" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-transparent to-[#09090B]/70" />
    </div>
  );
}

interface CombinedMallHeroStageProps {
  isOwnerAuthenticated?: boolean;
  onOpenMarketMall: () => void;
  initialZoneId?: string;
  floorsData?: CombinedMallFloorRow[];
}

export function CombinedMallHeroStage({
  isOwnerAuthenticated = false,
  onOpenMarketMall,
  initialZoneId = 'skylounge',
  floorsData = COMBINED_MALL_FLOORS,
}: CombinedMallHeroStageProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [stageMode, setStageMode] = useState<'render' | 'blueprint' | 'floors'>('render');
  const [selectedZoneId, setSelectedZoneId] = useState<string>(initialZoneId);

  const selectedZone =
    floorsData.find((row) => row.id === selectedZoneId) ?? floorsData[0];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-[#D4AF37]/35 bg-[#061a33]/85 backdrop-blur-md">
      {/* Top interactive mode selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#09090B]/85 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
          <Building2 className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Market Hub Mall · International</span>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-white/10 bg-[#111827]/80 p-0.5">
          {(
            [
              { id: 'render', label: 'Photo Render' },
              { id: 'blueprint', label: 'Combined Blueprint' },
              { id: 'floors', label: '28 Floors' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStageMode(tab.id)}
              className={`rounded px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                stageMode === tab.id
                  ? 'bg-[#D4AF37] text-[#09090B]'
                  : 'text-[#D4D4D8] hover:text-[#FAFAFA]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Stage Body */}
      <div className="relative flex-1 min-h-[340px]">
        {stageMode === 'render' && (
          <AnimatedImage
            src={ASSETS.marketHubCombinedMall}
            alt="MARKET HUB MALL combined 28-story gold tower and wide retail plaza by SMARTFORX International"
            fetchPriority="high"
            loading="eager"
            variant="auroraDrift"
            overlayMode="specular"
            showMotionToggle
            containerClassName="h-full min-h-[340px]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/25 to-transparent"
            />
            <div className="pointer-events-none absolute right-4 top-4 flex items-center rounded-lg border border-[#D4AF37]/35 bg-[#09090B]/85 p-2 backdrop-blur-sm">
              <SmartforxLogo size={34} tone="gold" decorative />
            </div>
            <div className="absolute inset-x-0 bottom-0 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                  COMBINED BUILDING · TOWER F6–28 + WIDE BASE B2–F5
                </p>
                <button
                  type="button"
                  onClick={() => setStageMode('blueprint')}
                  className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/45 bg-[#09090B]/85 px-2.5 py-1 text-[11px] font-semibold text-[#D4AF37] transition-colors hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
                >
                  <Layers className="h-3 w-3" />
                  <span>Inspect Blueprint</span>
                </button>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#FAFAFA]">
                Shops, cinema, banks, dining, 5-star hotel, apartments, executive offices, and rooftop helipad governed 24/7 by OMNI CORE.
              </p>
            </div>
          </AnimatedImage>
        )}

        {stageMode === 'blueprint' && (
          <div className="relative flex h-full min-h-[340px] flex-col justify-between bg-[#061a33] p-3">
            <div className="mb-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[#E4E4E7]">
              <span>
                <strong className="text-[#D4AF37]">Building 1:</strong> Tall Tower (F6–28)
              </span>
              <span aria-hidden="true" className="text-white/25">·</span>
              <span>
                <strong className="text-sky-300">Building 2:</strong> Wide Base (B2–F5)
              </span>
              <span aria-hidden="true" className="text-white/25">·</span>
              <span className="font-semibold text-[#FAFAFA]">Click any zone to inspect</span>
            </div>
            <div className="mx-auto w-full max-w-[500px] flex-1 overflow-hidden rounded-lg border border-[#D4AF37]/30 bg-[#061a33]">
              <CombinedBuildingSvg
                variant="blueprint"
                reducedMotion={reducedMotion}
                selectedZoneId={selectedZoneId}
                onSelectZone={setSelectedZoneId}
              />
            </div>
            {/* Live Interactive Zone Inspector Bar */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D4AF37]/30 bg-[#09090B]/85 px-3 py-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Compass className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                <div className="min-w-0">
                  <span className="font-mono font-semibold text-[#D4AF37]">{selectedZone.floors}</span>
                  <span aria-hidden="true" className="mx-1.5 text-white/30">·</span>
                  <span className="font-semibold text-[#FAFAFA]">{selectedZone.section}</span>
                  <span className="hidden sm:inline text-[#A1A1AA]"> — {selectedZone.capacity}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenMarketMall}
                className="inline-flex items-center gap-1 rounded border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2 py-0.5 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
              >
                <span>Open Zone</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        {stageMode === 'floors' && (
          <div className="flex h-full min-h-[340px] max-h-[410px] flex-col justify-between overflow-y-auto bg-[#09090B]/92 p-4">
            <div className="grid grid-cols-3 gap-2 pb-3 sm:grid-cols-6">
              {COMBINED_MALL_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-md border border-[#D4AF37]/30 bg-[#061a33]/80 p-2 text-center"
                >
                  <div className="font-mono text-sm font-bold text-[#D4AF37] tabular-nums">
                    {stat.value}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#A1A1AA]">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="divide-y divide-white/10 rounded-lg border border-white/10 bg-[#111827]/50">
              {floorsData.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => {
                    setSelectedZoneId(row.id);
                    setStageMode('blueprint');
                  }}
                  className={`grid w-full grid-cols-12 items-start gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-white/5 ${
                    selectedZoneId === row.id ? 'bg-[#D4AF37]/10' : ''
                  }`}
                >
                  <span className="col-span-3 font-mono font-semibold text-[#D4AF37] tabular-nums">
                    {row.floors}
                  </span>
                  <span className="col-span-4 font-semibold text-[#FAFAFA]">{row.section}</span>
                  <span className="col-span-5 text-[#A1A1AA]">{row.highlight}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#09090B]/90 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#A1A1AA] tabular-nums">
          <span>28 Floors</span>
          <span aria-hidden="true">·</span>
          <span>2,185 Rooms</span>
          <span aria-hidden="true">·</span>
          <span>200,000 m²</span>
          <span aria-hidden="true">·</span>
          <span>2,200 Parking</span>
        </div>
        <button
          type="button"
          onClick={onOpenMarketMall}
          className="inline-flex items-center gap-1 font-semibold text-[#D4AF37] transition-colors hover:text-[#FCD34D] whitespace-nowrap shrink-0"
        >
          {isOwnerAuthenticated ? (
            <Sparkles className="h-3.5 w-3.5" />
          ) : (
            <ArrowUpRight className="h-3.5 w-3.5" />
          )}
          <span>Explore Market Hub Mall</span>
        </button>
      </div>
    </div>
  );
}

const ROUTE_COMBINED_MALL_CONTEXT: Record<
  AppRoute,
  { zoneId: string; zoneLabel: string; summary: string }
> = {
  overview: {
    zoneId: 'skylounge',
    zoneLabel: 'F26–28 Summit & Tower Core',
    summary:
      'Command headquarters uniting SMARTFORX Enterprise AI, hospitality, retail shops, medical wellness, and executive aviation.',
  },
  'market-mall': {
    zoneId: 'retail',
    zoneLabel: 'B2–F5 Wide Base & F6–28 Tower',
    summary:
      'Explore the full architectural stack powering Market Hub Mall International: hypermarket atrium, 140 boutiques, 35 kitchens, IMAX cinema, banks, hotel wings, and helipad.',
  },
  'church-activities': {
    zoneId: 'ground',
    zoneLabel: 'Ground Atrium & F5 Outreach Sanctuary',
    summary:
      'Sanctuary outreach schedules, choir broadcasts, and community giving initiatives linked directly to Market Hub Mall civic plazas.',
  },
  broadcast: {
    zoneId: 'skylounge',
    zoneLabel: 'F26–27 Skyline Broadcast Deck',
    summary:
      '5K live transmission uplinks, panoramic skyline camera feeds, and studio control bays operating from the upper tower observatory.',
  },
  'band-music': {
    zoneId: 'cinema',
    zoneLabel: 'F3 Acoustic Arena & Recording Suite',
    summary:
      'Sound-isolated multitrack recording rooms, live auditorium acoustics, and entertainment performance stages integrated inside the wide base.',
  },
  'research-hub': {
    zoneId: 'apartments',
    zoneLabel: 'F16–22 Fellow Residences & Study Wings',
    summary:
      'Long-stay research suites, academic publication libraries, and private collaborative lounges inside the smart tower.',
  },
  'partner-directory': {
    zoneId: 'skylounge',
    zoneLabel: 'F26–27 Connection & Community Lounge',
    summary:
      'Voluntary, consent-based partner and collaborator networking lounges with mutual-opt-in communication privacy.',
  },
  solutions: {
    zoneId: 'offices',
    zoneLabel: 'F23–25 Enterprise Operations Floors',
    summary:
      'Modular commerce, treasury, logistics, and hospitality automation deployed floor-by-floor across all 200,000 m².',
  },
  'omni-core': {
    zoneId: 'offices',
    zoneLabel: 'F23–25 OMNI CORE Command Suites',
    summary:
      'Autonomous telemetry, energy load balancing, elevator orchestration, and live security oversight across all 28 floors.',
  },
  industries: {
    zoneId: 'wellness',
    zoneLabel: 'F5 Medical Clinic, Wellness & Multi-Sector Deck',
    summary:
      'Real-world industry deployments spanning healthcare, banking (F4), retail (F1), hospitality (F6–15), and aviation (F28).',
  },
  lab: {
    zoneId: 'skylounge',
    zoneLabel: 'F26–28 Intelligence Lab & Pinnacle',
    summary:
      'High-altitude R&D testbeds, digital-twin structural modeling, and executive partner briefings across International & Nairobi HQ.',
  },
  activity: {
    zoneId: 'helipad',
    zoneLabel: 'F28 Private Owner Helipad & Vault',
    summary:
      'Executive governance console monitoring building telemetry, studio equipment locks, security audits, and live operations.',
  },
  demo: {
    zoneId: 'finance',
    zoneLabel: 'F4 Global Forex, Banking & Partner Desk',
    summary:
      'Institutional licensing, multi-currency payment rails, and verified partner onboarding hosted within the financial floor.',
  },
};

export function GlobalPageCombinedBackdrop() {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#09090B]"
    >
      {!imgFailed && (
        <div className="absolute inset-0 scale-[1.03]">
          <img
            src={ASSETS.marketHubCombinedMall}
            alt=""
            draggable={false}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="pointer-events-none h-full w-full select-none object-cover object-center opacity-20"
          />
        </div>
      )}

      <div className="absolute inset-0 bg-[#09090B]/84" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#09090B]/90 via-transparent to-[#09090B]/95" />
    </div>
  );
}

interface CombinedMallGlobalShowcaseProps {
  activeRoute: AppRoute;
  isOwnerAuthenticated?: boolean;
  onOpenMarketMall: () => void;
}

export function CombinedMallGlobalShowcase({
  activeRoute,
  isOwnerAuthenticated = false,
  onOpenMarketMall,
}: CombinedMallGlobalShowcaseProps) {
  const context = ROUTE_COMBINED_MALL_CONTEXT[activeRoute] ?? ROUTE_COMBINED_MALL_CONTEXT.overview;

  return (
    <section
      aria-label="Market Hub Mall Combined Building Architectural Showcase"
      className="border-t border-white/10 bg-[#09090B]/80 py-14 backdrop-blur-sm"
    >
      <div className="mx-auto grid max-w-[1200px] items-stretch gap-8 px-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-6 lg:col-span-5">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              MARKET HUB MALL · 28-FLOOR COMBINED BUILDING
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
              Tall Tower F6–28 Seated Over Wide Base B2–F5
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#D4D4D8]">
              <span className="font-semibold text-[#D4AF37]">{context.zoneLabel}:</span>{' '}
              {context.summary}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
            {COMBINED_MALL_STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-white/10 bg-[#111114]/85 px-3.5 py-2.5"
              >
                <div className="font-mono text-base font-bold text-[#D4AF37] tabular-nums">
                  {stat.value}
                </div>
                <div className="mt-0.5 text-[11px] text-[#A1A1AA]">{stat.label}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenMarketMall}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-bold text-[#09090B] transition-colors hover:bg-[#E0BE4A]"
            >
              <Building2 className="h-4 w-4" />
              <span>Open Full Market Hub Mall</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <span className="text-xs text-[#A1A1AA]">
              Switch between Photo Render, SVG Blueprint, and 28-Floor Directory
            </span>
          </div>
        </div>

        <div className="lg:col-span-7">
          <CombinedMallHeroStage
            key={activeRoute}
            initialZoneId={context.zoneId}
            isOwnerAuthenticated={isOwnerAuthenticated}
            onOpenMarketMall={onOpenMarketMall}
          />
        </div>
      </div>
    </section>
  );
}

const BUILDING_FLOORS_STORAGE_KEY = 'smartforx_owner_building_floors_v1';

function loadSavedBuildingFloors(): CombinedMallFloorRow[] {
  if (typeof window === 'undefined') return COMBINED_MALL_FLOORS;
  try {
    const raw = window.localStorage.getItem(BUILDING_FLOORS_STORAGE_KEY);
    if (!raw) return COMBINED_MALL_FLOORS;
    const parsed = JSON.parse(raw) as CombinedMallFloorRow[];
    if (!Array.isArray(parsed) || parsed.length !== COMBINED_MALL_FLOORS.length) {
      return COMBINED_MALL_FLOORS;
    }
    return parsed;
  } catch {
    return COMBINED_MALL_FLOORS;
  }
}

interface OwnerBuildingFloorsPanelProps {
  onOpenMarketMall: () => void;
  onOpenLogoCustomizer?: () => void;
  onOpenSiteEditor?: () => void;
}

export function OwnerBuildingFloorsPanel({
  onOpenMarketMall,
  onOpenLogoCustomizer,
  onOpenSiteEditor,
}: OwnerBuildingFloorsPanelProps) {
  const [floors, setFloors] = useState<CombinedMallFloorRow[]>(() => loadSavedBuildingFloors());
  const [editingZoneId, setEditingZoneId] = useState<string>(COMBINED_MALL_FLOORS[0].id);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(BUILDING_FLOORS_STORAGE_KEY, JSON.stringify(floors));
    } catch {
      // Non-fatal storage error
    }
  }, [floors]);

  const activeFloor = floors.find((f) => f.id === editingZoneId) ?? floors[0];

  const handleUpdateFloor = (id: string, patch: Partial<CombinedMallFloorRow>) => {
    setFloors((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
    setSavedNotice('Floor & room allocation saved privately.');
  };

  const handleResetFloors = () => {
    setFloors(COMBINED_MALL_FLOORS);
    setSavedNotice('Restored default 28-floor & 2,185-room blueprint.');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#111114] p-6 space-y-5">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 lg:flex-row lg:items-center">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
              <Building2 className="h-3.5 w-3.5" />
              <span>Private Owner Building · 28 Floors · 2,185 Rooms · 3,240 Doors</span>
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]">
              Combined Building Floors, Rooms &amp; Architectural Studio
            </h2>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              Inspect and configure all 28 floors (Tall Tower F6–28 + Wide Base B2–F5), rooms, and tower suites exclusively inside Private Owner Live Activity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenMarketMall}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap"
            >
              <Store className="h-3.5 w-3.5" />
              <span>Open Market Hub Mall</span>
            </button>
            {onOpenLogoCustomizer && (
              <button
                type="button"
                onClick={onOpenLogoCustomizer}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Logo &amp; Anim</span>
              </button>
            )}
            {onOpenSiteEditor && (
              <button
                type="button"
                onClick={onOpenSiteEditor}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500 hover:text-[#09090B] whitespace-nowrap"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Site Editor</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {COMBINED_MALL_STATS.map((stat) => (
            <div key={stat.label} className="rounded-xl border border-white/10 bg-[#09090B] p-3.5 text-center">
              <div className="font-mono text-lg font-bold text-[#D4AF37] tabular-nums">{stat.value}</div>
              <div className="mt-0.5 text-[11px] text-[#A1A1AA]">{stat.label}</div>
            </div>
          ))}
        </div>

        <CombinedMallHeroStage
          isOwnerAuthenticated
          initialZoneId={editingZoneId}
          floorsData={floors}
          onOpenMarketMall={onOpenMarketMall}
        />
      </div>

      {/* Private Owner Floor & Room Allocation Editor */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-white/10 bg-[#111114] p-5 lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#FAFAFA]">
              All Building Floors &amp; Rooms Directory ({floors.length} Zones)
            </h3>
            <button
              type="button"
              onClick={handleResetFloors}
              className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1 text-[11px] text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Blueprint</span>
            </button>
          </div>
          <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#09090B]">
            {floors.map((row) => {
              const selected = row.id === editingZoneId;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => {
                    setEditingZoneId(row.id);
                    setSavedNotice(null);
                  }}
                  className={`grid w-full grid-cols-12 items-center gap-2 px-3.5 py-2.5 text-left text-xs transition-colors ${
                    selected ? 'bg-[#D4AF37]/15' : 'hover:bg-white/5'
                  }`}
                >
                  <span className="col-span-3 font-mono font-semibold text-[#D4AF37] tabular-nums">
                    {row.floors}
                  </span>
                  <span className="col-span-5 font-semibold text-[#FAFAFA] truncate">{row.section}</span>
                  <span className="col-span-4 font-mono text-[11px] text-emerald-300 text-right truncate">
                    {row.capacity}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#111114] p-5 lg:col-span-5 space-y-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
              Private Owner Floor &amp; Room Editor
            </p>
            <h3 className="mt-1 font-display text-lg font-bold text-[#FAFAFA]">
              {activeFloor.floors} · {activeFloor.zone} Zone
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label htmlFor="floor-section-input" className="block text-[11px] font-medium text-[#A1A1AA]">
                Section / Wing Title
              </label>
              <input
                id="floor-section-input"
                type="text"
                value={activeFloor.section}
                onChange={(e) => handleUpdateFloor(activeFloor.id, { section: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="floor-capacity-input" className="block text-[11px] font-medium text-[#A1A1AA]">
                Rooms / Suites / Doors Capacity
              </label>
              <input
                id="floor-capacity-input"
                type="text"
                value={activeFloor.capacity}
                onChange={(e) => handleUpdateFloor(activeFloor.id, { capacity: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="floor-highlight-input" className="block text-[11px] font-medium text-[#A1A1AA]">
                Rooms &amp; Floor Operations Summary
              </label>
              <textarea
                id="floor-highlight-input"
                rows={4}
                value={activeFloor.highlight}
                onChange={(e) => handleUpdateFloor(activeFloor.id, { highlight: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          {savedNotice && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
              <Check className="h-3.5 w-3.5" />
              <span>{savedNotice}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

