const SAFE_RASTER_DATA_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

/**
 * Validates image URLs before binding them to `<img src>`, blocking scriptable
 * schemes (`javascript:`, `vbscript:`, `data:text/html`) and inline SVG data URLs
 * while preserving bundled asset paths, `https:` URLs, `blob:` URLs, and safe raster data URLs.
 */
export function getSafeImageSrc(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Reject protocol-relative URLs (//evil.example) and parent-directory traversal
  if (trimmed.startsWith('//')) return null;

  if (trimmed.startsWith('/')) {
    if (trimmed.includes('..') || trimmed.includes('\\')) return null;
    return trimmed;
  }

  if (SAFE_RASTER_DATA_RE.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith('blob:')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' && !parsed.username && !parsed.password) {
      return parsed.toString();
    }
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed.toString();
    }
  } catch {
    // Allow relative Vite asset paths without a scheme (e.g., "./assets/foo.png")
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !trimmed.includes('..')) {
      return trimmed;
    }
  }

  return null;
}

/**
 * Validates external or relative anchor `href` values, allowing `https:`, `http:`,
 * `mailto:`, `tel:`, fragment `#`, and safe root-relative paths while rejecting
 * scriptable schemes (`javascript:`, `vbscript:`, `data:`).
 */
export function getSafeExternalHref(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return '#';
  const trimmed = raw.trim();
  if (!trimmed) return '#';
  if (trimmed.startsWith('#')) return trimmed;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    const proto = parsed.protocol.toLowerCase();
    if (proto === 'https:' || proto === 'http:') {
      return parsed.toString();
    }
    if (proto === 'mailto:' || proto === 'tel:') {
      return trimmed;
    }
  } catch {
    // Reject malformed or unknown-scheme URLs
  }
  return '#';
}
