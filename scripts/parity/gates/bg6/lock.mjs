// Gate BG6 (finance): one headless browser at a time on this machine. Reuses `bg2/r2/lock.mjs` unchanged: it takes
// the BG1b `bg1b/out/.browser.lock` directory, then the BG3 `bg3/out/.browser.lock` file (always in that order), prints
// «(lock wait N s)», launches chromium and frees both locks when the browser closes or the process exits.
// Usage: `import { launch } from './lock.mjs'; const browser = await launch(); try {…} finally { await browser.close(); }`
export { launch } from '../bg2/r2/lock.mjs';
