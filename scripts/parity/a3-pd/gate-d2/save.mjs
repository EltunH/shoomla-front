// A3-PD D2 gate round 1: NEW save on both sides. Stock before, a save of 2 trees, the mode and stock on the next
// header open; app also: a double click on save, a save of the exact remaining stock, a save with too few saplings,
// and the materials screen after it. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d2/save.mjs [proto|app]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from '../h.mjs';
import { calcText, card, typeRange } from './g.mjs';

const side = process.argv[2] ?? 'app';
const browser = await chromium.launch();
const saveBtn = (p) => drawerOf(p, side).getByRole('button', { name: 'Əkməni yarat' }).first();
const cardsOn = (p) =>
  drawerOf(p, side).evaluate((root) =>
    [...root.querySelectorAll('button')]
      .filter((b) => /^(Mövcud əkinin qeydi|Yeni əkin)/.test(b.innerText) && getComputedStyle(b).backgroundColor === 'rgb(240, 253, 244)')
      .map((b) => b.innerText.split('\n')[0]),
  );
const drawerOpen = async (p) => (side === 'app' ? p.getByRole('dialog').count() : p.locator('.agri-drawer-body').count());
const alerts = (p) =>
  side === 'app'
    ? p.getByRole('dialog').locator('[role="alert"]').allInnerTexts()
    : p.locator('.agri-drawer-body').evaluate((b) => [...b.querySelectorAll('span')].filter((s) => getComputedStyle(s).color === 'rgb(153, 27, 27)' && s.offsetParent).map((s) => s.innerText));
const seedlingRow = async (p) => {
  await p.getByRole('link', { name: 'Materiallar & Anbar' }).first().click();
  await p.waitForTimeout(1500);
  return p.evaluate(() => [...document.querySelectorAll('tr, li, [role="row"], a, div')].filter((e) => e.children.length < 12 && /Alma tingi/.test(e.innerText) && e.innerText.length < 200).map((e) => e.innerText.replace(/\s+/g, ' ')).at(-1));
};
async function newSave(p, row, tpr, how = 'click') {
  await openHeaderCreate(p, side);
  show(`  open: chosen`, await cardsOn(p));
  if (!(await cardsOn(p)).includes('Yeni əkin')) await card(p, side, 'Yeni əkin').click();
  await pick(p, side, 'sort axtar…', 'Gala');
  await typeRange(p, side, row, row, tpr);
  await p.waitForTimeout(900);
  show(`  before save row ${row} tpr ${tpr}`, await calcText(p, side));
  if (how === 'dblclick') await saveBtn(p).dblclick();
  else await saveBtn(p).click();
  await p.waitForTimeout(1500);
  const open = await drawerOpen(p);
  show(`  after save: drawer open / alerts / error text`, [open, open ? await alerts(p) : [], open && side === 'app' ? await p.getByRole('dialog').getByText(/Anbarda ting çatmır/).allInnerTexts() : []]);
  if (open && side === 'app') { await p.getByRole('button', { name: 'Ləğv et' }).click(); await p.waitForTimeout(500); }
}
try {
  const p = await openPlantings(browser, side);
  if (side === 'app') show('M0 materials before', await seedlingRow(p)), await p.getByRole('link', { name: /^Əkmələr/ }).first().click(), await p.waitForTimeout(1200);
  show('N1 NEW save 2 trees', '');
  await newSave(p, '1', '2');
  await openHeaderCreate(p, side);
  show('N2 next header open: chosen, calc', [await cardsOn(p), await calcText(p, side)]);
  if (side === 'app') {
    await p.getByRole('button', { name: 'Ləğv et' }).click();
    await p.waitForTimeout(500);
    show('N3 double click save, 98 trees', '');
    await newSave(p, '2', '98', 'dblclick');
    show('N3 materials', await seedlingRow(p));
    await p.getByRole('link', { name: /^Əkmələr/ }).first().click();
    await p.waitForTimeout(1200);
    show('N4 exact remaining stock (100)', '');
    await newSave(p, '3', '100');
    show('N5 save with 0 in stock, 5 trees', '');
    await newSave(p, '4', '5');
    show('N5 materials', await seedlingRow(p));
  }
} finally {
  await browser.close();
}
