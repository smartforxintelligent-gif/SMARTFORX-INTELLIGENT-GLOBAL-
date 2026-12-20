import { useEffect, useRef } from 'react';
import { startRuntimeIntegrityMonitor } from '../utils/aegisClientShield';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import {
  emitSecurityWarning,
  emitUserBlocked,
  type SystemSecurityWarningDetail,
} from '../utils/visitorTelemetry';

interface AntiCopyShieldProps {
  isOwnerAuthenticated: boolean;
  isGateLocked?: boolean;
  currentRoute?: string;
}

function isEditableOrAllowedTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (
    target.closest(
      'input, textarea, select, option, [contenteditable="true"], [data-allow-copy="true"]',
    )
  ) {
    return true;
  }
  return false;
}

function emitOwnerCopyLockNotice(reason: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('smartforx:private-lock-notice', {
      detail: {
        message: `${reason} Hacking and unauthorized copying are treated as serious criminal offenses under SMARTFORX & Market Hub Mall Global Data & IP Protection. Full copy and export privileges belong strictly to Private Owner Live Activity.`,
      },
    }),
  );
}

let lastReportedAt = 0;
let recentStrikeCount = 0;
let recentStrikeWindowStart = 0;

function reportClientIntrusion(
  vector: string,
  detail: string,
  route = 'overview',
  forceSeverity?: 'critical' | 'high' | 'medium',
): void {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (now - recentStrikeWindowStart > 30_000) {
    recentStrikeWindowStart = now;
    recentStrikeCount = 0;
  }
  recentStrikeCount += 1;

  const severity: 'critical' | 'high' | 'medium' =
    forceSeverity || (recentStrikeCount >= 3 ? 'critical' : 'high');

  emitSecurityWarning({
    id: `warn-local-${now}`,
    title: `SYSTEM SECURITY WARNING · ${vector}`,
    message: `Warning: Prohibited action detected (${vector}) on #${route}. Live CCTV & System Sentinel logged this activity to Private Owner Live Activity.`,
    severity: severity === 'critical' ? 'critical' : 'warning',
    route,
    issuedBy: 'Live CCTV & Anti-Tamper Shield',
    issuedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 90_000).toISOString(),
  });

  // Throttle outbound forensic pings so harmless misclicks don't flood,
  // while persistent/tamper probes report immediately.
  if (now - lastReportedAt < 1800 && forceSeverity !== 'critical') return;
  lastReportedAt = now;

  void fetch('/api/security/client-intrusion', {
    method: 'POST',
    headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      vector,
      route,
      detail,
      severity,
    }),
  })
    .then(async (res) => {
      if (res.status === 403) {
        const data = (await res.json().catch(() => ({}))) as {
          quarantinedNow?: boolean;
          message?: string;
          activeWarning?: SystemSecurityWarningDetail | null;
        };
        if (data.activeWarning) {
          emitSecurityWarning(data.activeWarning);
        }
        if (severity === 'critical' && data.quarantinedNow) {
          emitUserBlocked(data.message || `${vector} blocked by Security Shield.`);
        }
      }
    })
    .catch(() => {});
}

function isProtectedMediaTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'img, picture, video, canvas, svg, [data-protected-media="true"]',
    ),
  );
}

