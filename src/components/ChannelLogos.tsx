import type { BandPlatformCategory, BroadcastPlatformCategory, MallMarketplaceId, MallSocialChannelId } from '../types';

export interface SocialChannelMeta {
  id: MallSocialChannelId;
  label: string;
  shortLabel: string;
  hint: string;
  accentBg: string;
  accentBorder: string;
}

export interface MarketplaceChannelMeta {
  id: MallMarketplaceId;
  label: string;
  region: string;
  accentBg: string;
  accentBorder: string;
}

export const SOCIAL_CHANNEL_LIST: SocialChannelMeta[] = [
  {
    id: 'facebook',
    label: 'Facebook',
    shortLabel: 'FB',
    hint: 'Page & Feed',
    accentBg: 'bg-[#1877F2]/15',
    accentBorder: 'border-[#1877F2]/40',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    shortLabel: 'IG',
    hint: 'Post & Reels',
    accentBg: 'bg-[#E1306C]/15',
    accentBorder: 'border-[#E1306C]/40',
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    shortLabel: 'WA',
    hint: 'Catalog & Status',
    accentBg: 'bg-[#25D366]/15',
    accentBorder: 'border-[#25D366]/40',
  },
  {
    id: 'x',
    label: 'X / Twitter',
    shortLabel: 'X',
    hint: 'Post & Thread',
    accentBg: 'bg-white/10',
    accentBorder: 'border-white/30',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    shortLabel: 'IN',
    hint: 'B2B Network',
    accentBg: 'bg-[#0A66C2]/15',
    accentBorder: 'border-[#0A66C2]/40',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    shortLabel: 'TT',
    hint: 'Shop & Video',
    accentBg: 'bg-[#25F4EE]/10',
    accentBorder: 'border-[#FE2C55]/40',
  },
  {
    id: 'telegram',
    label: 'Telegram',
    shortLabel: 'TG',
    hint: 'Channel Alert',
    accentBg: 'bg-[#26A5E4]/15',
    accentBorder: 'border-[#26A5E4]/40',
  },
];

export const MARKETPLACE_CHANNEL_LIST: MarketplaceChannelMeta[] = [
  {
    id: 'jumia',
    label: 'Jumia',
    region: 'East & West Africa',
    accentBg: 'bg-[#F68B1E]/15',
    accentBorder: 'border-[#F68B1E]/40',
  },
  {
    id: 'kilimall',
    label: 'Kilimall',
    region: 'Kenya & Regional',
    accentBg: 'bg-[#E62E2D]/15',
    accentBorder: 'border-[#E62E2D]/40',
  },
  {
    id: 'facebookMarketplace',
    label: 'Facebook Marketplace',
    region: 'Local Commerce',
    accentBg: 'bg-[#1877F2]/15',
    accentBorder: 'border-[#1877F2]/40',
  },
  {
    id: 'shopify',
    label: 'Shopify',
    region: 'Global Storefront',
    accentBg: 'bg-[#95BF47]/15',
    accentBorder: 'border-[#95BF47]/40',
  },
  {
    id: 'woocommerce',
    label: 'WooCommerce',
    region: 'Web Store Sync',
    accentBg: 'bg-[#96588A]/15',
    accentBorder: 'border-[#96588A]/40',
  },
];

