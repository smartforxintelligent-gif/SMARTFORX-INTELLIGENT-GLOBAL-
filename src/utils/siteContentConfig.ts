import { useEffect, useState } from 'react';
import type { SiteContentConfig } from '../types';

export const SITE_CONTENT_CACHE_KEY = 'smartforx_site_content_v1';
export const SITE_CONTENT_UPDATED_EVENT = 'smartforx:site-content-updated';

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  brandTitle: 'SMARTFORX INTELLIGENT',
  brandSubtitle: 'C.E.O THE FOUNDER',
  operationsRegionBadge: 'Nairobi & International Operations',
  announcementEnabled: false,
  announcementText: '',
  heroTitle: 'The Self-Optimizing Enterprise',
  heroWelcomeMessage:
    'HELLO, WELCOME TO SMARTFORX INTELLIGENT — C.E.O THE FOUNDER. WE DEPLOY PREDICTIVE RISK INTELLIGENCE, SELF-HEALING AUTOMATION, AND SOVEREIGN MULTI-TENANT OPERATIONS SO ENTERPRISES, NGOS, AND GOVERNMENTS ELIMINATE FRICTION BEFORE LOSSES OCCUR.',
  heroPrimaryCtaLabel: 'Book Strategic Demo',
  heroSecondaryCtaLabel: 'Explore OMNI CORE',
  heroAudienceStrip:
    'Fortune 500 · National & International Governments · Humanitarian NGOs · Market Hub Mall Combined Tower',
  solutionsTitle: 'Intelligence, delivered as autonomous infrastructure.',
  solutionsSubtitle:
    'Six integrated OMNI CORE automation, risk-prevention, and cryptographic integrity suites designed for 100.000% uptime SLAs.',
  omniCoreTitle: 'Command & Prediction Workspace',
  omniCoreSubtitle: 'OMNI CORE Operating System',
  industriesTitle: 'Built for high-consequence sectors where downtime costs lives or capital.',
  industriesSubtitle:
    'Hospital emergency triage, 1,000,016+ global industry playbooks, live CSV forecasting, and custom executive briefings.',
  researchHubTitle: 'SMARTFORX INTELLIGENT RESEARCH HUB',
  researchHubSubtitle:
    'Ultra-fast global research observatory anchored in Nairobi, Kenya. Track breaking developments across 195 countries in real time, verify live web citations, and synthesize Fast Flash Briefs or Deep Executive Dossiers in seconds.',
  labTitle: 'Where the future of autonomous enterprise operations is built.',
  labSubtitle:
    'Calibrate optical metrology & biometric enclaves, stress-test anomaly sensitivity curves, run an instant OMNI CORE Lite business error audit, and explore the 10-slide investor briefing.',
  demoTitle: 'Run OMNI CORE on your operations & install everywhere.',
  demoSubtitle:
    'Built for zero-error business command, Market Hub Mall, Smart Hospital, Church Activities, Broadcast & Band Studio.',
  churchTitle: 'Church Activities, Sanctuary Worship & Community Outreach.',
  churchSubtitle:
    'Reserve Sunday sanctuary and mid-week Bible study seats, submit confidential pastoral prayer requests, join hospital and charity ministry teams, and follow live 5K global broadcasts.',
  broadcastTitle: 'Broadcast once. Link every global platform.',
  broadcastSubtitle:
    'Produce live keynote scripts, spatial podcast outlines, short-form Reels, and syndicated press dispatches—then launch direct share links across all 14 connected video, audio, social, and RSS channels.',
  bandTaglineOverride: '',
  supportPhonePrimary: '+254797978503',
  supportPhoneSecondary: '+254100990718',
  contactEmail: 'smartforxintelligent@gmail.com',
  hqAddressLabel: 'Nairobi HQ · International Operations',
  footerCopyright:
    '© 2026–2031 SMARTFORX INTELLIGENT LTD · C.E.O THE FOUNDER · All Rights Reserved Worldwide · Nairobi HQ',
  footerCharterLine:
    'Corruption-Free Zone · Global Data Protection & IP Protected · Hacking & Unauthorized Copying Treated as Criminal Offenses',
  updatedAt: '2026-01-01T00:00:00.000Z',
  updatedBy: 'C.E.O THE FOUNDER',
};