export default function AntiCopyShield({
  isOwnerAuthenticated,
  isGateLocked = false,
  currentRoute = 'overview',
}: AntiCopyShieldProps) {
  const gateLockedRef = useRef(isGateLocked);
  gateLockedRef.current = isGateLocked;

  // Always-active silent guard on all animated images, logos, and media containers:
  // prevents native mobile long-press share/copy callout menus and drag ghosts
  // while keeping animations completely undisturbed.
  useEffect(() => {
    const blockProtectedMediaAction = (e: Event) => {
      if (isEditableOrAllowedTarget(e.target)) return;
      if (isProtectedMediaTarget(e.target)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener('contextmenu', blockProtectedMediaAction, { capture: true });
    document.addEventListener('dragstart', blockProtectedMediaAction, { capture: true });
    document.addEventListener('selectstart', blockProtectedMediaAction, { capture: true });
    return () => {
      document.removeEventListener('contextmenu', blockProtectedMediaAction, { capture: true });
      document.removeEventListener('dragstart', blockProtectedMediaAction, { capture: true });
      document.removeEventListener('selectstart', blockProtectedMediaAction, { capture: true });
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isOwnerAuthenticated) {
      root.classList.remove('sfx-shield-active');
      return;
    }

    root.classList.add('sfx-shield-active');

    const handleContextMenu = (e: MouseEvent) => {
      if (isEditableOrAllowedTarget(e.target)) return;
      if (isProtectedMediaTarget(e.target)) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      emitOwnerCopyLockNotice('Protected IP media & commercial assets are locked.');
    };

    const handleDragStart = (e: DragEvent) => {
      if (isProtectedMediaTarget(e.target)) {
        e.preventDefault();
      }
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      if (isEditableOrAllowedTarget(e.target)) return;
      const sel = window.getSelection();
      if (sel && sel.anchorNode) {
        const anchorEl =
          sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode.parentElement;
        if (isEditableOrAllowedTarget(anchorEl)) return;
      }
      e.preventDefault();
      emitOwnerCopyLockNotice('Unauthorized copying of IP-protected content is blocked.');
      reportClientIntrusion(
        'Unauthorized Copying / IP Extraction Attempt',
        `Blocked ${e.type} attempt on route #${currentRoute}`,
        currentRoute,
        'high',
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F12') {
        e.preventDefault();
        emitOwnerCopyLockNotice('Developer inspection console (F12) is locked to Owner only.');
        reportClientIntrusion(
          'DevTools Tampering Attempt (F12)',
          `Pressed F12 inspection shortcut on route #${currentRoute}`,
          currentRoute,
          'critical',
        );
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();

      if (key === 's' || key === 'u' || key === 'p') {
        e.preventDefault();
        emitOwnerCopyLockNotice('Unauthorized saving, printing, or cloning of protected assets is blocked.');
        if (key === 'u' || key === 's') {
          reportClientIntrusion(
            'Source Code / Page Clone Shortcut Blocked',
            `Blocked Ctrl/Cmd+${key.toUpperCase()} unauthorized copy/source attempt on route #${currentRoute}`,
            currentRoute,
            'high',
          );
        }
        return;
      }

      if ((key === 'c' || key === 'x') && !isEditableOrAllowedTarget(e.target)) {
        const activeEl = document.activeElement;
        if (isEditableOrAllowedTarget(activeEl)) return;
        e.preventDefault();
        emitOwnerCopyLockNotice('Unauthorized clipboard copying is blocked and logged.');
        reportClientIntrusion(
          'Unauthorized Copying Shortcut Blocked',
          `Blocked Ctrl/Cmd+${key.toUpperCase()} protected IP extraction on route #${currentRoute}`,
          currentRoute,
          'high',
        );
      }

      if ((e.shiftKey || e.altKey) && (key === 'i' || key === 'j' || key === 'c')) {
        e.preventDefault();
        emitOwnerCopyLockNotice('Protected inspection shortcuts are reserved for verified Owner mode.');
        reportClientIntrusion(
          'DevTools DOM Inspector Shortcut Blocked',
          `Blocked Ctrl/Cmd+Shift+${key.toUpperCase()} on route #${currentRoute}`,
          currentRoute,
          'critical',
        );
      }
    };

    // Detect Content-Security-Policy violations (injected inline scripts, rogue frames)
    const handleCspViolation = (e: SecurityPolicyViolationEvent) => {
      reportClientIntrusion(
        'CSP Script / Frame Tampering Violation',
        `Blocked directive ${e.violatedDirective} (${e.blockedURI || 'inline'})`,
        currentRoute,
        'critical',
      );
    };

    // Guard protected access-gate DOM nodes against console deletion attempts while locked
    let pendingGateCheck: number | undefined;
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.removedNodes) {
          if (node instanceof Element && node.hasAttribute('data-smartforx-protected-gate')) {
            if (pendingGateCheck) window.clearTimeout(pendingGateCheck);
            pendingGateCheck = window.setTimeout(() => {
              if (
                gateLockedRef.current &&
                !document.querySelector('[data-smartforx-protected-gate="true"]')
              ) {
                reportClientIntrusion(
                  'DOM Security Gate Manipulation Attempt',
                  'Detected unauthorized removal attempt of protected access gate element',
                  currentRoute,
                  'critical',
                );
              }
            }, 60);
          }
        }
      }
    });
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    const stopRuntimeMonitor = startRuntimeIntegrityMonitor((vector, detail) => {
      reportClientIntrusion(vector, detail, currentRoute, 'critical');
    });

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('securitypolicyviolation', handleCspViolation);

    return () => {
      root.classList.remove('sfx-shield-active');
      if (pendingGateCheck) window.clearTimeout(pendingGateCheck);
      stopRuntimeMonitor();
      observer.disconnect();
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('securitypolicyviolation', handleCspViolation);
    };
  }, [isOwnerAuthenticated, currentRoute]);

  return null;
}
