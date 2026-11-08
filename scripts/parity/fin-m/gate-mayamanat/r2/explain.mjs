// Gate finance-maya-whole-manat round 2: regression check of the Xərc-izahat money cells (outside the slice: qəpik on
// both sides, P:12622-12690 `fmt` without Math.round; app MayaExplain.tsx `formatMoney`). Opens Alma kvartal 1, clicks
// its first sort row (Golden), then prints every visible leaf text with «₼» inside the «Xərc-izahat — qeyd-qeyd» box
// ([nb] U+00A0, [minus] U+2212), first 40.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/fin-m/gate-mayamanat/r2/explain.mjs <proto|app> [width]
import { chromium, show, openProto } from '../../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  let p;
  let row;
  if (side === 'proto') {
    p = await openProto(browser, width, { noNav: true });
    p.on('dialog', (d) => d.dismiss());
    await protoNav(p, width, 'Maliyyə');
    await p.getByText('Maya', { exact: true }).last().click();
    await p.waitForTimeout(1500);
    row = p.locator('.agri-row').filter({ hasText: /kvartal/ }).filter({ hasText: /[▼▲]/ }).first();
  } else {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    p = await context.newPage();
    await p.goto('http://localhost:5173/finance?tab=cost-price');
    await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(1500);
    row = p.locator('button[aria-expanded][aria-label*="vartal"]').first();
  }
  await row.click();
  await p.waitForTimeout(400);
  await p.locator('tbody tr').filter({ hasText: 'Golden' }).first().click();
  await p.waitForTimeout(1500);
  show('explain', await p.evaluate(() => {
    const mark = (s) => s.replace(/ /g, '[nb]').replace(/−/g, '[minus]');
    const title = [...document.querySelectorAll('div, span, h2, h3')].find((e) => e.offsetParent && /^Xərc-izahat — qeyd-qeyd$/.test(e.textContent.trim()));
    if (!title) return null;
    let box = title;
    while (box.parentElement && !/₼/.test(box.textContent.replace(title.textContent, ''))) box = box.parentElement;
    for (let i = 0; i < 2 && box.parentElement; i++) box = box.parentElement;
    return [...box.querySelectorAll('*')].filter((e) => e.offsetParent && /₼/.test(e.textContent) && ![...e.children].some((c) => /₼/.test(c.textContent))).slice(0, 40).map((e) => mark(e.textContent.trim().replace(/\s+/g, ' ')));
  }));
} finally {
  await browser.close();
}
