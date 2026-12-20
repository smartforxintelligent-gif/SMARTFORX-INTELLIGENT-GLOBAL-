import { INDUSTRIES } from '../data/smartforxData';
import type { IndustryVertical } from '../types';

export interface MacroDomainDef {
  id: string;
  label: string;
  categoryGroup: 'public' | 'enterprise' | 'infrastructure';
  baseSavingsUsd: number;
  baseVolume: number;
  metricUnit: string;
}

export const MACRO_DOMAINS: MacroDomainDef[] = [
  { id: 'healthcare', label: 'Hospital & Clinical Care', categoryGroup: 'public', baseSavingsUsd: 24000, baseVolume: 4800, metricUnit: 'hospital triage & pharmacy guards' },
  { id: 'finance', label: 'Banking, FinTech & Capital', categoryGroup: 'enterprise', baseSavingsUsd: 38000, baseVolume: 18500, metricUnit: 'reconciliation variances blocked' },
  { id: 'government', label: 'Sovereign Government & Civic', categoryGroup: 'public', baseSavingsUsd: 32000, baseVolume: 9200, metricUnit: 'citizen SLA bottlenecks resolved' },
  { id: 'ngo', label: 'Humanitarian & Donor Grants', categoryGroup: 'public', baseSavingsUsd: 16000, baseVolume: 3100, metricUnit: 'grant milestones verified' },
  { id: 'logistics', label: 'Freight, Cold-Chain & Fleet', categoryGroup: 'enterprise', baseSavingsUsd: 21000, baseVolume: 6400, metricUnit: 'corridor delays averted' },
  { id: 'manufacturing', label: 'Smart Manufacturing & Robotics', categoryGroup: 'enterprise', baseSavingsUsd: 44000, baseVolume: 12400, metricUnit: 'unplanned line stoppages prevented' },
  { id: 'education', label: 'Higher Ed & Workforce Labs', categoryGroup: 'public', baseSavingsUsd: 12000, baseVolume: 5600, metricUnit: 'cohort risk alerts stabilized' },
  { id: 'research', label: 'Policy & R&D Institutes', categoryGroup: 'public', baseSavingsUsd: 15000, baseVolume: 1900, metricUnit: 'traceable research cycles' },
  { id: 'energy', label: 'Energy, Renewables & Grids', categoryGroup: 'infrastructure', baseSavingsUsd: 49000, baseVolume: 14200, metricUnit: 'feeder outages prevented' },
  { id: 'agriculture', label: 'Agriculture, Silos & Food', categoryGroup: 'infrastructure', baseSavingsUsd: 27000, baseVolume: 7800, metricUnit: 'post-harvest spoilage prevented' },
  { id: 'telecom', label: 'Telecom, 5G & Cloud Fiber', categoryGroup: 'infrastructure', baseSavingsUsd: 52000, baseVolume: 26500, metricUnit: 'tower & fiber degradations averted' },
  { id: 'aviation', label: 'Aviation, Maritime & Customs', categoryGroup: 'infrastructure', baseSavingsUsd: 64000, baseVolume: 11200, metricUnit: 'demurrage & manifest holds cleared' },
  { id: 'retail', label: 'Market Hub Mall, Multi-Branch Retail & FMCG', categoryGroup: 'enterprise', baseSavingsUsd: 29000, baseVolume: 21400, metricUnit: 'SKU shrinkage incidents blocked' },
  { id: 'mining', label: 'Mining, Extractives & Metals', categoryGroup: 'enterprise', baseSavingsUsd: 71000, baseVolume: 8900, metricUnit: 'weighbridge & haul risks caught' },
  { id: 'construction', label: 'Civil Infrastructure & Realty', categoryGroup: 'enterprise', baseSavingsUsd: 46000, baseVolume: 4300, metricUnit: 'BOQ cost escalations intercepted' },
  { id: 'diplomacy', label: 'Conflict Mediation & Treaties', categoryGroup: 'public', baseSavingsUsd: 55000, baseVolume: 1450, metricUnit: 'deadlocks de-escalated early' },
  { id: 'water', label: 'Water Utilities & Desalination', categoryGroup: 'infrastructure', baseSavingsUsd: 33000, baseVolume: 9600, metricUnit: 'pipeline pressure leaks contained' },
  { id: 'insurance', label: 'Insurance, Underwriting & Risk', categoryGroup: 'enterprise', baseSavingsUsd: 41000, baseVolume: 15800, metricUnit: 'fraudulent claims flagged' },
  { id: 'aerospace', label: 'Aerospace, Satellites & Space', categoryGroup: 'infrastructure', baseSavingsUsd: 82000, baseVolume: 5100, metricUnit: 'orbital telemetry anomalies hedged' },
  { id: 'pharma', label: 'Pharmaceuticals & Cold Biologics', categoryGroup: 'public', baseSavingsUsd: 39000, baseVolume: 7200, metricUnit: 'cold-chain potency breaches prevented' },
]; // 20 macro domains

