// AGV4-SA part A helpers: prototype (Super Admin.dc.html, owner data seeded) and app (/platform, MSW mock).
// Output JSON goes to ./out/ (gitignored with scripts/parity/**/out/).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

export { chromium };
export const SA_URL = 'http://127.0.0.1:8090/Super%20Admin.dc.html';
export const FMS_URL = 'http://127.0.0.1:8090/agri%20FMS.dc.html';
export const APP = 'http://localhost:5173';
const OWNER_DATA =
  process.env.SHOOMLA_OWNER_DATA ??
  'C:/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json';

const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });

export function save(name, data) {
  const file = new URL(name, outDir);
  writeFileSync(file, JSON.stringify(data, null, 2));
  return file.pathname;
}

export function ownerStorage() {
  const data = JSON.parse(readFileSync(OWNER_DATA, 'utf8'));
  return Object.fromEntries(
    Object.entries(data)
      .filter(([key]) => key !== '_export')
      .map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)]),
  );
}

/** Runs one named step; records the result or the error, never throws. */
export function stepper(results) {
  return async function step(name, fn) {
    try {
      results[name] = await fn();
    } catch (err) {
      results[name] = { error: String(err && err.message ? err.message : err).slice(0, 400) };
    }
  };
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Layout facts for a list of CSS selectors (first match each). */
export async function measure(page, selectors) {
  return page.evaluate((sels) => {
    const out = {
      doc: {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      },
    };
    for (const [key, sel] of Object.entries(sels)) {
      const el = document.querySelector(sel);
      if (!el) {
        out[key] = null;
        continue;
      }
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      out[key] = {
        x: Math.round(r.x),
        y: Math.round(r.y),
        w: Math.round(r.width),
        h: Math.round(r.height),
        display: cs.display,
        flexDirection: cs.flexDirection,
        position: cs.position,
        fontSize: cs.fontSize,
        bg: cs.backgroundColor,
        scrollW: el.scrollWidth,
        clientW: el.clientWidth,
      };
    }
    return out;
  }, selectors);
}

/** Heights / widths of every button inside a container (touch-target check). */
export async function buttonBoxes(page, containerSel) {
  return page.evaluate((sel) => {
    const root = document.querySelector(sel);
    if (!root) return null;
    return [...root.querySelectorAll('button, a')].map((b) => {
      const r = b.getBoundingClientRect();
      return { t: b.innerText.trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) };
    });
  }, containerSel);
}
