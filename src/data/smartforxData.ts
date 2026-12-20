import type {
  AppRoute,
  CountyCommandNode,
  GlobalHub,
  IndustryVertical,
  PitchSlide,
  SolutionItem,
  VipTierInfo,
  WorkspaceTab,
} from '../types';
import type { AnimatedImageVariant, AnimatedOverlayMode } from '../components/AnimatedImage';

export const ASSETS = {
  heroComplex: '/src/assets/images/hero_enterprise_complex_1796066353584.jpg',
  omniArchitecture: '/src/assets/images/omni_core_architecture_1796066355182.jpg',
  globalCampus: '/src/assets/images/global_complex_campus_1796066354387.jpg',
  labBriefing: '/src/assets/images/intelligence_lab_briefing_1796066353330.jpg',
  commandSuite: '/src/assets/images/autonomous_command_suite_1796076027217.jpg',
  sovereignVault: '/src/assets/images/sovereign_data_vault_1796076026002.jpg',
  logisticsCorridor: '/src/assets/images/global_logistics_corridor_1796076027083.jpg',
  executiveBoardroom: '/src/assets/images/executive_partnership_boardroom_1796076205689.jpg',
  healthcareNetwork: '/src/assets/images/healthcare_precision_network_1796076206529.jpg',
  treasuryMatrix: '/src/assets/images/financial_treasury_matrix_1796076207030.jpg',
  crisisWarRoom: '/src/assets/images/crisis_war_room_1796121017968.jpg',
  workflowMatrix: '/src/assets/images/workflow_neural_matrix_1796121017874.jpg',
  forensicVault: '/src/assets/images/forensic_vault_scanner_1796121019115.jpg',
  conflictChamber: '/src/assets/images/conflict_equilibrium_sanctum_1796465060426.jpg',
  conflictBackdrop: '/src/assets/images/conflict_zopa_backdrop_1796465062274.jpg',
  sectorEnergyGrid: '/src/assets/images/sector_energy_grid_1796122683516.jpg',
  sectorAgriSupply: '/src/assets/images/sector_agri_supply_1796122683050.jpg',
  vipSanctum: '/src/assets/images/vip_executive_sanctum_1796123214384.jpg',
  autonomousTreasuryVault: '/src/assets/images/autonomous_treasury_vault_1796126645838.jpg',
  maritimeAutonomousCorridor: '/src/assets/images/maritime_autonomous_corridor_1796126645133.jpg',
  renewableGridNexus: '/src/assets/images/renewable_grid_nexus_1796126647160.jpg',
  executiveAiCommandDeck: '/src/assets/images/executive_ai_command_deck_1796126647063.jpg',
  diplomaticSummitHall: '/src/assets/images/diplomatic_summit_hall_1796126650932.jpg',
  mallAtriumHero: '/src/assets/images/mall_atrium_hero_1796200515309.jpg',
  mallProductWatch: '/src/assets/images/mall_product_watch_1796200515880.jpg',
  mallProductFolio: '/src/assets/images/mall_product_folio_1796200514631.jpg',
  mallProductAudio: '/src/assets/images/mall_product_audio_1796200517390.jpg',
  omniRobotHero: '/src/assets/images/omni_core_robot_hero_1796290859790.jpg',
  omniRobotEmblem: '/src/assets/images/omni_core_robot_emblem_1796290859477.jpg',
  biometricFingerprint: '/src/assets/images/biometric_fingerprint_scanner_1796372540414.jpg',
  fingerprintScanner: '/src/assets/images/biometric_fingerprint_scanner_1796372540414.jpg',
  voiceResonator: '/src/assets/images/voice_command_resonator_1796372540138.jpg',
  platinumVipCard: '/src/assets/images/genuine_platinum_vip_card_1796373218376.jpg',
  overviewPavilion: '/src/assets/images/overview_global_command_atrium_1796464363734.jpg',
  mallShowroomPavilion: '/src/assets/images/mall_luxury_showroom_pavilion_1796464363541.jpg',
  solutionsMonolith: '/src/assets/images/solutions_autonomous_monolith_1796464364242.jpg',
  omniControlStage: '/src/assets/images/omni_core_control_stage_1796464363680.jpg',
  aviationTelecomHub: '/src/assets/images/industries_aviation_telecom_hub_1796464365453.jpg',
  labMetrologyBay: '/src/assets/images/lab_optical_metrology_bay_1796464365741.jpg',
  mallGroceryHamper: '/src/assets/images/mall_grocery_pantry_hamper_1796564994555.jpg',
  mallFreshProduceBox: '/src/assets/images/mall_fresh_produce_box_1796564995477.jpg',
  mallFoodFineDining: '/src/assets/images/mall_food_fine_dining_1796564994770.jpg',
  mallBakeryBeverages: '/src/assets/images/mall_bakery_beverages_set_1796564995379.jpg',
  broadcastStudioStage: '/src/assets/images/broadcast_studio_stage_1796565401453.jpg',
  broadcastPodcastSuite: '/src/assets/images/broadcast_podcast_suite_1796565402207.jpg',
  broadcastLiveControl: '/src/assets/images/broadcast_live_control_1796565401171.jpg',
  broadcastMobileRig: '/src/assets/images/broadcast_mobile_reels_rig_1796565402574.jpg',
  broadcastSatelliteUplink: '/src/assets/images/broadcast_satellite_uplink_1796565959383.jpg',
  broadcastInterviewLounge: '/src/assets/images/broadcast_interview_lounge_1796565959268.jpg',
  broadcastMasteringAudio: '/src/assets/images/broadcast_mastering_audio_1796565959535.jpg',
  bandLiveStageArena: '/src/assets/images/band_live_stage_arena_1796567321083.jpg',
  bandRecordingStudio: '/src/assets/images/band_recording_studio_1796567321444.jpg',
  bandDrumPercussionRig: '/src/assets/images/band_drum_percussion_rig_1796567321347.jpg',
  bandVinylAlbumCover: '/src/assets/images/band_vinyl_album_cover_1796567322110.jpg',
  bandSynthBrassSuite: '/src/assets/images/band_synth_brass_suite_1796567321884.jpg',
  bandBackstageLounge: '/src/assets/images/band_backstage_lounge_1796567323319.jpg',
  researchHubObservatory: '/src/assets/images/research_hub_observatory.jpg',
  researchWorldPulse: '/src/assets/images/research_world_pulse.jpg',
  researchDeepArchive: '/src/assets/images/research_deep_archive.jpg',
  nairobiHqCommand: '/src/assets/images/nairobi_hq_command.jpg',
  brandCrestRoyal: '/src/assets/images/brand_crest_royal_emblem_1796719941658.jpg',
  brandCrestAureole: '/src/assets/images/brand_crest_aureole_seal_1796719942113.jpg',
  brandCrestBotanical: '/src/assets/images/brand_crest_botanical_crest_1796719941636.jpg',
  mallWorldwideCooking: '/src/assets/images/mall_worldwide_cooking.jpg',
  mallLuxuryBoutique: '/src/assets/images/mall_luxury_boutique.jpg',
  mallGymExercise: '/src/assets/images/mall_gym_exercise.jpg',
  mallFuelActivity: '/src/assets/images/mall_fuel_activity.jpg',
  churchSanctuary: '/src/assets/images/church_activities_sanctuary.jpg',
  hospitalCenter: '/src/assets/images/hospital_medical_center.jpg',
  ownerLiveSanctum: '/src/assets/images/owner_private_executive_office_1796811022070.jpg',
  ownerSecurityFortress: '/src/assets/images/enterprise_cyber_fortress_1796811020919.jpg',
  solutionsAutomationEngine: '/src/assets/images/enterprise_autonomous_command_1796811020926.jpg',
  demoSovereignPavilion: '/src/assets/images/overview_global_command_atrium_1796464363734.jpg',
  mallNightGala: '/src/assets/images/mall_grand_plaza_atrium_1796811021828.jpg',
  mallSupermarketPlaza: '/src/assets/images/mall_grocery_pantry_hamper_1796564994555.jpg',
  mallFashionElectronics: '/src/assets/images/mall_luxury_boutique.jpg',
  mallHotelBakeryCoffee: '/src/assets/images/mall_bakery_beverages_set_1796564995379.jpg',
  mallBankForexPlaza: '/src/assets/images/financial_treasury_matrix_1796076207030.jpg',
  mallCinemaCasinoVip: '/src/assets/images/band_live_stage_arena_1796567321083.jpg',
  mallApartmentsCourts: '/src/assets/images/global_complex_campus_1796066354387.jpg',
  enterpriseAutonomousCommand: '/src/assets/images/enterprise_autonomous_command_1796811020926.jpg',
  enterpriseCyberFortress: '/src/assets/images/enterprise_cyber_fortress_1796811020919.jpg',
  enterpriseSupplyTelemetry: '/src/assets/images/enterprise_supply_telemetry_1796811021079.jpg',
  ownerPrivateExecutiveOffice: '/src/assets/images/owner_private_executive_office_1796811022070.jpg',
  mallGrandPlazaAtrium: '/src/assets/images/mall_grand_plaza_atrium_1796811021828.jpg',
  marketHubCombinedMall: '/src/assets/images/market_hub_combined_mall.jpg',
  churchChoirSanctuary: '/src/assets/images/church_choir_sanctuary_1796892229540.jpg',
  churchOutreachCompassion: '/src/assets/images/church_outreach_compassion_1796892232305.jpg',
  bandStudioConsole: '/src/assets/images/band_studio_console_1796892265122.jpg',
  securityCommandRadar: '/src/assets/images/security_command_radar_1796979941799.jpg',
  securityBiometricVault: '/src/assets/images/security_biometric_vault_1796979941369.jpg',
  securityBeaconConsole: '/src/assets/images/security_beacon_console_1796979940658.jpg',
  bandDanceStageMotion: '/src/assets/images/band_dance_stage_motion_1797176352020.jpg',
  bandClubDanceGroove: '/src/assets/images/band_club_dance_groove_1797176354540.jpg',
  bandDjTurntableMixer: '/src/assets/images/band_dj_turntable_mixer_1797176354316.jpg',
  techFuturisticGadgetsHub: '/src/assets/images/tech_futuristic_gadgets_hub_1797176354711.jpg',
  techCyberDefenseMatrix: '/src/assets/images/tech_cyber_defense_matrix_1797176355191.jpg',
  omniQuantumCore: '/src/assets/images/omni_quantum_core_array_1797322238802.jpg',
  roboticsAutomationBay: '/src/assets/images/robotics_automation_bay_1797322238171.jpg',
  biotechDiagnosticsRig: '/src/assets/images/biotech_diagnostics_rig_1797322238166.jpg',
  aerospaceDroneDepot: '/src/assets/images/aerospace_drone_depot_1797322236699.jpg',
  energyFusionMicrogrid: '/src/assets/images/energy_fusion_microgrid_1797322237192.jpg',
  tactileHoloWorkstation: '/src/assets/images/tactile_holographic_workstation_1797322236317.jpg',
  iconNotificationBell: '/src/assets/images/icon_notification_bell_gold.jpg',
  iconMenuThreeLines: '/src/assets/images/icon_menu_three_lines_gold.jpg',
  omniRoamingRobot: '/src/assets/images/omni_roaming_robot.jpg',
  omniGreetingRobotStage: '/src/assets/images/omni_greeting_robot_stage.jpg',
  iconSearchGold: '/src/assets/images/icon_search_gold.jpg',
  searchPortalBanner: '/src/assets/images/search_portal_banner.jpg',
  creditCardGoldObsidian: '/src/assets/images/credit_card_gold_obsidian.jpg',
  cctvCommandWall: '/src/assets/images/cctv_owner_command_wall_1797594378145.jpg',
  securitySentinelCore: '/src/assets/images/system_security_sentinel_core_1797594378547.jpg',
  quantumHyperLoader: '/src/assets/images/quantum_hyper_loader_nexus_1797594379542.jpg',
  enterpriseHologramSuite: '/src/assets/images/enterprise_hologram_features_suite_1797594382955.jpg',
} as const;