export const OPERATIONAL_FUNCTIONS = [
  '14-Day Stockout Forecasting',
  'Zero-Variance Treasury Ledgering',
  'Predictive Equipment Diagnostics',
  'Autonomous SLA Escalation',
  'Split-Threshold Fraud Containment',
  'Cross-Border Customs Clearance',
  'ZOPA Conflict & Accord Arbitration',
  'Multi-Branch CSV Anomaly Guard',
  'Donor & Regulatory Audit Synthesis',
  'Dynamic Fleet Fuel Optimization',
  'Substation & Peak Load Balancing',
  'Biometric & KYC Queue Automation',
  'Thermal & Moisture Telemetry Watch',
  'Milestone-Gated Escrow Verification',
  'Price-Drift & FX Hedging Engine',
  'Emergency Triage Dispatch Matrix',
  'Carbon & ESG Compliance Sealing',
  'Workforce Shift Conflict Resolution',
  'Tamper-Proof Compliance Archiving',
  'Revenue Leakage Interception',
] as const; // 20 functions

export const SUB_SYSTEMS = [
  'Referral Clinics',
  'Central Clearing Hubs',
  'Solar Microgrids',
  'Strategic Grain Silos',
  'Dry Port Terminals',
  'Carrier Relay Towers',
  'Commercial Microfinance Desks',
  'Hydroelectric Turbines',
  'Diagnostic Laboratories',
  'Cross-Border Customs Gates',
  'Cold-Chain Reefers',
  'Automated Packaging Lines',
  'Municipal Water Reservoirs',
  'University Campus Networks',
  'Haulage Mining Fleets',
  'Sovereign Treasury Vaults',
  'Maritime Berth Cranes',
  'Agricultural Cooperatives',
  'Airport Cargo Aprons',
  'Underwriting Claims Engines',
  'Fiber Optic Backbones',
  'Fertilizer Distribution Depots',
  'Regional Blood Banks',
  'Mobile Money Settlement Rails',
  'Cement & Steel Kilns',
  'Wind Farm Tie-Lines',
  'Public Procurement Portals',
  'Hospital Pharmacy Stores',
  'Wholesale Supermarket Chains',
  'Humanitarian Relief Convoys',
  'Refinery Valve Arrays',
  'Expressway Toll Corridors',
  'Biometric Border Posts',
  'Municipal Tax Bureaus',
  'Aquaculture Hatchery Pens',
  'Telemedicine Command Desks',
  'Bonded Customs Warehouses',
  'Railway Signaling Switches',
  'Geothermal Wellheads',
  'Seed Certification Labs',
  'Reinsurance Treaty Pools',
  'Satellite Ground Stations',
  'Vaccine Ultra-Freezers',
  'Port Union Arbitration Desks',
  'Timber & Forestry Concessions',
  'National ID Registries',
  'Livestock Traceability Yards',
  'Micro-Hydro Catchment Nodes',
  'Freight Rail Intermodal Hubs',
  'Urban Transit Depots',
] as const; // 50 sub-systems

