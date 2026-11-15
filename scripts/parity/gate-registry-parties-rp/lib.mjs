// Gate RP (registry parties, round 1) helpers: the prototype with the owner data and the app, both logged in, without
// fixed waits (the shared openProto waits 1.5 s; here the login waits for the side nav).
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

export { chromium };
export const PROTO_URL = 'http://127.0.0.1:8090/agri%20FMS.dc.html';
export const APP_URL = 'http://localhost:5173';
export const log = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

function ownerStorage(mutate) {
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  const out = {};
  for (const [k, v] of Object.entries(data)) {
    if (k === '_export') continue;
    const val = typeof v === 'string' ? JSON.parse(v) : v;
    if (k === 'agriUserData.v1' && mutate) mutate(val);
    out[k] = JSON.stringify(val);
  }
  return out;
}

export async function openProto(browser, width, { email, mutate } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const seed = ownerStorage(mutate);
  await context.addInitScript((seed) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, value);
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  await context.addInitScript(`window.__st = ${styleOf.toString()}`);
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  if (email) await p.locator('input').first().fill(email);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.locator('.agri-nav').first().waitFor({ state: 'attached' });
  return p;
}

export async function openApp(browser, path, width, email = 'sahib@shoomla.az') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(`window.__st = ${styleOf.toString()}`);
  const p = await context.newPage();
  await p.goto(APP_URL + path);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  return p;
}

/** Network idle and no CSS transition / animation still running. */
export const settle = async (p) => {
  await p.waitForLoadState('networkidle').catch(() => {});
  await p
    .waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'), null, {
      timeout: 5000,
    })
    .catch(() => {});
};

/** Computed style digest of an element. */
export const styleOf = (el) => {
  if (!el) return null;
  const s = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return {
    box: `${Math.round(r.width)}x${Math.round(r.height)}`,
    font: `${s.fontSize}/${s.fontWeight}/${s.lineHeight}`,
    color: s.color,
    bg: s.backgroundColor,
    border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`,
    radius: s.borderTopLeftRadius,
    pad: `${s.paddingTop} ${s.paddingRight} ${s.paddingBottom} ${s.paddingLeft}`,
    margin: `${s.marginTop} ${s.marginBottom}`,
    cursor: s.cursor,
    opacity: s.opacity,
  };
};