function sanitizeClientText(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

function normalizeSiteContent(raw: unknown): SiteContentConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_SITE_CONTENT;
  const src = raw as Partial<SiteContentConfig>;
  return {
    brandTitle: sanitizeClientText(src.brandTitle, DEFAULT_SITE_CONTENT.brandTitle, 80),
    brandSubtitle: sanitizeClientText(src.brandSubtitle, DEFAULT_SITE_CONTENT.brandSubtitle, 80),
    operationsRegionBadge: sanitizeClientText(
      typeof src.operationsRegionBadge === 'string'
        ? src.operationsRegionBadge.replace(/kitale/gi, 'International')
        : src.operationsRegionBadge,
      DEFAULT_SITE_CONTENT.operationsRegionBadge,
      80,
    ),
    announcementEnabled: Boolean(src.announcementEnabled),
    announcementText:
      typeof src.announcementText === 'string'
        ? src.announcementText.replace(/[<>]/g, '').replace(/javascript:/gi, '').trim().slice(0, 240)
        : '',
    heroTitle: sanitizeClientText(src.heroTitle, DEFAULT_SITE_CONTENT.heroTitle, 140),
    heroWelcomeMessage: sanitizeClientText(
      src.heroWelcomeMessage,
      DEFAULT_SITE_CONTENT.heroWelcomeMessage,
      600,
    ),
    heroPrimaryCtaLabel: sanitizeClientText(
      src.heroPrimaryCtaLabel,
      DEFAULT_SITE_CONTENT.heroPrimaryCtaLabel,
      50,
    ),
    heroSecondaryCtaLabel: sanitizeClientText(
      src.heroSecondaryCtaLabel,
      DEFAULT_SITE_CONTENT.heroSecondaryCtaLabel,
      50,
    ),
    heroAudienceStrip: sanitizeClientText(src.heroAudienceStrip, DEFAULT_SITE_CONTENT.heroAudienceStrip, 200),
    solutionsTitle: sanitizeClientText(src.solutionsTitle, DEFAULT_SITE_CONTENT.solutionsTitle, 140),
    solutionsSubtitle: sanitizeClientText(src.solutionsSubtitle, DEFAULT_SITE_CONTENT.solutionsSubtitle, 320),
    omniCoreTitle: sanitizeClientText(src.omniCoreTitle, DEFAULT_SITE_CONTENT.omniCoreTitle, 140),
    omniCoreSubtitle: sanitizeClientText(src.omniCoreSubtitle, DEFAULT_SITE_CONTENT.omniCoreSubtitle, 140),
    industriesTitle: sanitizeClientText(src.industriesTitle, DEFAULT_SITE_CONTENT.industriesTitle, 160),
    industriesSubtitle: sanitizeClientText(src.industriesSubtitle, DEFAULT_SITE_CONTENT.industriesSubtitle, 320),
    researchHubTitle: sanitizeClientText(src.researchHubTitle, DEFAULT_SITE_CONTENT.researchHubTitle, 140),
    researchHubSubtitle: sanitizeClientText(
      src.researchHubSubtitle,
      DEFAULT_SITE_CONTENT.researchHubSubtitle,
      340,
    ),
    labTitle: sanitizeClientText(src.labTitle, DEFAULT_SITE_CONTENT.labTitle, 140),
    labSubtitle: sanitizeClientText(src.labSubtitle, DEFAULT_SITE_CONTENT.labSubtitle, 320),
    demoTitle: sanitizeClientText(src.demoTitle, DEFAULT_SITE_CONTENT.demoTitle, 140),
    demoSubtitle: sanitizeClientText(src.demoSubtitle, DEFAULT_SITE_CONTENT.demoSubtitle, 320),
    churchTitle: sanitizeClientText(src.churchTitle, DEFAULT_SITE_CONTENT.churchTitle, 140),
    churchSubtitle: sanitizeClientText(src.churchSubtitle, DEFAULT_SITE_CONTENT.churchSubtitle, 340),
    broadcastTitle: sanitizeClientText(src.broadcastTitle, DEFAULT_SITE_CONTENT.broadcastTitle, 140),
    broadcastSubtitle: sanitizeClientText(src.broadcastSubtitle, DEFAULT_SITE_CONTENT.broadcastSubtitle, 340),
    bandTaglineOverride:
      typeof src.bandTaglineOverride === 'string'
        ? src.bandTaglineOverride.replace(/[<>]/g, '').replace(/javascript:/gi, '').trim().slice(0, 260)
        : '',
    supportPhonePrimary: sanitizeClientText(src.supportPhonePrimary, DEFAULT_SITE_CONTENT.supportPhonePrimary, 32),
    supportPhoneSecondary:
      typeof src.supportPhoneSecondary === 'string'
        ? src.supportPhoneSecondary.replace(/[^+\d\s()-]/g, '').trim().slice(0, 32)
        : DEFAULT_SITE_CONTENT.supportPhoneSecondary,
    contactEmail: sanitizeClientText(src.contactEmail, DEFAULT_SITE_CONTENT.contactEmail, 120),
    hqAddressLabel: sanitizeClientText(
      typeof src.hqAddressLabel === 'string'
        ? src.hqAddressLabel.replace(/kitale/gi, 'International')
        : src.hqAddressLabel,
      DEFAULT_SITE_CONTENT.hqAddressLabel,
      120,
    ),
    footerCopyright: sanitizeClientText(src.footerCopyright, DEFAULT_SITE_CONTENT.footerCopyright, 240),
    footerCharterLine: sanitizeClientText(src.footerCharterLine, DEFAULT_SITE_CONTENT.footerCharterLine, 260),
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : DEFAULT_SITE_CONTENT.updatedAt,
    updatedBy: sanitizeClientText(src.updatedBy, DEFAULT_SITE_CONTENT.updatedBy, 80),
  };
}