export const REGIONAL_CORRIDORS = [
  'Nairobi Founding Corridor',
  'Nairobi Metro Zone',
  'Nairobi Upper Hill Core',
  'Nairobi Westlands Belt',
  'Nairobi Industrial Spine',
  'Nairobi JKIA Air Freight Gate',
  'Nairobi Kilimani Tech Hub',
  'Nairobi Karen Enterprise Zone',
  'Nairobi Gigiri Diplomatic Corridor',
  'Nairobi CBD Sovereign Desk',
  'Nairobi ICD Dry Port Link',
  'Nairobi Expressway Telemetry Spine',
  'Nairobi Kasarani Growth Belt',
  'Nairobi Runda Cloud Enclave',
  'Nairobi Embakasi Logistics Pier',
  'Nairobi Langata Aviation Axis',
  'Nairobi South B Clearing Core',
  'Nairobi Ngong Hills Green Grid',
  'Nairobi Thika Road Innovation Belt',
  'Nairobi Waiyaki Way Fiber Spine',
  'Nairobi Industrial Trade Corridor',
  'Nairobi Outer Ring Logistics Gate',
  'Nairobi Syokimau Rail Hub',
  'Nairobi Parklands Hospital Corridor',
  'Nairobi Hurlingham Treasury Desk',
  'Nairobi Kileleshwa Policy Enclave',
  'Nairobi Riverside Clearing Core',
  'Nairobi Lavington Sovereign Campus',
  'Nairobi Muthaiga Executive Ring',
  'Nairobi Roysambu Operations Node',
  'Nairobi Donholm Distribution Hub',
  'Nairobi Ruaka Smart Retail Belt',
  'Nairobi Buruburu Civic Dispatch',
  'Nairobi Dandora Solar Recyclers',
  'Nairobi Kariobangi Agri-Light',
  'Nairobi Madaraka University Lab',
  'Nairobi Wilson Airport Dispatch',
  'Nairobi Eastleigh Commerce Terminal',
  'Nairobi KICC Convention Spine',
  'Nairobi State House Compliance Ring',
  'Nairobi Arboretum Clean Energy Grid',
  'Nairobi Athi River Industrial Wing',
  'Nairobi Southern Bypass Freight Loop',
  'Nairobi Eastern Bypass Supply Rail',
  'Nairobi Northern Bypass Customs Gate',
  'Nairobi Pan-African Optical Core',
  'Nairobi European Sovereign Relay',
  'Nairobi Americas Transatlantic Mesh',
  'Nairobi Asia-Pacific Gateway',
  'Nairobi Global Multi-Region Cloud',
] as const; // 50 corridors

export const PROCEDURAL_SECTOR_COUNT =
  MACRO_DOMAINS.length *
  OPERATIONAL_FUNCTIONS.length *
  SUB_SYSTEMS.length *
  REGIONAL_CORRIDORS.length; // 20 * 20 * 50 * 50 = 1,000,000

export const TOTAL_SECTOR_COUNT = INDUSTRIES.length + PROCEDURAL_SECTOR_COUNT; // 1,000,016

const STRIDE_FUNC = SUB_SYSTEMS.length * REGIONAL_CORRIDORS.length; // 2,500
const STRIDE_DOMAIN = OPERATIONAL_FUNCTIONS.length * STRIDE_FUNC; // 50,000

export function formatSectorCode(globalIndex: number): string {
  return `SFX-SEC-${String(globalIndex + 1).padStart(7, '0')}`;
}

