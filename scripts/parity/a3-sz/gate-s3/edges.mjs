// Gate A3-SZ S3 (round 1): edge set of the sort modal on the prototype or the app.
// E1 «Yığım bitdi» alone (toast), E2 double click on the toggle, E3 hover of row and buttons, E4 one side of the window
// cleared (row text and colour), E5 Tab order from open. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s3/edges.mjs [proto|app] [width]
import { chromium, open, show } from '../gate-s1/lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const rowsOf = (p) =>
  p.locator(side === 'app' ? '[data-season-sort-row]' : '.agri-row').filter({ hasText: /davam edir|bitdi|pəncərə/ });
const fuji = (p) => rowsOf(p).filter({ hasText: 'Fuji' }).first();
const rowCells = (loc) =>
  loc.evaluate((r) => [...r.children].map((c) => `${c.innerText.trim()} ${getComputedStyle(c).color}`));
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('div, li, span')]
      .filter((e) => e.getClientRects().length && /^(Yığım pəncərəsi yeniləndi|Yadda saxlanıldı)$/.test(e.innerText.trim()) && e.children.length < 3)
      .map((e) => e.innerText.trim()),
  );
const dialogButtons = (p) =>
  p.evaluate(() => {
    const card = document.querySelector('[role="dialog"]') ?? [...document.querySelectorAll('div')].find((e) => e.style.maxWidth === '440px' && e.getClientRects().length);
    return card ? [...card.querySelectorAll('button')].map((b) => b.innerText.trim()) : null;
  });
const style = (loc, props) => loc.evaluate((e, props) => { const c = getComputedStyle(e); return props.map((k) => c[k]).join(' / '); }, props);

try {
  const p = await open(browser, side, width);
  const puts = [];
  p.on('request', (r) => { if (r.method() === 'PUT') puts.push(new URL(r.url()).pathname.replace(/^.*\/v1/, '') + ' ' + r.postData()); });
  await p.getByRole('button', { name: /İdarə et/ }).first().click();
  await p.waitForTimeout(600);
  // E3 row hover
  const row = fuji(p);
  show('E3 row bg / cursor before hover', await style(row, ['backgroundColor', 'cursor']));
  await row.hover();
  await p.waitForTimeout(200);
  show('E3 row bg on hover', await style(row, ['backgroundColor']));
  await row.click();
  await p.waitForTimeout(500);
  show('E5 focus on open', await p.evaluate(() => { const a = document.activeElement; return `${a.tagName} ${a.type ?? ''} ${(a.innerText || a.value || '').trim().slice(0, 30)}`; }));
  const tabs = [];
  for (let i = 0; i < 5; i++) {
    await p.keyboard.press('Tab');
    tabs.push(await p.evaluate(() => { const a = document.activeElement; return `${a.tagName} ${(a.innerText || a.value || '').trim().slice(0, 25)}`; }));
  }
  show('E5 Tab order', tabs);
  for (const name of ['Bağla', 'Yığım bitdi', 'Maya izahatına bax ›']) {
    const b = p.getByRole('button', { name, exact: true }).last();
    const before = await style(b, ['backgroundColor', 'filter', 'color']);
    await b.hover();
    await p.waitForTimeout(250);
    show(`E3 hover ${name}`, { before, hover: await style(b, ['backgroundColor', 'filter', 'color']) });
  }
  // E1 «Yığım bitdi» alone
  await p.waitForTimeout(4500);
  await p.getByRole('button', { name: 'Yığım bitdi', exact: true }).click();
  await p.waitForTimeout(500);
  show('E1 after Yığım bitdi', { toasts: await toasts(p), buttons: await dialogButtons(p), row: await rowCells(fuji(p)) });
  // E2 double click on «Geri al»
  await p.getByRole('button', { name: 'Geri al', exact: true }).dblclick();
  await p.waitForTimeout(1200);
  show('E2 after dblclick Geri al', { buttons: await dialogButtons(p), row: (await rowCells(fuji(p)))[2], puts });
  // E4 one side cleared
  const to = p.locator('input[type="date"]').nth(1);
  await to.fill('');
  await to.dispatchEvent('change');
  await p.waitForTimeout(900);
  show('E4 to cleared', { inputs: await p.locator('input[type="date"]').evaluateAll((els) => els.map((e) => e.value)), row: await rowCells(fuji(p)) });
} finally {
  await browser.close();
}
