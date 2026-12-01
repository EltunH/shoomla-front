// Gate BG3 checker C: the current state of the planting drawer slices named by docs/inventory/drafts/
// plantings-drawer-next.md (D2 calc, D3 ranges, D4 banners, D5 date / save), measured on http://localhost:5173 (MSW).
// The Sahib opens «Yeni əkmə» on Quba «Alma bağı · 1-ci kvartal» and reads, per case, the «Canlı hesablama» box, the
// banners and the save button (disabled, computed background and cursor, rect): empty form, rows 1-9 Golden (same), rows
// 60-62 Golden over Fuji (mix / carve), reverse range 10-5, a free run, the date cleared, age -3, lifespan 0, the NEW mode.
// Usage: node scripts/parity/gates/bg3/C/C-drawer.mjs [width] > scripts/parity/gates/bg3/C/out/C-drawer-<width>.txt
import { openApp } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean);

const browser = await launch();
try {
  console.log(`== width ${width} ==`);
  const page = await openApp(browser, '/plantings', width, 900, 'sahib@shoomla.az');
  const writes = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.pathname.startsWith('/v1/') && r.method() !== 'GET' && !url.pathname.endsWith('/preview'))
      writes.push(`${r.method()} ${url.pathname}`);
  });
  await wait(page, 1500);
  await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await page.getByText('Quba Bağı', { exact: true }).last().click();
  await wait(page, 1500);
  await page.getByRole('button', { name: 'Yeni əkmə', exact: true }).first().click();
  await wait(page, 1200);
  const d = page.getByRole('dialog');
  const save = d.getByRole('button', { name: 'Əkməni yarat', exact: true });
  const state = async (tag) => {
    await wait(page, 1500);
    const css = await save.evaluate((b) => {
      const s = getComputedStyle(b);
      const r = b.getBoundingClientRect();
      return { bg: s.backgroundColor, color: s.color, cursor: s.cursor, w: Math.round(r.width), right: Math.round(r.right) };
    });
    const calc = await d
      .getByRole('region', { name: /Canlı hesablama/ })
      .innerText()
      .then(lines)
      .catch(() => ['(no calc)']);
    const notes = await d.locator('[role=note], [role=alert], [role=status]').allInnerTexts();
    show(tag, { disabled: await save.isDisabled(), css, calc, notes: notes.map((t) => t.replace(/\s+/g, ' ')) });
  };
  show('drawer open', lines(await d.innerText()).slice(0, 40));
  show('drawer rect', await d.evaluate((e) => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), vw: innerWidth }; }));
  await state('empty');
  await d.getByLabel('Kvartal', { exact: true }).click();
  await d.getByRole('option', { name: 'Alma bağı · 1-ci kvartal', exact: true }).click();
  await d.getByLabel('Sort', { exact: true }).click();
  await d.getByRole('option', { name: 'Golden', exact: true }).click();
  const from = d.getByLabel('başlanğıc').first();
  const to = d.getByLabel('son', { exact: true }).first();
  await from.fill('1');
  await to.fill('9');
  await state('Golden 1-9 (same)');
  await from.fill('60');
  await to.fill('62');
  await state('Golden 60-62 (over Fuji)');
  await from.fill('10');
  await to.fill('5');
  await state('reverse 10-5');
  await from.fill('85');
  await to.fill('86');
  await state('85-86 (past 84 rows)');
  await from.fill('41');
  await to.fill('41');
  await state('41 (Golden there)');
  const date = d.getByLabel(/Əkim tarixi/);
  show('date value', await date.inputValue());
  await date.fill('');
  await state('date cleared');
  await date.fill('2030-01-01');
  await state('date 2030');
  await date.fill('1985-01-01');
  await state('date 1985');
  await date.fill('2024-03-15');
  const age = d.getByLabel(/Ağac(ın)? yaşı/).first();
  await age.fill('-3');
  await state('age -3');
  await age.fill('3');
  const life = d.getByLabel(/Məhsuldar ömür/);
  await life.fill('0');
  await state('lifespan 0');
  await life.fill('');
  show('mode buttons', await d.getByRole('radio').allInnerTexts().catch(() => []));
  show('writes', writes);
  await page.keyboard.press('Escape');
  await wait(page, 600);
  show('after Escape dialogs', await page.getByRole('dialog').count());
} finally {
  await browser.close();
}
