// A3-PD D4 gate round 1: what the banners show right after a change, before the new preview answer (I-15), both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d4/stale.mjs [proto|app] [email]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { banners, d, fill, short, show } from './g.mjs';

const side = process.argv[2] ?? 'app';
const email = process.argv[3];
const browser = await chromium.launch();
const at = async (p, tag) => {
  const out = [];
  for (const ms of [0, 150, 1200]) {
    if (ms) await p.waitForTimeout(ms);
    out.push(`${ms}ms ${short(await banners(p, side)).map((x) => x.slice(0, 60)).join(' | ') || '-'}`);
  }
  show(tag, out);
};
try {
  const p = await openPlantings(browser, side, 1280, email);
  await openHeaderCreate(p, side);
  await pick(p, side, 'kvartal axtar…', 'Alma bağı · 1-ci kvartal');
  await pick(p, side, 'sort axtar…', 'Gala');
  await fill(p, side, 0, '6', '9', '');
  show('T0 Gala 6-9', short(await banners(p, side)).map((x) => x.slice(0, 60)));
  await d(p, side).getByPlaceholder('son').first().fill('10');
  await at(p, 'T1 typed to=10');
  await d(p, side).locator('input[type=date]').first().fill('2025-03-01');
  await at(p, 'T2 date changed');
  await d(p, side).getByPlaceholder(/məs\. 1/).first().fill('2');
  await at(p, 'T3 age changed');
  await d(p, side).locator('select').filter({ hasText: 'Bütün cərgə boyu' }).selectOption({ index: 1 });
  await at(p, 'T4 section 1');
  await d(p, side).locator('select').filter({ hasText: 'Bütün cərgə boyu' }).selectOption({ index: 0 });
  await p.waitForTimeout(1200);
  await d(p, side).getByPlaceholder('sort axtar…').first().click();
  await p.waitForTimeout(200);
  const opt = side === 'app' ? p.getByRole('option', { name: 'Fuji', exact: true }) : p.locator('[data-selbox] > div > div').filter({ hasText: /^Fuji$/ });
  await opt.first().click();
  await at(p, 'T5 sort Fuji');
  await d(p, side).getByPlaceholder('kvartal axtar…').first().click();
  await p.waitForTimeout(200);
  const kv = side === 'app' ? p.getByRole('option', { name: 'Alma bağı · 2-ci kvartal', exact: true }) : p.locator('[data-selbox] > div > div').filter({ hasText: /^Alma bağı · 2-ci kvartal$/ });
  await kv.first().click();
  await at(p, 'T6 kvartal 2');
} finally {
  await browser.close();
}
