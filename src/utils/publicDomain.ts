export const PRIVATE_BRAND_DOMAIN = 'smartforxintelligent.com';
export const PRIVATE_BRAND_ORIGIN = `https://${PRIVATE_BRAND_DOMAIN}`;

const HIDDEN_BUILDER_HOST_PATTERN =
  /(^|\.)((ais-dev|ais-pre)[-.a-z0-9]*|run\.app|aistudio\.google\.com|ai\.studio|googleusercontent\.com|web\.app)$/i;

export function isHiddenBuilderHost(hostname: string): boolean {
  const clean = hostname.trim().toLowerCase();
  if (!clean) return true;
  return (
    HIDDEN_BUILDER_HOST_PATTERN.test(clean) ||
    clean.includes('ais-dev') ||
    clean.includes('ais-pre') ||
    clean.includes('run.app') ||
    clean.includes('aistudio') ||
    clean.includes('ai.studio')
  );
}

export function getPublicOrigin(): string {
  if (typeof window === 'undefined') {
    return PRIVATE_BRAND_ORIGIN;
  }
  const hostname = window.location.hostname || '';
  if (isHiddenBuilderHost(hostname) || hostname === 'localhost' || hostname === '127.0.0.1') {
    return PRIVATE_BRAND_ORIGIN;
  }
  return window.location.origin.replace(/\/+$/, '');
}

export function getPublicUrl(path = ''): string {
  const origin = getPublicOrigin();
  if (!path) return origin;
  return path.startsWith('/') ? `${origin}${path}` : `${origin}/${path}`;
}
