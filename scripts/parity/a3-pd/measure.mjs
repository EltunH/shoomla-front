// A3-PD slice 1: computed styles and boxes of the drawer frame and the place fields, at 1280 and 390, both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/measure.mjs [proto|app] [width]
import { chromium, drawerOf, neutralClick, openHeaderCreate, openPlantings, pick, show } from './h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();

const PROPS = [
  'fontSize',
  'fontWeight',
  'color',
  'backgroundColor',
  'paddingTop',
  'paddingLeft',
  'borderTopColor',
  'borderTopWidth',
  'borderTopLeftRadius',
  'marginTop',
  'lineHeight',
];
const box = (loc) =>
  loc.first().evaluate((e, props) => {
    const r = e.getBoundingClientRect();
    const c = getComputedStyle(e);
    const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    for (const p of props) o[p] = c[p];
    return o;
  }, PROPS);

try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  const d = drawerOf(p, side);
  show('panel', await box(side === 'app' ? d : p.locator('.agri-drawer-body').locator('..')));
  show('title', await box(d.getByText('Yeni əkmə', { exact: true })));
  show('subtitle', await box(d.getByText(/^Ağaclar anbarda/)));
  show('close', await box(side === 'app' ? d.getByRole('button', { name: 'Bağla' }) : p.locator('.agri-drawer-head button')));
  show('label Bağ', await box(d.locator('label').filter({ hasText: /^Bağ$/ })));
  show('select Bağ', await box(d.locator('select').first()));
  show('input Kvartal', await box(d.getByPlaceholder('kvartal axtar…')));
  show('input Məhsul', await box(d.getByPlaceholder('məhsul axtar…')));
  show('input Sort', await box(d.getByPlaceholder('sort axtar…')));
  show('select Hara', await box(d.locator('select').nth(1)));
  show('hint Hara', await box(d.getByText(/^Adi hal — bütün cərgə boyu/)));
  await d.getByPlaceholder('kvartal axtar…').click();
  await p.waitForTimeout(250);
  const list = side === 'app' ? p.locator('[role="listbox"]').locator('..') : p.locator('[data-selbox] > div').filter({ has: p.locator('div') }).first();
  show('list', await box(list));
  show('row selected', await box(side === 'app' ? p.locator('[role="option"][aria-selected="true"]') : p.locator('[data-selbox] > div > div').first()));
  show('row other', await box(side === 'app' ? p.locator('[role="option"][aria-selected="false"]') : p.locator('[data-selbox] > div > div').nth(1)));
  await d.getByPlaceholder('kvartal axtar…').fill('zzz');
  await p.waitForTimeout(250);
  show('none', await box(p.getByText('Tapılmadı.', { exact: true })));
  await neutralClick(p, side);
  await pick(p, side, 'sort axtar…', 'Digər sort…');
  show('custom', await box(d.getByPlaceholder(/Sortun adını yazın/)));
  show('cancel', await box(d.getByRole('button', { name: 'Ləğv et' })));
  show('save', await box(d.getByRole('button', { name: 'Əkməni yarat' })));
} finally {
  await browser.close();
}
