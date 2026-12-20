import { useEffect } from 'react';
import {
  archivePrivateVaultArtifact,
  emitPrivateLockNotice,
  inferCurrentSourceRoute,
} from '../utils/ownerAuthMemory';

interface PrivateOwnerLinkGuardProps {
  isOwnerAuthenticated: boolean;
}

function isTrackableLink(anchor: HTMLAnchorElement): { trackable: boolean; href: string; protocol: string } {
  const rawAttr = (anchor.getAttribute('href') || '').trim();
  if (!rawAttr || rawAttr.startsWith('#') || rawAttr.startsWith('javascript:') || rawAttr.startsWith('data:')) {
    return { trackable: false, href: '', protocol: '' };
  }
  const hasBlankTarget = (anchor.getAttribute('target') || '').toLowerCase() === '_blank';
  try {
    const resolved = new URL(rawAttr, window.location.origin);
    const protocol = resolved.protocol.toLowerCase();
    if (protocol === 'mailto:' || protocol === 'tel:') {
      return { trackable: true, href: resolved.href, protocol };
    }
    if (protocol === 'http:' || protocol === 'https:') {
      const isExternalOrigin = resolved.origin !== window.location.origin;
      if (isExternalOrigin || hasBlankTarget) {
        return { trackable: true, href: resolved.href, protocol };
      }
    }
  } catch {
    return { trackable: false, href: '', protocol: '' };
  }
  return { trackable: false, href: '', protocol: '' };
}

function deriveLinkLabel(anchor: HTMLAnchorElement, href: string): string {
  const aria = (anchor.getAttribute('aria-label') || '').trim();
  if (aria) return aria.slice(0, 100);
  const title = (anchor.getAttribute('title') || '').trim();
  if (title) return title.slice(0, 100);
  const text = (anchor.textContent || '').replace(/\s+/g, ' ').trim();
  if (text && text.length >= 2) return text.slice(0, 100);
  try {
    const u = new URL(href);
    return `${u.hostname}${u.pathname === '/' ? '' : u.pathname}`.slice(0, 100);
  } catch {
    return href.slice(0, 100);
  }
}

export default function PrivateOwnerLinkGuard({
  isOwnerAuthenticated,
}: PrivateOwnerLinkGuardProps) {
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.hasAttribute('data-owner-vault-bypass')) return;

      const info = isTrackableLink(anchor);
      if (!info.trackable) return;

      const label = deriveLinkLabel(anchor, info.href);
      const sourceRoute = inferCurrentSourceRoute();

      if (!isOwnerAuthenticated) {
        event.preventDefault();
        event.stopPropagation();
        emitPrivateLockNotice(`Link: ${label}`);
        return;
      }

      const format =
        info.protocol === 'mailto:' ? 'email' : info.protocol === 'tel:' ? 'phone' : 'url';

      void archivePrivateVaultArtifact({
        kind: 'link',
        title: label,
        format,
        content: info.href,
        sourceRoute,
        sizeBytes: new TextEncoder().encode(info.href).byteLength,
      });
    };

    document.addEventListener('click', handleClick, { capture: true });
    return () => {
      document.removeEventListener('click', handleClick, { capture: true });
    };
  }, [isOwnerAuthenticated]);

  return null;
}
