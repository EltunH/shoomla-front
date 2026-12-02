// Gate AU5 round 2 (G-1 / G-7, owner Q433 c): a hit of another farm switches the header farm to the hit's and opens
// the right screen and row, for every hit kind; the target screens' own search boxes (Anbar, Əkmələr, Maliyyə) after
// the click; a hit under «Bütün bağlar»; a same-farm hit; the scoped Owner «teskilat» across Sezon Bağı / Böyük Bağ.
// The hit to click is found in the wrapped answer (kind + farmId), then clicked by its index.
// Usage: node scripts/parity/gates/au5/r2/clicks.mjs [width] > <scratch>/clicks-<width>.txt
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
  (
    (await p.evaluate(
      () =>
        [...document.querySelectorAll('header button')]
          .find((b) => (b.getAttribute('aria-label') ?? '').startsWith('Bağ seçimi'))
          ?.getAttribute('aria-label') ?? '',
    )) || ''
  ).replace(/^Bağ seçimi:?\s*/, '');
const where = async (p) => `${new URL(p.url()).pathname}${new URL(p.url()).search}`;
const mainBoxes = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main input[type="text"], main input[type="search"], main input:not([type])')]
      .filter((i) => i.offsetParent !== null)
      .map((i) => `${i.getAttribute('placeholder') ?? i.getAttribute('aria-label') ?? '?'} = «${i.value}»`),
  );
const openRows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main [aria-expanded="true"]')].map((b) => {
      const ids = (b.getAttribute('aria-labelledby') ?? '').split(' ').filter(Boolean);
      const label = ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' | ');
      return (label || b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 90);
    }),
  );
const dialogText = async (p) => {
  const d = p.locator('[role="dialog"]').last();
  return (await d.count()) ? clean(await d.innerText()).slice(0, 110) : 'none';
};
const mainHas = async (p, text) => (await p.locator('main').innerText()).replace(/[  ]/g, ' ').includes(text);

/** Types each text until the answer holds a hit of `kind` on `farmId`; clicks that row. */
async function clickHit(p, texts, kind, farmId) {
  for (const q of texts) {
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
    if (index < 0) continue;
    const option = p.locator('header [role="option"]').nth(index);
    const row = clean((await option.innerText()).replace(/\n/g, ' | '));
    await option.click();
    await wait(p, 1500);
    return { q, row, hit: entry.hits[index] };
  }
  return { q: null, row: 'no hit', hit: null };
}

const FIN = ['GS-0', 'GS-01', 'GS-02', 'KS-0', 'MA-0', 'XR-0', 'SR-0', 'bakı', 'Aaf'];
const PLANT = ['Go', 'Gala', 'Fuji', 'Granny', 'Red', 'Idared', 'Ayva', 'Armud', 'Alma', 'Gilas', 'Şaftalı'];

