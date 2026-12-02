// Gate BF1x round 1 fixes: the builder's live check of the controls the fixes touched, on the app
// (http://localhost:5173, MSW mock). G-1: the import modal title of the four catalogue tabs (the prototype `lbl`,
// P:9413-9416) and its card size; G-3: the Materiallar «İxrac» under «Bütün bağlar» (owner Q645 a: one row per orchard,
// «Bağ» last) next to the Əməliyyatlar one. Each step in a fresh context; nothing here edits a repo file.
// Usage: node scripts/parity/bf/bf1x-fix-app.mjs [width] [step regex]
import { readFile } from 'node:fs/promises';
import { box, dialog, go, open, overflow, pickFarm, show, toastAfter, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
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
    const ids = el.getAttribute('aria-labelledby');
    return ids
      ? ids
          .split(' ')
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' ')
      : (el.getAttribute('aria-label') ?? '');
  });

try {
  for (const tab of ['workers', 'varieties', 'tasks', 'materials']) {
    await step(`TITLE ${tab}`, async () => {
      const p = await page('sahib@shoomla.az', tab);
      await p.getByRole('button', { name: 'İmport' }).click();
      await wait(p, 500);
      show(`TITLE ${tab} name`, await titleOf(dialog(p)));
      show(`TITLE ${tab} empty box`, await box(dialog(p)));
      show(`TITLE ${tab} overflow`, await overflow(p));
      await p.context().close();
    });
  }

  for (const tab of ['materials', 'tasks']) {
    await step(`ALL export ${tab}`, async () => {
      const p = await page('sahib@shoomla.az', tab, 'Bütün bağlar');
      const [download] = await Promise.all([
        p.waitForEvent('download'),
        p.getByRole('button', { name: 'İxrac' }).click(),
      ]);
      show(`ALL ${tab} file`, download.suggestedFilename());
      const lines = (await readFile(await download.path(), 'utf8')).split('\r\n');
      show(`ALL ${tab} lines`, lines.length);
      lines.forEach((line) => show(`ALL ${tab} line`, line));
      show(`ALL ${tab} toast`, await toastAfter(p));
      await p.context().close();
    });
  }

  await step('ONE export materials', async () => {
    const p = await page('sahib@shoomla.az', 'materials');
    const [download] = await Promise.all([
      p.waitForEvent('download'),
      p.getByRole('button', { name: 'İxrac' }).click(),
    ]);
    const lines = (await readFile(await download.path(), 'utf8')).split('\r\n');
    show('ONE materials head', lines[0]);
    show('ONE materials lines', lines.length);
    await p.context().close();
  });
} finally {
  await browser.close();
}