export const VIP_TIERS: VipTierInfo[] = [
  {
    id: 'founder-black',
    name: 'Founder Black',
    priceLabel: '$1,400',
    cadence: '/month · Single Division',
    slaResponse: 'Under 30 min Concierge SLA',
    allocationScope: '1 Priority Division · 16 Vertical Playbooks',
    highlights: [
      'Direct C.E.O Founding Lab telemetry calibration',
      'Tamper-evident audit dossiers & CSV risk scanning',
      'Dedicated escalation route across regional hubs',
    ],
  },
  {
    id: 'platinum-vip',
    name: 'Genuine Platinum VIP',
    priceLabel: '$9,500',
    cadence: '/quarter · PT-999.5 Metal Card',
    slaResponse: 'Under 10 min Platinum Metal Concierge SLA',
    allocationScope: 'Private Physical + Digital Platinum Reserve Card',
    highlights: [
      'Genuine PT-999.5 brushed platinum credential with Luhn PAN & private seal',
      'Direct registry verification via live card authenticator',
      'Priority cross-hub fast-track across Nairobi Central, Westlands & JKIA Sovereign corridors',
    ],
  },
  {
    id: 'executive-council',
    name: 'Executive Council',
    priceLabel: '$28,000',
    cadence: '/month · 20 Institutional Units',
    slaResponse: 'Under 15 min Principal Architect SLA',
    allocationScope: 'Up to 20 Branches · Custom Conflict Accords',
    highlights: [
      'Assigned Principal Systems Architect & Private War-Room',
      'Automated 5-Node DAG workflows with live CSV feeds',
      '48-hour regional county or multi-country tenant launch',
    ],
  },
  {
    id: 'sovereign-chairman',
    name: 'Sovereign Chairman',
    priceLabel: '$250,000',
    cadence: '/year · National & Enterprise Reserve',
    slaResponse: 'Under 5 min 24/7 Sovereign Command Desk',
    allocationScope: 'Unlimited Nodes · Dedicated Isolated Enclave',
    highlights: [
      'Isolated sovereign cloud edge cluster (Kenya / MENA / UK)',
      'On-demand Conflict Mediation & Diplomatic Accord Board',
      'Zero-trust enclave keys & quarterly C-suite briefings',
    ],
  },
];

export interface CapabilityShowcaseItem {
  id: string;
  index: string;
  title: string;
  kicker: string;
  description: string;
  metricLabel: string;
  metricValue: string;
  secondaryMetricLabel: string;
  secondaryMetricValue: string;
  image: string;
  imageAlt: string;
  variant: AnimatedImageVariant;
  overlayMode: AnimatedOverlayMode;
  targetRoute: AppRoute;
  targetTab?: WorkspaceTab;
  ctaLabel: string;
}

