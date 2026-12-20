export type SystemPerformanceMode = 'hyper' | 'eco';

const STORAGE_KEY = 'smartforx_perf_mode_v1';
export const PERFORMANCE_MODE_EVENT = 'smartforx:performance-mode-changed';

export function getStoredPerformanceMode(): SystemPerformanceMode {
  try {
    if (typeof window === 'undefined') return 'hyper';
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === 'eco' ? 'eco' : 'hyper';
  } catch {
    return 'hyper';
  }
}

export function applyPerformanceMode(mode: SystemPerformanceMode): SystemPerformanceMode {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    if (mode === 'eco') {
      root.classList.add('sfx-eco-mode');
    } else {
      root.classList.remove('sfx-eco-mode');
    }
  }
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, mode);
      window.dispatchEvent(new CustomEvent(PERFORMANCE_MODE_EVENT, { detail: { mode } }));
    }
  } catch {
    // Non-fatal
  }
  return mode;
}
