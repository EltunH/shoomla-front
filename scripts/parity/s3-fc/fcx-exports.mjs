// Group FC pre-gate reader check, item 5 (FC3 exports): per role (sahib, muhasib, menecer, baxis; aqronom from
// Sahə işləri) the export drawer of every finance tab: the types offered and the first type; for `fin`, `maya`,
// `mayaiz` the hint's row count against the file's rows and the money columns; then the same under «Bütün bağlar».
// Usage: node scripts/parity/s3-fc/fcx-exports.mjs [width=1280] [email=sahib@shoomla.az] > <outside the repo>
import { chromium, exportRows, financeTab, navTo, pickFarm, show, start, step, wait } from './fcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
const TABS = ['Gəlir', 'Məsrəf', 'Kassa', 'Maya', 'Sərmayə', 'Göndərmələr', 'Saxlama lotları', 'Ziyan'];
const firstType = async (p) => {
  await p.getByRole('button', { name: 'İxrac', exact: true }).first().click();
  await wait(p, 900);
  const drawer = p.getByRole('dialog', { name: 'Hesabat ixracı' });
  const sel = drawer.getByRole('combobox', { name: 'Hesabat tipi' });
  const out = { first: await sel.inputValue(), options: await sel.locator('option').evaluateAll((o) => o.map((x) => x.value)) };
  await p.keyboard.press('Escape');
  await wait(p, 300);
  if (await drawer.isVisible()) await drawer.getByRole('button', { name: /^(Bağla|Ləğv et|İmtina)$/ }).first().click().catch(() => {});
  await wait(p, 300);
  return out;
};
const counts = async (p, tag) => {
  for (const type of ['fin', 'maya', 'mayaiz']) {
    const f = await exportRows(p, type);
    if (f.missing) { show(`${tag} ${type}`, { missing: true, options: f.options }); continue; }
    const hinted = Number(/· (\d+) sətir/.exec(f.hint ?? '')?.[1] ?? NaN);
    show(`${tag} ${type}`, { hinted, fileRows: f.rows?.length ?? null, equal: hinted === f.rows?.length, money: /₼/.test(f.head ?? ''), head: f.head?.slice(0, 120) });
  }
};

try {
  const fieldOnly = /aqronom|operator/.test(email);
  const p = await start(browser, fieldOnly ? '/field-work' : '/finance', width, email);
  if (fieldOnly) {
    await step('X-0 field-work drawer', async () => show('X-0 field-work', await firstType(p)));
  } else {
    for (const tab of TABS) {
      await step(`X-1 ${tab}`, async () => {
        await financeTab(p, width, tab);
        show(`X-1 ${tab}`, await firstType(p));
      });
    }
    await step('X-2 one farm counts', async () => {
      await financeTab(p, width, 'Gəlir');
      await counts(p, 'X-2');
    });
    await step('X-3 all farms counts', async () => {
      const farmButton = p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first();
      if (!(await farmButton.count())) { show('X-3', 'no farm switch'); return; }
      await pickFarm(p, 'Bütün bağlar');
      await financeTab(p, width, 'Gəlir');
      await counts(p, 'X-3');
    });
    await step('X-4 other module drawer', async () => {
      await navTo(p, width, '/materials');
      show('X-4 materials', await firstType(p));
    });
  }
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
