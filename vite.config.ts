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
          'covers/smemo-2020.jpg',
          'covers/smemo-2021.jpg',
          'covers/smemo-2022.jpg',
          'covers/smemo-2023.jpg',
          'covers/smemo-2024.jpg',
          'covers/smemo-2025.jpg',
          'covers/smemo-2026.jpg',
          'branded/smemo-next.jpg',
          'branded/smemo-octopus.jpg',
          'branded/zaini-astucci.png',
          'branded/accessori.jpg',
          'apple-touch-icon.png',
          'pwa-192.png',
          'pwa-512.png',
        ],
        manifest: {
          name: 'SMEMO — Diario Digitale per Tutti',
          short_name: 'SMEMO',
          description:
            'Il diario digitale personalizzabile, Local-First e Privacy-First per studenti, professionisti e vita quotidiana.',
          theme_color: '#080808',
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
          // Esclude dal precache iniziale i chunk lingua extra e diagrammi raramente usati,
          // riducendo drasticamente il peso scaricato al primo avvio su mobile
          globIgnores: [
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
