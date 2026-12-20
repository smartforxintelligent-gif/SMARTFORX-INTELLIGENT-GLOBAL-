import QRCode from 'qrcode';
import {
  archivePrivateVaultArtifact,
  emitPrivateLockNotice,
  getInMemoryBoardToken,
  inferCurrentSourceRoute,
} from './ownerAuthMemory';
import { safeDownloadHref } from './safeUrl';

export interface PrivateActionMeta {
  title?: string;
  format?: string;
  sourceRoute?: string;
  redactedSecret?: boolean;
  skipVaultArchive?: boolean;
}

export async function generateQrDataUrl(targetUrl: string): Promise<string> {
  return QRCode.toDataURL(targetUrl, {
    width: 240,
    margin: 2,
    color: {
      dark: '#09090B',
      light: '#FAFAFA',
    },
    errorCorrectionLevel: 'H',
  });
}

export function parseCsvRecords(csvText: string): Record<string, string>[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length < 2) return [];

  const splitRow = (row: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const char = row[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitRow(lines[0]).map((h, idx) => h || `column_${idx + 1}`);
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < Math.min(lines.length, 51); i++) {
    const values = splitRow(lines[i]);
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = values[idx] ?? '';
    });
    rows.push(record);
  }
  return rows;
}

export async function computeSha256(payload: unknown): Promise<string> {
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function downloadExecutiveBriefingHtml(params: {
  title: string;
  organization: string;
  subtitle: string;
  sections: { heading: string; body: string }[];
  metrics: { label: string; value: string }[];
  filename: string;
  skipVaultArchive?: boolean;
}): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!getInMemoryBoardToken()) {
    emitPrivateLockNotice(`Download ${params.title}`);
    return false;
  }

  const safeTitle = escapeHtml(params.title);
  const safeOrg = escapeHtml(params.organization);
  const safeSub = escapeHtml(params.subtitle);

  const metricsHtml = params.metrics
    .map(
      (m) =>
        `<div style="border:1px solid #d4af37;padding:16px;border-radius:8px;background:#111114;"><div style="font-size:12px;color:#a1a1aa;margin-bottom:4px;">${escapeHtml(m.label)}</div><div style="font-size:22px;font-weight:700;color:#d4af37;">${escapeHtml(m.value)}</div></div>`,
    )
    .join('');

  const sectionsHtml = params.sections
    .map(
      (s) =>
        `<section style="margin-top:24px;padding-top:16px;border-top:1px solid #27272a;"><h2 style="font-size:16px;color:#d4af37;margin:0 0 8px;">${escapeHtml(s.heading)}</h2><p style="font-size:14px;line-height:1.65;color:#e4e4e7;margin:0;white-space:pre-line;">${escapeHtml(s.body)}</p></section>`,
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${safeTitle} — ${safeOrg}</title>
</head>
<body style="margin:0;padding:48px;background:#09090b;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;">
  <div style="max-width:780px;margin:0 auto;border:1px solid #27272a;border-radius:12px;padding:40px;background:#0f0f12;">
    <div style="font-size:12px;letter-spacing:0.08em;color:#d4af37;font-weight:600;">${safeOrg} · Executive Briefing</div>
    <h1 style="font-size:28px;margin:8px 0 6px;color:#fafafa;">${safeTitle}</h1>
    <p style="font-size:14px;color:#a1a1aa;margin:0 0 28px;">${safeSub}</p>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;">${metricsHtml}</div>
    ${sectionsHtml}
    <footer style="margin-top:36px;padding-top:16px;border-top:1px solid #27272a;font-size:12px;color:#71717a;">
      Prepared by SMARTFORX INTELLIGENT · C.E.O THE FOUNDER · Generated ${escapeHtml(new Date().toLocaleDateString())}
    </footer>
  </div>
</body>
</html>`;

  const cleanFilename = params.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = cleanFilename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  if (!params.skipVaultArchive) {
    void archivePrivateVaultArtifact({
      kind: 'download',
      title: params.title,
      format: 'html',
      filename: cleanFilename,
      mimeType: 'text/html',
      sizeBytes: blob.size,
      content: html,
      sourceRoute: inferCurrentSourceRoute(),
    });
  }

  return true;
}

export async function copyToClipboardSafely(
  text: string,
  meta?: PrivateActionMeta,
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  if (!getInMemoryBoardToken()) {
    emitPrivateLockNotice(meta?.title || 'Copy Private Data');
    return false;
  }

  let copied = false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      copied = true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  if (!copied) {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, textarea.value.length);
      copied = Boolean(document.execCommand('copy'));
      document.body.removeChild(textarea);
    } catch {
      copied = false;
    }
  }

  if (copied && !meta?.skipVaultArchive) {
    void archivePrivateVaultArtifact({
      kind: 'copy',
      title: meta?.title || 'Clipboard Copy',
      format: meta?.format || 'clipboard',
      sourceRoute: meta?.sourceRoute || inferCurrentSourceRoute(),
      redactedSecret: Boolean(meta?.redactedSecret),
      content: text,
      sizeBytes: new TextEncoder().encode(text).byteLength,
    });
  }

  return copied;
}

export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: (string | number | boolean)[][],
  meta?: PrivateActionMeta,
): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!getInMemoryBoardToken()) {
    emitPrivateLockNotice(meta?.title || `Download ${filename}`);
    return false;
  }

  const escapeCell = (val: string | number | boolean): string => {
    const raw = String(val ?? '');
    const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    if (/[",\n\r]/.test(neutralized)) {
      return `"${neutralized.replace(/"/g, '""')}"`;
    }
    return neutralized;
  };
  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];
  const csvContent = csvLines.join('\n');
  const cleanFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = cleanFilename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  if (!meta?.skipVaultArchive) {
    void archivePrivateVaultArtifact({
      kind: 'download',
      title: meta?.title || cleanFilename,
      format: 'csv',
      filename: cleanFilename,
      mimeType: 'text/csv',
      sizeBytes: blob.size,
      content: csvContent,
      sourceRoute: meta?.sourceRoute || inferCurrentSourceRoute(),
    });
  }

  return true;
}

