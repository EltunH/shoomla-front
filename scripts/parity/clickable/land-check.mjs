// Clickable rows audit, group «land» (scripts/parity/clickable/AUDIT-BRIEF.md).
// Usage: node scripts/parity/clickable/land-check.mjs   (app dev server already on http://localhost:5173, MSW mock)
// For each list: take the first row / card, click with page.mouse at a point that is NOT the name text, record
// what opened and the computed cursor at that point. Output: scripts/parity/clickable/out/land-check.txt
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = 'http://localhost:5173';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out', 'land-check.txt');
const lines = [];
const log = (s) => {
  lines.push(s);
  console.log(s);
};

async function login(page) {
  await page.goto(BASE + '/login');
  const email = page.getByLabel('E-poçt');
  await email.waitFor({ state: 'visible', timeout: 60000 });
  await email.fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 30000 });
  await page.waitForTimeout(1500);
}

// Point inside the element at (fx, fy) fractions; returns cursor + the tag/text of the element hit there.
async function probe(page, locator, fx, fy) {
  const box = await locator.boundingBox();
  if (!box) return null;
  const x = box.x + box.width * fx;
  const y = box.y + box.height * fy;
  const hit = await page.evaluate(
    ([px, py]) => {
      const el = document.elementFromPoint(px, py);
      if (!el) return { cursor: 'none', tag: 'none', text: '' };
      return {
        cursor: getComputedStyle(el).cursor,
        tag: el.tagName.toLowerCase(),
        text: (el.textContent || '').trim().slice(0, 30),
      };
    },
    [x, y],
  );
  return { x, y, ...hit };
}

async function state(page) {
  return page.evaluate(() => ({
    url: location.pathname + location.search,
    dialogs: document.querySelectorAll('[role=dialog]').length,
    expanded: [...document.querySelectorAll('[aria-expanded=true]')].length,
    current: [...document.querySelectorAll('[aria-current=true]')].length,
    textLen: document.body.innerText.length,
  }));
}

async function check(page, id, path, rowSel, fx, fy, prep) {
  try {
    await page.goto(BASE + path);
    await page.waitForTimeout(1200);
    if (prep) await prep(page);
    const row = page.locator(rowSel).first();
    await row.waitFor({ state: 'visible', timeout: 15000 });
    await row.scrollIntoViewIfNeeded();
    const p = await probe(page, row, fx, fy);
    const before = await state(page);
    await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(900);
    const after = await state(page);
    const changes = [];
    if (after.url !== before.url) changes.push(`url ${before.url} -> ${after.url}`);
    if (after.dialogs !== before.dialogs) changes.push(`dialogs ${before.dialogs} -> ${after.dialogs}`);
    if (after.expanded !== before.expanded) changes.push(`aria-expanded ${before.expanded} -> ${after.expanded}`);
    if (after.current !== before.current) changes.push(`aria-current ${before.current} -> ${after.current}`);
    if (changes.length === 0 && Math.abs(after.textLen - before.textLen) > 20)
      changes.push(`page text ${before.textLen} -> ${after.textLen}`);
    const verdict = changes.length ? 'OPENED' : 'NOTHING';
    log(`${id} | ${verdict} | cursor ${p.cursor} | hit <${p.tag}> "${p.text}" | ${changes.join('; ') || '-'}`);
  } catch (e) {
    log(`${id} | ERROR | ${String(e.message).split('\n')[0]}`);
  }
}

const openFinder = async (page) => {
  await page.locator('button[aria-controls=land-sort-finder]').first().click();
  await page.waitForTimeout(500);
  await page.locator('#land-sort-finder button[aria-pressed]').first().click({ timeout: 15000 });
  await page.waitForTimeout(800);
};

// «Sezonları idarə et» (SeasonStrip), then open every collapsed block until a sort row shows.
const openSeasons = async (page) => {
  await page.locator('button.border-brand-200[aria-expanded=false]').first().click({ timeout: 15000 });
  await page.waitForTimeout(800);
  for (let i = 0; i < 6 && (await page.locator('[data-season-sort-row]').count()) === 0; i++) {
    const closed = page.locator('button[aria-expanded=false]:has-text("▸")');
    if ((await closed.count()) <= i) break;
    await closed.nth(i).click();
    await page.waitForTimeout(600);
  }
};

const browser = await chromium.launch();
for (const width of [1280, 390]) {
  const ctx = await browser.newContext({ viewport: { width, height: width === 1280 ? 900 : 844 } });
  const page = await ctx.newPage();
  await login(page);
  log(`=== width ${width}`);
  if (width === 1280) {
    // Ağac cell (6th cell) of the first kvartal row.
    await check(page, 'LAND-1 kvartal row (table)', '/orchards', '[role=row].cursor-pointer >> [role=cell]:nth-child(6)', 0.5, 0.5);
  } else {
    await check(page, 'LAND-2 kvartal card', '/orchards', 'a[href^="/orchards/"]:visible', 0.85, 0.85);
  }
  await check(page, 'LAND-3 sort finder hit', '/orchards', '#land-sort-finder ul a', 0.92, 0.5, openFinder);
  // Parcel detail: first parcel id from the list link.
  const href = await (async () => {
    await page.goto(BASE + '/orchards');
    await page.waitForTimeout(1200);
    return page.locator('a[href^="/orchards/"]').first().getAttribute('href', { timeout: 15000 }).catch(() => '/orchards');
  })();
  await check(page, 'LAND-4 cərgə row', href, '[data-testid=row-line]', 0.9, 0.5);
  await check(page, 'LAND-5 Tarixçə head', href, 'button[aria-expanded]:has-text("Tarixçə")', 0.85, 0.5);
  await check(page, 'LAND-6 plantings list row', '/plantings', 'li.relative:has(button)', 0.6, 0.75);
  await check(page, 'LAND-7 season sort row', '/plantings', '[data-season-sort-row]', 0.9, 0.5, openSeasons);
  await check(page, 'LAND-8 machine head', '/machinery', 'li > button[aria-expanded]', 0.75, 0.5);
  await check(page, 'LAND-9 fuel journal row', '/machinery?tab=fuel', 'button.flex-wrap.w-full.border-t', 0.9, 0.5);
  await check(page, 'LAND-10 hero card', '/', 'a:has(> span[data-value])', 0.9, 0.2);
  await check(page, 'LAND-11 signal card/chip', '/', 'a[data-signal]', 0.95, 0.5);
  await check(page, 'LAND-12 debts / income card', '/', '[data-testid=dashboard-blocks] a', 0.9, 0.9);
  await ctx.close();
}
await browser.close();
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, lines.join('\n') + '\n');
