// Group BW slice BW1 (docs/inventory/drafts/registry-names-bw1.md): every catalogue form with the «oxşar ad var» note.
// Per tab: read the first row's name at 1280, then at each width open «Yeni …», type that name + «.» (similar, not
// equal: owner Z-18), measure the note against the name input (gap, left edge, font, colour), the save state, the
// dialog's horizontal overflow; then type the name in capitals (equal key: no note). Dialogs are closed, nothing saved.
// Usage: node scripts/parity/s3-bw/bw1-app.mjs
import { chromium, openApp } from '../proto.mjs';

const TABS = [
  ['units', 'Yeni vahid'],
  ['products', 'Yeni məhsul'],
  ['varieties', 'Yeni sort'],
  ['tasks', 'Yeni əməliyyat'],
  ['materials', 'Yeni material'],
  ['categories', 'Yeni kateqoriya'],
  ['staff', 'Yeni işçi'],
  ['workers', 'Yeni kateqoriya'],
  ['customers', 'Yeni müştəri'],
];
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);

async function firstNames() {
  const page = await openApp(browser, '/registry/units', 1280);
  const names = {};
  for (const [tab] of TABS) {
    await page.goto(`http://localhost:5173/registry/${tab}`);
    await page.waitForLoadState('networkidle');
    await wait(page, 800);
    names[tab] = await page.evaluate(() => {
      const cell = document.querySelector('table tbody tr td');
      return cell ? cell.innerText.split('\n')[0].trim() : null;
    });
  }
  await page.context().close();
  return names;
}

const measure = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const note = d?.querySelector('p[role=status]');
    const input = d?.querySelector('input');
    const save = [...(d?.querySelectorAll('button') ?? [])].find((b) =>
      /Əlavə et|Yadda saxla/.test(b.innerText),
    );
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), b: Math.round(r.bottom) };
    };
    const n = box(note);
    const i = box(input);
    return {
      note: note?.innerText ?? null,
      gap: n && i ? n.y - i.b : null,
      leftDiff: n && i ? n.x - i.x : null,
      noteW: n?.w ?? null,
      inputW: i?.w ?? null,
      font: note ? getComputedStyle(note).fontSize : null,
      color: note ? getComputedStyle(note).color : null,
      saveOn: save ? !save.disabled : null,
      overflowX: d ? d.scrollWidth > d.clientWidth : null,
    };
  });

const names = await firstNames();
show('first names', names);
for (const width of [1280, 390]) {
  const page = await openApp(browser, '/registry/units', width);
  for (const [tab, title] of TABS) {
    const name = names[tab];
    if (!name) { show(`${width} ${tab}`, 'no row'); continue; }
    try {
      await page.goto(`http://localhost:5173/registry/${tab}`);
      await page.waitForLoadState('networkidle');
      await wait(page, 700);
      await page.getByRole('button', { name: title }).first().click();
      await wait(page, 500);
      const input = page.getByRole('dialog').locator('input').first();
      await input.fill(`${name}.`);
      await wait(page, 900);
      show(`${width} ${tab} similar «${name}.»`, await measure(page));
      await input.fill(name.toLocaleUpperCase('az'));
      await wait(page, 900);
      show(`${width} ${tab} capitals`, (await measure(page)).note);
      await page.keyboard.press('Escape');
      await wait(page, 300);
    } catch (e) {
      show(`${width} ${tab} FAILED`, String(e).split('\n')[0]);
    }
  }
  await page.context().close();
}
await browser.close();