export const CAPABILITY_SHOWCASE: CapabilityShowcaseItem[] = [
  {
    id: 'command-suite',
    index: '01',
    title: 'Executive AI Command Suite',
    kicker: 'Real-Time Decision Intelligence',
    description:
      'Unifies multi-branch telemetry, cashflow anomalies, and departmental KPIs onto a single obsidian command glass—flagging drift 14 days ahead of impact.',
    metricLabel: 'Forecast Horizon',
    metricValue: '14 Days Ahead',
    secondaryMetricLabel: 'Operational Error Rate',
    secondaryMetricValue: '0.0000%',
    image: ASSETS.commandSuite,
    imageAlt: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER executive AI operations command suite',
    variant: 'panRight',
    overlayMode: 'opticScan',
    targetRoute: 'activity',
    ctaLabel: 'Open in Private Owner Activity',
  },
  {
    id: 'crisis-war-room',
    index: '02',
    title: 'Stress-Test & Crisis War Room',
    kicker: 'Compound Shock Trajectory Engine',
    description:
      'Simulates simultaneous FX shocks, supply delays, and demand spikes across 14-day survival curves—triggering autonomous circuit-breakers before losses compound.',
    metricLabel: 'Mitigation Model',
    metricValue: 'Dual-Curve AI',
    secondaryMetricLabel: 'Circuit Breakers',
    secondaryMetricValue: 'Autonomous',
    image: ASSETS.crisisWarRoom,
    imageAlt: 'SMARTFORX executive crisis command war room with trajectory displays',
    variant: 'cinematicParallax',
    overlayMode: 'telemetryGrid',
    targetRoute: 'omni-core',
    targetTab: 'simulator',
    ctaLabel: 'Launch War Room',
  },
  {
    id: 'workflow-matrix',
    index: '03',
    title: 'Autonomous DAG Policy Matrix',
    kicker: 'Self-Healing Rule Orchestrator',
    description:
      'Compiles natural-language SLA policies into deterministic 5-stage Directed Acyclic Graphs with sub-second dry-run verification and immutable rule seals.',
    metricLabel: 'Pipeline Stages',
    metricValue: '5-Node DAG',
    secondaryMetricLabel: 'Rule Integrity',
    secondaryMetricValue: 'Verified Sealed',
    image: ASSETS.workflowMatrix,
    imageAlt: 'Modular obsidian and brushed brass quantum relay neural matrix hardware',
    variant: 'orbitPulse',
    overlayMode: 'opticScan',
    targetRoute: 'omni-core',
    targetTab: 'workflows',
    ctaLabel: 'Build Workflow DAG',
  },
  {
    id: 'forensic-vault',
    index: '04',
    title: 'Forensic Ledger & Fraud Scanner',
    kicker: 'Deterministic + AI Audit Engine',
    description:
      'Scans multi-branch procurement and disbursement CSVs to isolate duplicate invoice IDs, split-threshold structuring, off-hours spikes, and statistical outliers.',
    metricLabel: 'Verification Layer',
    metricValue: 'Batch Audit',
    secondaryMetricLabel: 'Detection Scope',
    secondaryMetricValue: 'Zero Blind Spots',
    image: ASSETS.forensicVault,
    imageAlt: 'Cryptographic glass prism verification plinth with golden laser beams',
    variant: 'float',
    overlayMode: 'vaultRadar',
    targetRoute: 'activity',
    ctaLabel: 'Open in Private Owner Activity',
  },
  {
    id: 'sovereign-vault',
    index: '05',
    title: 'Zero-Trust Enclave Core',
    kicker: 'Private Integrity & Access Defense',
    description:
      'Every transaction, approval, and field CSV batch is protected inside isolated tenant boundaries with strict rate limiting and owner-only security auditing.',
    metricLabel: 'Verified Uptime SLA',
    metricValue: '100.000%',
    secondaryMetricLabel: 'Tamper Detection',
    secondaryMetricValue: 'Instant Guard',
    image: ASSETS.sovereignVault,
    imageAlt: 'Matte black and brushed brass cryptographic server vault module',
    variant: 'float',
    overlayMode: 'vaultRadar',
    targetRoute: 'activity',
    ctaLabel: 'Open in Private Owner Activity',
  },
  {
    id: 'healthcare-network',
    index: '06',
    title: 'Hospital Clinical & Pharmacy Automation',
    kicker: 'Hospital Diagnostics & Dispensary',
    description:
      'Prevents essential hospital drug stockouts 14 days early, automates patient triage routing, and validates multi-ward claims without manual reconciliation bottlenecks.',
    metricLabel: 'Hospital Triage Speedup',
    metricValue: '60% Faster',
    secondaryMetricLabel: 'Pharmacy Stockout Cut',
    secondaryMetricValue: '34% Fewer',
    image: ASSETS.hospitalCenter,
    imageAlt: 'Modern smart hospital wing with emergency bay, clinical reception, and pharmacy',
    variant: 'panLeft',
    overlayMode: 'opticScan',
    targetRoute: 'industries',
    ctaLabel: 'Open Hospital Desk',
  },
  {
    id: 'treasury-matrix',
    index: '07',
    title: 'Institutional Treasury & Fraud Guard',
    kicker: 'Banking & Microfinance Rails',
    description:
      'Scores live payment rails for anomalies, automates KYC queues, and eliminates reconciliation variance across branches in real time.',
    metricLabel: 'Reconciliation Error',
    metricValue: '0.0000%',
    secondaryMetricLabel: 'Anomaly Containment',
    secondaryMetricValue: 'Real-Time',
    image: ASSETS.treasuryMatrix,
    imageAlt: 'Executive treasury risk desk displaying golden geometric waveforms',
    variant: 'kenBurns',
    overlayMode: 'telemetryGrid',
    targetRoute: 'omni-core',
    targetTab: 'orchestrator',
    ctaLabel: 'Inspect Agent Fleet',
  },
  {
    id: 'corridor-ops',
    index: '08',
    title: 'Kenya & International Corridor Sync',
    kicker: 'Cross-Border Supply & Freight',
    description:
      'Coordinates cold-chain shipping lanes, cargo terminals, and enterprise hubs from Nairobi HQ across Africa, MENA, Europe, and global corridors.',
    metricLabel: 'Edge Node Latency',
    metricValue: '2–6 ms',
    secondaryMetricLabel: 'Regional Launch Cycle',
    secondaryMetricValue: '48 Hours',
    image: ASSETS.logisticsCorridor,
    imageAlt: 'Twilight aerial view of international logistics port and elevated rail corridor',
    variant: 'panRight',
    overlayMode: 'telemetryGrid',
    targetRoute: 'industries',
    ctaLabel: 'Explore Sector Playbooks',
  },
  {
    id: 'conflict-accord-engine',
    index: '09',
    title: 'Conflict Resolution & Accord Engine',
    kicker: 'Multi-Party ZOPA Mediation',
    description:
      'Resolves institutional, trade, labor, and cross-border disputes by mapping stakeholder red lines into mathematically balanced settlement frameworks with verified compliance milestones.',
    metricLabel: 'Resolution Method',
    metricValue: 'ZOPA Synthesis',
    secondaryMetricLabel: 'Accord Sealing',
    secondaryMetricValue: 'Verified Sealed',
    image: ASSETS.diplomaticSummitHall,
    imageAlt: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER diplomatic mediation summit room',
    variant: 'orbitPulse',
    overlayMode: 'opticScan',
    targetRoute: 'activity',
    ctaLabel: 'Open in Private Owner Activity',
  },
  {
    id: 'treasury-clearing-hall',
    index: '10',
    title: 'Global Treasury & Liquidity Clearing',
    kicker: 'Automated Reconciliation & FX Watch',
    description:
      'Monitors cross-border payments, treasury accounts, and vendor payouts side-by-side to stop duplicate disbursements before settlement.',
    metricLabel: 'Audit Coverage',
    metricValue: '100% Live',
    secondaryMetricLabel: 'Settlement Delay',
    secondaryMetricValue: 'Zero Drift',
    image: ASSETS.autonomousTreasuryVault,
    imageAlt: 'Obsidian and brushed brass global financial clearing hall',
    variant: 'horizonSweep',
    overlayMode: 'meridianArc',
    targetRoute: 'omni-core',
    targetTab: 'impact',
    ctaLabel: 'Calculate Savings ROI',
  },
  {
    id: 'maritime-port-sync',
    index: '11',
    title: 'Maritime Port & Smart Rail Sync',
    kicker: 'Container & Cold-Chain Routing',
    description:
      'Tracks vessel arrivals, customs clearances, and refrigerated rail dispatches with early alerts whenever port bottlenecks threaten delivery dates.',
    metricLabel: 'Corridor Coverage',
    metricValue: 'Sea + Rail',
    secondaryMetricLabel: 'Early Disruption Alert',
    secondaryMetricValue: '14 Days Prior',
    image: ASSETS.maritimeAutonomousCorridor,
    imageAlt: 'Automated maritime container port and electric rail corridor at twilight',
    variant: 'panRight',
    overlayMode: 'meridianArc',
    targetRoute: 'omni-core',
    targetTab: 'simulator',
    ctaLabel: 'Simulate Port Delays',
  },
  {
    id: 'renewable-microgrid-nexus',
    index: '12',
    title: 'Clean Energy Microgrid Balancing',
    kicker: 'Solar Storage & Load Forecasting',
    description:
      'Matches solar generation, battery reserves, and facility power demand automatically so hospitals and plants avoid unexpected blackouts.',
    metricLabel: 'Grid Uptime Goal',
    metricValue: '100.000%',
    secondaryMetricLabel: 'Dispatch Rules',
    secondaryMetricValue: '5-Step Auto',
    image: ASSETS.renewableGridNexus,
    imageAlt: 'Solar array and matte charcoal battery storage microgrid campus at dusk',
    variant: 'prismBreathe',
    overlayMode: 'telemetryGrid',
    targetRoute: 'omni-core',
    targetTab: 'workflows',
    ctaLabel: 'Build Energy Rules',
  },
  {
    id: 'self-optimizing-stock',
    index: '13',
    title: 'Self-Optimizing Stock & Replenishment',
    kicker: 'Automated Buffer & Cold-Chain Sync',
    description:
      'Monitors SKU velocity, pharmacy shelf-life, and regional depot consumption continuously—triggering automated replenishment orders 14 days before stockouts occur.',
    metricLabel: 'Stockout Shield',
    metricValue: '14-Day Buffer',
    secondaryMetricLabel: 'Working Capital Freed',
    secondaryMetricValue: '+22% Liquid',
    image: ASSETS.sectorAgriSupply,
    imageAlt: 'Strategic automated stock silos and cold-chain inventory dispatch corridor',
    variant: 'panRight',
    overlayMode: 'opticScan',
    targetRoute: 'omni-core',
    targetTab: 'simulator',
    ctaLabel: 'Simulate Stock Shock',
  },
  {
    id: 'optical-metrology-layer',
    index: '14',
    title: 'Optical Metrology & Sensor Hardware',
    kicker: 'Precision Calibration Layer',
    description:
      'Streams sub-millisecond optical interferometer and industrial vibration telemetry directly into anomaly models to halt equipment drift before failure.',
    metricLabel: 'Optical Lock',
    metricValue: '0.8 ms Sync',
    secondaryMetricLabel: 'Signal Fidelity',
    secondaryMetricValue: '99.9998%',
    image: ASSETS.labMetrologyBay,
    imageAlt: 'SMARTFORX optical metrology laser calibration bench and telemetry array',
    variant: 'orbitPulse',
    overlayMode: 'telemetryGrid',
    targetRoute: 'lab',
    ctaLabel: 'Inspect Intelligence Lab',
  },
  {
    id: 'aviation-telecom-backbone',
    index: '15',
    title: 'Aviation Tarmac & Telecom Relay Sync',
    kicker: 'High-Velocity Air & Fiber Mesh',
    description:
      'Links cargo tarmac slots, regional cell-tower fuel monitoring, and backhaul optical fiber links under zero-blind-spot predictive escalation.',
    metricLabel: 'Cargo Clearance',
    metricValue: '47% Faster',
    secondaryMetricLabel: 'Tower Uptime',
    secondaryMetricValue: '99.998% RAN',
    image: ASSETS.aviationTelecomHub,
    imageAlt: 'Aviation cargo terminal and telecom backhaul operations hub',
    variant: 'horizonSweep',
    overlayMode: 'meridianArc',
    targetRoute: 'industries',
    ctaLabel: 'Explore Sector Mesh',
  },
  {
    id: 'biometric-acoustic-enclave',
    index: '16',
    title: 'Biometric & Voice Custody Enclave',
    kicker: 'Hardware Executive Verification',
    description:
      'Pairs 3D capacitive biometric validation with acoustic voice verification inside isolated founder custody lanes before sensitive treasury sign-offs.',
    metricLabel: 'Custody Verify',
    metricValue: '1.9 ms Lock',
    secondaryMetricLabel: 'Access Standard',
    secondaryMetricValue: 'Owner Enclave',
    image: ASSETS.fingerprintScanner,
    imageAlt: 'Obsidian hardware biometric verification module',
    variant: 'float',
    overlayMode: 'vaultRadar',
    targetRoute: 'activity',
    ctaLabel: 'Open Private Console',
  },
  {
    id: 'autonomous-monolith-core',
    index: '17',
    title: 'Self-Healing Autonomous Monolith',
    kicker: 'Cross-Department Neural Runtime',
    description:
      'Coordinates finance reconciliations, procurement approvals, and HR onboarding concurrently inside a unified execution fabric that compresses back-office lag by 80%.',
    metricLabel: 'Manual Ops Cut',
    metricValue: '80% Reduced',
    secondaryMetricLabel: 'Tenant Launch',
    secondaryMetricValue: '48 Hours',
    image: ASSETS.solutionsMonolith,
    imageAlt: 'Obsidian autonomous systems monolith core inside architectural chamber',
    variant: 'prismBreathe',
    overlayMode: 'opticScan',
    targetRoute: 'solutions',
    ctaLabel: 'Explore Solutions',
  },
  {
    id: 'showroom-stock-sync',
    index: '18',
    title: 'Market Hub Mall & Omnichannel Commerce',
    kicker: '26-Wing Combined Mega Mall & Storefront',
    description:
      'Keeps flagship Market Hub Mall inventory, 280 shops, 95 restaurants, 5-star hotel bookings, and 5 international marketplaces synchronized in real time with zero overselling.',
    metricLabel: 'Mall Architecture',
    metricValue: '28 Floors · 26 Wings',
    secondaryMetricLabel: 'Inventory Variance',
    secondaryMetricValue: '0.00% Drift',
    image: ASSETS.marketHubCombinedMall,
    imageAlt: 'SMARTFORX Market Hub Mall 28-floor combined building flagship pavilion',
    variant: 'cinematicParallax',
    overlayMode: 'specular',
    targetRoute: 'market-mall',
    ctaLabel: 'Open Market Hub Mall',
  },
];