export function buildProceduralSector(proceduralOffset: number): IndustryVertical {
  const safeOffset = Math.max(0, Math.min(PROCEDURAL_SECTOR_COUNT - 1, Math.floor(proceduralOffset)));
  const domainIdx = Math.floor(safeOffset / STRIDE_DOMAIN);
  const remAfterDomain = safeOffset % STRIDE_DOMAIN;
  const funcIdx = Math.floor(remAfterDomain / STRIDE_FUNC);
  const remAfterFunc = remAfterDomain % STRIDE_FUNC;
  const subIdx = Math.floor(remAfterFunc / REGIONAL_CORRIDORS.length);
  const regionIdx = remAfterFunc % REGIONAL_CORRIDORS.length;

  const domain = MACRO_DOMAINS[domainIdx];
  const fnName = OPERATIONAL_FUNCTIONS[funcIdx];
  const subSystem = SUB_SYSTEMS[subIdx];
  const corridor = REGIONAL_CORRIDORS[regionIdx];
  const globalIndex = INDUSTRIES.length + safeOffset;
  const sectorCode = formatSectorCode(globalIndex);

  const varianceMultiplier = 0.72 + ((subIdx * 7 + funcIdx * 11 + regionIdx * 3) % 75) / 100;
  const avgMonthlySavingsUsd = Math.round((domain.baseSavingsUsd * varianceMultiplier) / 100) * 100;
  const monthlyVolume = Math.round(domain.baseVolume * (0.65 + ((safeOffset * 13) % 80) / 100));
  const errorIncidents = 2 + ((domainIdx + funcIdx + subIdx) % 16);
  const backlogHours = 16 + ((subIdx * 5 + regionIdx * 3) % 96);
  const improvementPct = 24 + ((domainIdx * 9 + funcIdx * 5 + subIdx) % 52);

  return {
    id: `sfx-sec-${globalIndex + 1}`,
    name: `${subSystem} · ${fnName}`,
    sectorTag: `${sectorCode} · ${domain.label} · ${corridor}`,
    categoryGroup: domain.categoryGroup,
    problem: `Unmonitored telemetry gaps, manual handover latency, and compliance variance across ${subSystem.toLowerCase()} operating in ${corridor}.`,
    solution: `Deploys OMNI CORE ${fnName.toLowerCase()} with 14-day drift modeling and immutable audit locks calibrated for ${domain.label.toLowerCase()}.`,
    impactMetric: `${improvementPct}% fewer operational failures · 0.0000% reconciliation drift`,
    avgMonthlySavingsUsd,
    roiMetricLabel: domain.metricUnit,
    defaultTelemetry: {
      monthlyVolume,
      errorIncidents,
      backlogHours,
    },
    sampleCsv: `node_id,corridor,active_volume,drift_index_pct,sla_hours,incident_flags
${sectorCode}-A,${corridor},${Math.round(monthlyVolume * 0.34)},${(1.2 + (subIdx % 8) * 0.4).toFixed(1)},${Math.max(4, Math.round(backlogHours * 0.25))},${Math.max(0, errorIncidents - 2)}
${sectorCode}-B,${corridor},${Math.round(monthlyVolume * 0.41)},${(2.6 + (funcIdx % 7) * 0.5).toFixed(1)},${Math.max(6, Math.round(backlogHours * 0.4))},${errorIncidents}
${sectorCode}-C,${corridor},${Math.round(monthlyVolume * 0.25)},${(0.7 + (regionIdx % 5) * 0.3).toFixed(1)},${Math.max(2, Math.round(backlogHours * 0.15))},1`,
  };
}

export function getSectorById(sectorId: string): IndustryVertical {
  const flagship = INDUSTRIES.find((i) => i.id === sectorId);
  if (flagship) return flagship;

  const match = /^sfx-sec-(\d+)$/i.exec(sectorId.trim());
  if (match) {
    const oneBased = Number(match[1]);
    if (oneBased >= 1 && oneBased <= INDUSTRIES.length) {
      return INDUSTRIES[oneBased - 1];
    }
    if (oneBased > INDUSTRIES.length && oneBased <= TOTAL_SECTOR_COUNT) {
      return buildProceduralSector(oneBased - INDUSTRIES.length - 1);
    }
  }
  return INDUSTRIES[0];
}

