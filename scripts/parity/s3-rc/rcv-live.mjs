// RCV live run (units 1-4) on the shared dev server, one width per run. Every page logs «RELOAD (run void)» on a
// full reload (rcx-lib). Usage: node scripts/parity/s3-rc/rcv-live.mjs [width=1280] > <outside the repo>, then copy
// the output to scripts/parity/s3-rc/out/rcv-live-<width>.txt (a repo write during the run reloads the shared page).
import {
  btnInModal,
  chromium,
  clearToasts,
  dlg,
  navTo,
  openEdit,
  pickFarm,
  registryTab,
  rowByName,
  cardByName,
  show,
  start,
  toastAfter,
  wait,
} from './rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const text = async (locator) => (await locator.innerText()).replace(/\s*\n+\s*/g, ' | ');
const exists = async (p, name) =>
  (await rowByName(p, name).count()) + (width < 768 ? await cardByName(p, name).count() : 0) > 0;
const browser = await chromium.launch();

async function planTaskPicker(email) {
  const p = await start(browser, '/field-work', width, email);
  await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
  await wait(p, 900);
  const drawer = dlg(p);
  const picker = drawer.locator('input[role="combobox"][id*="-task-"]').first();
  await picker.click();
  await wait(p, 500);
  const options = await drawer.getByRole('listbox').getByRole('option').allInnerTexts();
  const addRow = await drawer.getByRole('button', { name: '+ Yeni əməliyyat növü… (tam forma)' }).count();
  await p.context().close();
  return { options: options.slice(0, 4), addRow };
}

try {
  // RCV-2 (Q277 b): the plan drawer quick add only for the task-type writers.
  show('U2 operator', await planTaskPicker('operator@shoomla.az'));
  show('U2 owner', await planTaskPicker('sahib@shoomla.az'));

  // RCV-3: a name clash keeps the modal with the field error (422 3.10.5-unique).
  {
    const p = await start(browser, '/registry/units', width);
    await p.getByRole('button', { name: 'Yeni vahid', exact: true }).click();
    await wait(p, 500);
    await dlg(p).getByLabel(/Vahid adı/).fill('KQ');
    await dlg(p).getByLabel(/Qısaltma/).fill('x');
    await btnInModal(p, 'Əlavə et').click();
    await wait(p, 900);
    show('U3 unit dup', { dialog: await text(dlg(p)) });
    await btnInModal(p, 'Ləğv et').click();
    await registryTab(p, width, 'tasks');
    await p.getByRole('button', { name: 'Yeni əməliyyat', exact: true }).click();
    await wait(p, 600);
    await dlg(p).getByLabel(/^Ad/).fill('budama');
    await btnInModal(p, 'Əlavə et').click();
    await wait(p, 900);
    show('U3 task dup', { dialog: await text(dlg(p)) });
    await p.context().close();
  }

  // RCV-4 (Q204 a): the pickers read the active units; a user unit switched off leaves them.
  {
    const p = await start(browser, '/registry/units', width);
    const sw = (width < 768 ? cardByName(p, 'QA-Qutu') : rowByName(p, 'QA-Qutu')).getByRole('switch');
    await sw.click();
    await wait(p, 400);
    if (await btnInModal(p, 'Deaktiv et').count()) await btnInModal(p, 'Deaktiv et').click();
    await wait(p, 700);
    await clearToasts(p);
    await registryTab(p, width, 'materials');
    await p.getByRole('button', { name: 'Yeni material', exact: true }).click();
    await wait(p, 700);
    const unit = dlg(p).getByLabel(/^Vahid/);
    show('U4 material units', await unit.locator('option').allInnerTexts());
    await btnInModal(p, 'Ləğv et').click();
    await registryTab(p, width, 'tasks');
    await p.getByRole('button', { name: 'Yeni əməliyyat', exact: true }).click();
    await wait(p, 600);
    show('U4 task units', await dlg(p).getByLabel(/^Vahid/).locator('option').allInnerTexts());
    await btnInModal(p, 'Ləğv et').click();
    await navTo(p, width, '/materials');
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(p, 900);
    await p.getByRole('button', { name: 'Tara növü', exact: true }).click();
    await wait(p, 900);
    show('U4 tara units', await dlg(p).getByRole('combobox', { name: 'Vahid' }).locator('option').allInnerTexts());
    await p.context().close();
  }

  // RCV-1 (B3): a used task warns and is deleted; the Şamaxı journal keeps «Tor çəkmə».
  {
    const p = await start(browser, '/field-work', width);
    await pickFarm(p, 'Şamaxı Bağı');
    const journal = async () => {
      await p.getByLabel('Başlanğıc tarixi').first().fill('2026-08-01');
      await wait(p, 1200);
      return ((await p.locator('main').innerText()).match(/Tor çəkmə/g) ?? []).length;
    };
    const before = await journal();
    await registryTab(p, width, 'tasks');
    await openEdit(p, width, 'Tor çəkmə');
    await btnInModal(p, 'Sil').click();
    await wait(p, 900);
    const confirm = await text(dlg(p));
    const enabled = await btnInModal(p, 'Sil').isEnabled();
    await btnInModal(p, 'Sil').click();
    show('U1 task delete', { confirm, enabled, toast: await toastAfter(p) });
    await wait(p, 600);
    show('U1 task row left', { inList: await exists(p, 'Tor çəkmə') });
    await navTo(p, width, '/field-work');
    await wait(p, 900);
    show('U1 journal keeps name', { before, after: await journal() });
    await p.context().close();
  }
  // RCV-1 (B3): a product kvartals use warns and is deleted; the land list keeps «Gilas».
  {
    const p = await start(browser, '/orchards', width, 'sezon@shoomla.az');
    await pickFarm(p, 'Sezon Bağı');
    await wait(p, 1200);
    const landBefore = ((await p.locator('main').innerText()).match(/Gilas/g) ?? []).length;
    await registryTab(p, width, 'products');
    await openEdit(p, width, 'Gilas');
    await btnInModal(p, 'Sil').click();
    await wait(p, 900);
    const confirm = await text(dlg(p));
    await btnInModal(p, 'Sil').click();
    show('U1 product delete', { confirm, toast: await toastAfter(p) });
    await wait(p, 600);
    show('U1 product row left', { inList: await exists(p, 'Gilas') });
    await navTo(p, width, '/orchards');
    await wait(p, 1500);
    const main = await p.locator('main').innerText();
    show('U1 land keeps name', { gilas: (main.match(/Gilas/g) ?? []).length, before: landBefore });
    await p.context().close();
  }
  // RCV-1: a material with stock stays blocked.
  {
    const p = await start(browser, '/registry/materials', width);
    await openEdit(p, width, 'Topaz 100 EC');
    await btnInModal(p, 'Sil').click();
    await wait(p, 900);
    show('U1 material stock', { confirm: await text(dlg(p)), enabled: await btnInModal(p, 'Sil').isEnabled() });
    await p.context().close();
  }
} finally {
  await browser.close();
}
