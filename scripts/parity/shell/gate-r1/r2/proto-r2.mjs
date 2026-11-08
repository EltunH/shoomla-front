// Gate R1 round 2 (registry-party-r1) prototype side, owner data: the header hit area at the four inner corners (G-1),
// the link hover filter (G-9), the Kassa cards after the link and after a reload (G-10), and the party pickers that
// read the list order changed by G-6: Registry Təchizatçılar / Torpaq sahibləri rows vs the Məsrəf «Tərəf» list on
// QA-SEZON (three landowners created out of name order) and on Quba Bağı.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/shell/gate-r1/r2/proto-r2.mjs
import { chromium, openFin, finTab, show } from '../../../fin-a/lib.mjs';

const browser = await chromium.launch();
const names = (p) => p.locator('main table tbody tr td:first-child').allInnerTexts();
const labels = (p) => p.locator('main table thead th').allInnerTexts();
async function reg(p, tab, nav = true) {
  if (nav) { await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await p.waitForTimeout(800); }
  await p.locator('aside div', { hasText: new RegExp(`^${tab}$`) }).last().click();
  await p.waitForTimeout(700);
}
async function partyItems(p) {
  await p.locator('.agri-nav', { hasText: 'Maliyyə' }).click();
  await p.waitForTimeout(800);
  await finTab(p, 'Məsrəf');
  await p.getByRole('button', { name: 'Yeni məsrəf', exact: true }).last().click();
  await p.waitForTimeout(500);
  await p.locator('input[placeholder="təchizatçı axtar və ya yeni ad yaz…"]').first().click();
  await p.waitForTimeout(400);
  return p.evaluate(() => {
    const inp = document.querySelector('input[placeholder="təchizatçı axtar və ya yeni ad yaz…"]');
    const dd = [...inp.closest('[data-selbox]').querySelectorAll('div')].find((d) => getComputedStyle(d).position === 'absolute');
    return dd ? [...dd.children].map((k) => k.innerText.trim()).filter(Boolean) : null;
  });
}
const pressed = (p) =>
  p.evaluate(() => ({
    head: document.querySelector('main').innerText.split('\n').slice(0, 2),
    picked: [...document.querySelectorAll('main div')].filter((d) => /1\.5px solid/.test(d.getAttribute('style') || '') && d.style.cursor === 'pointer').map((d) => d.innerText.replace(/\n/g, ' | ')),
  }));

try {
  for (const farm of process.env.SKIP_K ? [] : ['QA-SEZON', 'Quba Bağı']) {
    const p = await openFin(browser, 1280, { farm, noNav: false });
    await reg(p, 'Təchizatçılar');
    show(`K ${farm} registry suppliers`, await names(p));
    await reg(p, 'Torpaq sahibləri', false);
    show(`K ${farm} registry landowners`, await names(p));
    show(`K ${farm} Məsrəf Tərəf items`, await partyItems(p));
    await p.context().close();
  }

  const q = await openFin(browser, 1280, { farm: 'Quba Bağı' });
  await reg(q, 'Müştərilər');
  // G-1: four inner corners of th 0 and the Balans th.
  for (const i of [0, 6]) {
    const b = await q.locator('main table thead th').nth(i).boundingBox();
    const seq = [];
    for (const [x, y] of [[b.x + 2, b.y + 2], [b.x + b.width - 2, b.y + b.height - 2], [b.x + b.width - 2, b.y + 2], [b.x + 2, b.y + b.height - 2]]) {
      await q.mouse.click(x, y); await q.waitForTimeout(200); seq.push((await labels(q))[i]);
    }
    show(`G1 th ${i}`, { box: `${Math.round(b.width)}x${Math.round(b.height)}`, seq });
    await q.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await q.waitForTimeout(200);
    await q.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await q.waitForTimeout(200);
  }
  // G-9: hover filter.
  const link = q.locator('main table tbody button[title^="Kassa"]').first();
  const f0 = await link.evaluate((e) => getComputedStyle(e).filter);
  await link.hover(); await q.waitForTimeout(250);
  show('G9 table link filter', { before: f0, hover: await link.evaluate((e) => getComputedStyle(e).filter) });
  await q.mouse.move(5, 5);
  await q.locator('main table tbody tr').first().locator('td').first().click(); await q.waitForTimeout(400);
  const dl = q.locator('button[title="Kassa & Balanslara keç"]');
  const d0 = await dl.evaluate((e) => getComputedStyle(e).filter);
  await dl.hover(); await q.waitForTimeout(250);
  show('G9 detail link filter', { before: d0, hover: await dl.evaluate((e) => getComputedStyle(e).filter) });
  // G-10: link, reload, pick another card, reload.
  await dl.click(); await q.waitForTimeout(900);
  show('L1 after detail link', await pressed(q));
  await q.reload(); await q.waitForTimeout(2500);
  show('L2 after reload', { url: q.url(), main: await q.locator('main').count(), body: (await q.locator('body').innerText()).split('\n').slice(0, 4) });
  await q.context().close();
} catch (e) {
  console.log('ERR', e.message.slice(0, 700));
}
await browser.close();
