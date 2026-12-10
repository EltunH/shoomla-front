// OC gate round 1 helpers: app (MSW mock, 5173) and prototype (agri FMS, owner data). Output goes to ./out/ (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, openApp, openProto } from '../../../proto.mjs';

export { chromium, openApp, openProto };
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });

export function save(name, data) {
  writeFileSync(new URL(name, outDir), typeof data === 'string' ? data : JSON.stringify(data, null, 2));
}

/** Runs `fn(browser)` with an own browser, closed in finally. */
export async function withBrowser(fn) {
  const browser = await chromium.launch();
  try {
    return await fn(browser);
  } finally {
    await browser.close();
  }
}

export const box = (locator) =>
  locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return {
      x: Math.round(r.x),
      y: Math.round(r.y),
      w: Math.round(r.width),
      h: Math.round(r.height),
      fontSize: s.fontSize,
      fontWeight: s.fontWeight,
      color: s.color,
      marginTop: s.marginTop,
      text: el.textContent.trim().slice(0, 300),
    };
  });
