// Gate AU5 round 2, G-11 probe: a header hit of farm X clicked while a detail screen of farm Y is open. `go()` selects
// the hit's farm before it navigates, so the open screen reads once with the new farm. Sahib on Şamaxı at
// /orchards/f2k1 clicks a Quba material («Topaz»), then a Quba work entry; every /v1 request and 4xx after the click,
// toasts, console errors, where it lands.
// Usage: node scripts/parity/gates/au5/r2/probe2.mjs [width] > <scratch>/probe2-<width>.txt
import { go, open, pickFarm, show, toasts, wait } from '../../bg5/lib.mjs';
import { launch } from '../../bg5/lock.mjs';
import { WRAP_INIT, searchLog } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const input = (p) => p.locator('header input[role="combobox"]');
async function clickHit(p, q, kind, farmId) {
  await input(p).fill('');
  await wait(p, 80);
  await input(p).fill(q);
  let entry = null;
  for (let i = 0; i < 20 && !entry; i += 1) {
    await wait(p, 150);
    entry = (await searchLog(p)).filter((e) => e.q === q && e.done).at(-1) ?? null;
  }
  await wait(p, 200);
  const index = (entry?.hits ?? []).findIndex((h) => h.kind === kind && h.farmId === farmId);
  if (index < 0) return 'no hit';
  await p.locator('header [role="option"]').nth(index).click();
  return 'clicked';
}
try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP_INIT });
  for (const [q, kind] of [['Topaz', 'MATERIAL'], ['Sİ-015', 'WORK']]) {
    await pickFarm(p, 'Şamaxı Bağı');
    await go(p, '/orchards/f2k1');
    await wait(p, 800);
    const mark = log.reqs.length;
    const badMark = log.bad.length;
    const errMark = log.errors.length;
    show(`Şamaxı /orchards/f2k1 → Quba «${q}» ${kind}`, await clickHit(p, q, kind, 'f1'));
    await wait(p, 1500);
    show('  path', new URL(p.url()).pathname);
    show('  requests after the click', log.reqs.slice(mark).filter((r) => !r.includes('/search')).slice(0, 8));
    show('  4xx', log.bad.slice(badMark));
    show('  console errors', log.errors.slice(errMark));
    show('  toasts', await toasts(p));
    await p.keyboard.press('Escape');
    await wait(p, 300);
  }
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
