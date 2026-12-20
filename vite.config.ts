import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
          short_name: 'SMARTFORX',
          description:
            'The Self-Optimizing Enterprise AI Operating System powered by OMNI CORE.',
          theme_color: '#09090B',
          background_color: '#09090B',
          display: 'standalone',
          display_override: ['window-controls-overlay', 'standalone'],
          orientation: 'any',
          scope: '/',
          start_url: '/',
          prefer_related_applications: false,
          categories: ['business', 'productivity', 'shopping', 'finance', 'medical'],
          shortcuts: [
            {
              name: 'Market Hub Mall',
              short_name: 'Mall',
              url: '/#market-mall',
              icons: [{src: 'pwa-192x192.png', sizes: '192x192'}],
            },
            {
              name: 'OMNI CORE Workspace',
              short_name: 'OMNI CORE',
              url: '/#omni-core',
              icons: [{src: 'pwa-192x192.png', sizes: '192x192'}],
            },
            {
              name: 'Live Activity Monitor',
              short_name: 'Activity',
              url: '/#activity',
              icons: [{src: 'pwa-192x192.png', sizes: '192x192'}],
            },
            {
              name: 'Get Mobile & Desktop App',
              short_name: 'Install',
              url: '/#demo',
              icons: [{src: 'pwa-192x192.png', sizes: '192x192'}],
            },
          ],
          screenshots: [
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              form_factor: 'narrow',
              label: 'SMARTFORX INTELLIGENT Mobile Experience',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              form_factor: 'wide',
              label: 'SMARTFORX INTELLIGENT Desktop & Store Suite',
            },
          ],
          icons: [
            {
              src: 'icon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any',
            },
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,woff2}'],
          maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/robots\.txt$/,
            /^\/sitemap\.xml$/,
            /^\/feed\.xml$/,
            /^\/\.well-known\//,
          ],
          runtimeCaching: [
            {
              urlPattern: ({url}) =>
                url.pathname.startsWith('/api/auth/') ||
                url.pathname.startsWith('/api/owner/') ||
                url.pathname.startsWith('/api/activity/') ||
                url.pathname.startsWith('/api/security/') ||
                url.pathname.startsWith('/api/sessions/'),
              handler: 'NetworkOnly',
            },
            {
              urlPattern: ({url, request}) =>
                request.method === 'GET' &&
                (url.pathname === '/api/health' ||
                  url.pathname === '/api/brand/logo' ||
                  url.pathname === '/api/telemetry' ||
                  url.pathname === '/api/endorsements' ||
                  url.pathname === '/api/vip/registry' ||
                  url.pathname === '/api/omni/workflows' ||
                  url.pathname === '/api/omni/live-pulse' ||
                  url.pathname.startsWith('/api/mall/overview') ||
                  url.pathname.startsWith('/api/hospital/overview') ||
                  url.pathname.startsWith('/api/church/overview') ||
                  url.pathname.startsWith('/api/broadcast/overview') ||
                  url.pathname.startsWith('/api/band/overview') ||
                  url.pathname.startsWith('/api/research/overview')),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'smartforx-public-api-cache',
                networkTimeoutSeconds: 3,
                cacheableResponse: {statuses: [0, 200]},
                expiration: {maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 7},
              },
            },
            {
              urlPattern: ({url}) => url.pathname.startsWith('/api/'),
              handler: 'NetworkOnly',
            },
            {
              urlPattern: ({url}) =>
                url.pathname.startsWith('/src/assets/') ||
                /\.(?:png|jpg|jpeg|webp|svg|avif)$/i.test(url.pathname),
              handler: 'CacheFirst',
              options: {
                cacheName: 'smartforx-media-assets-cache',
                cacheableResponse: {statuses: [0, 200]},
                expiration: {maxEntries: 180, maxAgeSeconds: 60 * 60 * 24 * 30},
              },
            },
            {
              urlPattern: ({url}) =>
                url.origin === 'https://fonts.googleapis.com' ||
                url.origin === 'https://fonts.gstatic.com',
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 30},
              },
            },
          ],
        },
        devOptions: {
          enabled: process.env.DISABLE_HMR !== 'true',
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      target: 'es2022',
      minify: 'esbuild',
      cssCodeSplit: true,
      reportCompressedSize: false,
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('/src/data/') ||
              id.includes('/src/utils/worldTranslations.ts') ||
              id.includes('/src/utils/globalLocaleAndCurrency.ts')
            ) {
              return 'app-data';
            }
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('/three/')) {
              return 'three-vendor';
            }
            if (id.includes('/@google/genai/')) {
              return 'genai-vendor';
            }
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
              return 'react-vendor';
            }
            if (id.includes('/motion/') || id.includes('/framer-motion/')) {
              return 'motion-vendor';
            }
            if (id.includes('/lucide-react/')) {
              return 'icons-vendor';
            }
            if (id.includes('/qrcode/')) {
              return 'qrcode-vendor';
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
