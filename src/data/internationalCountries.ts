import type { AnimatedImageVariant, AnimatedOverlayMode } from '../components/AnimatedImage';
import type { HolidayRegion } from '../types';
import { ALL_COUNTRIES_HOLIDAY_SEEDS, codeToFlagEmoji } from './globalHolidays';
import { ASSETS } from './smartforxData';

export interface InternationalMarketCountry {
  code: string;
  name: string;
  flag: string;
  region: HolidayRegion;
  latencyMs: number;
  previousLatencyMs: number;
  gatewayCity: string;
  gatewayLabel: string;
  corridorRole: string;
  uptime: string;
  image: string;
  imageAlt: string;
  variant: AnimatedImageVariant;
  overlayMode: AnimatedOverlayMode;
}

export interface ContinentalCorridorVisual {
  region: HolidayRegion;
  count: number;
  avgLatencyMs: number;
  gateway: string;
  headline: string;
  image: string;
  imageAlt: string;
  variant: AnimatedImageVariant;
  overlayMode: AnimatedOverlayMode;
}

export const CONTINENTAL_CORRIDORS: ContinentalCorridorVisual[] = [
  {
    region: 'Africa',
    count: 54,
    avgLatencyMs: 2,
    gateway: 'Nairobi HQ Sovereign Ring',
    headline: 'Pan-African Sovereign Backbone',
    image: ASSETS.nairobiHqCommand,
    imageAlt: 'Nairobi HQ international glass command headquarters at twilight',
    variant: 'panRight',
    overlayMode: 'meridianArc',
  },
  {
    region: 'Europe',
    count: 44,
    avgLatencyMs: 4,
    gateway: 'Nairobi HQ → European Mesh',
    headline: 'European Regulatory & Clearing Ring',
    image: ASSETS.executiveBoardroom,
    imageAlt: 'Nairobi-linked international compliance and executive strategy suite',
    variant: 'cinematicParallax',
    overlayMode: 'telemetryGrid',
  },
  {
    region: 'Americas',
    count: 35,
    avgLatencyMs: 6,
    gateway: 'Nairobi HQ → Transatlantic Mesh',
    headline: 'Transatlantic Trade & Capital Corridor',
    image: ASSETS.overviewPavilion,
    imageAlt: 'Nairobi HQ glass international command pavilion overlooking city skyline',
    variant: 'horizonSweep',
    overlayMode: 'meridianArc',
  },
  {
    region: 'Asia-Pacific',
    count: 47,
    avgLatencyMs: 5,
    gateway: 'Nairobi HQ → Indo-Pacific Mesh',
    headline: 'Indo-Pacific Maritime & Manufacturing Sync',
    image: ASSETS.maritimeAutonomousCorridor,
    imageAlt: 'Nairobi-synchronized container port and rail corridor at twilight',
    variant: 'orbitPulse',
    overlayMode: 'opticScan',
  },
  {
    region: 'Middle East',
    count: 15,
    avgLatencyMs: 3,
    gateway: 'Nairobi HQ → MENA Sovereign Mesh',
    headline: 'MENA Sovereign Cloud & Energy Grid',
    image: ASSETS.autonomousTreasuryVault,
    imageAlt: 'Nairobi-routed MENA financial clearing vault hall',
    variant: 'prismBreathe',
    overlayMode: 'vaultRadar',
  },
];

const REGION_VISUAL_POOLS: Record<
  HolidayRegion,
  { src: string; alt: string; variant: AnimatedImageVariant; overlayMode: AnimatedOverlayMode }[]
