import { fileURLToPath, URL } from 'node:url';

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),
        VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['favicon.svg'],
            manifest: {
                name: 'Books',
                short_name: 'Books',
                description: 'Tu biblioteca personal: inventario, escáner de ISBN y estantería visual.',
                lang: 'es',
                start_url: '/',
                display: 'standalone',
                background_color: '#f6efe4',
                theme_color: '#b4531a',
                icons: [{ src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
            },
            workbox: {
                navigateFallback: '/index.html',
                navigateFallbackDenylist: [/^\/api\//],
                globPatterns: ['**/*.{js,css,html,svg,woff,woff2}'],
                // The main bundle is ~3 MB (workbox's default precache cap is 2 MiB and fails the build).
                maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
                // Precache only the latin font subsets; the rest still load on demand from the network.
                globIgnores: ['**/*-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese,devanagari,symbols,math}-*'],
                runtimeCaching: [
                    {
                        // Covers/photos: hotlinked Open Library covers, bookworms sprite sheets, R2 photo proxy.
                        urlPattern: ({ url }) =>
                            url.hostname === 'covers.openlibrary.org' || url.pathname.startsWith('/covers/') || url.pathname.includes('/stuffbox/photo/'),
                        handler: 'CacheFirst',
                        options: { cacheName: 'books-images', expiration: { maxEntries: 600, maxAgeSeconds: 60 * 60 * 24 * 60 }, cacheableResponse: { statuses: [0, 200] } },
                    },
                ],
            },
        }),
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    server: {
        // Reachable from a phone on the LAN. The camera/barcode scanner (step 4)
        // additionally needs HTTPS — see CLAUDE.md "Commands".
        host: true,
    },
});
