// A3-PD slice D3: strip per kvartal, mix conflict colour, per-range overrides on save (one record per sort|date|age),
// both sides. Map: wiki/prototype/Planting Drawer Logic.md §3.3, §4, §6, §8.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/ranges-save.mjs [proto|app] [width] [kvartal label]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, pickerOpen, show } from './h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const kvartal = process.argv[4];
const browser = await chromium.launch();
const o = side === 'app' ? -51 : 0;
const r = (n) => String(n + o);
const d = (p) => drawerOf(p, side);

const strip = (p) =>
  d(p).evaluate((root) => {
    const vis = (e) => e && e.offsetParent !== null;
    const axis = [...root.querySelectorAll('div, p')].findLast((x) => vis(x) && /^cərgə 1\s*cərgə \d+$/.test(x.innerText.trim()));
    const bar = axis?.previousElementSibling;
    const tprs = [...root.querySelectorAll('input')].filter((i) => vis(i) && i.title?.startsWith('Hər cərgədə ağac sayı'));
    return {
      axis: axis?.innerText.replace(/\s+/g, ' '),
      segs: bar ? [...bar.children].map((s) => `${s.title || s.getAttribute('aria-label')} ${getComputedStyle(s).backgroundColor}`) : null,
      tpr: tprs.map((i) => i.placeholder),
      save: (() => {
        const b = [...document.querySelectorAll('button')].find((x) => vis(x) && /^(Əkməni yarat|Yadda saxla)$/.test(x.innerText.trim()));
        return b ? `${b.innerText.trim()} ${getComputedStyle(b).backgroundColor} disabled=${b.disabled}` : null;
      })(),
    };
  });
const fillRange = async (p, i, from, to, tpr) => {
  await d(p).getByPlaceholder('başlanğıc').nth(i).fill(from);
  await d(p).getByPlaceholder('son').nth(i).fill(to);
  if (tpr !== undefined) await d(p).locator('[title^="Hər cərgədə ağac sayı"]').nth(i).fill(tpr);
  await p.waitForTimeout(700);
};

try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  const list = await pickerOpen(p, side, 'kvartal axtar…');
  show('kvartals', list.items);
  await p.keyboard.press('Escape');
  if (!kvartal) {
    // Strip of every kvartal with no rows typed, to find a free one.
    for (const label of list.items.map((x) => x.replace(/^\*/, ''))) {
      await pick(p, side, 'kvartal axtar…', label);
      await fillRange(p, 0, '', '');
      show(`strip ${label}`, await strip(p));
    }
  } else {
    // The app's free rows are on f2k4 (Şamaxı Bağı, rows 1-20); the owner data's on «Şaftalı bağı · 2-ci kvartal» 52-65.
    if (side === 'app') {
      await d(p).locator('select').first().selectOption({ label: 'Şamaxı Bağı' });
      await p.waitForTimeout(800);
    }
    await pick(p, side, 'kvartal axtar…', kvartal);
    await fillRange(p, 0, r(52), r(56));
    show('A rows 52-56', await strip(p));
    await d(p).getByRole('button', { name: /İnterval əlavə et/ }).click();
    await fillRange(p, 1, r(55), r(59));
    show('B 52-56 and 55-59 same key (no conflict)', await strip(p));
    await fillRange(p, 1, r(55), r(59), '3');
    show('C 55-59 with 3 a row (mix on 55-56)', await strip(p));
    await fillRange(p, 1, r(57), r(59), '');
    await d(p).getByRole('button', { name: /sort\/tarix fərqləndir/ }).nth(1).click();
    await p.waitForTimeout(300);
    await d(p).getByPlaceholder('sort axtar…').nth(1).click();
    await p.waitForTimeout(200);
    await p.locator('[data-selbox] > div > div, [role="option"]').filter({ hasText: side === 'app' ? /^Digər sort…$/ : /^Redhaven$/ }).first().click();
    await p.waitForTimeout(500);
    if (side === 'app') {
      await d(p).getByPlaceholder('sort adı').fill('Redhaven');
      await p.waitForTimeout(700);
    }
    show('D 57-59 Redhaven', await strip(p));
    await d(p).getByRole('button', { name: /sort\/tarix fərqləndir/ }).nth(0).click();
    await p.waitForTimeout(300);
    await d(p).getByPlaceholder('yaş').nth(0).fill('3');
    await p.waitForTimeout(500);
    show('E range 1 age 3', await strip(p));
    if (side === 'proto') {
      await p.getByRole('button', { name: /^(Əkməni yarat|Yadda saxla)$/ }).click();
      await p.waitForTimeout(1200);
      // The kvartal's planting lines after the save: one record per sort|date|age.
      const lines = await p.evaluate(() => {
        const out = [];
        for (const k of Object.keys(localStorage)) {
          let v; try { v = JSON.parse(localStorage.getItem(k)); } catch { continue; }
          const list = v && Array.isArray(v.userEkmeler) ? v.userEkmeler : null;
          if (list) out.push(...list.filter((e) => /Redhaven|Cresthaven/.test(e.sort) && String(e.id).startsWith('ue17')).map((e) => ({ key: k, sort: e.sort, rows: e.rowRanges, date: e.plantDateIso, age: e.treeAge, kv: e.kvartalId })));
        }
        return out;
      });
      show('F after save', lines);
    }
  }
} finally {
  await browser.close();
}