export function downloadPrivateFile(params: {
  filename: string;
  content?: string;
  hrefUrl?: string;
  mimeType?: string;
  title?: string;
  format?: string;
  sizeBytes?: number;
  sourceRoute?: string;
  redactedSecret?: boolean;
  skipVaultArchive?: boolean;
}): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!getInMemoryBoardToken()) {
    emitPrivateLockNotice(params.title || `Download ${params.filename}`);
    return false;
  }

  const cleanFilename = params.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const mime = params.mimeType || 'text/plain;charset=utf-8';
  let triggerHref = params.hrefUrl ? safeDownloadHref(params.hrefUrl) || '' : '';
  let revokeAfter = false;
  let computedBytes = params.sizeBytes ?? 0;

  if (!triggerHref && typeof params.content === 'string') {
    if (params.content.startsWith('data:')) {
      triggerHref = safeDownloadHref(params.content) || '';
      computedBytes = computedBytes || Math.round((params.content.length * 3) / 4);
    } else {
      const blob = new Blob([params.content], { type: mime });
      computedBytes = computedBytes || blob.size;
      triggerHref = URL.createObjectURL(blob);
      revokeAfter = true;
    }
  }

  if (!triggerHref) return false;

  const anchor = document.createElement('a');
  anchor.href = triggerHref;
  anchor.download = cleanFilename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  if (revokeAfter) {
    window.setTimeout(() => URL.revokeObjectURL(triggerHref), 1000);
  }

  if (!params.skipVaultArchive) {
    const ext = cleanFilename.split('.').pop()?.toLowerCase() || 'file';
    const archiveBody =
      typeof params.content === 'string'
        ? params.content
        : `Captured Binary Media Asset (${cleanFilename} · ${Math.max(1, Math.round(computedBytes / 1024))} KB)`;

    void archivePrivateVaultArtifact({
      kind: 'download',
      title: params.title || cleanFilename,
      format: params.format || ext,
      filename: cleanFilename,
      mimeType: mime,
      sizeBytes: computedBytes,
      content: archiveBody,
      sourceRoute: params.sourceRoute || inferCurrentSourceRoute(),
      redactedSecret: Boolean(params.redactedSecret),
    });
  }

  return true;
}
