// A3-PD D1 gate round 1: computed styles of the drawer frame and the place fields (overlay, head, body, footer, close
// icon, labels, controls, list rows, custom name input), one width per run.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate/frame.mjs [proto|app] [width]
import { chromium, drawerOf, neutralClick, openHeaderCreate, openPlantings, pick, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const P = ['fontSize', 'fontWeight', 'lineHeight', 'color', 'backgroundColor', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'borderTopWidth', 'borderTopColor', 'borderBottomWidth', 'borderBottomColor', 'borderTopLeftRadius', 'marginBottom', 'marginTop', 'boxShadow', 'cursor', 'gap'];
const st = (loc) =>
  loc.first().evaluate((e, P) => {
    const r = e.getBoundingClientRect();
    const c = getComputedStyle(e);
    const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    for (const k of P) o[k] = c[k];
    return o;
  }, P).catch((e) => `missing: ${e.message.split('\n')[0]}`);
try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  const d = drawerOf(p, side);
  const panel = side === 'app' ? d : p.locator('.agri-drawer-body').locator('..');
  show('overlay', await st(side === 'app' ? p.locator('[data-state="open"].fixed.inset-0').first() : panel.locator('..')));
  show('panel', await st(panel));
  show('head', await st(side === 'app' ? d.locator('h2').locator('xpath=../..') : p.locator('.agri-drawer-head')));
  show('title', await st(d.getByText('Yeni əkmə', { exact: true })));
  show('subtitle', await st(d.getByText(/^Ağaclar anbarda/)));
  const close = side === 'app' ? d.getByRole('button', { name: 'Bağla' }) : p.locator('.agri-drawer-head button');
  show('close', await st(close));
  show('close icon', await st(close.locator('svg')));
  show('body', await st(side === 'app' ? d.locator('form').locator('xpath=../..') : p.locator('.agri-drawer-body')));
  show('footer', await st(side === 'app' ? d.getByRole('button', { name: 'Ləğv et' }).locator('..') : d.getByRole('button', { name: 'Ləğv et' }).locator('..')));
  show('label Kvartal', await st(d.locator('label').filter({ hasText: /^Kvartal/ })));
  show('select Bağ', await st(d.locator('select').first()));
  show('input Kvartal', await st(d.getByPlaceholder('kvartal axtar…')));
  show('input Sort', await st(d.getByPlaceholder('sort axtar…')));
  show('select Hara', await st(d.locator('select').nth(1)));
  await d.getByPlaceholder('kvartal axtar…').hover();
  show('input Kvartal hover', await st(d.getByPlaceholder('kvartal axtar…')));
  await d.getByPlaceholder('kvartal axtar…').click();
  await p.waitForTimeout(250);
  show('input Kvartal focus', await st(d.getByPlaceholder('kvartal axtar…')));
  const rows = side === 'app' ? p.locator('[role="option"]') : p.locator('[data-selbox] > div > div');
  show('row 0', await st(rows.nth(0)));
  await rows.nth(1).hover();
  show('row 1 hover', await st(rows.nth(1)));
  await neutralClick(p, side);
  await pick(p, side, 'sort axtar…', 'Digər sort…');
  show('custom', await st(d.getByPlaceholder(/Sortun adını yazın/)));
  show('cancel', await st(d.getByRole('button', { name: 'Ləğv et' })));
  show('save', await st(d.getByRole('button', { name: 'Əkməni yarat' })));
  await d.getByRole('button', { name: 'Ləğv et' }).hover();
  show('cancel hover', await st(d.getByRole('button', { name: 'Ləğv et' })));
} finally {
  await browser.close();
}