export const SAMPLE_FORENSIC_CSV = `reference,entity,department,amount_usd,timestamp,channel
INV-90412,Nairobi MedSupply Flagship,Pharmacy,4200,2026-11-28T09:15:00Z,ERP-Wire
INV-90413,Nairobi Cold-Chain Hub,Cold-Chain,9850,2026-11-28T10:02:00Z,M-Pesa-B2B
INV-90414,Nairobi Cold-Chain Hub,Cold-Chain,9790,2026-11-28T10:09:00Z,M-Pesa-B2B
INV-90415,Nairobi Diagnostic Labs,Laboratory,3100,2026-11-28T11:30:00Z,EFT
INV-90412,Nairobi MedSupply Flagship,Pharmacy,4200,2026-11-28T14:22:00Z,ERP-Wire
INV-90416,Nairobi Grid Power,Facilities,6400,2026-11-28T15:10:00Z,RTGS
INV-90417,Nairobi Meridian Treasury,Treasury,48900,2026-11-29T02:41:00Z,SWIFT-OffHours
INV-90418,Nairobi Westlands Surgical Depot,Pharmacy,5300,2026-11-29T09:05:00Z,ERP-Wire
INV-90419,Nairobi JKIA Fuel Distributors,Fleet,9910,2026-11-29T11:44:00Z,M-Pesa-B2B
INV-90420,Nairobi Water & Infrastructure Co,Infrastructure,2850,2026-11-29T13:20:00Z,EFT
INV-90421,Nairobi Meridian Treasury,Treasury,9640,2026-11-30T03:18:00Z,SWIFT-OffHours
INV-90422,Nairobi Upper Hill Hospital Stores,Pharmacy,3950,2026-11-30T10:45:00Z,ERP-Wire`;

