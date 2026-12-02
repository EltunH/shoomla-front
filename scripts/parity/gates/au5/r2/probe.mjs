// Gate AU5 round 2: (1) where the `404 GET /v1/parcels/f2k1` of `clicks.mjs` comes from: a kvartal hit of Şamaxı
// clicked from Quba (cross-farm, new with Q433 c), from «Bütün bağlar» and from Şamaxı itself; every /v1 request after
// the click with its status, and what the screen shows. (2) The Anbar own box before / after a cross-farm material hit.
// (3) «teskilat» from «Bütün bağlar» to a Sezon Bağı kvartal.
// Usage: node scripts/parity/gates/au5/r2/probe.mjs [width] > <scratch>/probe-<width>.txt
import { go, open, pickFarm, show, wait } from '../../bg5/lib.mjs';
import { launch } from '../../bg5/lock.mjs';
import { WRAP_INIT, searchLog } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const clean = (t) => t.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const input = (p) => p.locator('header input[role="combobox"]');
const farmLabel = async (p) =>
  ((await p.evaluate(
    () =>
      [...document.querySelectorAll('header button')]
        .find((b) => (b.getAttribute('aria-label') ?? '').startsWith('Bağ seçimi'))
        ?.getAttribute('aria-label') ?? '',
  )) || '').replace(/^Bağ seçimi:?\s*/, '');
const mainBoxes = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main input')]
      .filter((i) => i.offsetParent !== null && !['checkbox', 'radio', 'hidden'].includes(i.type))
      .map((i) => `${i.getAttribute('placeholder') ?? i.getAttribute('aria-label') ?? '?'} = «${i.value}»`),
  );
const openRows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main [aria-expanded="true"]')].map((b) => {
      const ids = (b.getAttribute('aria-labelledby') ?? '').split(' ').filter(Boolean);
      const label = ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' | ');
      return (label || b.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 90);
    }),
  );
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
  const option = p.locator('header [role="option"]').nth(index);
  const row = clean((await option.innerText()).replace(/\n/g, ' | '));
  await option.click();
  return row;
}

const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP_INIT });
for (const [tag, from] of [
  ['A Quba → Şamaxı kvartal', 'Quba Bağı'],
  ['B «Bütün bağlar» → Şamaxı kvartal', 'Bütün bağlar'],
  ['C Şamaxı → Şamaxı kvartal', 'Şamaxı Bağı'],
]) {
  await step(tag, async () => {
    await pickFarm(p, from);
    await go(p, '/');
    const mark = log.reqs.length;
    const badMark = log.bad.length;
    show(tag, await clickHit(p, '1-ci', 'PARCEL', 'f2'));
    await wait(p, 1800);
    show('  farm / path', [await farmLabel(p), new URL(p.url()).pathname]);
    show('  /v1 requests after the click', log.reqs.slice(mark).filter((r) => !r.includes('/search')));
    show('  4xx after the click', log.bad.slice(badMark));
    show('  main', clean(await p.locator('main').innerText()).slice(0, 160));
  });
}
await step('D Quba, /orchards/f2k1 opened directly (no search)', async () => {
  await pickFarm(p, 'Quba Bağı');
  await go(p, '/');
  const mark = log.reqs.length;
  const badMark = log.bad.length;
  await go(p, '/orchards/f2k1');
  await wait(p, 1500);
  show('D farm / path', [await farmLabel(p), new URL(p.url()).pathname]);
  show('  /v1 requests', log.reqs.slice(mark));
  show('  4xx', log.bad.slice(badMark));
  show('  main', clean(await p.locator('main').innerText()).slice(0, 160));
});
await step('E Anbar box + cross-farm material', async () => {
  await pickFarm(p, 'Quba Bağı');
  await go(p, '/materials');
  show('E Anbar boxes on arrival', await mainBoxes(p));
  await p.locator('main input[placeholder*="xtar"]').first().fill('Bordo');
  await wait(p, 600);
  show('E Anbar boxes after «Bordo»', await mainBoxes(p));
  show('E click', await clickHit(p, 'Topaz', 'MATERIAL', 'f2'));
  await wait(p, 1500);
  show('  farm / path / open rows', [await farmLabel(p), new URL(p.url()).pathname, await openRows(p)]);
  show('  Anbar boxes after', await mainBoxes(p));
});
await p.context().close();

await step('F teskilat', async () => {
  const { page: t } = await open(browser, { email: 'teskilat@shoomla.az', width, init: WRAP_INIT });
  await pickFarm(t, 'Bütün bağlar');
  show('F teskilat «Bütün bağlar» → Sezon kvartal', await clickHit(t, '1-ci', 'PARCEL', 'f4'));
  await wait(t, 1500);
  show('  farm / path', [await farmLabel(t), new URL(t.url()).pathname]);
  await t.context().close();
});
await browser.close();