export function toTelHref(phone: string): string {
  const digits = phone.replace(/[^+\d]/g, '');
  return digits ? `tel:${digits}` : 'tel:+254797978503';
}

export function getCachedSiteContent(): SiteContentConfig {
  if (typeof window === 'undefined') return DEFAULT_SITE_CONTENT;
  try {
    const raw = window.localStorage.getItem(SITE_CONTENT_CACHE_KEY);
    if (!raw) return DEFAULT_SITE_CONTENT;
    return normalizeSiteContent(JSON.parse(raw));
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export function cacheSiteContent(config: SiteContentConfig): SiteContentConfig {
  const normalized = normalizeSiteContent(config);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SITE_CONTENT_CACHE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota issues
    }
    window.dispatchEvent(new CustomEvent(SITE_CONTENT_UPDATED_EVENT, { detail: normalized }));
  }
  return normalized;
}

export async function syncSiteContentFromServer(): Promise<SiteContentConfig> {
  try {
    const res = await fetch('/api/site/content');
    if (!res.ok) return getCachedSiteContent();
    const data = await res.json();
    if (data?.siteContent) {
      return cacheSiteContent(data.siteContent);
    }
    return getCachedSiteContent();
  } catch {
    return getCachedSiteContent();
  }
}

export async function saveSiteContent(
  boardToken: string,
  updates: Partial<SiteContentConfig>,
): Promise<{ ok: boolean; siteContent?: SiteContentConfig; error?: string; status?: number }> {
  try {
    const res = await fetch('/api/site/content', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${boardToken}`,
      },
      body: JSON.stringify(updates),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: typeof data?.error === 'string' ? data.error : 'Failed to save website changes.',
      };
    }
    const saved = cacheSiteContent(data.siteContent);
    return { ok: true, siteContent: saved };
  } catch {
    return { ok: false, error: 'Network error while saving website changes.' };
  }
}

export async function resetSiteContent(
  boardToken: string,
): Promise<{ ok: boolean; siteContent?: SiteContentConfig; error?: string; status?: number }> {
  try {
    const res = await fetch('/api/site/content/reset', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${boardToken}`,
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: typeof data?.error === 'string' ? data.error : 'Unable to restore defaults.',
      };
    }
    const restored = cacheSiteContent(data.siteContent);
    return { ok: true, siteContent: restored };
  } catch {
    return { ok: false, error: 'Network error while restoring defaults.' };
  }
}

export function useSiteContent(): SiteContentConfig {
  const [content, setContent] = useState<SiteContentConfig>(() => getCachedSiteContent());

  useEffect(() => {
    const onUpdated = (event: Event) => {
      const detail = (event as CustomEvent<SiteContentConfig>).detail;
      if (detail) {
        setContent(normalizeSiteContent(detail));
      } else {
        setContent(getCachedSiteContent());
      }
    };
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, onUpdated);
  }, []);

  return content;
}