> = {
  Africa: [
    { src: ASSETS.globalCampus, alt: 'African regional command complex', variant: 'panRight', overlayMode: 'meridianArc' },
    { src: ASSETS.sectorEnergyGrid, alt: 'Clean solar microgrid and substation infrastructure', variant: 'orbitPulse', overlayMode: 'telemetryGrid' },
    { src: ASSETS.sectorAgriSupply, alt: 'Strategic cold-chain and agricultural corridor', variant: 'panLeft', overlayMode: 'opticScan' },
    { src: ASSETS.hospitalCenter, alt: 'Hospital clinical pharmacy and ward diagnostics network', variant: 'float', overlayMode: 'opticScan' },
  ],
  Europe: [
    { src: ASSETS.executiveBoardroom, alt: 'European institutional governance suite', variant: 'cinematicParallax', overlayMode: 'telemetryGrid' },
    { src: ASSETS.treasuryMatrix, alt: 'European treasury clearing and compliance desk', variant: 'float', overlayMode: 'vaultRadar' },
    { src: ASSETS.aviationTelecomHub, alt: 'International aviation and fiber backhaul hub', variant: 'horizonSweep', overlayMode: 'meridianArc' },
  ],
  Americas: [
    { src: ASSETS.overviewPavilion, alt: 'Americas glass enterprise command atrium', variant: 'horizonSweep', overlayMode: 'meridianArc' },
    { src: ASSETS.logisticsCorridor, alt: 'Intercontinental rail and port logistics corridor', variant: 'panRight', overlayMode: 'telemetryGrid' },
    { src: ASSETS.solutionsMonolith, alt: 'Autonomous enterprise infrastructure core', variant: 'orbitPulse', overlayMode: 'opticScan' },
  ],
  'Asia-Pacific': [
    { src: ASSETS.maritimeAutonomousCorridor, alt: 'Asia-Pacific maritime container and smart rail terminal', variant: 'panRight', overlayMode: 'meridianArc' },
    { src: ASSETS.renewableGridNexus, alt: 'Clean energy storage and industrial dispatch plant', variant: 'prismBreathe', overlayMode: 'telemetryGrid' },
    { src: ASSETS.omniControlStage, alt: 'Autonomous neural operations stage', variant: 'orbitPulse', overlayMode: 'opticScan' },
  ],
  'Middle East': [
    { src: ASSETS.autonomousTreasuryVault, alt: 'MENA sovereign treasury and clearing hall', variant: 'prismBreathe', overlayMode: 'vaultRadar' },
    { src: ASSETS.diplomaticSummitHall, alt: 'Regional sovereign diplomatic and infrastructure summit hall', variant: 'cinematicParallax', overlayMode: 'meridianArc' },
    { src: ASSETS.aviationTelecomHub, alt: 'MENA aviation cargo and sovereign fiber exchange', variant: 'horizonSweep', overlayMode: 'telemetryGrid' },
  ],
};

const PRIORITY_COUNTRY_LATENCY: Record<
  string,
  { latencyMs: number; previousLatencyMs: number; gatewayCity: string; gatewayLabel: string; corridorRole: string }