try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP_INIT });
  show('start farm', await farmLabel(p));

  await step('MATERIAL', async () => {
    await pickFarm(p, 'Quba Bağı');
    await go(p, '/materials');
    await p.locator('main input[placeholder*="xtar"]').first().fill('Bordo');
    await wait(p, 600);
    show('MATERIAL Anbar box before', await mainBoxes(p));
    const r = await clickHit(p, ['Topaz'], 'MATERIAL', 'f2');
    show('MATERIAL Quba → Şamaxı «Topaz» row', r.row);
    show('  farm / path / box', [await farmLabel(p), await where(p), await input(p).inputValue()]);
    show('  open rows', await openRows(p));
    show('  Anbar boxes after', await mainBoxes(p));
  });

  await step('PLANTING', async () => {
    await pickFarm(p, 'Quba Bağı');
    await go(p, '/plantings');
    const before = await mainBoxes(p);
    const box = p.locator('main input').first();
    await box.fill('xyz');
    await wait(p, 500);
    show('PLANTING Əkmələr boxes before', [before, await mainBoxes(p)]);
    await go(p, '/');
    const r = await clickHit(p, PLANT, 'PLANTING', 'f2');
    show('PLANTING Quba → Şamaxı row', [r.q, r.row]);
    show('  farm / path', [await farmLabel(p), await where(p)]);
    show('  Əkmələr boxes after', await mainBoxes(p));
    if (r.hit) show('  main shows the sort', await mainHas(p, r.hit.varietyName));
  });

  await step('WORK', async () => {
    await pickFarm(p, 'Quba Bağı');
    const r = await clickHit(p, ['Sİ-013', 'Sİ-01', 'Sİ-0'], 'WORK', 'f2');
    show('WORK Quba → Şamaxı row', [r.q, r.row]);
    show('  farm / path / dialog', [await farmLabel(p), await where(p), await dialogText(p)]);
    if (r.hit) show('  dialog names the docNo', (await dialogText(p)).includes(r.hit.docNo));
    await p.keyboard.press('Escape');
    await wait(p, 400);
  });

  await step('FINANCE', async () => {
    await pickFarm(p, 'Quba Bağı');
    await go(p, '/finance?tab=income');
    const box = p.locator('main input[placeholder*="xtar"]').first();
    await box.fill('Aaf');
    await wait(p, 800);
    show('FINANCE Maliyyə boxes before', await mainBoxes(p));
    await go(p, '/');
    const r = await clickHit(p, FIN, 'FINANCE', 'f2');
    show('FINANCE Quba → Şamaxı row', [r.q, r.row]);
    show('  farm / path', [await farmLabel(p), await where(p)]);
    show('  Maliyyə boxes after', await mainBoxes(p));
    if (r.hit?.docNo) show(`  main shows ${r.hit.docNo}`, await mainHas(p, r.hit.docNo));
  });

  await step('PARTY', async () => {
    await pickFarm(p, 'Quba Bağı');
    const r = await clickHit(p, ['bakı', 'Aaf', 'MMC'], 'PARTY', 'f2');
    show('PARTY Quba → Şamaxı row', [r.q, r.row]);
    show('  farm / path', [await farmLabel(p), await where(p)]);
    if (r.hit) show(`  main shows «${r.hit.name}»`, await mainHas(p, r.hit.name));
  });

  await step('PARCEL', async () => {
    await pickFarm(p, 'Quba Bağı');
    const r = await clickHit(p, ['1-ci', '2-ci', 'Şamaxı'], 'PARCEL', 'f2');
    show('PARCEL Quba → Şamaxı row', [r.q, r.row]);
    show('  farm / path', [await farmLabel(p), await where(p)]);
  });

  await step('ALL → Quba material', async () => {
    await pickFarm(p, 'Bütün bağlar');
    const r = await clickHit(p, ['Topaz'], 'MATERIAL', 'f1');
    show('ALL «Bütün bağlar» → Quba «Topaz» row', r.row);
    show('  farm / path / open rows', [await farmLabel(p), await where(p), await openRows(p)]);
  });

  await step('SAME farm', async () => {
    await pickFarm(p, 'Quba Bağı');
    const r = await clickHit(p, ['Sİ-015'], 'WORK', 'f1');
    show('SAME Quba → Quba «Sİ-015»', r.row);
    show('  farm / path / dialog', [await farmLabel(p), await where(p), await dialogText(p)]);
    await p.keyboard.press('Escape');
    await wait(p, 400);
  });

  await step('ENTER key cross-farm', async () => {
    await pickFarm(p, 'Quba Bağı');
    await go(p, '/');
    await input(p).fill('Topaz');
    await wait(p, 1000);
    const entry = (await searchLog(p)).filter((e) => e.q === 'Topaz' && e.done).at(-1);
    const index = entry.hits.findIndex((h) => h.kind === 'MATERIAL' && h.farmId === 'f2');
    for (let i = 0; i <= index; i += 1) await input(p).press('ArrowDown');
    await input(p).press('Enter');
    await wait(p, 1500);
    show('ENTER Quba → Şamaxı «Topaz»: farm / path / open rows', [await farmLabel(p), await where(p), await openRows(p)]);
  });

  await step('BACK after cross-farm', async () => {
    await p.goBack();
    await wait(p, 900);
    show('BACK: farm / path', [await farmLabel(p), await where(p)]);
  });

  show('sahib console errors / 4xx', [log.errors, log.bad]);
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}

await step('teskilat', async () => {
  const { page: p, log } = await open(browser, { email: 'teskilat@shoomla.az', width, init: WRAP_INIT });
  show('teskilat start farm', await farmLabel(p));
  await pickFarm(p, 'Sezon Bağı');
  const r = await clickHit(p, ['1-ci', '2-ci', 'Böyük'], 'PARCEL', 'f5');
  show('teskilat Sezon → Böyük Bağ kvartal row', [r.q, r.row]);
  show('  farm / path', [await farmLabel(p), await where(p)]);
  await pickFarm(p, 'Bütün bağlar');
  // Sezon Bağı has no work entry (roles.mjs: teskilat kinds PLANTING / PARCEL only): a planting instead.
  const w = await clickHit(p, ['Go', 'Gala', 'Alma'], 'PLANTING', 'f4');
  show('teskilat «Bütün bağlar» → Sezon planting row', [w.q, w.row]);
  show('  farm / path / boxes', [await farmLabel(p), await where(p), await mainBoxes(p)]);
  show('teskilat console errors / 4xx', [log.errors, log.bad]);
  await p.context().close();
});
await browser.close();
