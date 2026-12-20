const routeLoaders: Record<string, () => Promise<unknown>> = {
  'three-engine': () => import('../components/three/SovereignOrbitalEngine3D'),
  'market-mall': () => import('../components/MarketHubMall'),
  'church-activities': () => import('../components/ChurchActivitiesView'),
  broadcast: () => import('../components/BroadcastMediaView'),
  'band-music': () => import('../components/BandMusicView'),
  'research-hub': () => import('../components/ResearchHubView'),
  'partner-directory': () => import('../components/PartnerDirectoryView'),
  solutions: () => import('../components/SolutionsView'),
  'omni-core': () => import('../components/OmniCoreWorkspace'),
  industries: () => import('../components/IndustriesView'),
  lab: () => import('../components/LabAndDeckView'),
  activity: () => import('../components/ActivityMonitorView'),
  demo: () => import('../components/DemoAndPartnerView'),
};

const prefetchedRoutes = new Set<string>();

export function prefetchRouteModule(route: string): void {
  if (prefetchedRoutes.has(route)) return;
  const loader = routeLoaders[route];
  if (!loader) return;
  prefetchedRoutes.add(route);
  void loader().catch(() => {
    prefetchedRoutes.delete(route);
  });
}

export function scheduleIdleRoutePrefetch(options?: { includeOwnerConsole?: boolean }): () => void {
  if (typeof window === 'undefined') return () => {};
  const conn = (navigator as unknown as { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) {
    prefetchRouteModule('three-engine');
    return () => {};
  }

  const priorityOrder = [
    'three-engine',
    'research-hub',
    'market-mall',
    'church-activities',
    'omni-core',
    'broadcast',
    'band-music',
    'solutions',
    'industries',
    'lab',
    ...(options?.includeOwnerConsole ? ['activity'] : []),
    'demo',
  ];

  let cancelled = false;
  let timerId: number | undefined;
  let idleId: number | undefined;

  const prefetchBatch = (index: number) => {
    if (cancelled || index >= priorityOrder.length) return;
    prefetchRouteModule(priorityOrder[index]);
    if (index + 1 < priorityOrder.length) {
      prefetchRouteModule(priorityOrder[index + 1]);
    }
    timerId = window.setTimeout(() => prefetchBatch(index + 2), 85);
  };

  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
    .requestIdleCallback;

  if (typeof ric === 'function') {
    idleId = ric(() => prefetchBatch(0), { timeout: 450 });
  } else {
    timerId = window.setTimeout(() => prefetchBatch(0), 220);
  }

  return () => {
    cancelled = true;
    if (timerId !== undefined) window.clearTimeout(timerId);
    const cic = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
    if (idleId !== undefined && typeof cic === 'function') {
      cic(idleId);
    }
  };
}
