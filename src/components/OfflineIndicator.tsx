import { useEffect, useState } from 'react';
import { CheckCircle2, CloudOff, RefreshCw, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { flushOfflineOutbox, getOfflineQueueCount } from '../utils/offlineEngine';

export default function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const [queueCount, setQueueCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [syncedBanner, setSyncedBanner] = useState<string | null>(null);

  useEffect(() => {
    void getOfflineQueueCount().then(setQueueCount);
    let bannerTimer: number | undefined;

    const onQueueUpdate = (event: Event) => {
      const detail = (event as CustomEvent<{ count?: number; lastSyncedCount?: number }>).detail;
      if (typeof detail?.count === 'number') {
        setQueueCount(detail.count);
      }
      if (typeof detail?.lastSyncedCount === 'number' && detail.lastSyncedCount > 0) {
        setSyncedBanner(`Synced ${detail.lastSyncedCount} offline action${detail.lastSyncedCount > 1 ? 's' : ''}`);
        if (bannerTimer) window.clearTimeout(bannerTimer);
        bannerTimer = window.setTimeout(() => setSyncedBanner(null), 4000);
      }
    };

    window.addEventListener('smartforx:offline-queue-updated', onQueueUpdate);
    return () => {
      if (bannerTimer) window.clearTimeout(bannerTimer);
      window.removeEventListener('smartforx:offline-queue-updated', onQueueUpdate);
    };
  }, []);

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      await flushOfflineOutbox();
    } finally {
      setSyncing(false);
    }
  };

  if (isOnline && queueCount === 0 && !syncedBanner) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-16 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2.5 rounded-xl border border-amber-500/40 bg-[#111114]/95 px-3.5 py-2.5 text-xs font-medium text-amber-100 shadow-2xl backdrop-blur sm:top-auto sm:bottom-4"
    >
      {!isOnline ? (
        <>
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
          <span>Offline Mode · Edge Compute &amp; Local Cache Active</span>
          {queueCount > 0 && (
            <span className="rounded bg-[#D4AF37]/20 px-2 py-0.5 font-mono text-[10px] text-[#D4AF37]">
              {queueCount} queued
            </span>
          )}
        </>
      ) : queueCount > 0 ? (
        <>
          <CloudOff className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
          <span>{queueCount} offline action(s) pending sync</span>
          <button
            type="button"
            onClick={handleManualSync}
            disabled={syncing}
            className="inline-flex items-center gap-1 rounded-md bg-[#D4AF37] px-2.5 py-1 text-[11px] font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
          >
            <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Syncing...' : 'Sync Now'}</span>
          </button>
        </>
      ) : (
        <>
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <span className="text-emerald-200">{syncedBanner}</span>
        </>
      )}
    </div>
  );
}
