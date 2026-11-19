// S3 group AU step 1, slice AU1 (audit AR-07, AR-08): which part of a party row / phone card opens the detail in the
// prototype. Sahib on Quba Bağı (owner data), Müştərilər and Torpaq sahibləri; Mühasib test@ for the read-only list.
// Map: wiki/prototype/Registry Parties Logic.md §2. Nothing is saved (dialogs opened and closed only).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-au/au1-proto.mjs [width]
import { chromium, openAs, LOGINS, show, wait, step, dialog, goReg, closeDialog, mainLines } from './au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const browser = await chromium.launch();

/** Click inside an element at a fraction of its box (so a link inside the cell is missed). */
async function clickAt(p, locator, fx = 0.95, fy = 0.5) {
  const b = await locator.boundingBox();
  if (!b) return 'no box';
  await p.mouse.click(b.x + b.width * fx, b.y + b.height * fy);
  await wait(p, 500);
  return `${Math.round(b.width)}x${Math.round(b.height)}`;
}
const after = async (p) => {
  const d = await dialog(p);
  const head = (await mainLines(p, 2)).join(' / ');
  return { dialog: d ? d.text.slice(0, 3) : null, head };
};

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
        // the phone cell holds a tel: link: click its far end (the td padding), not the link
        const box = await clickAt(p, td, i === 2 ? 0.97 : 0.9, 0.15);
        show(`T click cell ${i} «${label}» ${box}`, await after(p));
        if (await dialog(p)) await closeDialog(p);
        if (!(await mainLines(p, 1)).join('').includes('Müştərilər')) { await goReg(p, width, 'Müştərilər'); }
      }
    });
    await step('T row hover', async () => {
      const row = p.locator('main table tbody tr').nth(1);
      await row.hover(); await wait(p, 300);
      show('T row hover bg', await row.evaluate((r) => getComputedStyle(r).backgroundColor));
    });
  } else {
    await step('C cards', async () => {
      const cards = p.locator('main div[style*="cursor: pointer"][style*="flex-direction: column"]');
      show('C cards', { count: await cards.count(), first: (await cards.first().innerText()).split('\n') });
      const card = cards.first();
      for (const [tag, fx, fy] of [['name', 0.1, 0.12], ['sub line', 0.3, 0.35], ['balance (right)', 0.93, 0.15], ['status pill', 0.12, 0.8], ['empty middle of the bottom row', 0.5, 0.8]]) {
        const box = await clickAt(p, card, fx, fy);
        show(`C click ${tag} ${box}`, await after(p));
        if (await dialog(p)) await closeDialog(p);
      }
      await card.locator('button', { hasText: 'Redaktə' }).click(); await wait(p, 500);
      show('C Redaktə', await after(p));
      await closeDialog(p);
    });
  }

  await step('L landowner', async () => {
    await goReg(p, width, 'Torpaq sahibləri');
    if (!phone) {
      const row = p.locator('main table tbody tr').first();
      show('L row', await row.evaluate((r) => [...r.cells].map((c) => c.innerText.trim().slice(0, 30))));
      await clickAt(p, row.locator('td').nth(1), 0.5, 0.5);
    } else {
      const card = p.locator('main div[style*="cursor: pointer"][style*="flex-direction: column"]').first();
      show('L card', (await card.innerText()).split('\n'));
      await clickAt(p, card, 0.5, 0.15);
    }
    show('L landowner detail', await dialog(p));
    await closeDialog(p);
  });
  await p.context().close();

  await step('R Mühasib', async () => {
    const q = await openAs(browser, width, LOGINS.muhasib);
    await goReg(q, width, 'Müştərilər');
    if (!phone) {
      const row = q.locator('main table tbody tr').first();
      show('R row cells', await row.evaluate((r) => [...r.cells].map((c) => c.innerText.trim().slice(0, 30))));
      await clickAt(q, row.locator('td').nth(1), 0.5, 0.5);
    } else {
      const card = q.locator('main div[style*="cursor: pointer"][style*="flex-direction: column"]').first();
      show('R card', (await card.innerText()).split('\n'));
      await clickAt(q, card, 0.5, 0.35);
    }
    show('R Mühasib detail', await dialog(q));
    await q.context().close();
  });
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
