import type { PlatformNotificationItem } from '../types';

const BUYER_NOTIF_STORAGE_KEY = 'smartforx_buyer_notifications_v1';
export const BUYER_NOTIFICATION_EVENT = 'smartforx:buyer-notification';

function loadStoredBuyerNotifications(): PlatformNotificationItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BUYER_NOTIF_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PlatformNotificationItem[]) : [];
  } catch {
    return [];
  }
}

function saveStoredBuyerNotifications(list: PlatformNotificationItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BUYER_NOTIF_STORAGE_KEY, JSON.stringify(list.slice(0, 40)));
  } catch {
    // Non-fatal storage quota error
  }
}

export function getLocalBuyerNotifications(): PlatformNotificationItem[] {
  return loadStoredBuyerNotifications();
}

export function markLocalBuyerNotificationRead(id: string): void {
  const next = loadStoredBuyerNotifications().map((n) => (n.id === id ? { ...n, unread: false } : n));
  saveStoredBuyerNotifications(next);
}

export function markAllLocalBuyerNotificationsRead(): void {
  const next = loadStoredBuyerNotifications().map((n) => ({ ...n, unread: false }));
  saveStoredBuyerNotifications(next);
}

export function emitBuyerPaymentNotification(note: PlatformNotificationItem | null | undefined): void {
  if (!note || typeof window === 'undefined') return;
  const existing = loadStoredBuyerNotifications().filter((item) => item.id !== note.id);
  saveStoredBuyerNotifications([{ ...note, unread: true }, ...existing]);

  window.dispatchEvent(
    new CustomEvent<PlatformNotificationItem>(BUYER_NOTIFICATION_EVENT, {
      detail: { ...note, unread: true },
    }),
  );

  // Trigger native browser Notification only when user has already granted permission
  try {
    if (
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted' &&
      document.visibilityState === 'hidden'
    ) {
      new Notification(note.title, { body: note.message });
    }
  } catch {
    // Ignore restricted iframe notification contexts
  }
}
