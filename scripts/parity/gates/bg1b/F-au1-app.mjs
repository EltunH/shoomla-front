// Gate BG1b round 1, checker F: registry-party-open-au1.md O-1 .. O-12, B-1 .. B-14 on the app (MSW mock).
// Which part of a party row (1280) or card (390) opens the detail, the cursor per cell, the row hover, a double click,
// Enter on the name, «Redaktə» and the switch on the card, Torpaq sahibləri, «Bütün bağlar» (sahib and teskilat@),
// the Viewer (baxis@), the Mühasib (writer in the app), a partial-scope Owner (sezon@). Read only: dialogs opened and
// closed, the switch confirm cancelled.
// Usage: node scripts/parity/gates/bg1b/F-au1-app.mjs [width] > scripts/parity/gates/bg1b/out/F-au1-app-<width>.txt
import { openApp, APP_URL } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 768;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const go = async (p, path) => { await p.goto(APP_URL + path); await p.waitForLoadState('networkidle'); await wait(p, 900); };
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => d.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 3).join(' | ')));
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
  show(`${tag} head`, await p.locator('main table thead th').allInnerTexts());
  const row = p.locator('main table tbody tr').filter({ hasText: rowText }).first();
  show(`${tag} cells`, await row.evaluate((r) => [...r.cells].map((c) => `${c.innerText.trim().slice(0, 26)}|cursor ${getComputedStyle(c).cursor}`)));
  const n = await row.locator('td').count();
  for (let i = 0; i < n; i += 1) {
    const td = row.locator('td').nth(i);
    const label = (await td.innerText()).trim().slice(0, 20);
    const box = await clickAt(p, td, i === 2 && /^\+|^0/.test(label) ? 0.97 : 0.9, 0.2);
    show(`${tag} click cell ${i} «${label}» ${box}`, { dialogs: await dialogs(p), url: new URL(p.url()).pathname });
    await closeAll(p);
    if (!p.url().endsWith(path)) await go(p, path);
  }
}

async function cardClicks(p, tag, path, cardText, withEdit) {
  await go(p, path);
  const card = p.locator('main ul > li').filter({ hasText: cardText }).first();
  show(`${tag} card`, (await card.innerText()).split('\n'));
  show(`${tag} card cursor / box`, await card.evaluate((c) => { const r = c.getBoundingClientRect(); return `${getComputedStyle(c).cursor} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }));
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
  // Escape on the switch confirm: closes the confirm, no detail behind it.
  await card.getByRole('switch').click();
  await wait(p, 500);
  await p.keyboard.press('Escape');
  await wait(p, 500);
  show(`${tag} switch confirm then Escape`, await dialogs(p));
  // Double click on the card body: one detail.
  await clickAt(p, card, 0.5, 0.35, 2);
  show(`${tag} double click card`, await dialogs(p));
  await closeAll(p);
}

async function allFarms(p) {
  await p.locator('header button[aria-label^="Bağ seçimi"]').first().click();
  await wait(p, 300);
  await p.getByRole('menuitemradio', { name: /^Bütün bağlar/ }).click();
  await wait(p, 1200);
}

const browser = await launchLocked();
try {
  const p = await openApp(browser, '/', width);
  if (!phone) {
    await step('T customers', () => rowCells(p, 'T', '/registry/customers', 'Bakı Marketləri ASC'));
    await step('T hover', async () => {
      const row = p.locator('main table tbody tr').nth(1);
      const before = await row.evaluate((r) => getComputedStyle(r).backgroundColor);
      await row.hover();
      await wait(p, 300);
      show('T row bg before / hover', [before, await row.evaluate((r) => getComputedStyle(r).backgroundColor), await row.locator('td').first().evaluate((c) => getComputedStyle(c).backgroundColor)]);
    });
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
      await name.focus();
      await p.keyboard.press('Space');
      await wait(p, 600);
      show('T Space on the name', await dialogs(p));
      await closeAll(p);
    });
    await step('T phone link', async () => {
      await go(p, '/registry/customers');
      const a = p.locator('main table tbody tr').first().locator('a[href^="tel:"]');
      show('T tel link', (await a.count()) ? await a.first().evaluate((e) => `${e.getAttribute('href')} title ${e.title}`) : 'no link in row 1');
    });
    await step('S suppliers', () => rowCells(p, 'S', '/registry/suppliers', 'AgroKimya MMC'));
    await step('L landowners', () => rowCells(p, 'L', '/registry/landowners', 'Quba Bələdiyyəsi'));
    await step('L detail text', async () => {
      await go(p, '/registry/landowners');
      await clickAt(p, p.locator('main table tbody tr').first().locator('td').nth(1), 0.5, 0.5);
      show('L detail', await p.evaluate(() => document.querySelector('[role=dialog]')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean)));
      await closeAll(p);
    });
  } else {
    await step('C customers', () => cardClicks(p, 'C', '/registry/customers', 'Bakı Marketləri ASC', true));
    await step('L landowners', () => cardClicks(p, 'L', '/registry/landowners', 'Quba Bələdiyyəsi', true));
  }
  await step('A all farms (sahib)', async () => {
    await allFarms(p);
    if (!phone) await rowCells(p, 'A', '/registry/suppliers', 'AgroKimya MMC');
    else await cardClicks(p, 'A', '/registry/suppliers', 'AgroKimya MMC', false);
  });
  for (const [tag, email, path, text] of [
    ['R Viewer', 'baxis@shoomla.az', '/registry/customers', 'Bakı Marketləri ASC'],
    ['M Mühasib', 'muhasib@shoomla.az', '/registry/customers', 'Bakı Marketləri ASC'],
    ['K teskilat (Bütün bağlar)', 'teskilat@shoomla.az', '/registry/customers', ''],
    ['Z sezon (partial owner)', 'sezon@shoomla.az', '/registry/customers', ''],
    ['Y yeni (empty orchard)', 'yeni@shoomla.az', '/registry/customers', ''],
  ]) {
    await step(tag, async () => {
      const r = await openApp(browser, '/', width, 900, email);
      await go(r, path);
      show(`${tag} main`, (await r.locator('main').innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 14));
      const has = phone ? await r.locator('main ul > li').count() : await r.locator('main table tbody tr').count();
      if (!has) { show(`${tag} rows`, 0); await r.context().close(); return; }
      const first = text || (phone ? (await r.locator('main ul > li').first().innerText()).split('\n')[0] : (await r.locator('main table tbody tr').first().locator('td').first().innerText()).trim());
      if (!phone) await rowCells(r, tag, path, first);
      else await cardClicks(r, tag, path, first, false);
      await r.context().close();
    });
  }
} finally {
  await browser.close();
}
