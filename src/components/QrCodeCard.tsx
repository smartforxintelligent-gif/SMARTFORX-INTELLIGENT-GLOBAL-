import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { motion } from 'motion/react';
import { getPublicOrigin } from '../utils/publicDomain';
import { downloadPrivateFile, generateQrDataUrl } from '../utils/qrAndExport';

interface QrCodeCardProps {
  title: string;
  subtitle: string;
  targetPath: string;
  isOwnerAuthenticated?: boolean;
}

export default function QrCodeCard({ title, subtitle, targetPath, isOwnerAuthenticated = false }: QrCodeCardProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [resolvedUrl, setResolvedUrl] = useState<string>('');

  useEffect(() => {
    const base = getPublicOrigin();
    const fullUrl = `${base}${targetPath}`;
    setResolvedUrl(fullUrl);
    let active = true;
    generateQrDataUrl(fullUrl)
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        // Fallback handled visually below
      });
    return () => {
      active = false;
    };
  }, [targetPath]);

  return (
    <div className="group flex items-center gap-5 rounded-xl border border-white/10 bg-[#111114] p-5 transition-colors hover:border-[#D4AF37]/40">
      <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#FAFAFA] p-1.5">
        {dataUrl ? (
          <motion.img
            src={dataUrl}
            alt={`QR code for ${title}`}
            referrerPolicy="no-referrer"
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.06 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="text-xs font-mono text-[#09090B]">QR</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-display text-base font-semibold text-[#FAFAFA]">{title}</p>
        <p className="mt-1 text-sm text-[#A1A1AA]">{subtitle}</p>
        <p className="mt-2 truncate font-mono text-xs text-[#71717A]">{resolvedUrl}</p>
        {isOwnerAuthenticated && dataUrl && (
          <button
            type="button"
            onClick={() =>
              downloadPrivateFile({
                filename: `smartforx-${title.toLowerCase().replace(/\s+/g, '-')}-qr.png`,
                content: dataUrl,
                mimeType: 'image/png',
                title: `QR Pass · ${title}`,
                format: 'png',
              })
            }
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37] hover:underline"
          >
            <Download className="h-3.5 w-3.5" />
            Download Private PNG
          </button>
        )}
      </div>
    </div>
  );
}
