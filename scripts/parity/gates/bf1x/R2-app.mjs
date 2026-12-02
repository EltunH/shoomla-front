// Gate BF1x round 2 (checker): re-check of the round 1 fixes on the app (http://localhost:5173, MSW mock).
// G-1: the import modal title of the four catalogue tabs (az at the given width, en for tasks); G-3: the «İxrac» of the
// four tabs under «Bütün bağlar» (sahib@, teskilat@, bos@), the single-orchard materials export, and the round trip:
// the «Bütün bağlar» file picked back into one orchard's import. Read only: writes go only to the page's MSW mock.
// Usage: timeout 280 node scripts/parity/gates/bf1x/R2-app.mjs [width] [step regex]
import { readFile } from 'node:fs/promises';
import { APP_URL, box, dialog, go, open, overflow, pickFarm, show, toastAfter, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const TABS = ['materials', 'workers', 'varieties', 'tasks'];
const browser = await launch();
const step = async (tag, fn) => {
  if (only && !only.test(tag)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const page = async (email, tab, farm) => {
  const { page: p } = await open(browser, { email, width });
  if (farm) await pickFarm(p, farm);
  await go(p, `/registry/${tab}`);
  await wait(p, 700);
  return p;
};
const titleOf = (loc) =>
  loc.evaluate((el) => {
    const id = el.getAttribute('aria-labelledby')?.split(' ')[0];
    const h = id ? document.getElementById(id) : null;
    if (!h) return el.getAttribute('aria-label') ?? '';
    const r = h.getBoundingClientRect();
    const lh = parseFloat(getComputedStyle(h).lineHeight) || 1;
    return `${h.textContent} | h=${Math.round(r.height)} lines=${Math.round(r.height / lh)}`;
  });
const exportFile = async (p) => {
  const [download] = await Promise.all([
    p.waitForEvent('download', { timeout: 8000 }),
    p.getByRole('button', { name: 'İxrac' }).click(),
  ]);
  return { name: download.suggestedFilename(), bytes: await readFile(await download.path()) };
};
const preview = async (p, ms = 1800) => {
  const d = dialog(p);
  await wait(p, ms);
  const counts = await d.locator('span.tnum').first().innerText().catch(() => null);
  const rows = await d
    .locator('ul[aria-label="Önizləmə"] > li')
    .evaluateAll((list) => list.map((li) => [...li.children].map((c) => c.textContent.trim()).join(' ')));
  const mapping = await d
    .locator('select')
    .evaluateAll((list) => list.map((s) => `${s.labels[0]?.textContent}=${s.selectedOptions[0]?.textContent}`));
  const options = await d
    .locator('select')
    .first()
    .evaluate((s) => [...s.options].map((o) => o.textContent))
    .catch(() => []);
  const save = d.getByRole('button', { name: /^Yaz — / });
  return { counts, rows, mapping, options, save: `${await save.innerText()} disabled=${await save.isDisabled()}` };
};

try {
  for (const tab of TABS) {
    await step(`TITLE ${tab}`, async () => {
      const p = await page('sahib@shoomla.az', tab);
      await p.getByRole('button', { name: 'İmport' }).click();
      await wait(p, 500);
      show(`TITLE ${tab} ${width}`, await titleOf(dialog(p)));
      show(`TITLE ${tab} ${width} empty box`, await box(dialog(p)));
      show(`TITLE ${tab} ${width} overflow`, await overflow(p));
      await p.context().close();
    });
  }

  await step('EN tasks title', async () => {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await context.addInitScript(() =>
      localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'en' }, version: 1 })),
    );
    const p = await context.newPage();
    await p.goto(APP_URL);
    await p.getByLabel('E-mail').fill('sahib@shoomla.az');
    await p.getByLabel('Password').fill('demo1234');
    await p.getByRole('button', { name: 'Sign in' }).click();
    await p.waitForLoadState('networkidle');
    await wait(p, 700);
    for (const tab of ['tasks', 'workers']) {
      await go(p, `/registry/${tab}`);
      await p.getByRole('button', { name: 'Import' }).click();
      await wait(p, 500);
      show(`EN ${tab} title`, await titleOf(dialog(p)));
      show(`EN ${tab} box`, await box(dialog(p)));
      await p.keyboard.press('Escape');
      await wait(p, 400);
    }
    await context.close();
  });

  for (const [email, tab] of [
    ...TABS.map((tab) => ['sahib@shoomla.az', tab]),
    ['teskilat@shoomla.az', 'materials'],
    ['bos@shoomla.az', 'materials'],
  ]) {
    await step(`ALL export ${email} ${tab}`, async () => {
      const p = await page(email, tab, 'Bütün bağlar');
      const { name, bytes } = await exportFile(p);
      const lines = bytes.toString('utf8').split('\r\n');
      show(`ALL ${email} ${tab} file`, `${name} lines=${lines.length} bom=${bytes[0] === 0xef}`);
      show(`ALL ${email} ${tab} head`, lines[0]);
      const perFarm = {};
      for (const line of lines.slice(1)) {
        const farm = line.split(';').at(-1);
        perFarm[farm] = (perFarm[farm] ?? 0) + 1;
      }
      show(`ALL ${email} ${tab} rows per farm`, perFarm);
      if (tab === 'materials') lines.forEach((line) => show(`ALL ${email} ${tab} line`, line));
      show(`ALL ${email} ${tab} toast`, await toastAfter(p));
      await p.context().close();
    });
  }

  for (const [email, farm] of [
    ['sahib@shoomla.az', null],
    ['sahib@shoomla.az', 'Şamaxı Bağı'],
    ['baxis@shoomla.az', null],
  ]) {
    await step(`ONE export materials ${email} ${farm ?? 'default'}`, async () => {
      const p = await page(email, 'materials', farm);
      const { name, bytes } = await exportFile(p);
      const lines = bytes.toString('utf8').split('\r\n');
      show(`ONE ${email} ${farm ?? 'default'} file`, `${name} lines=${lines.length}`);
      lines.forEach((line) => show(`ONE ${email} ${farm ?? 'default'} line`, line));
      await p.context().close();
    });
  }

  for (const tab of TABS) {
    await step(`RT ${tab}`, async () => {
      const p = await page('sahib@shoomla.az', tab, 'Bütün bağlar');
      const { name, bytes } = await exportFile(p);
      await wait(p, 600);
      await pickFarm(p, 'Quba Bağı');
      await go(p, `/registry/${tab}`);
      await p.getByRole('button', { name: 'İmport' }).click();
      await wait(p, 500);
      await dialog(p).locator('input[type="file"]').setInputFiles({ name, mimeType: 'text/csv', buffer: bytes });
      const r = await preview(p, 2200);
      show(`RT ${tab} counts`, r.counts);
      show(`RT ${tab} mapping`, r.mapping);
      show(`RT ${tab} column options`, r.options);
      show(`RT ${tab} listed`, r.rows.length);
      r.rows.forEach((row) => show(`RT ${tab} row`, row));
      show(`RT ${tab} save`, r.save);
      await p.context().close();
    });
  }
} finally {
  await browser.close();
}
