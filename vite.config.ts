import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

const isCapacitorBuild = process.env.CAPACITOR === 'true';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    !isCapacitorBuild &&
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'smemo-logo.png',
          'smemo-icon.png',
          'smemo-cover.jpg',
          'apple-touch-icon.png',
          'pwa-192.png',
          'pwa-512.png',
        ],
        manifest: {
          name: 'SMEMO — Diario Digitale per Tutti',
          short_name: 'SMEMO',
          lang: 'it',
          categories: ['productivity', 'education', 'lifestyle'],
          description:
            'Il diario digitale personalizzabile, Local-First e Privacy-First per studenti, professionisti e vita quotidiana.',
          theme_color: '#fcfcfc',
          background_color: '#fcfcfc',
          display: 'standalone',
          orientation: 'any',
          start_url: './',
          scope: './',
          icons: [
            {
              src: 'pwa-192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pwa-512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: 'pwa-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          // Esclude dal precache iniziale copertine/branded, chunk lingua extra e diagrammi raramente usati,
          // riducendo drasticamente il peso scaricato al primo avvio su mobile
          globIgnores: [
            '**/covers/**',
            '**/branded/**',
            '**/assets/*Diagram-*.js',
            '**/assets/cynefin-*.js',
            '**/assets/cytoscape.*.js',
            '**/assets/cose-bilkent-*.js',
            '**/assets/swimlanes-*.js',
            '**/assets/katex-*.js',
            '**/assets/ar-*.js',
            '**/assets/az-*.js',
            '**/assets/bg-*.js',
            '**/assets/bn-*.js',
            '**/assets/ca-*.js',
            '**/assets/cs-*.js',
            '**/assets/da-*.js',
            '**/assets/de-*.js',
            '**/assets/el-*.js',
            '**/assets/es-*.js',
            '**/assets/eu-*.js',
            '**/assets/fa-*.js',
            '**/assets/fi-*.js',
            '**/assets/fr-*.js',
            '**/assets/he-*.js',
            '**/assets/hr-*.js',
            '**/assets/is-*.js',
            '**/assets/ja-*.js',
            '**/assets/km-*.js',
            '**/assets/ko-*.js',
            '**/assets/mr-*.js',
            '**/assets/nb-*.js',
            '**/assets/nl-*.js',
            '**/assets/pl-*.js',
            '**/assets/pt-*.js',
            '**/assets/ru-*.js',
            '**/assets/si-*.js',
            '**/assets/sk-*.js',
            '**/assets/ta-*.js',
            '**/assets/tr-*.js',
            '**/assets/uk-*.js',
            '**/assets/uz-*.js',
            '**/assets/vi-*.js',
            '**/assets/zh-*.js',
          ],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'smemo-google-fonts-styles',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'smemo-google-fonts-webfonts',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /\/(?:covers|branded)\/.+\.(?:png|jpe?g|webp)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'smemo-media-assets',
                expiration: {
                  maxEntries: 40,
                  maxAgeSeconds: 60 * 60 * 24 * 60,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
      }),
  ].filter(Boolean),
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  define: {
    'process.env.IS_PREACT': JSON.stringify('false'),
  },
  build: {
    chunkSizeWarningLimit: 3500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('dexie')) return 'vendor-dexie';
          if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts';
          if (id.includes('@dnd-kit')) return 'vendor-dnd';
          if (id.includes('@orama') || id.includes('cmdk')) return 'vendor-search';
          if (id.includes('ts-fsrs')) return 'vendor-fsrs';
        },
      },
    },
  },
});