export interface SectorQueryParams {
  categoryGroup: 'all' | 'flagship' | 'public' | 'enterprise' | 'infrastructure';
  macroDomainId: string; // 'all' or MacroDomainDef.id
  searchQuery: string;
  page: number; // 1-based
  pageSize: number;
}

export interface SectorQueryResult {
  items: IndustryVertical[];
  totalMatches: number;
  totalPages: number;
  currentPage: number;
}

export function queryGlobalSectors(params: SectorQueryParams): SectorQueryResult {
  const { categoryGroup, macroDomainId, searchQuery, pageSize } = params;
  const q = searchQuery.trim().toLowerCase();

  // Fast direct code lookup e.g. "#48291", "48291", "SFX-SEC-0048291", "sfx-sec-48291"
  const codeMatch = /^(?:#|sfx-sec-)?0*(\d{1,7})$/i.exec(q);
  if (codeMatch) {
    const num = Number(codeMatch[1]);
    if (num >= 1 && num <= TOTAL_SECTOR_COUNT) {
      const target =
        num <= INDUSTRIES.length ? INDUSTRIES[num - 1] : buildProceduralSector(num - INDUSTRIES.length - 1);
      return {
        items: [target],
        totalMatches: 1,
        totalPages: 1,
        currentPage: 1,
      };
    }
  }

  // Flagship items filtered deterministically
  const matchingFlagships = INDUSTRIES.filter((ind) => {
    const groupOk =
      categoryGroup === 'all' ||
      categoryGroup === 'flagship' ||
      ind.categoryGroup === categoryGroup;
    if (!groupOk) return false;
    const macroOk = macroDomainId === 'all' || ind.id === macroDomainId;
    if (!macroOk) return false;
    if (!q) return true;
    return (
      ind.name.toLowerCase().includes(q) ||
      ind.sectorTag.toLowerCase().includes(q) ||
      ind.problem.toLowerCase().includes(q) ||
      ind.solution.toLowerCase().includes(q) ||
      ind.impactMetric.toLowerCase().includes(q)
    );
  });

  if (categoryGroup === 'flagship') {
    const totalMatches = matchingFlagships.length;
    const totalPages = Math.max(1, Math.ceil(totalMatches / pageSize));
    const currentPage = Math.max(1, Math.min(totalPages, params.page));
    const start = (currentPage - 1) * pageSize;
    return {
      items: matchingFlagships.slice(start, start + pageSize),
      totalMatches,
      totalPages,
      currentPage,
    };
  }

  // Combinatorial O(1) enumeration across matching Macro Domains x Functions x Sub-Systems x Corridors
  const domainIndices: number[] = [];
  MACRO_DOMAINS.forEach((d, idx) => {
    const groupOk = categoryGroup === 'all' || d.categoryGroup === categoryGroup;
    const macroOk = macroDomainId === 'all' || d.id === macroDomainId;
    if (groupOk && macroOk) domainIndices.push(idx);
  });

  if (!q) {
    const procCount = domainIndices.length * STRIDE_DOMAIN;
    const totalMatches = matchingFlagships.length + procCount;
    const totalPages = Math.max(1, Math.ceil(totalMatches / pageSize));
    const currentPage = Math.max(1, Math.min(totalPages, params.page));
    const globalStart = (currentPage - 1) * pageSize;
    const items: IndustryVertical[] = [];

    for (let slot = 0; slot < pageSize; slot++) {
      const targetPos = globalStart + slot;
      if (targetPos >= totalMatches) break;
      if (targetPos < matchingFlagships.length) {
        items.push(matchingFlagships[targetPos]);
      } else {
        const procPos = targetPos - matchingFlagships.length;
        const localDomPos = Math.floor(procPos / STRIDE_DOMAIN);
        const withinDomainOffset = procPos % STRIDE_DOMAIN;
        const actualDomainIdx = domainIndices[localDomPos];
        items.push(buildProceduralSector(actualDomainIdx * STRIDE_DOMAIN + withinDomainOffset));
      }
    }

    return { items, totalMatches, totalPages, currentPage };
  }

  // Smart faceted keyword query across the 1,000,000 combinations
  const matchedDomIndices = domainIndices.filter((dIdx) =>
    MACRO_DOMAINS[dIdx].label.toLowerCase().includes(q) ||
    MACRO_DOMAINS[dIdx].id.toLowerCase().includes(q),
  );
  const matchedFuncIndices = OPERATIONAL_FUNCTIONS.map((f, i) => (f.toLowerCase().includes(q) ? i : -1)).filter(
    (i) => i >= 0,
  );
  const matchedSubIndices = SUB_SYSTEMS.map((s, i) => (s.toLowerCase().includes(q) ? i : -1)).filter((i) => i >= 0);
  const matchedRegIndices = REGIONAL_CORRIDORS.map((r, i) => (r.toLowerCase().includes(q) ? i : -1)).filter(
    (i) => i >= 0,
  );

  // Build union subsets cleanly without allocating massive arrays:
  // Any match on Domain uses all funcs/subs/regions under that domain;
  // Any match on Function uses all allowed domains x matched funcs x all subs x all regions; etc.
  const domSet = matchedDomIndices.length > 0 ? matchedDomIndices : domainIndices;
  const funcSet =
    matchedFuncIndices.length > 0
      ? matchedFuncIndices
      : matchedDomIndices.length === 0 && matchedSubIndices.length === 0 && matchedRegIndices.length === 0
        ? []
        : OPERATIONAL_FUNCTIONS.map((_, i) => i);
  const subSet =
    matchedSubIndices.length > 0
      ? matchedSubIndices
      : matchedDomIndices.length === 0 && matchedFuncIndices.length === 0 && matchedRegIndices.length === 0
        ? []
        : SUB_SYSTEMS.map((_, i) => i);
  const regSet =
    matchedRegIndices.length > 0
      ? matchedRegIndices
      : matchedDomIndices.length === 0 && matchedFuncIndices.length === 0 && matchedSubIndices.length === 0
        ? []
        : REGIONAL_CORRIDORS.map((_, i) => i);

  const procTotal =
    domSet.length * funcSet.length * subSet.length * regSet.length;

  const totalMatches = matchingFlagships.length + procTotal;
  const totalPages = Math.max(1, Math.ceil(totalMatches / pageSize));
  const currentPage = Math.max(1, Math.min(totalPages, params.page));
  const globalStart = (currentPage - 1) * pageSize;
  const items: IndustryVertical[] = [];

  const subRegStride = subSet.length * regSet.length;
  const funcSubRegStride = funcSet.length * subRegStride;

  for (let slot = 0; slot < pageSize; slot++) {
    const targetPos = globalStart + slot;
    if (targetPos >= totalMatches) break;
    if (targetPos < matchingFlagships.length) {
      items.push(matchingFlagships[targetPos]);
    } else if (procTotal > 0) {
      const p = targetPos - matchingFlagships.length;
      const dPos = Math.floor(p / funcSubRegStride);
      const rem1 = p % funcSubRegStride;
      const fPos = Math.floor(rem1 / subRegStride);
      const rem2 = rem1 % subRegStride;
      const sPos = Math.floor(rem2 / regSet.length);
      const rPos = rem2 % regSet.length;

      const dIdx = domSet[dPos];
      const fIdx = funcSet[fPos];
      const sIdx = subSet[sPos];
      const rIdx = regSet[rPos];

      const fullOffset =
        dIdx * STRIDE_DOMAIN +
        fIdx * STRIDE_FUNC +
        sIdx * REGIONAL_CORRIDORS.length +
        rIdx;
      items.push(buildProceduralSector(fullOffset));
    }
  }

  return { items, totalMatches, totalPages, currentPage };
}
