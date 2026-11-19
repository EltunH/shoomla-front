// S3 group FC, slice FC4: weights in tons from 1 000 kq on the app's lot and load screens on http://localhost:5173
// (docs/inventory/drafts/finance-weights-tons-fc4.md W-1 .. W-14). MSW state lives per page load.
// Usage: node scripts/parity/s3-fc/fc4-app.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const rowCells = (p, docNo) =>
  p.evaluate((doc) => {
    const btn = [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? '').includes(doc) || b.innerText.trim() === doc);
    const tr = btn?.closest('tr');
    return tr ? [...tr.querySelectorAll('td')].map((td) => td.innerText.replace(/ /g, ' ').replace(/\n/g, ' ').trim()) : null;
  }, docNo);
const dialogLines = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    return d ? d.innerText.replace(/ /g, ' ').split('\n').map((x) => x.trim()).filter(Boolean) : null;
  });
const scroll = (p) => p.evaluate(() => document.documentElement.scrollWidth);

try {
  await step('W-1/W-2 lots', async () => {
    const p = await openApp(browser, '/finance?tab=storage-lots', width);
    await wait(p, 1200);
    show('W-1/W-2 LT-002 row', await rowCells(p, 'LT-002'));
    show('W-1/W-2 LT-001 row', await rowCells(p, 'LT-001'));
    show('W-1 scrollWidth', await scroll(p));
    await p.getByRole('button', { name: /LT-002/ }).first().click();
    await wait(p, 1200);
    const lines = await dialogLines(p);
    show('W-3/W-4 card QALIQ', lines?.filter((x) => /QALIQ|satılıb|^1,5 t$|^1 500 kq|İstehsal|kq ×/.test(x)));
    const box = await p.getByRole('dialog').last().boundingBox();
    show('W-3 card box', `${Math.round(box.width)}x${Math.round(box.height)}`);
    // W-12 lot chip through «+ Xərc əlavə et».
    await p.getByRole('button', { name: '+ Xərc əlavə et' }).first().click();
    await wait(p, 1500);
    show('W-12 lot chip', (await dialogLines(p))?.filter((x) => /^LT-00\d · /.test(x)));
    await p.context().close();
  });

  await step('W-8 lot form', async () => {
    const p = await openApp(browser, '/finance?tab=storage-lots', width);
    await wait(p, 1200);
    await p.getByRole('button', { name: 'Yeni lot' }).first().click();
    await wait(p, 900);
    const form = p.getByRole('dialog').last();
    await form.getByRole('combobox', { name: /^Məhsul/ }).first().selectOption('Alma');
    await wait(p, 600);
    const variety = form.getByRole('combobox', { name: /1-ci sətir: sort/ });
    await variety.click();
    await wait(p, 300);
    await form.getByRole('option', { name: 'Fuji' }).first().click();
    await wait(p, 600);
    const kg = form.getByRole('textbox', { name: /1-ci sətir: kq/ });
    for (const v of ['2,5', '999', '999,994', '1000', '1500', '1234,567', '999999']) {
      await kg.fill(v);
      await wait(p, 1300);
      show(`W-8 ${v}`, (await dialogLines(p))?.find((x) => x.startsWith('Cəmi:')) ?? null);
    }
    show('W-8 scrollWidth', await scroll(p));
    await p.context().close();
  });

  await step('W-10 shipments', async () => {
    const p = await openApp(browser, '/finance?tab=shipments', width);
    await wait(p, 1200);
    for (const doc of ['GS-002', 'GS-001', 'GS-004']) show(`W-10 ${doc} row`, await rowCells(p, doc));
    show('W-10 scrollWidth', await scroll(p));
    await p.getByRole('button', { name: /GS-002/ }).first().click();
    await wait(p, 1200);
    show('W-11 card rows', (await dialogLines(p))?.filter((x) => /kq ×|SATIŞ|kq$|t$/.test(x)).slice(0, 8));
    await p.getByRole('button', { name: /Xərc əlavə et/ }).first().click();
    await wait(p, 1500);
    show('W-12 load chip', (await dialogLines(p))?.filter((x) => /^GS-00\d · /.test(x)));
    await p.context().close();
  });

  await step('W-14 readers', async () => {
    const p = await openApp(browser, '/finance', width);
    await wait(p, 1200);
    await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
    await wait(p, 900);
    const d = p.getByRole('dialog', { name: 'Yeni gəlir' });
    await d.getByRole('combobox', { name: /^Məhsul & sort/ }).fill('Golden');
    await wait(p, 400);
    await p.getByRole('option', { name: /^Golden — Alma/ }).first().click();
    await wait(p, 1200);
    show('W-14 stock line', (await dialogLines(p))?.find((x) => x.startsWith('Bu sezon:')) ?? null);
    await d.getByRole('switch', { name: /Lotdan götür/ }).click().catch(() => {});
    await wait(p, 900);
    show('W-14 lot options', await d.getByRole('combobox', { name: 'Lot — sətir 1' }).locator('option').evaluateAll((o) => o.map((x) => x.textContent.replace(/ /g, ' '))).catch((e) => String(e).split('\n')[0]));
    await p.context().close();
  });
} finally {
  await browser.close();
}