> = {
  KE: { latencyMs: 2, previousLatencyMs: 11, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi Global HQ & Founding Lab', corridorRole: 'Primary Sovereign Founding Hub & Global Command Core' },
  GB: { latencyMs: 3, previousLatencyMs: 9, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ Global Edge', corridorRole: 'International Compliance, Treasury & Clearing Backbone' },
  AE: { latencyMs: 3, previousLatencyMs: 12, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ Sovereign Gateway', corridorRole: 'MENA Smart Infrastructure, Aviation & Capital Sync' },
  ZA: { latencyMs: 4, previousLatencyMs: 16, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ Southern Relay', corridorRole: 'Industrial, Mining & Logistics Edge Operations' },
  NG: { latencyMs: 4, previousLatencyMs: 18, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ West Corridor', corridorRole: 'Fintech Rails, Maritime Port & State Automation' },
  US: { latencyMs: 5, previousLatencyMs: 22, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ Transatlantic Mesh', corridorRole: 'Global Enterprise Cloud & Capital Markets Telemetry' },
  SG: { latencyMs: 5, previousLatencyMs: 21, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ Indo-Pacific Relay', corridorRole: 'Maritime Port Clearing & Supply-Chain Orchestration' },
  DE: { latencyMs: 4, previousLatencyMs: 12, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ European Backbone', corridorRole: 'Industrial Manufacturing & Grid Automation Node' },
  FR: { latencyMs: 4, previousLatencyMs: 11, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ Western Relay', corridorRole: 'Enterprise Compliance & Diplomatic Operations' },
  JP: { latencyMs: 6, previousLatencyMs: 24, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ East Asia Ring', corridorRole: 'Precision Robotics & Supply Chain Metrology' },
  IN: { latencyMs: 4, previousLatencyMs: 19, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ South Asia Link', corridorRole: 'Pharmaceutical Cold-Chain & Enterprise Scale' },
  BR: { latencyMs: 6, previousLatencyMs: 28, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ South America Link', corridorRole: 'Agri-Supply, Renewable Grid & Commodity Traceability' },
  CA: { latencyMs: 5, previousLatencyMs: 21, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ North Atlantic Link', corridorRole: 'Resource Telemetry & Sovereign Cloud Compliance' },
  AU: { latencyMs: 6, previousLatencyMs: 29, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ Oceania Node', corridorRole: 'Mining Safety, Ports & Hospital Networks' },
  SA: { latencyMs: 3, previousLatencyMs: 14, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ GCC Relay', corridorRole: 'Energy Transition, Sovereign Infrastructure & Finance' },
  EG: { latencyMs: 3, previousLatencyMs: 16, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ Nile Bridge', corridorRole: 'Maritime Canal Logistics & Telecom Backhaul' },
  GH: { latencyMs: 4, previousLatencyMs: 19, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ Atlantic Relay', corridorRole: 'Financial Inclusion, Treasury & Cocoa Cold-Chain' },
  ET: { latencyMs: 2, previousLatencyMs: 14, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ Horn Link', corridorRole: 'Aviation Cargo, Grid Dispatch & Hospital Supply' },
  TZ: { latencyMs: 2, previousLatencyMs: 13, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ Coastal Link', corridorRole: 'Port Customs Sync & Agricultural Co-Op Settlement' },
  UG: { latencyMs: 2, previousLatencyMs: 13, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ Great Lakes Relay', corridorRole: 'Cross-Border Cold-Chain & Hospital Public Telemetry' },
  RW: { latencyMs: 2, previousLatencyMs: 13, gatewayCity: 'Nairobi', gatewayLabel: 'Nairobi HQ Central-East Edge', corridorRole: 'Digital Ministry Workflows & Drone Hospital Logistics' },
};

const DEFAULT_GATEWAY_BY_REGION: Record<HolidayRegion, { city: string; label: string; baseMs: number }> = {
  Africa: { city: 'Nairobi', label: 'Nairobi HQ Pan-African Ring', baseMs: 2 },
  Europe: { city: 'Nairobi', label: 'Nairobi HQ European Edge', baseMs: 4 },
  Americas: { city: 'Nairobi', label: 'Nairobi HQ Transatlantic Mesh', baseMs: 5 },
  'Asia-Pacific': { city: 'Nairobi', label: 'Nairobi HQ Indo-Pacific Ring', baseMs: 5 },
  'Middle East': { city: 'Nairobi', label: 'Nairobi HQ MENA Sovereign Hub', baseMs: 3 },
};

function computeDeterministicCodeHash(code: string): number {
  return (code.charCodeAt(0) * 31 + code.charCodeAt(1) * 17) % 100;
}

export const INTERNATIONAL_MARKET_COUNTRIES: InternationalMarketCountry[] =
  ALL_COUNTRIES_HOLIDAY_SEEDS.map((seed, index) => {
    const pool = REGION_VISUAL_POOLS[seed.region];
    const visualSpec = pool[index % pool.length];
    const priority = PRIORITY_COUNTRY_LATENCY[seed.code];
    const regionDefault = DEFAULT_GATEWAY_BY_REGION[seed.region];
    const hashOffset = computeDeterministicCodeHash(seed.code) % 5; // 0..4

    const latencyMs = priority ? priority.latencyMs : regionDefault.baseMs + hashOffset;
    const previousLatencyMs = priority ? priority.previousLatencyMs : latencyMs * 3 + 5;

    return {
      code: seed.code,
      name: seed.name,
      flag: codeToFlagEmoji(seed.code),
      region: seed.region,
      latencyMs,
      previousLatencyMs,
      gatewayCity: priority ? priority.gatewayCity : regionDefault.city,
      gatewayLabel: priority ? priority.gatewayLabel : regionDefault.label,
      corridorRole: priority
        ? priority.corridorRole
        : `Autonomous Telemetry, Risk Forecasting & SLA Sync via ${regionDefault.city}`,
      uptime: '100.000%',
      image: visualSpec.src,
      imageAlt: `${seed.name} — ${visualSpec.alt}`,
      variant: visualSpec.variant,
      overlayMode: visualSpec.overlayMode,
    };
  });
