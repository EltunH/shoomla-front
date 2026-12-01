// Gate BG1b round 1, checker F: registry-party-open-au1.md on the prototype (owner data). Which part of a party row /
// phone card opens the detail, cursor per cell, row hover, double click, «Redaktə», Torpaq sahibləri, Mühasib test@.
// Nothing saved. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg1b/F-au1-proto.mjs [width]
import { openAs, LOGINS, show, wait, step, dialog, goReg, closeDialog, mainLines } from '../../s3-au/au-lib.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;

async function clickAt(p, locator, fx = 0.95, fy = 0.5, clickCount = 1) {
  const b = await locator.boundingBox();
  if (!b) return 'no box';
  await p.mouse.click(b.x + b.width * fx, b.y + b.height * fy, { clickCount });
  await wait(p, 500);
  return `${Math.round(b.width)}x${Math.round(b.height)}`;
}
const after = async (p) => {
  const d = await dialog(p);
  return { dialog: d ? d.text.slice(0, 3) : null, count: await p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => { const c = getComputedStyle(d); return c.position === 'fixed' && /rgba\(15, 23, 42, 0\.(3|4|5)\d*\)/.test(c.backgroundColor); }).length) };
};
const cards = (p) => p.locator('main div[style*="cursor: pointer"][style*="flex-direction: column"]');

const browser = await launchLocked();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  await goReg(p, width, 'Müştərilər');
  if (!phone) {
    await step('T cells', async () => {
      const row = p.locator('main table tbody tr').first();
      show('T row 1 cells', await row.evaluate((r) => [...r.cells].map((c) => `${c.innerText.trim().slice(0, 30)}|cursor ${getComputedStyle(c).cursor}`)));
      const n = await row.locator('td').count();
      for (let i = 0; i < n; i += 1) {
        const td = row.locator('td').nth(i);
        const label = (await td.innerText()).trim().slice(0, 24);
        const box = await clickAt(p, td, i === 2 ? 0.97 : 0.9, 0.15);
        show(`T click cell ${i} «${label}» ${box}`, await after(p));
        if (await dialog(p)) await closeDialog(p);
      }
    });
    await step('T double click', async () => {
      const td = p.locator('main table tbody tr').first().locator('td').nth(3);
      await clickAt(p, td, 0.5, 0.5, 2);
      show('T double click', await after(p));
      if (await dialog(p)) await closeDialog(p);
    });
    await step('T row hover', async () => {
      const row = p.locator('main table tbody tr').nth(1);
      await row.hover(); await wait(p, 300);
      show('T row hover bg', await row.evaluate((r) => getComputedStyle(r).backgroundColor));
    });
    await step('T tabindex', async () => {
      show('T row focusables', await p.locator('main table tbody tr').first().evaluate((r) => [...r.querySelectorAll('a,button,input,[tabindex]')].map((e) => `${e.tagName}|${e.innerText?.trim().slice(0, 20) ?? ''}|${e.getAttribute('href') ?? ''}`)));
    });
  } else {
    await step('C cards', async () => {
      show('C cards', { count: await cards(p).count(), first: (await cards(p).first().innerText()).split('\n') });
      const card = cards(p).first();
      show('C card cursor', await card.evaluate((c) => getComputedStyle(c).cursor));
      for (const [tag, fx, fy] of [['name', 0.1, 0.12], ['sub line', 0.3, 0.35], ['balance (right)', 0.93, 0.15], ['status pill', 0.12, 0.8], ['empty middle of the bottom row', 0.5, 0.8]]) {
        const box = await clickAt(p, card, fx, fy);
        show(`C click ${tag} ${box}`, await after(p));
        if (await dialog(p)) await closeDialog(p);
      }
      await card.locator('button', { hasText: 'Redaktə' }).click(); await wait(p, 500);
      show('C Redaktə', await after(p));
      await closeDialog(p);
      await clickAt(p, card, 0.5, 0.35, 2);
      show('C double click', await after(p));
      if (await dialog(p)) await closeDialog(p);
    });
  }
  await step('L landowner', async () => {
    await goReg(p, width, 'Torpaq sahibləri');
    if (!phone) {
      const row = p.locator('main table tbody tr').first();
      show('L row', await row.evaluate((r) => [...r.cells].map((c) => `${c.innerText.trim().slice(0, 30)}|cursor ${getComputedStyle(c).cursor}`)));
      await clickAt(p, row.locator('td').nth(1), 0.5, 0.5);
    } else {
      show('L card', (await cards(p).first().innerText()).split('\n'));
      await clickAt(p, cards(p).first(), 0.5, 0.15);
    }
    show('L landowner detail', await dialog(p));
    await closeDialog(p);
  });
  await p.context().close();
  await step('R Mühasib', async () => {
    const q = await openAs(browser, width, LOGINS.muhasib);
    await goReg(q, width, 'Müştərilər');
    show('R main', (await mainLines(q, 12)));
    if (!phone) {
      const row = q.locator('main table tbody tr').first();
      show('R row cells', await row.evaluate((r) => [...r.cells].map((c) => `${c.innerText.trim().slice(0, 30)}|cursor ${getComputedStyle(c).cursor}`)));
      await clickAt(q, row.locator('td').nth(1), 0.5, 0.5);
    } else {
      show('R card', (await cards(q).first().innerText()).split('\n'));
      await clickAt(q, cards(q).first(), 0.5, 0.35);
    }
    show('R Mühasib detail', await dialog(q));
    await q.context().close();
  });
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