export function SocialChannelLogo({
  id,
  size = 24,
  className = '',
}: {
  id: MallSocialChannelId;
  size?: number;
  className?: string;
}) {
  switch (id) {
    case 'facebook':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="24" height="24" rx="6" fill="#1877F2" />
          <path
            d="M15.4 13.4l.45-2.9h-2.8V8.6c0-.8.38-1.57 1.65-1.57h1.28V4.56S14.8 4.35 13.7 4.35c-2.34 0-3.86 1.42-3.86 3.98v2.17H7.3v2.9h2.54v7.02c.52.08 1.05.13 1.6.13.54 0 1.08-.05 1.6-.13V13.4h2.36z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'instagram':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <defs>
            <linearGradient id="ig-brand-grad" x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F58529" />
              <stop offset="50%" stopColor="#DD2A7B" />
              <stop offset="100%" stopColor="#8134AF" />
            </linearGradient>
          </defs>
          <rect width="24" height="24" rx="6" fill="url(#ig-brand-grad)" />
          <rect x="5" y="5" width="14" height="14" rx="4" stroke="#FFFFFF" strokeWidth="1.75" />
          <circle cx="12" cy="12" r="3.3" stroke="#FFFFFF" strokeWidth="1.75" />
          <circle cx="16.4" cy="7.6" r="1.05" fill="#FFFFFF" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="24" height="24" rx="6" fill="#25D366" />
          <path
            d="M12 4.6a7.3 7.3 0 0 0-6.3 10.95L4.8 19.4l3.95-.98A7.3 7.3 0 1 0 12 4.6z"
            stroke="#FFFFFF"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M9.6 9.2c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.1s.9 2.4 1 2.6c.2.2 1.8 2.8 4.4 3.8 2.2.8 2.6.7 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.1-.3-.2-.6-.3-.3-.1-1.5-.8-1.8-.9-.2-.1-.4-.1-.6.1-.2.3-.7.9-.8 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.1-.3 0-.4.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.7-1.5z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'x':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="24" height="24" rx="6" fill="#18181B" stroke="#3F3F46" strokeWidth="1" />
          <path
            d="M17.2 5.5h2.2l-4.8 5.5 5.6 7.5h-4.4l-3.4-4.5-3.9 4.5H6.3l5.1-5.9-5.4-7.1h4.5l3.1 4.1 3.6-4.1zm-.8 11.7h1.2L8.9 6.8H7.6l8.8 10.4z"
            fill="#FAFAFA"
          />
        </svg>
      );
    case 'linkedin':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="24" height="24" rx="6" fill="#0A66C2" />
          <circle cx="7.4" cy="7.6" r="1.4" fill="#FFFFFF" />
          <rect x="6.1" y="10.2" width="2.6" height="8.3" rx="0.5" fill="#FFFFFF" />
          <path
            d="M10.7 10.2h2.5v1.14h.04c.35-.66 1.2-1.36 2.46-1.36 2.63 0 3.12 1.73 3.12 3.98v4.54h-2.6v-4.02c0-.96-.02-2.2-1.34-2.2-1.34 0-1.55 1.05-1.55 2.13v4.09h-2.63v-8.3z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'tiktok':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="24" height="24" rx="6" fill="#111114" stroke="#3F3F46" strokeWidth="1" />
          <path
            d="M15.8 6.4c.7.9 1.7 1.5 2.8 1.6v2.3a5.8 5.8 0 0 1-2.9-.8v4.7a4.6 4.6 0 1 1-4.6-4.6c.3 0 .6 0 .9.1v2.4a2.3 2.3 0 1 0 1.5 2.1V5.2h2.3v1.2z"
            fill="#25F4EE"
            transform="translate(-0.7,-0.4)"
          />
          <path
            d="M15.8 6.4c.7.9 1.7 1.5 2.8 1.6v2.3a5.8 5.8 0 0 1-2.9-.8v4.7a4.6 4.6 0 1 1-4.6-4.6c.3 0 .6 0 .9.1v2.4a2.3 2.3 0 1 0 1.5 2.1V5.2h2.3v1.2z"
            fill="#FE2C55"
            transform="translate(0.7,0.4)"
          />
          <path
            d="M15.8 6.4c.7.9 1.7 1.5 2.8 1.6v2.3a5.8 5.8 0 0 1-2.9-.8v4.7a4.6 4.6 0 1 1-4.6-4.6c.3 0 .6 0 .9.1v2.4a2.3 2.3 0 1 0 1.5 2.1V5.2h2.3v1.2z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'telegram':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="24" height="24" rx="6" fill="#26A5E4" />
          <path
            d="M18.4 6.6L5.3 11.7c-.9.35-.9.86-.16 1.08l3.36 1.05 7.8-4.92c.37-.23.7-.1.43.14l-6.32 5.7-.24 3.5c.35 0 .5-.16.7-.35l1.68-1.63 3.49 2.58c.64.35 1.1.17 1.26-.6l2.28-10.75c.23-.94-.36-1.37-.98-1.1z"
            fill="#FFFFFF"
          />
        </svg>
      );
  }
}

