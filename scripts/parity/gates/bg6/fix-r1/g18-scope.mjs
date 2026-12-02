// BG6 fix round 1, G-18 / G-20: an organisation Owner under «Bütün bağlar» sees only its own orchards' money, and no
// read of a farm it does not hold is sent (the 403s of G-20). Per tab: the KPI / list text after the notice, the row
// count, and every /v1 answer >= 400 with its full query; then the first record detail, load card and lot card if any.
// Usage: node scripts/parity/gates/bg6/fix-r1/g18-scope.mjs <width> <email> > <scratch>/g18-<who>-<w>.txt
import { launch } from '../lock.mjs';
import { closeAll, go, open, pickFarm, show, TABS, wait } from '../D/dlib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'bos@shoomla.az';
const t0 = Date.now();
const browser = await launch();
try {
  const { page: p } = await open(browser, { email, path: '/finance', width });
  const bad = [];
  const reads = [];
  p.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/') || u.pathname.includes('/auth/')) return;
    if (r.request().method() === 'GET') reads.push(`${u.pathname}${u.search}`);
    if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search}`);
  });
  await pickFarm(p, 'Bütün bağlar');
  await wait(p, 800);
  for (const tab of TABS) {
    await go(p, `/finance?tab=${tab}`);
    await wait(p, 900);
    const view = await p.evaluate(() => {
      const main = document.querySelector('main');
      const text = main.innerText.replace(/\s*\n+\s*/g, ' | ');
      const at = text.indexOf('bir bağ seçin.');
      return {
        text: text.slice(at < 0 ? 0 : at + 14, (at < 0 ? 0 : at + 14) + 260),
        rows: main.querySelectorAll('tbody tr').length,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    show(`${tab}`, view);
    show(`${tab} 4xx`, bad.splice(0));
  }
  const openFirst = async (tag, tab, aria) => {
    await go(p, `/finance?tab=${tab}`);
    const b = p.locator(`main button[aria-label$="${aria}"]`).first();
    if (!(await b.count())) return show(tag, 'no row');
    await b.click();
    await wait(p, 1200);
    show(tag, await p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].at(-1)?.innerText.replace(/\s+/g, ' ').slice(0, 160)));
    await closeAll(p);
  };
  await openFirst('opex detail', 'opex', '— ətraflı bax');
  await openFirst('load card', 'shipments', '— partiya kartını aç');
  await openFirst('lot card', 'storage-lots', '— lot kartını aç');
  show('4xx after details', bad.splice(0));
  show('reads of farms f1 / f2', [...new Set(reads.filter((r) => /farmId=f[12](&|$)/.test(r)))]);
} finally {
  await browser.close();
  show('script seconds', Math.round((Date.now() - t0) / 1000));
}
