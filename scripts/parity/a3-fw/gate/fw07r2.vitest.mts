// Gate FW-07 round 2: runs fw07r2.probe.tsx (app states the live mock cannot reach) against the MSW node mock.
// Usage: npx vitest run --config scripts/parity/a3-fw/gate/fw07r2.vitest.mts --reporter=verbose  (prints «R2-» lines)
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = fileURLToPath(new URL('../../../../', import.meta.url));
export default {
  root: repo,
  esbuild: { jsx: 'automatic' },
  resolve: { alias: { '@': repo + 'src' } },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: [repo + 'src/test/setup.ts'],
    dir: here,
    include: ['fw07r2.probe.tsx'],
    css: false,
    testTimeout: 30000,
  },
};
