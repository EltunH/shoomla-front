// S3 B5 (audit D-3, D-4, D-6): «Yeni gəlir» drawer stock line lot part, journal harvest warning, «Qəbul edən» list.
// Map: wiki/prototype/Finance Income Drawer Logic.md §2 (warning, «Qəbul edən»), §3 (stock line).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b5/proto.mjs [width] [stock|warn|recv|all]
import { chromium, openFin, modal, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (k) => part === 'all' || part === k;
const browser = await chromium.launch();

const body = (p) => p.locator('.agri-drawer-body');
const inp = (p, ph) => body(p).locator(`input[placeholder="${ph}"]`);
const ddItems = (p) =>
  p.evaluate(() => {
    const box = [...document.querySelectorAll('.agri-drawer-body [data-selbox] div')].find((d) => getComputedStyle(d).overflowY === 'auto');
    return box ? [...box.children].map((c) => c.innerText.trim()) : [];
  });
const ddPick = async (p, t) => {
  const got = await p.evaluate((t) => {
    const box = [...document.querySelectorAll('.agri-drawer-body [data-selbox] div')].find((d) => getComputedStyle(d).overflowY === 'auto');
    const c = box && [...box.children].find((x) => x.innerText.trim().startsWith(t));
    if (c) c.click();
    return c ? c.innerText.trim() : null;
  }, t);
  await p.waitForTimeout(400);
  return got;
};
async function openDrawer(p) {
  await p.getByRole('button', { name: /Yeni gəlir/ }).first().click();
  await p.waitForTimeout(600);
}
async function sorts(p) {
  await inp(p, 'sort axtar…').click();
  await p.waitForTimeout(300);
  return ddItems(p);
}
async function pickSort(p, label) {
  await inp(p, 'sort axtar…').click();
  await p.waitForTimeout(250);
  return ddPick(p, label);
}
/** Lines of the drawer that are the stock line, its amber lines and the yellow warning box. */
const watched = async (p) =>
  ((await modal(p))?.text ?? []).filter((x) => /^Bu sezon|ÇOXDUR|Jurnaldakı|Sərbəst yazılan|əkmə qeydi yoxdur/.test(x));
async function receivers(p) {
  const qb = inp(p, 'işçi axtar…');
  if (!(await qb.count())) return null;
  await qb.click();
  await p.waitForTimeout(300);
  const items = await ddItems(p);
  await p.keyboard.press('Escape');
  return items;
}

try {
  if (on('stock') || on('warn')) {
    const p = await openFin(browser, width, { tab: 'Gəlir' });
    await openDrawer(p);
    const items = (await sorts(p)).filter((x) => !x.startsWith('Digər'));
    show('S0 sorts', items);
    await p.keyboard.press('Escape');
    const qty = body(p).locator('input[placeholder="0"]');
    const price = body(p).locator('input[placeholder="0.00"]').first();
    for (const label of items) {
      const name = label.split(' · ')[0];
      await pickSort(p, name);
      // A pick box («Öz yığımı» / «Lotdan») may hide nothing; read the line before and after typing quantities.
      show(`S1 «${name}» no qty`, await watched(p));
      for (const q of ['1', '99999']) {
        await qty.fill(q);
        await price.fill('1');
        await p.waitForTimeout(350);
        show(`S1 «${name}» qty ${q}`, await watched(p));
      }
      await qty.fill('');
    }
    // D-4 edge: «Digər məhsul…» then «Xidmət / Digər gəlir» (map: computed also for the other kind).
    await pickSort(p, 'Digər məhsul');
    show('W1 Digər məhsul (sale)', await watched(p));
    await body(p).getByRole('button', { name: 'Xidmət / Digər gəlir' }).click();
    await p.waitForTimeout(300);
    show('W2 other kind, sortKey still Digər', await watched(p));
    await body(p).getByRole('button', { name: 'Məhsul satışı' }).click();
    await p.waitForTimeout(300);
    // Style of the stock line suffix and the warning box.
    await pickSort(p, 'Golden');
    const line = body(p).getByText(/^Bu sezon/).first();
    if (await line.count()) show('S2 stock line style', await line.evaluate((e) => { const c = getComputedStyle(e); return [c.fontSize, c.fontWeight, c.color]; }));
    await qty.fill('99999'); await price.fill('1'); await p.waitForTimeout(350);
    const jw = body(p).getByText(/^Jurnaldakı/).first();
    if (await jw.count()) show('W3 journal warning style', await jw.evaluate((e) => { const c = getComputedStyle(e); const b = e.parentElement; const bc = getComputedStyle(b); return [c.fontSize, c.color, bc.backgroundColor, bc.borderTopColor, bc.borderRadius, bc.padding]; }));
    await p.context().close();
  }

  if (on('recv')) {
    for (const farm of ['Quba Bağı', 'Şamaxı Bağı', 'QA-SEZON', 'Test']) {
      const p = await openFin(browser, width, { tab: 'Gəlir', farm });
      await openDrawer(p);
      show(`R ${farm} cash`, await receivers(p));
      await body(p).getByRole('button', { name: 'Nisyə (borc)' }).click();
      await p.waitForTimeout(250);
      show(`R ${farm} nisyə no beh`, await receivers(p));
      await body(p).locator('input[placeholder="0.00"]').nth(1).fill('5');
      await p.waitForTimeout(250);
      show(`R ${farm} nisyə beh 5`, await receivers(p));
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