export const SOLUTIONS: SolutionItem[] = [
  {
    index: '01',
    id: 'ai-automation',
    title: 'AI Automation Suite',
    moduleKey: 'AI_AUTOMATION_SUITE',
    problem: 'Manual approvals across HR, finance, reporting, and client support create multi-day bottlenecks.',
    mechanism: 'OMNI CORE connects directly to operational queues, drafts reconciliations, and resolves Tier-1 workflows autonomously.',
    outcome: '80% reduction in manual back-office hours within 30 days.',
  },
  {
    index: '02',
    id: 'error-prevention',
    title: 'Error-Prevention Systems',
    moduleKey: 'ERROR_PREVENTION_SYSTEM',
    problem: 'Traditional software logs failures only after revenue leakage or downtime has already reached customers.',
    mechanism: 'Continuous anomaly scanning identifies drift 14 days in advance and triggers automated pre-emptive remediation.',
    outcome: '0.0000% operational error rate across 100.000% uptime SLAs.',
  },
  {
    index: '03',
    id: 'global-scaling',
    title: 'Global Ops Scaling',
    moduleKey: 'GLOBAL_OPS_SCALING',
    problem: 'Expanding into new counties or international markets stalls on compliance, payroll, and fragmented logistics.',
    mechanism: 'Multi-tenant provisioning configures localized currencies, regulatory templates, and regional cloud routing in 48 hours.',
    outcome: '48-hour regional launch cycle with zero service interruption.',
  },
  {
    index: '04',
    id: 'intelligence-consulting',
    title: 'Intelligence Consulting',
    moduleKey: 'INTELLIGENCE_CONSULTING',
    problem: 'Legacy organizational charts and disconnected spreadsheets obscure where capital and staff hours leak.',
    mechanism: 'Senior systems architects pair with OMNI CORE telemetry to redesign end-to-end operating workflows.',
    outcome: 'Up to 40% structural cost compression across core divisions.',
  },
  {
    index: '05',
    id: 'data-intelligence',
    title: 'Data Intelligence',
    moduleKey: 'DATA_INTELLIGENCE',
    problem: 'Decision-makers wait weeks for reconciled CSV exports across clinics, branches, or regional depots.',
    mechanism: 'Live ingestion pipelines normalize raw operational records into structured forecasts and board-ready PDF briefings.',
    outcome: 'Real-time executive visibility across 100% of active nodes.',
  },
  {
    index: '06',
    id: 'cybersecurity-ai',
    title: 'Cybersecurity & Integrity Core',
    moduleKey: 'CYBERSECURITY_AI',
    problem: 'Unauthorized edits, duplicate expense entries, and credential tampering compromise financial accountability.',
    mechanism: 'Tamper-evident ledger verification, role-isolated tenant boundaries, and immutable audit trails lock every transaction.',
    outcome: 'Complete tamper detection and verified institutional compliance.',
  },
];

