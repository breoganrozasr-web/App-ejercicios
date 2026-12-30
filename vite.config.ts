/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'

// BASE: '/' en local; para GitHub Pages se pasa BASE=/nombre-repo/ en el build.
const base = process.env.BASE ?? '/'

// Commit de la build (para comprobar que la web publicada es la versión correcta).
function buildCommit(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7)
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || 'local'
  } catch {
    return 'local'
  }
}

export default defineConfig({
  base,
  // Los inventarios de medios se leen con JSON.parse: arranca antes que el mismo objeto escrito en el código.
  json: { stringify: true },
  define: { __BUILD_COMMIT__: JSON.stringify(buildCommit()) },
  build: {
    // Sin precarga de las piezas que se cargan aparte: Safari (WebKit) recuerda una precarga fallida incluso tras recargar la página, y
    // reintentar no servía de nada. Ya las trae la propia app en ratos libres y las guarda el service worker.
    modulePreload: { resolveDependencies: (_file, deps, { hostType }) => (hostType === 'js' ? [] : deps) },
    rollupOptions: {
      output: {
        // Librerías en ficheros aparte: cambian poco y se reaprovechan entre actualizaciones.
        manualChunks: (id) => {
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react'
          if (/node_modules\/dexie/.test(id)) return 'dexie'
          if (id.includes('node_modules/lucide-react')) return 'icons'
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/*.png', 'icons/*.svg', 'LICENSES/*'],
      manifest: {
        name: 'Forja · Cuaderno de entrenamiento',
        short_name: 'Forja',
        description: 'Rutinas, demostraciones y registro de entrenamiento. Funciona sin conexión y sin cuentas.',
        lang: 'es-ES',
        dir: 'ltr',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#111214',
        theme_color: '#111214',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Solo la app (código, estilos, iconos, fuentes). Las demostraciones se descargan aparte, bajo demanda.
        globPatterns: ['**/*.{js,css,html,woff2,svg,png,webmanifest}'],
        globIgnores: ['media/**'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Todas las carpetas de vídeos e imágenes. Hasta la 1.9.0 faltaba la de RepDB (rd): se guardaban, pero sin red no
            // salían. `rangeRequests`: si un navegador pide un trozo del vídeo, se le da el trozo de lo guardado.
            urlPattern: ({ url }) => url.pathname.includes('/media/'),
            handler: 'CacheFirst',
            options: { cacheName: 'forja-demos-v1', expiration: { maxEntries: 900 }, rangeRequests: true },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts', 'tests/unit/**/*.test.tsx'],
    setupFiles: ['tests/unit/setup.ts'],
    // Un equipo lento o cargado tarda más, no calcula peor. Las que pasan de aquí llevan su propio tiempo.
    testTimeout: 30_000,
  },
})
