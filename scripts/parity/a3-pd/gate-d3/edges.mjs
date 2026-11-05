// A3-PD D3 gate round 1: the edge set on every input and button of the «Cərgələr» block, both sides, on
// «Alma bağı · 1-ci kvartal» (owner data) = mock f1k1 (84 rows, same plantings).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d3/edges.mjs [proto|app] [width]
import { chromium, openHeaderCreate, openPlantings, pick, pickerItems } from '../h.mjs';
import { clickBtn, d, fill, pickRange, show, state } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const S = async (p, tag) => show(tag, await state(p, side));
const typeIn = async (p, loc, v) => {
  try {
    await loc.fill(v);
  } catch (e) {
    console.log(`  fill «${v}» refused by the input: ${String(e.message).split('\n')[0]}`);
  }
  await p.waitForTimeout(800);
};

try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  if (side === 'app') await pick(p, side, 'sort axtar…', 'Golden');
  await S(p, 'A0 open');
  const root = d(p, side);
  const from = root.getByPlaceholder('başlanğıc').first();
  const to = root.getByPlaceholder('son').first();
  const tpr = root.locator('[title^="Hər cərgədə ağac sayı"]').first();
  for (const [f, t] of [['', ''], ['0', '0'], ['-3', '5'], ['1.5', '3'], ['abc', '3'], ['5', '5'], ['', '7'], ['3', '1e1']]) {
    await typeIn(p, from, f);
    await typeIn(p, to, t);
    await S(p, `A1 range «${f}»–«${t}»`);
  }
  await fill(p, side, 0, '1', '5');
  for (const v of ['0', '2.5', '-3', '3']) {
    await typeIn(p, tpr, v);
    await S(p, `A2 tpr «${v}»`);
  }
  await typeIn(p, tpr, '');
  // Focus + Tab through the line without typing.
  await from.focus();
  for (let i = 0; i < 4; i += 1) await p.keyboard.press('Tab');
  await p.waitForTimeout(300);
  show('A3 focus after 4 Tabs', await p.evaluate(() => { const a = document.activeElement; return `${a?.tagName} ${a?.getAttribute('placeholder') ?? ''} ${a?.innerText?.trim().slice(0, 30) ?? ''}`; }));
  // Toggle and its line.
  await clickBtn(p, side, /sort\/tarix fərqləndir/);
  await S(p, 'A4 toggle on');
  const age = root.getByPlaceholder('yaş').first();
  for (const v of ['0', '-1', '1.5', 'abc', '3']) {
    await typeIn(p, age, v);
    await S(p, `A5 age «${v}»`);
  }
  const date = root.locator('input[type=date]').first();
  for (const v of ['2030-01-01', '1980-05-05', '']) {
    await typeIn(p, date, v);
    await S(p, `A6 range date «${v}»`);
  }
  // Range picker: open, query, nothing found, Escape, outside click, pick, reopen shows the pick.
  const rp = root.getByPlaceholder('sort axtar…').nth(1);
  await rp.click();
  await p.waitForTimeout(300);
  show('A7 picker open', await pickerItems(p, side));
  await rp.fill('ga');
  await p.waitForTimeout(300);
  show('A7 query «ga»', await pickerItems(p, side));
  await rp.fill('zzz');
  await p.waitForTimeout(300);
  show('A7 query «zzz»', await pickerItems(p, side));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('A7 after Escape', { items: await pickerItems(p, side), value: await rp.inputValue(), drawer: await root.isVisible() });
  await S(p, 'A7 state after Escape');
  await rp.click();
  await p.waitForTimeout(200);
  await root.getByText('Cərgələr', { exact: false }).first().click();
  await p.waitForTimeout(300);
  show('A7 after outside click', { items: await pickerItems(p, side), value: await rp.inputValue() });
  await pickRange(p, side, 0, 'Gala');
  await S(p, 'A8 picked Gala');
  await rp.click();
  await p.waitForTimeout(300);
  show('A8 reopen', await pickerItems(p, side));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  // Same row of base sort Golden 1-5 with Gala (different sort) on rows of Golden: amber?
  await S(p, 'A9 after Escape on reopened picker');
  await pickRange(p, side, 0, 'Digər sort…');
  await S(p, 'A10 Digər sort…');
  await typeIn(p, root.getByPlaceholder('sort adı').first(), 'Golden');
  await S(p, 'A10 typed name «Golden»');
  await typeIn(p, root.getByPlaceholder('sort adı').first(), 'golden');
  await S(p, 'A10 typed name «golden»');
  await typeIn(p, root.getByPlaceholder('sort adı').first(), 'Yeni sort X');
  await S(p, 'A10 typed name «Yeni sort X»');
  // Double click on the toggle: off then on again (overrides cleared).
  await root.getByRole('button', { name: /fərqləndirməni ləğv et/ }).first().dblclick();
  await p.waitForTimeout(600);
  await S(p, 'A11 toggle double click');
  // Double click on add.
  await root.getByRole('button', { name: /İnterval əlavə et/ }).dblclick();
  await p.waitForTimeout(600);
  await S(p, 'A12 add double click');
  await fill(p, side, 1, '6', '9');
  if ((await root.getByPlaceholder('başlanğıc').count()) < 3) await clickBtn(p, side, /İnterval əlavə et/);
  await fill(p, side, 2, '60', '62');
  await S(p, 'A13 three ranges');
  // Double click on the first trash.
  const trash = root.locator('button').filter({ has: p.locator('svg.lucide-trash-2, svg.lucide-trash2, i[data-lucide="trash-2"], svg[data-lucide="trash-2"]') });
  show('A14 trash count', await trash.count());
  await trash.first().dblclick();
  await p.waitForTimeout(600);
  await S(p, 'A14 trash double click');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
  show('A15 drawer after Escape', await root.isVisible().catch(() => false));
} finally {
  await browser.close();
}
