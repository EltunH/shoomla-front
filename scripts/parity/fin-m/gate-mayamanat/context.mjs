// Gate finance-maya-whole-manat, context outside the slice: the fruit card (fruit rows, the first fruit opened) and the
// «ümumi bağ xərci» unallocated notes, raw text (NBSP shown as «·», U+2212 as «MINUS»).
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/fin-m/gate-mayamanat/context.mjs <proto|app> [width] [quba|all]
import { chromium, show, openProto } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav, protoFarm } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const farm = process.argv[4] ?? 'quba';
const browser = await chromium.launch();
const TITLE = /^Bağ üzrə meyvə mayası/;
try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width, { noNav: true });
    p.on('dialog', (d) => d.dismiss());
    if (farm === 'all') await protoFarm(p, 'Bütün bağlar');
    await protoNav(p, width, 'Maliyyə');
    await p.getByText('Maya', { exact: true }).last().click();
  } else {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    p = await context.newPage();
    await p.goto('http://localhost:5173/finance?tab=cost-price');
    await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(1200);
    if (farm === 'all') {
      await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
      await p.waitForTimeout(400);
      await p.getByText('Bütün bağlar', { exact: true }).last().click();
    }
  }
  await p.waitForTimeout(1500);
  const card = () => p.evaluate((src) => {
    const re = new RegExp(src);
    const title = [...document.querySelectorAll('div, span, h2, h3, p')].find((e) => e.offsetParent && re.test(e.textContent.trim()) && e.children.length === 0);
    let box = title;
    while (box && box.parentElement && box.parentElement.textContent.length < 4000 && !/Kvartallar üzrə/.test(box.parentElement.textContent)) box = box.parentElement;
    return box ? box.innerText.replace(/ /g, '·').replace(/−/g, 'MINUS').split('\n').map((t) => t.trim()).filter(Boolean) : null;
  }, TITLE.source);
  show('fruit card closed', await card());
  const fruitRow = p.getByText(/^(Alma|Şaftalı|Nar)$/).first();
  if (await fruitRow.count()) { await fruitRow.click(); await p.waitForTimeout(400); }
  show('fruit card first opened', await card());
  show('unallocated notes', await p.evaluate(() => [...document.querySelectorAll('div, p')].filter((e) => e.offsetParent && /ümumi bağ xərci/.test(e.textContent) && e.children.length === 0).map((e) => e.textContent.replace(/ /g, '·'))));
} finally {
  await browser.close();
}
