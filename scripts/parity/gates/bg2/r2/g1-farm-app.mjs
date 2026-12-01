// Gate BG2 round 2, G-1: «Yeni bağ» look-alike note (Q451 b, Q435 a) and the used-name 422 under the backend name key.
// Rows B-17 / B-18 of docs/inventory/drafts/shell-farm-switcher-au3.md plus the edge set around them.
// Usage: node scripts/parity/gates/bg2/r2/g1-farm-app.mjs [width] > <scratchpad>/g1-farm-app-<width>.txt
import { box, flush, open, overflow, show, switcher, wait } from '../lib.mjs';
import { launch } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};

async function openForm(page) {
  await switcher(page).click();
  await page.getByRole('menuitem', { name: 'Yeni bağ yarat' }).click();
  const dialog = page.getByRole('dialog', { name: 'Yeni bağ' });
  await dialog.waitFor();
  return dialog;
}
async function state(page, dialog, typed) {
  const name = dialog.getByLabel('Bağın adı', { exact: false });
  await name.fill(typed);
  await wait(page, 300);
  const note = dialog.locator('p[role=status]');
  const hasNote = (await note.count()) > 0;
  return {
    typed,
    note: hasNote ? await note.innerText() : null,
    noteColor: hasNote ? await note.evaluate((e) => getComputedStyle(e).color) : null,
    dialog: await box(dialog),
    saveDisabled: await dialog.getByRole('button', { name: 'Bağı yarat' }).isDisabled(),
  };
}
async function save(page, dialog, log) {
  const before = log.writes.length;
  await dialog.getByRole('button', { name: 'Bağı yarat' }).click();
  await wait(page, 1200);
  const open = await page.getByRole('dialog', { name: 'Yeni bağ' }).count();
  return {
    writes: log.writes.slice(before).map((w) => w.slice(0, 160)),
    bad: log.bad.slice(-1),
    dialogOpen: open,
    fieldError: open ? (await dialog.innerText()).split('\n').filter((t) => /artıq var|Xəta/.test(t)) : null,
    switcher: open ? '(dialog open)' : (await switcher(page).innerText()).replace(/\n/g, ' '),
  };
}

const browser = await launch();
try {
  console.log(`== sahib @${width}`);
  await step('sahib', async () => {
    const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/orchards' });
    let dialog = await openForm(page);
    for (const typed of ['A', 'Qu', 'Quba Bağı.', 'quba  bağı', 'Samaxi Bagi', 'QUBA BAĞI', 'quba bağı ']) {
      show(`type «${typed}»`, await state(page, dialog, typed));
    }
    show('save «quba bağı » (same name, trailing space)', await save(page, dialog, log));
    show('save «QUBA BAĞI»', (await state(page, dialog, 'QUBA BAĞI'), await save(page, dialog, log)));
    show('B-17 «Quba Bagi»', await state(page, dialog, 'Quba Bagi'));
    show('B-17 save', await save(page, dialog, log));
    show('overflow', await overflow(page));
    dialog = await openForm(page);
    show('reopen: name / note', [await dialog.getByLabel('Bağın adı', { exact: false }).inputValue(), await dialog.locator('p[role=status]').count()]);
    // Now «Quba Bağı» and «Quba Bagi» exist: «quba bagı» equals «Quba Bagi» under the key, only looks like «Quba Bağı».
    show('«quba bagı» after «Quba Bagi» exists', await state(page, dialog, 'quba bagı'));
    show('save «quba bagı»', await save(page, dialog, log));
    show('«Quba Bəgi» (two look-alikes)', await state(page, dialog, 'Quba Bəgi'));
    show('overflow', await overflow(page));
    await page.keyboard.press('Escape');
    flush('sahib', log);
    await context.close();
  });

  console.log(`== teskilat (another organisation) @${width}`);
  await step('teskilat', async () => {
    const { context, page, log } = await open(browser, { email: 'teskilat@shoomla.az', width, path: '/orchards' });
    const dialog = await openForm(page);
    show('«Sezon Bagi»', await state(page, dialog, 'Sezon Bagi'));
    show('«Quba Bagi» (a farm of another organisation)', await state(page, dialog, 'Quba Bagi'));
    show('save «Quba Bağı» (used only in another organisation)', (await state(page, dialog, 'Quba Bağı'), await save(page, dialog, log)));
    flush('teskilat', log);
    await context.close();
  });

  console.log(`== menecer @${width}`);
  await step('menecer', async () => {
    const { context, page, log } = await open(browser, { email: 'menecer@shoomla.az', width, path: '/orchards' });
    const dialog = await openForm(page);
    show('«Quba Bagi»', await state(page, dialog, 'Quba Bagi'));
    show('«quba bağı»', await state(page, dialog, 'quba bağı'));
    flush('menecer', log);
    await context.close();
  });
} finally {
  await browser.close();
}
