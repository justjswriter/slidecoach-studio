import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig } from 'vitest/config'

// Режимы сборки для Assignment 2:
//   npm run build:profile — production-сборка, в которой работает React Profiler (для замеров);
//   npm run analyze       — карта пакетов сборки: dist/bundle-stats.html.
const coachProxy = {
  target: 'http://127.0.0.1:8765',
  ws: true,
  rewrite: (path: string) => path.replace(/^\/coach-server/, ''),
}

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    mode === 'analyze' && visualizer({ filename: 'dist/bundle-stats.html', template: 'treemap', gzipSize: true }),
  ],
  // Сервер системы SlideCoach (Python, порт 8765). Запросы /coach-server/... и WebSocket идут к нему через Vite.
  server: { proxy: { '/coach-server': coachProxy } },
  preview: { proxy: { '/coach-server': coachProxy } },
  resolve: {
    alias: [
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
      ...(mode === 'profile' ? [{ find: /^react-dom\/client$/, replacement: 'react-dom/profiling' }] : []),
    ],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    testTimeout: 15000,
  },
}))
