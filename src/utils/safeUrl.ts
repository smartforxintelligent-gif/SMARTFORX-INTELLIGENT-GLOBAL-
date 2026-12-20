export function safeHttpHref(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    // Reject malformed or relative unsafe strings for external links
  }
  return undefined;
}

export function safeMailtoHref(rawEmail: unknown): string | undefined {
  if (typeof rawEmail !== 'string') return undefined;
  const trimmed = rawEmail.trim();
  if (!/^[^\s@<>]{1,120}@[^\s@<>]{1,120}\.[^\s@<>]{2,32}$/.test(trimmed)) {
    return undefined;
  }
  return `mailto:${trimmed}`;
}

export function safeDownloadHref(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('blob:')) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return safeHttpHref(trimmed);
}