export const INDUSTRIES: IndustryVertical[] = [
  {
    id: 'healthcare',
    name: 'Hospital',
    sectorTag: 'Hospital Wards, Emergency Triage & Pharmacy',
    categoryGroup: 'public',
    problem: 'Essential hospital drug stockouts, extended emergency triage queues, and fragmented inpatient claim verification.',
    solution: '14-day hospital pharmacy inventory forecasting, automated ward & emergency triage routing, and real-time claim validation.',
    impactMetric: '60% faster hospital triage and 34% fewer stockout incidents',
    avgMonthlySavingsUsd: 24000,
    roiMetricLabel: 'hospital stockouts or readmissions prevented',
    defaultTelemetry: { monthlyVolume: 4800, errorIncidents: 11, backlogHours: 92 },
    sampleCsv: `facility,stock_days_remaining,pending_claims,wait_time_min,incident_flags
Nairobi Westlands Regional Hospital,6,142,68,4
Nairobi North Hospital Annex,19,48,29,1
Nairobi Referral Hospital Ward,4,210,84,6
Nairobi Central Hospital Clinic,14,88,35,2`,
  },
  {
    id: 'finance',
    name: 'Financial Services',
    sectorTag: 'Banking, Microfinance & Treasury',
    categoryGroup: 'enterprise',
    problem: 'Delayed KYC onboarding, manual reconciliation friction, and undetected anomalous transaction spikes.',
    solution: 'Automated KYC verification, real-time fraud risk scoring, and instant compliance audit reporting.',
    impactMetric: '0.0000% reconciliation error rate with zero-error anomaly containment',
    avgMonthlySavingsUsd: 38000,
    roiMetricLabel: 'high-risk transactions intercepted',
    defaultTelemetry: { monthlyVolume: 18500, errorIncidents: 7, backlogHours: 54 },
    sampleCsv: `branch,daily_tx_volume,flagged_anomalies,kyc_queue_hours,reconciliation_variance_usd
Nairobi Treasury Desk,6240,9,18,1420
Nairobi Upper Hill Commercial Hub,5120,14,27,3890
Nairobi SME Branch,1980,2,8,210
Nairobi Trade Clearing Desk,3400,6,14,940`,
  },
  {
    id: 'government',
    name: 'National & International Government',
    sectorTag: 'Public Infrastructure & Ministries',
    categoryGroup: 'public',
    problem: 'Delayed visibility across regional hospitals, revenue leakage, and slow constituent service escalation.',
    solution: 'Multi-county command views, automated revenue reconciliation, and early flood or resource alerts.',
    impactMetric: '60% faster service resolution and full fiscal audit transparency',
    avgMonthlySavingsUsd: 32000,
    roiMetricLabel: 'departmental bottlenecks resolved',
    defaultTelemetry: { monthlyVolume: 9200, errorIncidents: 15, backlogHours: 140 },
    sampleCsv: `department,budget_utilization_pct,pending_tickets,audit_flags,response_sla_hours
County Health Supply,88,64,3,48
Water & Sanitation Ops,74,112,5,72
Revenue Collection Unit,91,29,2,18
Agricultural Extension,69,85,4,64`,
  },
  {
    id: 'ngo',
    name: 'NGOs & Donor Impact',
    sectorTag: 'Humanitarian & Grant Operations',
    categoryGroup: 'public',
    problem: 'Weeks spent compiling manual USAID/UN grant reports and tracking disbursement impact across field sites.',
    solution: 'Automated field data aggregation, transparent donor impact dashboards, and instant PDF grant briefings.',
    impactMetric: '41% improvement in donor reporting speed with 100% fund traceability',
    avgMonthlySavingsUsd: 16000,
    roiMetricLabel: 'grant milestones verified automatically',
    defaultTelemetry: { monthlyVolume: 3100, errorIncidents: 5, backlogHours: 68 },
    sampleCsv: `program_site,households_served,disbursement_usd,field_report_delay_days,audit_score
Nairobi Food Security Desk,1420,84000,9,94
Nairobi Women Ag Collective,980,52000,3,98
Nairobi Clean Water Corridor,2150,118000,11,89
Nairobi Mobile Outreach Clinic,760,46000,7,92`,
  },
  {
    id: 'logistics',
    name: 'Logistics & Fleet',
    sectorTag: 'Cold-Chain & Freight Corridors',
    categoryGroup: 'enterprise',
    problem: 'Unpredicted transit delays, sub-optimal route planning, and excessive fuel waste across cross-border fleets.',
    solution: 'Predictive corridor delay modeling, dynamic fleet rerouting, and automated dispatch exception alerts.',
    impactMetric: '25% reduction in corridor fuel expenditure and 38% fewer late deliveries',
    avgMonthlySavingsUsd: 21000,
    roiMetricLabel: 'route delays mitigated early',
    defaultTelemetry: { monthlyVolume: 6400, errorIncidents: 9, backlogHours: 46 },
    sampleCsv: `corridor,active_trucks,delay_risk_hours,fuel_variance_pct,cold_chain_alerts
Nairobi SGR Dry-Port Link,42,4.5,14,1
Nairobi JKIA Agri-Cargo Line,28,7.2,19,3
Nairobi Northern Express,19,11.0,22,4
Nairobi Inland Terminal Run,24,5.8,12,0`,
  },
  {
    id: 'manufacturing',
    name: 'Manufacturing',
    sectorTag: 'Industrial Plants & Agro-Processing',
    categoryGroup: 'enterprise',
    problem: 'Unplanned assembly line breakdowns and manual quality inspection misses causing costly batch scrap.',
    solution: '7-day predictive maintenance modeling, sensor anomaly detection, and automated spare-part procurement.',
    impactMetric: 'Zero unplanned line stoppages across monitored production shifts',
    avgMonthlySavingsUsd: 44000,
    roiMetricLabel: 'unplanned downtime hours prevented',
    defaultTelemetry: { monthlyVolume: 12400, errorIncidents: 8, backlogHours: 38 },
    sampleCsv: `production_line,vibration_index,temp_celsius,defect_rate_pct,days_since_service
Maize Milling Line A,3.8,74,1.2,42
Packaging Press B,6.9,89,3.8,88
Cold Storage Compressor,4.1,62,0.7,29
Bottling Conveyor C,5.4,81,2.4,65`,
  },
  {
    id: 'education',
    name: 'Education',
    sectorTag: 'Universities & Regional School Networks',
    categoryGroup: 'public',
    problem: 'Late identification of at-risk students and heavy administrative reporting burdens on faculty.',
    solution: 'Early-warning attendance and assessment analytics paired with automated administrative scheduling.',
    impactMetric: '32% improvement in student retention and 50% less admin overhead',
    avgMonthlySavingsUsd: 12000,
    roiMetricLabel: 'student cohorts stabilized',
    defaultTelemetry: { monthlyVolume: 5600, errorIncidents: 4, backlogHours: 60 },
    sampleCsv: `campus,enrolled_students,attendance_pct,at_risk_cohort,admin_backlog_hours
Nairobi Technical Inst,2400,89,140,32
Nairobi Science College,3100,92,98,24
Nairobi Industrial Polytechnic,1850,84,210,48`,
  },
  {
    id: 'research',
    name: 'Research & Intelligence',
    sectorTag: 'Policy Institutes & R&D Labs',
    categoryGroup: 'public',
    problem: 'Slow literature synthesis, fragmented experimental logs, and manual compliance documentation.',
    solution: 'Automated multi-document synthesis, anomaly verification, and structured executive report compilation.',
    impactMetric: '10x faster research synthesis with traceable source verification',
    avgMonthlySavingsUsd: 15000,
    roiMetricLabel: 'research briefings compiled',
    defaultTelemetry: { monthlyVolume: 1900, errorIncidents: 3, backlogHours: 44 },
    sampleCsv: `study_track,datasets_processed,anomaly_flags,review_cycle_days,publication_readiness_pct
Nairobi HQ Global Yield Model,48,2,5,94
Nairobi Public Health Telemetry,62,4,7,88
Nairobi Grid Load Forecasting,35,1,4,96`,
  },
  {
    id: 'energy',
    name: 'Energy & Power Grids',
    sectorTag: 'Utilities, Solar & Microgrids',
    categoryGroup: 'infrastructure',
    problem: 'Transformer overload cascades, non-technical power losses, and unforecasted renewable dispatch deficits.',
    solution: 'Substation thermal drift prediction, smart-meter tampering containment, and autonomous battery load balancing.',
    impactMetric: '43% fewer peak feeder blackouts and 18% lower grid loss',
    avgMonthlySavingsUsd: 49000,
    roiMetricLabel: 'feeder outages prevented ahead',
    defaultTelemetry: { monthlyVolume: 14200, errorIncidents: 6, backlogHours: 34 },
    sampleCsv: `substation,load_factor_pct,line_loss_pct,transformer_temp_c,outage_risk_flags
Nairobi Solar Microgrid,82,4.1,64,1
Nairobi Industrial Feeder 4,94,9.8,86,4
Nairobi Biomass Co-Gen,76,5.2,59,0
Nairobi Clean Grid Tie-Line,89,6.4,71,2`,
  },
  {
    id: 'agriculture',
    name: 'Agriculture & Agri-Supply',
    sectorTag: 'Grain Silos, Inputs & Cold-Chain',
    categoryGroup: 'infrastructure',
    problem: 'Post-harvest silo spoilage, mistimed fertilizer distribution, and cooperative payout reconciliation leakage.',
    solution: 'Moisture-thermal silo forecasting, county demand routing, and verified mobile-money farmer settlement.',
    impactMetric: '31% post-harvest spoilage reduction and 4x faster co-op payouts',
    avgMonthlySavingsUsd: 27000,
    roiMetricLabel: 'metric tons preserved in buffer',
    defaultTelemetry: { monthlyVolume: 7800, errorIncidents: 10, backlogHours: 58 },
    sampleCsv: `depot_hub,stored_tons,moisture_pct,spoilage_risk_index,pending_farmer_payouts
Nairobi Strategic Silo 1,4800,13.1,28,142
Nairobi Input Logistics Depot,3100,11.4,16,64
Nairobi Fresh Cargo Pack,1250,15.8,61,95
Nairobi Dairy Cold Hub,940,12.2,22,49`,
  },
  {
    id: 'telecom',
    name: 'Telecommunications & Cloud',
    sectorTag: 'Carrier Towers, Fiber & Mobile Money',
    categoryGroup: 'infrastructure',
    problem: 'Cell tower diesel theft, backhaul fiber degradation, and silent mobile-money settlement drift.',
    solution: 'Tower fuel burn anomaly alerts, optical link latency rerouting, and real-time mobile ledger auditing.',
    impactMetric: '99.998% RAN tower availability with 29% diesel OPEX reduction',
    avgMonthlySavingsUsd: 52000,
    roiMetricLabel: 'tower SLA degradations averted',
    defaultTelemetry: { monthlyVolume: 26500, errorIncidents: 9, backlogHours: 29 },
    sampleCsv: `region_cluster,active_towers,packet_loss_pct,fuel_burn_variance_pct,settlement_alerts
East Africa Metro Fiber,320,0.08,6,1
Rift Highway Relay Chain,185,0.42,24,5
West Coast Carrier Edge,240,0.14,9,2
Great Lakes Rural BTS,148,0.65,31,7`,
  },
  {
    id: 'aviation',
    name: 'Aviation, Maritime & Ports',
    sectorTag: 'Air Cargo, Port Clearance & Terminals',
    categoryGroup: 'infrastructure',
    problem: 'Berth congestion, customs manifest mismatches, and perishable air-freight tarmac delays costing demurrage.',
    solution: 'Predictive berth turnaround modeling, automated customs pre-clearance checks, and cold-tarmac slot orchestration.',
    impactMetric: '47% faster cargo clearance and 62% lower demurrage penalties',
    avgMonthlySavingsUsd: 64000,
    roiMetricLabel: 'container & cargo delays eliminated',
    defaultTelemetry: { monthlyVolume: 11200, errorIncidents: 7, backlogHours: 52 },
    sampleCsv: `terminal_gate,containers_queued,customs_hold_hours,demurrage_exposure_usd,manifest_flags
Nairobi Inland Container Terminal,1420,18,68400,3
Nairobi JKIA Perishable Terminal,680,4,19200,1
Nairobi ICD Embakasi Corridor,2150,36,114000,8
Nairobi Express Transit Link,3400,3,8500,0`,
  },
  {
    id: 'retail',
    name: 'Market Hub Mall & Multi-Branch Retail',
    sectorTag: 'Market Hub Mall (26 Wings), Supermarkets & POS',
    categoryGroup: 'enterprise',
    problem: 'Shelf stockouts on fast-moving SKUs, supplier invoice overbilling, and multi-branch POS cash shrinkage.',
    solution: 'SKU velocity replenishment engine, automated supplier 3-way match verification, and daily POS variance scans.',
    impactMetric: '22% working-capital freed and 91% reduction in POS variance',
    avgMonthlySavingsUsd: 29000,
    roiMetricLabel: 'branch shrinkage incidents blocked',
    defaultTelemetry: { monthlyVolume: 21400, errorIncidents: 12, backlogHours: 41 },
    sampleCsv: `store_branch,daily_sku_turns,stockout_skus,pos_variance_usd,supplier_mismatch_count
Market Hub Mall Flagship (Nairobi),4820,19,410,3
Nairobi Westlands Store,2910,34,1180,6
Nairobi Kilimani Plaza,3640,14,290,2
Nairobi Karen Highlands Depot,2180,9,140,1`,
  },
  {
    id: 'mining',
    name: 'Mining, Oil & Extractives',
    sectorTag: 'Concessions, Royalties & Fleet Safety',
    categoryGroup: 'enterprise',
    problem: 'Haul-truck downtime, opaque extraction yield logs, and hazardous environmental threshold breaches.',
    solution: 'Predictive haul-fleet diagnostics, tamper-sealed royalty weighbridge ledgers, and continuous gas/seismic safeguards.',
    impactMetric: '100% royalty audit integrity and 37% lower haul maintenance cost',
    avgMonthlySavingsUsd: 71000,
    roiMetricLabel: 'compliance & haulage risks mitigated',
    defaultTelemetry: { monthlyVolume: 8900, errorIncidents: 5, backlogHours: 36 },
    sampleCsv: `concession_block,ore_tons_shifted,haul_uptime_pct,weighbridge_variance_pct,safety_alerts
Nairobi Sovereign Rig Control 3,6420,96.4,0.3,1
Nairobi Minerals Clearing Zone B,14800,89.1,2.8,4
Nairobi Geology Corridor,9150,94.8,0.6,2
Nairobi Deep Telemetry Shaft 7,11200,97.2,0.2,0`,
  },
  {
    id: 'construction',
    name: 'Infrastructure & Real Estate',
    sectorTag: 'Capital Projects, BOQ Drift & Site Safety',
    categoryGroup: 'enterprise',
    problem: 'Bill-of-Quantities cost overruns, unverified subcontractor drawdowns, and stalled civil milestone approvals.',
    solution: 'Real-time BOQ price-drift forecasting, milestone-gated escrow verification, and site incident early-warning.',
    impactMetric: '28% reduction in cost overruns and 3.5x faster drawdown audits',
    avgMonthlySavingsUsd: 46000,
    roiMetricLabel: 'BOQ cost escalations caught early',
    defaultTelemetry: { monthlyVolume: 4300, errorIncidents: 8, backlogHours: 76 },
    sampleCsv: `project_site,budget_burn_pct,boq_variance_pct,delayed_milestones,safety_audit_score
Nairobi Expressway Link,78,4.2,1,96
Nairobi Affordable Housing,64,11.6,3,88
Nairobi Upper Hill Commercial,84,1.9,0,98
Nairobi Outer Ring Bridge,71,9.4,2,91`,
  },
  {
    id: 'diplomacy',
    name: 'Conflict Mediation & Peacekeeping',
    sectorTag: 'Cross-Border Accords, Labor & Arbitrations',
    categoryGroup: 'public',
    problem: 'Stalled multi-party disputes, opaque treaty compliance tracking, and escalating resource/trade deadlocks.',
    solution: 'ZOPA equilibrium mapping, phased 3-tier settlement synthesis, and verified compliance milestones.',
    impactMetric: '68% faster deadlock resolution with verifiable accord enforcement',
    avgMonthlySavingsUsd: 55000,
    roiMetricLabel: 'dispute deadlocks de-escalated',
    defaultTelemetry: { monthlyVolume: 1450, errorIncidents: 4, backlogHours: 84 },
    sampleCsv: `mediation_case,stakeholders_active,deadlock_days,zopa_convergence_pct,compliance_breaches
Border Customs Tariff Accord,6,19,82,1
Port Union Shift Arbitration,4,11,76,2
Shared River Basin Compact,8,34,79,1
Telecom Spectrum Sharing,5,14,88,0`,
  },
];

