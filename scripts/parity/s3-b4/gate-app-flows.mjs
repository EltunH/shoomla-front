// S3 B4 gate round 1 (app): controls that read the changed figures — the bulk price dialog against the banner, a
// price set (strip, banner, Yararsız line after), Ziyan «Material» from stock twice with the same reason and date
// (merge), a Ziyan with only a description, a Ziyan from a kvartal's field, search and category with the new lines.
// Usage: node scripts/parity/s3-b4/gate-app-flows.mjs [width] [part: all|price|ziyan|filter|noMoney]
import { chromium, login, show, figures, groupLines, bodies, gate } from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();

const dialogRows = (p) =>
  p.getByRole('dialog').last().evaluate((d) => [...d.querySelectorAll('li')].map((li) => li.innerText.replace(/\n/g, ' · ')));

if (part === 'all' || part === 'price') {
  const p = await login(browser, { width });
  show('P0 before', await figures(p));
  await p.getByRole('button', { name: 'Toplu qiymət ver' }).click();
  await p.waitForTimeout(800);
  const rows = await dialogRows(p);
  show('P1 dialog rows (banner says the count above)', { n: rows.length, rows });
  // Price the first row; read the strip / banner / lines after.
  const first = p.getByRole('dialog').last().locator('input').first();
  await first.fill('7');
  await p.getByRole('button', { name: 'Qiymətləri yadda saxla' }).click();
  await p.waitForTimeout(1500);
  show('P2 after one price', await figures(p));
  show('P2 Yararsız', await groupLines(p, 'Yararsız'));
  // Price every remaining row of the dialog.
  await p.getByRole('button', { name: 'Toplu qiymət ver' }).click().catch(() => {});
  await p.waitForTimeout(800);
  const rest = await dialogRows(p).catch(() => []);
  show('P3 dialog rows left', rest);
  const inputs = p.getByRole('dialog').last().locator('input');
  for (let i = 0; i < (await inputs.count()); i++) await inputs.nth(i).fill('3');
  await p.getByRole('button', { name: 'Qiymətləri yadda saxla' }).click().catch(() => {});
  await p.waitForTimeout(1500);
  show('P4 after pricing every dialog row', await figures(p));
  show('P4 Yararsız', await groupLines(p, 'Yararsız'));
  const b = await bodies(p);
  show('P4 summary', Object.entries(b).filter(([k]) => k.includes('summary')).map(([k, v]) => [k, v.data?.unpricedBatchCount, v.data?.pricelessCount]));
  await p.context().close();
}

// In-app navigation: a reload would reset the MSW in-memory db.
async function nav(p, path) {
  await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(800);
}

async function ziyan(p, { qty, reason, desc, kvartal, material }) {
  await nav(p, '/finance?tab=write-offs');
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: 'Yeni qeyd' }).click();
  await p.waitForTimeout(500);
  const d = p.getByRole('dialog', { name: 'Ziyan qeydi' });
  await d.getByRole('combobox', { name: 'Kateqoriya' }).selectOption('MATERIAL');
  await p.waitForTimeout(400);
  if (kvartal) {
    await d.getByRole('combobox', { name: /^Kvartal/ }).click();
    await p.waitForTimeout(300);
    await p.getByRole('option', { name: kvartal }).first().click();
    await p.waitForTimeout(600);
  }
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
  if (await descBox.count()) await descBox.fill(desc ?? 'gate test');
  await d.getByRole('button', { name: 'Qeyd et' }).click();
  await p.waitForTimeout(1500);
  const open = await d.count();
  const err = open ? await d.innerText() : null;
  await nav(p, '/materials');
  await p.waitForTimeout(800);
  return { dialogStillOpen: open, err: err?.split('\n').slice(-12) };
}

if (part === 'all' || part === 'ziyan') {
  const p = await login(browser, { width });
  show('Z1 stock Ziyan Sınıb 5', await ziyan(p, { qty: '5', reason: 'Sınıb', material: /^Parsinka/ }));
  show('Z1 Yararsız', await groupLines(p, 'Yararsız'));
  show('Z1 figures', await figures(p));
  show('Z2 same reason again 3', await ziyan(p, { qty: '3', reason: 'Sınıb', material: /^Parsinka/ }));
  show('Z2 Yararsız (same place merges in the prototype)', await groupLines(p, 'Yararsız'));
  show('Z3 no reason, description only', await ziyan(p, { qty: '2', reason: '', desc: 'Yalnız təsvir', material: /^Parsinka/ }));
  show('Z3 Yararsız', await groupLines(p, 'Yararsız'));
  show('Z4 field Ziyan Tros 5 (kvartal)', await ziyan(p, { qty: '5', reason: 'Sel', material: /^Tros/, kvartal: /^Alma bağı · 1-ci/ }));
  show('Z4 Yararsız (prototype: «Ziyan — Sel · date · sahə: kvartal»)', await groupLines(p, 'Yararsız'));
  show('Z4 figures', await figures(p));
  // Search on the new label parts and the merged price; category filter.
  const search = p.getByLabel('Materiallarda axtar');
  for (const q of ['ziyan', 'anbar', 'sınıb', '—', 'yolda']) {
    await search.fill(q);
    await search.press('Enter');
    await p.waitForTimeout(600);
    show(`S «${q}»`, { y: await groupLines(p, 'Yararsız'), a: (await groupLines(p, 'Anbarda'))?.out?.filter((x) => x.startsWith('ROW')) });
  }
  await search.fill('');
  await search.press('Enter');
  await p.waitForTimeout(400);
  for (const cat of ['İnventar', 'Gübrə-dərman', 'Ting']) {
    await p.getByRole('button', { name: new RegExp(`^${cat}`) }).first().click();
    await p.waitForTimeout(600);
    show(`C ${cat}`, { f: await figures(p), y: await groupLines(p, 'Yararsız') });
    await p.getByRole('button', { name: new RegExp(`^${cat}`) }).first().click();
    await p.waitForTimeout(400);
  }
  // Disposals failing: the view's error state.
  await gate(p, [{ match: 'stock-disposals', method: 'GET', fail: 500 }]);
  await p.reload();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1500);
  show('F disposals 500', (await p.locator('main').innerText()).split('\n').filter(Boolean).slice(0, 12));
  await p.context().close();
}

if (part === 'all' || part === 'noMoney') {
  // Operator (no money): what the summary and disposals answers carry.
  const p = await login(browser, { width, email: 'operator@shoomla.az' });
  const b = await bodies(p);
  show('N operator summary', Object.entries(b).filter(([k]) => k.includes('summary')).map(([k, v]) => [k, { valueInStock: v.data?.valueInStock, priced: v.data?.pricedBatchCount, unpriced: v.data?.unpricedBatchCount, priceless: v.data?.pricelessCount }]));
  show('N operator disposals', Object.entries(b).filter(([k]) => k.includes('disposals')).map(([k, v]) => [k, (v.data ?? v.items ?? []).map((d) => ({ id: d.id, value: d.value, unitPrice: d.unitPrice }))]));
  await p.context().close();
}
await browser.close();
