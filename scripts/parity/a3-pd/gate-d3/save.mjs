// A3-PD D3 gate round 1: what a save does with the ranges (empty extra range, half range, tpr 0, overlap of one key,
// mix, per-range overrides), both sides, on free rows: owner data «Şaftalı bağı · 2-ci kvartal» rows 52-65, mock
// «Şamaxı Bağı» f2k4 rows 1-20 (app row = proto row − 51).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d3/save.mjs [proto|app] [scenario,...]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { clickBtn, d, show, state } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const only = process.argv[3]?.split(',');
const o = side === 'app' ? -51 : 0;
const R = (n) => (n === '' ? '' : String(n + o));

// Each range: [from, to, tpr, diff] with diff = { sortIdx (0-based in the range picker), custom, date, age }.
const SCEN = {
  emptyExtra: [[52, 54], ['', '']],
  half: [[56, '']],
  halfTo: [['', 57]],
  tpr0: [[52, 54, '0']],
  overlapSame: [[52, 56], [55, 59]],
  mix: [[52, 56], [55, 59, '3']],
  overrides: [[52, 56, '', { age: '3' }], [57, 59, '', { sortIdx: 'custom', custom: 'Redhaven' }]],
  diffEmpty: [[52, 54, '', {}], [55, 56]],
  customNew: [[52, 54], [55, 56, '', { sortIdx: 'custom', custom: 'Gate Sort Q' }]],
  customEmpty: [[52, 54], [55, 56, '', { sortIdx: 'custom', custom: '' }]],
  dateOnly: [[52, 54], [55, 56, '', { date: '2024-04-01' }]],
  futureRangeDate: [[52, 54], [55, 56, '', { date: '2030-01-01' }]],
  sameAsBase: [[52, 54], [55, 56, '', { sortIdx: 0 }]],
};

const browser = await chromium.launch();
try {
  for (const [name, ranges] of Object.entries(SCEN)) {
    if (only && !only.includes(name)) continue;
    const p = await openPlantings(browser, side, 1280);
    const calls = [];
    p.on('request', (r) => {
      const path = new URL(r.url()).pathname;
      if (/\/v1\/(plantings|varieties)(\/[^/?]+)?$/.test(path) && !path.endsWith('/preview') && ['POST', 'PATCH'].includes(r.method()))
        calls.push({ m: r.method(), u: new URL(r.url()).pathname, body: r.postData() });
    });
    p.on('response', async (r) => {
      const c = calls.find((x) => x.u === new URL(r.url()).pathname && x.m === r.request().method() && x.status === undefined);
      if (c) {
        c.status = r.status();
        c.resp = (await r.text().catch(() => '')).slice(0, 300);
      }
    });
    const before =
      side === 'proto'
        ? await p.evaluate(() => JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userEkmeler?.map((e) => e.id) ?? [])
        : [];
    await openHeaderCreate(p, side);
    if (side === 'app') {
      await d(p, side).locator('select').first().selectOption({ label: 'Şamaxı Bağı' });
      await p.waitForTimeout(900);
      await pick(p, side, 'kvartal axtar…', 'Alma bağı · 2-ci parsel');
    } else await pick(p, side, 'kvartal axtar…', 'Şaftalı bağı · 2-ci kvartal');
    const root = d(p, side);
    for (let i = 0; i < ranges.length; i += 1) {
      if (i > 0) await clickBtn(p, side, /İnterval əlavə et/);
      const [f, t, tpr, diff] = ranges[i];
      await root.getByPlaceholder('başlanğıc').nth(i).fill(R(f));
      await root.getByPlaceholder('son').nth(i).fill(R(t));
      if (tpr !== undefined) await root.locator('[title^="Hər cərgədə ağac sayı"]').nth(i).fill(tpr);
      if (diff) {
        // The diff line of range i: its picker is the k-th visible range picker (count of diffs on before it).
        const k = ranges.slice(0, i).filter((r) => r[3]).length;
        await root.getByRole('button', { name: /sort\/tarix fərqləndir/ }).nth(i - k).click();
        await p.waitForTimeout(300);
        if (diff.sortIdx !== undefined) {
          await root.getByPlaceholder('sort axtar…').nth(k + 1).click();
          await p.waitForTimeout(300);
          const opts = side === 'app' ? p.locator('[role=listbox] [role=option]') : p.locator('[data-selbox] > div > div:visible');
          const labels = await opts.allInnerTexts();
          const idx = diff.sortIdx === 'custom' ? labels.findIndex((l) => l.trim() === 'Digər sort…') : diff.sortIdx;
          show(`  ${name} range ${i} picker`, labels.map((l) => l.trim()));
          await opts.nth(idx).click();
          await p.waitForTimeout(400);
          if (diff.sortIdx === 'custom') await root.getByPlaceholder('sort adı').nth(0).fill(diff.custom);
        }
        if (diff.date) await root.locator('input[type=date]').nth(k).fill(diff.date);
        if (diff.age) await root.getByPlaceholder('yaş').nth(k).fill(diff.age);
      }
      await p.waitForTimeout(400);
    }
    await p.waitForTimeout(900);
    show(`${name} before save`, await state(p, side));
    await p.getByRole('button', { name: /^(Əkməni yarat|Yadda saxla)$/ }).click();
    await p.waitForTimeout(1800);
    const open = await root.isVisible().catch(() => false);
    const after = open ? await state(p, side) : null;
    const errors = open
      ? await root.evaluate((el) => [...el.querySelectorAll('[role=alert]')].filter((x) => x.offsetParent).map((x) => x.innerText.trim().slice(0, 160)))
      : [];
    let records = null;
    if (side === 'proto') {
      records = await p.evaluate((before) => {
        const list = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userEkmeler ?? [];
        return list.filter((e) => !before.includes(e.id)).map((e) => `${e.sort} ${JSON.stringify(e.rowRanges)} ${e.plantDateIso} age=${e.treeAge}`);
      }, before);
    }
    show(`${name} after save`, { drawerOpen: open, errors, lines: after?.lines, records, calls: calls.map((c) => `${c.m} ${c.u} ${c.status} ${c.body} -> ${c.resp}`) });
    await p.context().close();
  }
} finally {
  await browser.close();
}