export const GLOBAL_HUBS: GlobalHub[] = [
  { id: 'nairobi-hq', city: 'Nairobi', region: 'Nairobi HQ · Founding Command', role: 'Global Headquarters, Founding Lab & Core Operations', uptime: '100.000%', latencyMs: 2 },
  { id: 'nairobi-upper-hill', city: 'Nairobi · Upper Hill', region: 'Nairobi Sovereign Core', role: 'Government, Donor & Financial Command Desk', uptime: '100.000%', latencyMs: 2 },
  { id: 'nairobi-westlands', city: 'Nairobi · Westlands', region: 'Nairobi Enterprise Corridor', role: 'AI Research Observatory, Fintech & Cloud Node', uptime: '100.000%', latencyMs: 3 },
  { id: 'nairobi-industrial', city: 'Nairobi · Industrial Area', region: 'Nairobi Manufacturing Spine', role: 'Industrial, Cold-Chain & Grid Edge Cluster', uptime: '100.000%', latencyMs: 3 },
  { id: 'nairobi-jkia', city: 'Nairobi · JKIA Cargo', region: 'Nairobi Aviation & Trade Gate', role: 'International Freight, Customs & Sovereign Gateway', uptime: '100.000%', latencyMs: 2 },
  { id: 'nairobi-gigiri', city: 'Nairobi · Gigiri', region: 'Nairobi Diplomatic Edge', role: '195-Country Compliance, Accord & Investor Backbone', uptime: '100.000%', latencyMs: 2 },
];

export const COUNTY_COMMAND_NODES: CountyCommandNode[] = [
  {
    slug: 'nairobi-cbd',
    name: 'Nairobi Central Command',
    country: 'Kenya',
    institutionsCount: 48,
    activeWorkflows: 390,
    riskIndex: 22,
    monthlySavingsKes: 8400000,
    topAlert: 'Nairobi Revenue Reconciliation Desk: Zero variance across 18,400 daily mobile collections.',
  },
  {
    slug: 'nairobi-westlands',
    name: 'Nairobi Westlands District',
    country: 'Kenya',
    institutionsCount: 24,
    activeWorkflows: 142,
    riskIndex: 31,
    monthlySavingsKes: 3200000,
    topAlert: 'Nairobi Westlands Referral Pharmacy: Paracetamol buffer projected below 10-day threshold in 11 days.',
  },
  {
    slug: 'nairobi-jkia',
    name: 'Nairobi JKIA Logistics Zone',
    country: 'Kenya',
    institutionsCount: 19,
    activeWorkflows: 118,
    riskIndex: 44,
    monthlySavingsKes: 2950000,
    topAlert: 'Nairobi Cold-Chain Corridor: Humidity variance flagged on 2 outbound air-cargo transit units.',
  },
  {
    slug: 'nairobi-industrial',
    name: 'Nairobi Industrial Area',
    country: 'Kenya',
    institutionsCount: 21,
    activeWorkflows: 134,
    riskIndex: 28,
    monthlySavingsKes: 2450000,
    topAlert: 'Nairobi Industrial Water Ops: Pump station preventive maintenance scheduled 9 days ahead.',
  },
  {
    slug: 'nairobi-karen',
    name: 'Nairobi Karen & Agri Corridor',
    country: 'Kenya',
    institutionsCount: 26,
    activeWorkflows: 165,
    riskIndex: 35,
    monthlySavingsKes: 3100000,
    topAlert: 'Nairobi Agri Extension: Fertilizer depot allocation rebalanced across 6 metro distribution wards.',
  },
  {
    slug: 'nairobi-upper-hill',
    name: 'Nairobi Upper Hill Enterprise',
    country: 'Kenya',
    institutionsCount: 34,
    activeWorkflows: 280,
    riskIndex: 26,
    monthlySavingsKes: 9800000,
    topAlert: 'Nairobi Commercial Microfinance Rail: 14 anomalous disbursement attempts auto-quarantined.',
  },
];

