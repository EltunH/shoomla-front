/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // `--mode backend` (.env.backend) sends the API calls to this origin, and this forwards them to the local real
    // backend: the auth calls go `credentials: 'include'`, which the backend's CORS refuses cross-origin (it sets no
    // Access-Control-Allow-Credentials). Same-origin needs no CORS. The mock mode never calls /v1 here (MSW).
    // The cookie routes are taken only from the API's APP_PUBLIC_URL (403 3.1-origin): the fixed Origin lets dev
    // servers on other ports use the same local API (docs/process/REAL_BACKEND.md).
    proxy: {
      '/v1': { target: 'http://localhost:5000', headers: { Origin: 'http://localhost:5180' } },
    },
  },
  // The manifest lets scripts/check-bundle.mjs tell the app chunks from the MSW mock chunks (owner Q500 a).
  build: {
    manifest: true,
  },
  preview: {
    port: 4173,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'],
    css: false,
    // Drawer tests type and wait for the debounced preview; under the pre-commit load one ran 5.2 s (1.2 s alone).
    testTimeout: 15_000,
    // The default (15 on the 16-thread dev PC) took ~300 MB each: with other work open the RAM ran out, the machine
    // swapped and random tests passed the timeout, so pushes failed (2026-12-22: 1 GB of 15.6 GB free).
    maxWorkers: 6,
  },
});