export function MarketplaceChannelLogo({
  id,
  size = 24,
  className = '',
}: {
  id: MallMarketplaceId;
  size?: number;
  className?: string;
}) {
  switch (id) {
    case 'jumia':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="24" height="24" rx="6" fill="#F68B1E" />
          <circle cx="12" cy="12" r="7" fill="#FFFFFF" fillOpacity="0.18" />
          <path
            d="M12 6.2l1.65 3.62 3.95.46-2.92 2.7.78 3.9L12 14.95l-3.46 1.93.78-3.9-2.92-2.7 3.95-.46L12 6.2z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'kilimall':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="24" height="24" rx="6" fill="#E62E2D" />
          <path
            d="M7 6.5h2.6v4.8l4.4-4.8h3.2l-4.7 5.1 5 5.9h-3.3l-3.7-4.5-.9.9v3.6H7v-11z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'facebookMarketplace':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="24" height="24" rx="6" fill="#1877F2" />
          <path
            d="M5.5 10.5l1.2-3.5h10.6l1.2 3.5H5.5z"
            fill="#FFFFFF"
            fillOpacity="0.92"
          />
          <path
            d="M6.5 11.5h11v6.2a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-6.2z"
            stroke="#FFFFFF"
            strokeWidth="1.6"
          />
          <rect x="10.2" y="13.8" width="3.6" height="4.9" rx="0.6" fill="#FFFFFF" />
        </svg>
      );
    case 'shopify':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="24" height="24" rx="6" fill="#5E8E3E" />
          <path
            d="M15.8 7.6l-1.1-.15s-.7-.7-.9-.85c-.2-.15-.6-.1-.75-.05l-.6.18C12 5.75 11.15 5.2 10.2 5.2c-1.35 0-2.15 1.05-2.45 2.05l-1.45.45c-.45.15-.48.18-.52.62L4.6 18.2l9.7 1.8 5.1-1.1-2.55-10.9c-.05-.25-.22-.37-.45-.4h-.6z"
            fill="#95BF47"
          />
          <path
            d="M12.2 11.4c-.3-.16-.75-.32-1.2-.22-.55.12-.75.5-.62.82.18.42.98.65 1.52 1.05.92.68.88 1.98-.12 2.66-.7.48-1.7.46-2.45.14l.3-1.08c.62.3 1.32.28 1.64-.04.24-.22.22-.64-.16-.88-.52-.32-1.32-.58-1.66-1.22-.45-.84-.02-1.98 1.02-2.28.65-.2 1.35-.08 1.82.14l-.09.91z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'woocommerce':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="24" height="24" rx="6" fill="#7F54B3" />
          <rect x="4" y="6.8" width="16" height="9.2" rx="2.5" fill="#FFFFFF" />
          <path d="M9.5 16l-1.5 2.4L12.3 16H9.5z" fill="#FFFFFF" />
          <path
            d="M6.2 9.4l1.1 4.1 1.3-3.2 1.2 3.2 1.2-4.1M12.7 10.1a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm3.6 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"
            stroke="#7F54B3"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function StudioPlatformLogo({
  platformId,
  category,
  size = 24,
}: {
  platformId: string;
  category?: BroadcastPlatformCategory | BandPlatformCategory | string;
  size?: number;
}) {
  const id = platformId.toLowerCase();
  if (id.includes('facebook')) return <SocialChannelLogo id="facebook" size={size} />;
  if (id.includes('instagram')) return <SocialChannelLogo id="instagram" size={size} />;
  if (id.includes('whatsapp')) return <SocialChannelLogo id="whatsapp" size={size} />;
  if (id === 'x' || id.includes('-x-')) return <SocialChannelLogo id="x" size={size} />;
  if (id.includes('linkedin')) return <SocialChannelLogo id="linkedin" size={size} />;
  if (id.includes('tiktok')) return <SocialChannelLogo id="tiktok" size={size} />;
  if (id.includes('telegram')) return <SocialChannelLogo id="telegram" size={size} />;

  if (id.includes('youtube')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect width="24" height="24" rx="6" fill="#FF0000" />
        <path d="M10 8.5l6.5 3.5L10 15.5V8.5z" fill="#FFFFFF" />
      </svg>
    );
  }
  if (id.includes('spotify')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect width="24" height="24" rx="6" fill="#1DB954" />
        <path d="M6.8 9.4c3.4-1 7.2-.8 10.3.8M7.5 12.6c2.9-.8 6-.6 8.6.7M8.3 15.6c2.3-.6 4.7-.5 6.8.5" stroke="#09090B" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  if (id.includes('apple')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect width="24" height="24" rx="6" fill="#FC3C44" />
        <path d="M10 16.2a1.8 1.8 0 1 1-1.8-1.8c.4 0 .7.1 1 .3V8.2l6.2-1.4v7.6a1.8 1.8 0 1 1-1.8-1.8c.4 0 .7.1 1 .3V8.9l-4.6 1.1v6.2z" fill="#FFFFFF" />
      </svg>
    );
  }
  if (id.includes('twitch')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect width="24" height="24" rx="6" fill="#9146FF" />
        <path d="M7.2 5.5L5.8 8.2v9.1h3.2v1.9l2-1.9h2.7l4.3-4.3V5.5H7.2zm9.3 6.8l-2 2h-3l-1.8 1.8v-1.8H7.5V7h9v5.3z" fill="#FFFFFF" />
      </svg>
    );
  }
  if (id.includes('tidal')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect width="24" height="24" rx="6" fill="#111114" stroke="#3F3F46" strokeWidth="1" />
        <path d="M8.5 8.5L10.5 10.5 8.5 12.5 6.5 10.5 8.5 8.5zm3.5 0l2 2-2 2-2-2 2-2zm3.5 0l2 2-2 2-2-2 2-2zm-3.5 3.5l2 2-2 2-2-2 2-2z" fill="#FAFAFA" />
      </svg>
    );
  }
  if (id.includes('soundcloud')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect width="24" height="24" rx="6" fill="#FF5500" />
        <path d="M5.5 15.5h11a2.5 2.5 0 0 0 .3-5 4 4 0 0 0-7.7-1 2.8 2.8 0 0 0-3.6 6z" fill="#FFFFFF" />
      </svg>
    );
  }
  if (id.includes('bandcamp')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect width="24" height="24" rx="6" fill="#1DA0C3" />
        <path d="M5.5 16L9.8 8h8.7l-4.3 8H5.5z" fill="#FFFFFF" />
      </svg>
    );
  }
  if (id.includes('reddit')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect width="24" height="24" rx="6" fill="#FF4500" />
        <circle cx="12" cy="13" r="4.8" fill="#FFFFFF" />
        <circle cx="10.3" cy="12.7" r="0.85" fill="#FF4500" />
        <circle cx="13.7" cy="12.7" r="0.85" fill="#FF4500" />
      </svg>
    );
  }
  if (id.includes('substack')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect width="24" height="24" rx="6" fill="#FF6719" />
        <path d="M6.5 6.5h11v1.8h-11V6.5zm0 3.2h11v1.8h-11V9.7zm0 3.2h11v5.8L12 15.8l-5.5 2.9v-5.8z" fill="#FFFFFF" />
      </svg>
    );
  }
  const color = category === 'Streaming & Hi-Fi' ? '#D4AF37' : '#10B981';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#18181B" stroke={color} strokeWidth="1.2" />
      <circle cx="12" cy="12" r="4.2" stroke={color} strokeWidth="1.6" />
      <circle cx="12" cy="12" r="1.4" fill={color} />
    </svg>
  );
}