export const PITCH_SLIDES: PitchSlide[] = [
  {
    number: '01',
    title: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
    subtitle: 'The Self-Optimizing Enterprise Operating System',
    highlightStat: 'Intelligence · Automation · Impact',
    points: [
      'Unifying predictive AI, autonomous workflow resolution, and zero-trust auditability.',
      'Built to transform how enterprises, NGOs, and governments operate from Kenya to international markets.',
      'Confidential Executive Briefing · 2026',
    ],
    speakerNote: 'We are not building another point SaaS tool. SMARTFORX INTELLIGENT · C.E.O THE FOUNDER is the operating system for running an entire organization with minimal friction.',
  },
  {
    number: '02',
    title: 'The $4.7 Trillion Leakage Problem',
    subtitle: 'Every CEO faces three recurring operational taxes',
    highlightStat: '$4.7T Lost Annually',
    points: [
      'Human Error: Manual reconciliation, missed stockouts, and fragmented reporting.',
      'Operational Delays: Critical decisions wait days for spreadsheet compilation.',
      'Reactive Software: Existing tools report failure only after capital is lost.',
    ],
    speakerNote: 'Conventional software reacts after the damage occurs. SMARTFORX prevents the failure 14 days before it hits operations.',
  },
  {
    number: '03',
    title: 'The Solution: OMNI CORE',
    subtitle: 'Predict · Automate · Scale',
    highlightStat: '100.000% Uptime · 0.0000% Error',
    points: [
      'PREDICT: Anticipates cashflow, inventory, and infrastructure risks 14 days ahead.',
      'AUTOMATE: Executes up to 90% of routine triage, billing, and compliance reporting.',
      'SCALE: Provisions multi-tenant regional workspaces in 48 hours.',
    ],
    speakerNote: 'Think of OMNI CORE as operational autopilot for an entire institution—monitoring telemetry 24/7 and surfacing only high-leverage decisions to leadership.',
  },
  {
    number: '04',
    title: 'The Global Complex Architecture',
    subtitle: 'Software + AI Brain + Edge Infrastructure + Strategists',
    highlightStat: '6 Regional Nodes',
    points: [
      'Global Headquarters & Founding Lab in Nairobi, Kenya serving all 195 countries from unified Nairobi command nodes.',
      'Zero-friction CSV/API ingestion paired with tamper-evident ledger verification.',
      'White-label tenant isolation for ministries, hospitals, and multi-branch corporates.',
    ],
    speakerNote: 'Data enters from existing spreadsheets or ERPs, flows through OMNI CORE, triggers automated safeguards, and produces auditable ROI briefings.',
  },
  {
    number: '05',
    title: 'Market Opportunity',
    subtitle: 'Enterprise software meets autonomous operations',
    highlightStat: '$12T TAM · $900B SAM · $50B SOM',
    points: [
      'TAM: $12 Trillion Global Enterprise Software & Operations Spend.',
      'SAM: $900 Billion AI Automation & Decision Intelligence Market.',
      'SOM: $50 Billion 5-Year Addressable Enterprise & Public-Sector Footprint.',
    ],
    speakerNote: 'Capturing even half a percent of our serviceable addressable market builds a multi-billion dollar infrastructure leader.',
  },
  {
    number: '06',
    title: 'Business Model & Unit Economics',
    subtitle: 'High-margin recurring infrastructure revenue',
    highlightStat: '85% Gross Margin',
    points: [
      'Lab & Department Licenses: $1,400/month (KSh 140,000/mo) per operational unit.',
      'Bulk Institutional Packs: $28,000/month for 20 departments; Sovereign Enterprise at $250,000/year.',
      'Reseller Partner Network: 100% recurring commission driving zero-overhead distribution.',
    ],
    speakerNote: 'Every customer sees transparent monthly ROI calculations right inside their dashboard, locking in multi-year renewals.',
  },
  {
    number: '07',
    title: 'Go-To-Market Strategy',
    subtitle: 'Land locally with undeniable proof, expand continentally',
    highlightStat: '3-Phase Rollout',
    points: [
      'Phase 1 (2029): Nairobi HQ Flagship Pilots — Hospital Networks, Civic Commands, and Donor NGOs.',
      'Phase 2 (2030): Pan-African Expansion — Coordinated via Nairobi HQ Across 54 Markets.',
      'Phase 3 (2031): Global Sovereign & Corporate Nodes — Anchored by SMARTFORX Nairobi Command.',
    ],
    speakerNote: 'We prove zero-error operations in high-complexity environments in East Africa first, then replicate across 54 markets.',
  },
  {
    number: '08',
    title: 'Traction & Measured Impact',
    subtitle: 'Built for verifiable outcomes, not vanity metrics',
    highlightStat: '17x Target Client ROI',
    points: [
      '1,000,016 indexed intelligence pipelines (16 flagship verticals + 1,000,000 specialized micro-sector telemetry profiles across 20 global macro domains).',
      'Automated PDF Executive Briefings and USAID/Donor-ready grant impact reports.',
      'Live Integrity Core tracking every prediction, lead, and safeguard event.',
    ],
    speakerNote: 'Hospital and county pilots target KSh 2.4M+ in monthly prevented stockouts and operational savings within 30 days.',
  },
  {
    number: '09',
    title: 'Leadership & Execution Team',
    subtitle: 'Visionary architecture paired with disciplined engineering',
    highlightStat: 'Builders & Operators',
    points: [
      'Founder & CEO: Strategy, Government & Institutional Partnerships, Product Vision.',
      'AI & Systems Engineering: Gemini-powered OMNI CORE orchestration, security, and telemetry.',
      'Advisory Bench: Enterprise Strategy, Sovereign Cloud Compliance, and African Public Health.',
    ],
    speakerNote: 'Our team combines deep local operational context in Kenya with global engineering standards.',
  },
  {
    number: '10',
    title: 'The Ask: $10M Seed Round',
    subtitle: 'Scaling OMNI CORE across Africa and Global Nodes',
    highlightStat: '$10,000,000 Seed',
    points: [
      '40% R&D: Expand OMNI CORE predictive connectors and domain models.',
      '40% Growth & Partnerships: Activate regional country managers and 100% partner network.',
      '20% Global Infrastructure: Multi-region sovereign cloud compliance and edge nodes.',
    ],
    speakerNote: 'Join us in building the autonomous operating backbone for global enterprises and institutions. Contact founders@smartforx.ai.',
  },
];

export const RESEARCH_PAPERS = [
  {
    id: 'paper-1',
    title: 'Zero-Error Systems Architecture for Emerging-Market Institutions',
    date: 'October 2026',
    readTime: '11 min read',
    abstract:
      'How 14-day predictive telemetry, tamper-evident integrity verification, and automated escalation eliminate supply chain and fiscal blind spots.',
  },
  {
    id: 'paper-2',
    title: 'Bridging Kenya to International Markets: Multi-Tenant Sovereign AI',
    date: 'August 2026',
    readTime: '8 min read',
    abstract:
      'Designing isolated regional workspaces capable of ingesting messy operational CSVs and returning structured executive decisions in under 3 seconds.',
  },
  {
    id: 'paper-3',
    title: 'Quantifying Operational Friction: The $4.7T Enterprise Tax',
    date: 'June 2026',
    readTime: '14 min read',
    abstract:
      'Empirical benchmarks across hospital clinics, freight corridors, and microfinance desks demonstrating how early intervention outperforms reactive BI.',
  },
];
