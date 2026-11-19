// S3 group AU slice AU1, app side (docs/inventory/drafts/registry-party-open-au1.md O-1 .. O-12, B-1 .. B-13): which part
// of a party row (1280) or card (390) opens the detail, the cursor per cell, a double click, «Redaktə» and the switch on
// the card, the landowner list, the Viewer and «Bütün bağlar», on http://localhost:5173 (MSW mock). Read only: dialogs
// are opened and closed, the switch confirm is cancelled.
// Usage: node scripts/parity/s3-au/au1-app.mjs [width]
import { chromium, openApp, APP_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 768;
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const go = async (p, path) => { await p.goto(APP_URL + path); await p.waitForLoadState('networkidle'); await wait(p, 900); };
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => d.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 2).join(' | ')));
const closeAll = async (p) => { for (let i = 0; i < 3 && (await dialogs(p)).length; i += 1) { await p.keyboard.press('Escape'); await wait(p, 300); } };
async function clickAt(p, locator, fx, fy, count = 1) {
  const b = await locator.boundingBox();
  if (!b) return 'no box';
  await p.mouse.click(b.x + b.width * fx, b.y + b.height * fy, { clickCount: count });
  await wait(p, 600);
  return `${Math.round(b.width)}x${Math.round(b.height)}`;
}

async function rowCells(p, tag, path, rowText) {
  await go(p, path);
  const row = p.locator('main table tbody tr').filter({ hasText: rowText }).first();
  show(`${tag} cells`, await row.evaluate((r) => [...r.cells].map((c) => `${c.innerText.trim().slice(0, 26)}|cursor ${getComputedStyle(c).cursor}`)));
  const n = await row.locator('td').count();
  for (let i = 0; i < n; i += 1) {
    const td = row.locator('td').nth(i);
    const label = (await td.innerText()).trim().slice(0, 20);
    // The phone cell is clicked off the link (its right end); the others at 90 % of the width.
    const box = await clickAt(p, td, i === 2 && /^\+/.test(label) ? 0.97 : 0.9, 0.2);
    show(`${tag} click cell ${i} «${label}» ${box}`, { dialogs: await dialogs(p), url: new URL(p.url()).pathname });
    await closeAll(p);
    if (!p.url().endsWith(path)) await go(p, path);
  }
}

async function cardClicks(p, tag, path, cardText, withEdit) {
  await go(p, path);
  const card = p.locator('main ul > li').filter({ hasText: cardText }).first();
  show(`${tag} card`, (await card.innerText()).split('\n'));
  show(`${tag} card cursor`, await card.evaluate((c) => getComputedStyle(c).cursor));
  for (const [where, fx, fy] of [['name', 0.1, 0.12], ['sub line', 0.3, 0.35], ['balance (right)', 0.93, 0.15], ['status badge', 0.08, 0.8], ['empty middle of the bottom row', 0.5, 0.8]]) {
    const box = await clickAt(p, card, fx, fy);
    show(`${tag} click ${where} ${box}`, { dialogs: await dialogs(p), url: new URL(p.url()).pathname });
    await closeAll(p);
    if (!p.url().endsWith(path)) await go(p, path);
  }
  if (!withEdit) return;
  await card.getByRole('button', { name: 'Redaktə' }).click();
  await wait(p, 600);
  show(`${tag} «Redaktə»`, await dialogs(p));
  await closeAll(p);
  await card.getByRole('switch').click();
  await wait(p, 600);
  show(`${tag} switch`, await dialogs(p));
  await p.locator('[role=dialog]').last().getByRole('button', { name: 'Ləğv et' }).click();
  await wait(p, 600);
  show(`${tag} after the confirm «Ləğv et»`, await dialogs(p));
}

try {
  const p = await openApp(browser, '/', width);
  if (!phone) {
    await step('T customers', () => rowCells(p, 'T', '/registry/customers', 'Bakı Marketləri ASC'));
    await step('T double click Ünvan', async () => {
      await go(p, '/registry/customers');
      const td = p.locator('main table tbody tr').filter({ hasText: 'Bakı Marketləri ASC' }).first().locator('td').nth(3);
      await clickAt(p, td, 0.5, 0.5, 2);
      show('T double click dialogs', await dialogs(p));
      await closeAll(p);
    });
    await step('T keyboard', async () => {
      await go(p, '/registry/customers');
      const name = p.locator('main table tbody tr').first().locator('td').first().locator('button');
      await name.focus();
      await p.keyboard.press('Enter');
      await wait(p, 600);
      show('T Enter on the name', await dialogs(p));
      await closeAll(p);
    });
    await step('L landowners', () => rowCells(p, 'L', '/registry/landowners', 'Quba Bələdiyyəsi'));
  } else {
    await step('C customers', () => cardClicks(p, 'C', '/registry/customers', 'Bakı Marketləri ASC', true));
    await step('L landowners', () => cardClicks(p, 'L', '/registry/landowners', 'Quba Bələdiyyəsi', false));
  }
  await step('A all farms', async () => {
    await p.locator('header button[aria-label^="Bağ seçimi"]').first().click();
    await wait(p, 300);
    await p.getByRole('menuitemradio', { name: /^Bütün bağlar/ }).click();
    await wait(p, 1200);
    if (!phone) await rowCells(p, 'A', '/registry/suppliers', 'AgroKimya MMC');
    else await cardClicks(p, 'A', '/registry/suppliers', 'AgroKimya MMC', false);
  });
  // The app's read-only role is the Viewer (the Mühasib writes parties, registry/permissions.ts:6).
  const r = await openApp(browser, '/', width, 900, 'baxis@shoomla.az');
  if (!phone) await step('R Viewer', () => rowCells(r, 'R', '/registry/customers', 'Bakı Marketləri ASC'));
  else await step('R Viewer', () => cardClicks(r, 'R', '/registry/customers', 'Bakı Marketləri ASC', false));
} finally {
  await browser.close();
}
