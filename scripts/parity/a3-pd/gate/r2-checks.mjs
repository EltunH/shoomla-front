// A3-PD D1 gate round 2, app only: re-checks of the round 1 fixes that no round 1 script covers.
//  T  (G-4)  parcel labels follow the drawer orchard's land term in both directions (header Quba -> drawer Şamaxı,
//            header Şamaxı -> drawer Quba), and the header list / panel keep the header orchard's term.
//  V  (G-6)  Şamaxı: the create sort list leaves out the switched-off Bayanşirə; «Redaktə» on f2k2 Bayanşirə lists it
//            as chosen and saves (PATCH keeps an inactive variety); a parcel entry «+ Əkmə» on f2k2 takes Mədrəsə.
//  M  (Modal Escape guard) materials «Transfer» dialog: Escape in an open search list keeps the dialog, the next one
//            closes it.
// Usage: node scripts/parity/a3-pd/gate/r2-checks.mjs [width]
import { chromium, drawerState, openPlantings, pickerOpen, show } from '../h.mjs';
import { openApp } from '../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const d = (p) => p.getByRole('dialog');
const farmSwitch = async (p, name) => {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(900);
};
try {
  // T: header Quba, drawer «Bağ» -> Şamaxı
  let p = await openPlantings(browser, 'app', width);
  await p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await p.waitForTimeout(700);
  await d(p).getByLabel('Bağ', { exact: true }).selectOption({ label: 'Şamaxı Bağı' });
  await p.waitForTimeout(900);
  show('T1 header Quba, drawer Şamaxı: kvartal', (await drawerState(p, 'app')).fields.Kvartal?.value);
  show('T1 list', await pickerOpen(p, 'app', 'kvartal axtar…'));
  await p.keyboard.press('Escape');
  await d(p).getByLabel('Bağ', { exact: true }).selectOption({ label: 'Quba Bağı' });
  await p.waitForTimeout(900);
  show('T1b back to Quba: kvartal', (await drawerState(p, 'app')).fields.Kvartal?.value);
  await d(p).getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(300);
  show('T1c header list term (Quba)', (await p.locator('main').innerText()).match(/\d+-(ci|cü|cı|cu) (kvartal|parsel)/g)?.slice(0, 3));
  await p.context().close();

  // T2: header Şamaxı, drawer «Bağ» -> Quba
  p = await openPlantings(browser, 'app', width);
  await farmSwitch(p, 'Şamaxı Bağı');
  await p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await p.waitForTimeout(700);
  show('T2 header Şamaxı: kvartal', (await drawerState(p, 'app')).fields.Kvartal?.value);
  await d(p).getByLabel('Bağ', { exact: true }).selectOption({ label: 'Quba Bağı' });
  await p.waitForTimeout(900);
  show('T2 drawer Quba: kvartal', (await drawerState(p, 'app')).fields.Kvartal?.value);
  show('T2 list', await pickerOpen(p, 'app', 'kvartal axtar…'));
  await p.keyboard.press('Escape');
  await d(p).getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(300);
  show('T2c header list term (Şamaxı)', (await p.locator('main').innerText()).match(/\d+-(ci|cü|cı|cu) (kvartal|parsel)/g)?.slice(0, 3));

  // V: sort list of a create on Şamaxı, then the f2k2 edit
  await p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await p.waitForTimeout(700);
  show('V1 create Şamaxı state', (({ fields: f }) => ({ farm: f['Bağ']?.value, kv: f.Kvartal?.value, pr: f['Məhsul']?.value, so: f.Sort?.value }))(await drawerState(p, 'app')));
  show('V1 sort list', await pickerOpen(p, 'app', 'sort axtar…'));
  await p.keyboard.press('Escape');
  await d(p).getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(300);
  await p.goto(p.url().replace(/\?.*$/, '') + '?parcel=f2k2');
  await p.waitForTimeout(1200);
  const card = p.getByRole('region').getByRole('button', { name: /Bayanşirə/ }).first();
  show('V2 Bayanşirə cards', await p.getByRole('region').getByRole('button', { name: /Bayanşirə/ }).count());
  await card.click();
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Redaktə' }).first().click();
  await p.waitForTimeout(800);
  const e = await drawerState(p, 'app');
  show('V2 edit', { title: e.title, pr: e.fields['Məhsul']?.value, so: e.fields.Sort?.value });
  show('V2 edit sort list', await pickerOpen(p, 'app', 'sort axtar…'));
  await p.keyboard.press('Escape');
  await d(p).getByRole('button', { name: 'Yadda saxla' }).click();
  await p.waitForTimeout(1200);
  show('V2 after save: dialog', await d(p).count());
  show('V2 toasts / alerts', await p.locator('[data-sonner-toast], [role="status"], [role="alert"]').allInnerTexts());
  // V3: the parcel panel entry on the same parcel takes the first active sort
  const add = p.getByRole('button', { name: /Əkmə bu/ }).first();
  show('V3 panel add button', await add.count());
  if (await add.count()) {
    await add.click();
    await p.waitForTimeout(800);
    show('V3 panel entry f2k2', (({ fields: f }) => ({ kv: f.Kvartal?.value, pr: f['Məhsul']?.value, so: f.Sort?.value }))(await drawerState(p, 'app')));
    await d(p).getByRole('button', { name: 'Ləğv et' }).click();
  }
  await p.context().close();

  // M: Modal Escape guard on the materials transfer dialog
  p = await openApp(browser, '/materials', width, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(1200);
  const transfer = p.getByRole('button', { name: /^Transfer$/ }).first();
  show('M transfer buttons', await p.getByRole('button', { name: /^Transfer$/ }).count());
  if (await transfer.count()) {
    await transfer.click();
    await p.waitForTimeout(700);
    const box = d(p).locator('input[role="combobox"]:not([disabled])').first();
    show('M comboboxes', await d(p).locator('input[role="combobox"]').count());
    if (await box.count()) {
      await box.click();
      await p.waitForTimeout(200);
      show('M list open', await p.locator('[role="listbox"]').count());
      await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
      show('M after Escape 1: dialog / list', [await d(p).count(), await p.locator('[role="listbox"]').count()]);
      await p.keyboard.press('Escape');
      await p.waitForTimeout(400);
      show('M after Escape 2: dialog', await d(p).count());
    }
  }
  await p.context().close();
} finally {
  await browser.close();
}
