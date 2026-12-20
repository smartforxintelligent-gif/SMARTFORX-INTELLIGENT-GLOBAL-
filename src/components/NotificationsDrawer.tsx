import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCheck, CreditCard, Loader2, Send, ShieldCheck, Sparkles, Store, UserCheck, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ASSETS } from '../data/smartforxData';
import type { AppRoute, NotificationPreferences, PlatformNotificationItem } from '../types';
import {
  BUYER_NOTIFICATION_EVENT,
  getLocalBuyerNotifications,
  markAllLocalBuyerNotificationsRead,
  markLocalBuyerNotificationRead,
} from '../utils/buyerNotifications';
import { getOperatorHeaders } from '../utils/operatorHeaders';

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  boardToken: string | null;
  hasAccountAuth: boolean;
  hasAnySession: boolean;
  membersOnlyLocked?: boolean;
  onNavigate: (route: AppRoute) => void;
  onDoubleTapOwnerActivity?: () => void;
  onUnreadCountChange?: (count: number) => void;
}

function mergeNotifications(
  serverItems: PlatformNotificationItem[],
  localItems: PlatformNotificationItem[],
): PlatformNotificationItem[] {
  const map = new Map<string, PlatformNotificationItem>();
  for (const item of localItems) {
    map.set(item.id, item);
  }
  for (const item of serverItems) {
    const existing = map.get(item.id);
    map.set(item.id, existing ? { ...item, unread: item.unread && existing.unread } : item);
  }
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export default function NotificationsDrawer({
  isOpen,
  onClose,
  boardToken,
  hasAccountAuth,
  hasAnySession,
  membersOnlyLocked = false,
  onNavigate,
  onDoubleTapOwnerActivity,
  onUnreadCountChange,
}: NotificationsDrawerProps) {
  const [items, setItems] = useState<PlatformNotificationItem[]>([]);
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    securityAlerts: true,
    paymentReceipts: true,
    orderUpdates: true,
    systemBroadcasts: true,
  });
  const [loading, setLoading] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const lastHeaderBellTapRef = useRef<number>(0);
  const prefersReducedMotion = useReducedMotion();

  const handleHeaderBellTap = () => {
    const now = Date.now();
    if (now - lastHeaderBellTapRef.current <= 360) {
      lastHeaderBellTapRef.current = 0;
      onClose();
      onDoubleTapOwnerActivity?.();
      return;
    }
    lastHeaderBellTapRef.current = now;
  };

  const buildHeaders = useCallback((): Record<string, string> => {
    const base: Record<string, string> = { 'Content-Type': 'application/json' };
    if (boardToken) base.Authorization = `Bearer ${boardToken}`;
    return getOperatorHeaders(base);
  }, [boardToken]);

  const fetchNotifications = useCallback(async () => {
    const localNotes = getLocalBuyerNotifications();
    if (membersOnlyLocked && !hasAnySession) {
      setItems(localNotes);
      onUnreadCountChange?.(localNotes.filter((n) => n.unread).length);
      if (localNotes.length === 0) {
        setFeedback('Sign in as a Registered User or Verified Owner to view live alerts, or complete any payment to receive an instant buyer receipt here.');
      } else {
        setFeedback(null);
      }
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/notifications', {
        headers: buildHeaders(),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.notifications)) {
        const merged = mergeNotifications(data.notifications as PlatformNotificationItem[], localNotes);
        setItems(merged);
        onUnreadCountChange?.(merged.filter((n) => n.unread).length);
        if (data.preferences) {
          setPrefs(data.preferences as NotificationPreferences);
        }
      } else {
        setItems(localNotes);
        onUnreadCountChange?.(localNotes.filter((n) => n.unread).length);
      }
    } catch {
      setItems(localNotes);
      onUnreadCountChange?.(localNotes.filter((n) => n.unread).length);
    } finally {
      setLoading(false);
    }
  }, [buildHeaders, hasAnySession, membersOnlyLocked, onUnreadCountChange]);

  useEffect(() => {
    if (isOpen) {
      void fetchNotifications();
    }
  }, [isOpen, fetchNotifications]);

  useEffect(() => {
    const onBuyerNote = () => {
      if (isOpen) {
        void fetchNotifications();
      }
    };
    window.addEventListener(BUYER_NOTIFICATION_EVENT, onBuyerNote);
    return () => window.removeEventListener(BUYER_NOTIFICATION_EVENT, onBuyerNote);
  }, [isOpen, fetchNotifications]);

  if (!isOpen) return null;

  const handleMarkOneRead = async (id: string) => {
    markLocalBuyerNotificationRead(id);
    setItems((prev) => {
      const next = prev.map((item) => (item.id === id ? { ...item, unread: false } : item));
      onUnreadCountChange?.(next.filter((n) => n.unread).length);
      return next;
    });
    if (!hasAnySession && membersOnlyLocked) return;
    try {
      await fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify({}),
      });
    } catch {
      // Non-fatal
    }
  };

  const handleMarkAllRead = async () => {
    markAllLocalBuyerNotificationsRead();
    setItems((prev) => prev.map((item) => ({ ...item, unread: false })));
    onUnreadCountChange?.(0);
    if (!hasAnySession && membersOnlyLocked) return;
    try {
      await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({}),
      });
    } catch {
      // Non-fatal
    }
  };

  const handleSendTestAlert = async () => {
    setSendingTest(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/notifications/test', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send test notification.');
      setFeedback('Test notification delivered cleanly.');
      await fetchNotifications();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Sign in first to dispatch a live test notification.');
    } finally {
      setSendingTest(false);
    }
  };

  const handleTogglePref = async (key: keyof NotificationPreferences) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    if (!hasAccountAuth) return;
    try {
      await fetch('/api/notifications/preferences', {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify(next),
      });
    } catch {
      // Ignore network hiccup
    }
  };

  const categoryIcon = (cat: PlatformNotificationItem['category']) => {
    switch (cat) {
      case 'payment':
        return <CreditCard className="h-3.5 w-3.5 text-emerald-400" />;
      case 'security':
        return <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37]" />;
      case 'store':
        return <Store className="h-3.5 w-3.5 text-sky-400" />;
      case 'account':
        return <UserCheck className="h-3.5 w-3.5 text-violet-400" />;
      default:
        return <Sparkles className="h-3.5 w-3.5 text-amber-300" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Platform Notifications Center"
      className="fixed inset-0 z-50 flex justify-end bg-[#030408]/72 backdrop-blur-md"
    >
      <motion.div
        initial={prefersReducedMotion ? undefined : { opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="flex h-full w-full max-w-md flex-col border-l border-white/[0.1] bg-[#070910]/92 backdrop-blur-2xl shadow-[-28px_0_80px_-20px_rgba(0,0,0,0.92)]"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              onClick={handleHeaderBellTap}
              aria-label="Notifications icon"
              whileHover={prefersReducedMotion ? undefined : { scale: 1.07 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.93 }}
              className="relative inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-[#09090B] hover:border-[#D4AF37]"
            >
              <motion.img
                src={ASSETS.iconNotificationBell}
                alt=""
                aria-hidden="true"
                draggable={false}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        rotate: [0, -7, 7, -4, 4, 0],
                        scale: [1.05, 1.11, 1.05],
                      }
                }
                transition={
                  prefersReducedMotion
                    ? undefined
                    : {
                        duration: 3.4,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }
                }
                className="h-full w-full object-cover brightness-110 contrast-110"
              />
              {!prefersReducedMotion && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#FCD34D]/25 to-transparent sfx-anim-specular"
                />
              )}
            </motion.button>
            <div>
              <h2 className="font-display text-base font-bold text-[#FAFAFA]">Notifications Center</h2>
              <p className="font-mono text-[10px] text-[#A1A1AA]">
                Security, Payment Receipts &amp; Store Status
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications drawer"
            className="rounded-lg border border-white/15 p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#06070B]/65 px-5 py-3">
          <button
            type="button"
            onClick={() => void handleMarkAllRead()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#E4E4E7] hover:border-[#D4AF37] whitespace-nowrap"
          >
            <CheckCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>Mark All Read</span>
          </button>
          <button
            type="button"
            disabled={sendingTest || !hasAnySession}
            onClick={() => void handleSendTestAlert()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50 whitespace-nowrap"
          >
            {sendingTest ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>{hasAnySession ? 'Send Test Alert' : 'Sign In to Test Alert'}</span>
          </button>
        </div>

        {feedback && (
          <div className="mx-5 mt-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
            {feedback}
          </div>
        )}

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {loading && items.length === 0 ? (
            <div className="flex items-center justify-center py-12 text-xs text-[#A1A1AA]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#D4AF37]" />
              Loading alerts...
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#09090B] p-6 text-center text-xs text-[#A1A1AA]">
              No notifications yet.
            </div>
          ) : (
            items.map((note) => (
              <div
                key={note.id}
                className={`rounded-xl border p-3.5 transition-colors ${
                  note.unread
                    ? 'border-[#D4AF37]/35 bg-[#D4AF37]/[0.06]'
                    : 'border-white/[0.08] bg-white/[0.02]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {categoryIcon(note.category)}
                    <span className="text-xs font-semibold text-[#FAFAFA]">{note.title}</span>
                  </div>
                  <span className="font-mono text-[10px] text-[#A1A1AA] shrink-0">
                    {new Date(note.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#D4D4D8]">{note.message}</p>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                    {note.scope} · {note.category}
                  </span>
                  <div className="flex items-center gap-2">
                    {note.actionRoute && (note.actionRoute !== 'activity' || Boolean(boardToken)) && (
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(note.actionRoute!);
                          onClose();
                        }}
                        className="text-[11px] font-semibold text-[#D4AF37] hover:underline"
                      >
                        Open View
                      </button>
                    )}
                    {note.unread && (
                      <button
                        type="button"
                        onClick={() => void handleMarkOneRead(note.id)}
                        className="rounded border border-white/15 px-2 py-0.5 text-[10px] text-[#E4E4E7] hover:border-[#D4AF37]"
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {hasAccountAuth && (
          <div className="border-t border-white/[0.08] bg-[#06070B]/70 p-4 space-y-2.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">
              Notification Channels
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {(
                [
                  ['securityAlerts', 'Security Alerts'],
                  ['paymentReceipts', 'Payment Receipts'],
                  ['orderUpdates', 'Order Updates'],
                  ['systemBroadcasts', 'System Notices'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => void handleTogglePref(key)}
                  className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-[11px] transition-colors ${
                    prefs[key]
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                      : 'border-white/[0.08] bg-white/[0.02] text-[#71717A] hover:border-white/20'
                  }`}
                >
                  <span>{label}</span>
                  <span className="font-mono font-bold">{prefs[key] ? 'ON' : 'OFF'}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
