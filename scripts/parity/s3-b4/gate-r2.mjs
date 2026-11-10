// S3 B4 gate round 2 (app): re-checks of the round 1 fixes and the controls that read the changed data.
//   empty  — price every «Toplu qiymət ver» row, then open the dialog again (banner still counts the field rows, G-1)
//   order  — Ziyan «Material» from stock with a business date before the seed move «Yolda qırıldı» (2026-04-20), then a
//            second one dated between them; Yararsız line order after each (G-5; prototype: moves by date, then Ziyan in
//            insert order, P:7506-7516, P:13866)
//   lines  — the Yararsız lines measured at the given width after two same-day Ziyan (G-2, no merge) + scroll width
// Usage: node scripts/parity/s3-b4/gate-r2.mjs [width] [part: all|empty|order|lines]
import { chromium, login, show, figures, groupLines } from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();

const dialogText = (p) =>
  p.getByRole('dialog').last().evaluate((d) => ({
    rows: [...d.querySelectorAll('li')].map((li) => li.innerText.replace(/\n/g, ' · ')),
    text: d.innerText.split('\n').filter(Boolean),
    saveDisabled: [...d.querySelectorAll('button')].find((b) => /yadda saxla/i.test(b.innerText))?.disabled ?? null,
  }));

async function nav(p, path) {
  await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(800);
}

async function ziyan(p, { qty, reason, date, material = /^Parsinka/ }) {
  await nav(p, '/finance?tab=write-offs');
  await p.getByRole('button', { name: 'Yeni qeyd' }).click();
  await p.waitForTimeout(500);
  const d = p.getByRole('dialog', { name: 'Ziyan qeydi' });
  if (date) await d.locator('input[type=date]').fill(date);
  await d.getByRole('combobox', { name: 'Kateqoriya' }).selectOption('MATERIAL');
  await p.waitForTimeout(400);
  await d.getByRole('combobox', { name: /^Material/ }).click();
  await p.waitForTimeout(300);
  await p.getByRole('option', { name: material }).first().click();
  await p.waitForTimeout(600);
  const q = d.getByRole('textbox', { name: /^Miqdar/ });
  await q.fill(qty);
  await q.press('Tab');
  await p.waitForTimeout(800);
  if (reason) await d.getByRole('textbox', { name: /^Səbəb/ }).fill(reason);
  const descBox = d.getByRole('textbox', { name: /^Nə zərər/ });
  if (await descBox.count()) await descBox.fill('gate r2');
  await d.getByRole('button', { name: 'Qeyd et' }).click();
  await p.waitForTimeout(1500);
  const open = await d.count();
  const err = open ? (await d.innerText()).split('\n').slice(-8) : null;
  await nav(p, '/materials');
  return { dialogStillOpen: open, err };
}

if (part === 'all' || part === 'empty') {
  const p = await login(browser, { width });
  show('E0 before', await figures(p));
  await p.getByRole('button', { name: 'Toplu qiymət ver' }).click();
  await p.waitForTimeout(800);
  const first = await dialogText(p);
  show('E1 dialog', first.rows);
  const inputs = p.getByRole('dialog').last().locator('input');
  for (let i = 0; i < (await inputs.count()); i++) await inputs.nth(i).fill('3');
  await p.getByRole('button', { name: 'Qiymətləri yadda saxla' }).click();
  await p.waitForTimeout(1500);
  show('E2 after pricing every row', await figures(p));
  await p.getByRole('button', { name: 'Toplu qiymət ver' }).click();
  await p.waitForTimeout(1000);
  show('E3 dialog opened again from the banner', await dialogText(p));
  await p.context().close();
}

if (part === 'all' || part === 'order') {
  const p = await login(browser, { width });
  show('O0 Yararsız', (await groupLines(p, 'Yararsız'))?.out);
  show('O1 Ziyan dated 2026-01-15', await ziyan(p, { qty: '4', reason: 'Erkən', date: '2026-01-15' }));
  show('O1 Yararsız', (await groupLines(p, 'Yararsız'))?.out);
  show('O2 Ziyan today', await ziyan(p, { qty: '2', reason: 'Bugün' }));
  show('O3 Ziyan dated 2026-03-01 (entered last)', await ziyan(p, { qty: '1', reason: 'Mart', date: '2026-03-01' }));
  show('O3 Yararsız', (await groupLines(p, 'Yararsız'))?.out);
  show('O3 figures', await figures(p));
  await p.context().close();
}

if (part === 'all' || part === 'lines') {
  const p = await login(browser, { width });
  await ziyan(p, { qty: '5', reason: 'Sınıb' });
  await ziyan(p, { qty: '3', reason: 'Sınıb' });
  show('L1 Yararsız', await groupLines(p, 'Yararsız'));
  show('L1 figures', await figures(p));
  await p.context().close();
  const o = await login(browser, { width, email: 'operator@shoomla.az' });
  show('L2 operator Yararsız', await groupLines(o, 'Yararsız'));
  show('L2 operator figures', await figures(o));
  show('L2 operator placeholder', await o.getByLabel('Materiallarda axtar').getAttribute('placeholder'));
  await o.context().close();
}
await browser.close();
