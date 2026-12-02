// AU5 fix round 1, G-1 / G-7 (owner Q433 c): the header search covers every farm of the caller's scope whatever the
// header farm, each hit names its farm, a hit click switches the header farm. Per role: the landing farm's hits, the
// same texts on a second farm (where the role holds one) and under «Bütün bağlar» must be equal; every request without
// `farmId`. Then the Sahib's cross-farm clicks (material, work entry, party, kvartal).
// Usage: node scripts/parity/gates/au5/fix-r1/g1-scope.mjs [width] > scripts/parity/gates/au5/fix-r1/out/g1-scope-<width>.txt
import { open, pickFarm, show, wait } from '../../bg5/lib.mjs';
import { launch } from '../../bg5/lock.mjs';
import { WRAP_INIT, clearLog, searchLog } from '../wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const input = (p) => p.locator('header input[role="combobox"]');
const hits = (p) =>
  p.evaluate(() => {
    const list = document.querySelector('header [role="listbox"]');
    const panel = list?.parentElement;
    if (!panel) return null;
    const rows = [...list.querySelectorAll('[role="option"]')].map((o) =>
      [...o.querySelectorAll('span')].map((s) => s.textContent.replace(/[  ]/g, ' ')).join(' | '),
    );
    return [...rows, ...[...panel.querySelectorAll('p')].map((e) => e.textContent)];
  });
const type = async (p, text) => {
  await input(p).fill('');
  await wait(p, 100);
  await input(p).fill(text);
  await wait(p, 900);
  return hits(p);
};
const farm = (p) =>
  p.evaluate(
    () =>
      [...document.querySelectorAll('header button')]
        .find((b) => (b.getAttribute('aria-label') ?? '').startsWith('Bağ seçimi'))
        ?.getAttribute('aria-label') ?? '',
  );
const QUERIES = ['bakı', 'Sİ-01', 'Go', 'Topaz', '1-ci', 'GS-0', 'KS-', 'Bağ'];

async function run(p) {
  const out = {};
  for (const q of QUERIES) out[q] = await type(p, q);
  return out;
}

// [who, email, a second farm, holds «Bütün bağlar»] («Bütün bağlar» only with an empty farm scope,
// useSelectedFarm.ts:48; the 1280 run of 09:06 tried it for operator / sezon / sezonbaxis and timed out on the missing item).
const ROLES = [
  ['sahib', 'sahib@shoomla.az', 'Şamaxı Bağı', true],
  ['muhasib', 'muhasib@shoomla.az', 'Şamaxı Bağı', true],
  ['menecer', 'menecer@shoomla.az', 'Şamaxı Bağı', true],
  ['aqronom', 'aqronom@shoomla.az', null, true],
  ['operator', 'operator@shoomla.az', null, false],
  ['baxis', 'baxis@shoomla.az', 'Şamaxı Bağı', true],
  ['teskilat', 'teskilat@shoomla.az', 'Böyük Bağ', true],
  ['bos', 'bos@shoomla.az', null, true],
  ['sezon', 'sezon@shoomla.az', 'Böyük Bağ', false],
  ['sezonbaxis', 'sezonbaxis@shoomla.az', 'Böyük Bağ', false],
];

if (width >= 820) {
  for (const [who, email, second, all] of ROLES) {
    await step(who, async () => {
      const { page: p } = await open(browser, { email, width, init: WRAP_INIT });
      show(`${who} landing`, await farm(p));
      const landing = await run(p);
      for (const q of QUERIES) show(`${who} «${q}»`, landing[q]);
      const asked = await searchLog(p);
      show(`${who} requests with farmId`, asked.filter((r) => r.farmId !== null).length);
      show(`${who} statuses`, [...new Set(asked.map((r) => r.status))]);
      await clearLog(p);
      for (const other of [second, all && 'Bütün bağlar'].filter(Boolean)) {
        await step(`${who} ${other}`, async () => {
          await input(p).fill('');
          await pickFarm(p, other);
          await wait(p, 600);
          const there = await run(p);
          const same = QUERIES.every((q) => JSON.stringify(there[q]) === JSON.stringify(landing[q]));
          show(`${who} on «${other}» same hits as the landing farm`, same);
          if (!same) for (const q of QUERIES) show(`${who} «${other}» «${q}»`, there[q]);
        });
      }
      await p.context().close();
    });
  }

  // Cross-farm clicks by the Sahib on Şamaxı / Quba.
  const click = async (p, text, row) => {
    await type(p, text);
    const options = p.locator('header [role="option"]');
    const n = await options.count();
    for (let i = 0; i < n; i += 1) {
      const t = (await options.nth(i).innerText()).replace(/\s+/g, ' ');
      if (row.test(t)) {
        await options.nth(i).click();
        await wait(p, 1500);
        return t;
      }
    }
    return 'no row';
  };
  const openRows = (p) =>
    p.evaluate(() =>
      [...document.querySelectorAll('main [aria-expanded="true"]')].map((b) =>
        (b.getAttribute('aria-labelledby') ?? '')
          .split(' ')
          .filter(Boolean)
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' | '),
      ),
    );
  await step('clicks', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width });
    await pickFarm(p, 'Şamaxı Bağı');
    show('click Quba «Topaz» from Şamaxı', await click(p, 'Topaz', /Quba Bağı · Anbarda/));
    show('  farm / path / open rows', [await farm(p), new URL(p.url()).pathname, await openRows(p)]);
    show('  box value', await input(p).inputValue());
    await pickFarm(p, 'Quba Bağı');
    show('click Şamaxı «Sİ-013» from Quba', await click(p, 'Sİ-013', /Sİ-013/));
    const dialog = p.locator('[role="dialog"]').last();
    show('  farm / path / dialog', [
      await farm(p),
      new URL(p.url()).pathname,
      ((await dialog.count()) ? await dialog.innerText() : 'none').slice(0, 80).replace(/\s+/g, ' '),
    ]);
    await p.keyboard.press('Escape');
    await wait(p, 400);
    await pickFarm(p, 'Quba Bağı');
    show('click Şamaxı party «bakı» from Quba', await click(p, 'bakı', /Şamaxı Bağı/));
    show('  farm / path', [await farm(p), new URL(p.url()).pathname]);
    show('click Şamaxı GS-003 from Şamaxı → Quba first', '');
    await pickFarm(p, 'Quba Bağı');
    show('  row', await click(p, 'GS-003', /GS-003/));
    show('  farm / path+search', [await farm(p), new URL(p.url()).pathname + new URL(p.url()).search]);
    await pickFarm(p, 'Quba Bağı');
    show('click Şamaxı kvartal «1-ci» from Quba', await click(p, '1-ci', /Şamaxı Bağı · parsel/));
    show('  farm / path', [await farm(p), new URL(p.url()).pathname]);
    await p.context().close();
  });
} else {
  await step('phone', async () => {
    const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width });
    show(`${width} box visible`, await input(p).isVisible());
    await p.context().close();
  });
}
await browser.close();
