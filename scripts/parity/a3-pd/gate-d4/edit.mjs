// A3-PD D4 gate round 1: banners in edit mode (the edited planting is left out of the occupancy, P:13343), and an
// added second sort edited again (P:13377-13388: does «mövcud» count the edited record?). Both sides, f1k1.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d4/edit.mjs [proto|app] [width]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { banners, d, fill, short, show } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const A = side === 'app';
const browser = await chromium.launch();
const b = async (p, tag) => show(tag, short(await banners(p, side)));

async function openEdit(p, sort) {
  const card = A
    ? p.getByRole('region').getByRole('button', { name: new RegExp(sort) }).first()
    : p.locator('[data-screen-label="Kvartal detalı"] .agri-row').filter({ hasText: sort }).first();
  await card.click();
  await p.waitForTimeout(400);
  // The app keeps an earlier card expanded: take the first «Redaktə» after this card.
  const redakte = A ? card.locator('xpath=following::button[normalize-space()="Redaktə"]') : card.locator('xpath=..').getByRole('button', { name: 'Redaktə' });
  if (!(await redakte.first().isVisible().catch(() => false))) {
    await card.click();
    await p.waitForTimeout(400);
  }
  await redakte.first().click();
  await p.waitForTimeout(1500);
}
const cancel = async (p) => {
  await d(p, side).getByRole('button', { name: 'Ləğv et', exact: true }).last().click();
  await p.waitForTimeout(600);
};

try {
  const p = await openPlantings(browser, side, width);
  const row = A
    ? p.getByRole('button', { name: /1-ci kvartal/ }).first()
    : p.locator('[data-screen-label="Kvartallar"] .agri-row').filter({ hasText: '1-ci kvartal' }).first();
  await row.click();
  await p.waitForTimeout(700);
  await openEdit(p, 'Rozblov');
  show('E0 ranges', await d(p, side).getByPlaceholder('başlanğıc').evaluateAll((l) => l.map((i) => i.value)));
  await b(p, 'E1 edit Rozblov as opened');
  await fill(p, side, 0, '9', '10', '');
  await b(p, 'E2 edit Rozblov, range 1 = 9-10');
  await fill(p, side, 0, '9', '10', '3');
  await b(p, 'E3 edit Rozblov, range 1 = 9-10 with 3');
  await cancel(p);
  // A second sort added beside Golden, saved, then edited.
  await openHeaderCreate(p, side);
  await pick(p, side, 'kvartal axtar…', 'Alma bağı · 1-ci kvartal');
  await pick(p, side, 'sort axtar…', 'Gala');
  const lines = await d(p, side).getByPlaceholder('başlanğıc').count();
  for (let i = 1; i < lines; i += 1) await fill(p, side, i, '', '', '');
  await fill(p, side, 0, '6', '9', '3');
  await b(p, 'E4 create Gala 6-9 with 3');
  await d(p, side).getByRole('button', { name: 'Əkməni yarat' }).click();
  await p.waitForTimeout(1500);
  show('E4 drawer open after save', await d(p, side).isVisible().catch(() => false));
  await openEdit(p, 'Gala');
  show('E5 ranges', await d(p, side).getByPlaceholder('başlanğıc').evaluateAll((l) => l.map((i) => i.value)));
  await b(p, 'E5 edit Gala 6-9 with 3 as opened');
  await fill(p, side, 0, '6', '10', '3');
  await b(p, 'E6 edit Gala, 6-10 with 3');
} finally {
  await browser.close();
}
