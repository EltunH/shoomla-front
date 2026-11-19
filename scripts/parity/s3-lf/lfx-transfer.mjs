// Group LF pre-gate reader check, item 5 follow-up (sahib@, one page): a Quba → Şamaxı transfer of `material` (unpriced
// «Karbamid» by default), the dialog after «Transfer et», then the bulk-price meta of both orchards and the search
// «anbarı» in Şamaxı.
// Usage: node scripts/parity/s3-lf/lfx-transfer.mjs [width=1280] [material=Karbamid] [qty=10] > <outside the repo>
import { chromium, closeAll, dlg, farm, mainLines, show, start, step, toasts, wait } from './lfx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const material = process.argv[3] ?? 'Karbamid';
const qty = process.argv[4] ?? '10';
const browser = await chromium.launch();
const rowOf = (p, name) => p.locator('main section div.relative').filter({ has: p.locator(':scope > span', { hasText: new RegExp(`^${name}`) }) }).first();
async function bulk(p, tag) {
  await p.getByRole('button', { name: 'Toplu qiymət ver' }).click();
  await wait(p, 1000);
  show(`${tag} bulk`, await dlg(p).locator('li').evaluateAll((l) => l.map((x) => x.innerText.replace(/\n+/g, ' | '))));
  await closeAll(p);
}

try {
  const p = await start(browser, '/materials', width);
  await step('W-1 transfer', async () => {
    await rowOf(p, material).getByRole('button', { name: 'Transfer' }).click();
    await wait(p, 1000);
    await dlg(p).getByPlaceholder(/^neçə /).fill(qty);
    for (const label of [/^İstəyən/, /^Təhvil verən/]) {
      const input = dlg(p).getByLabel(label).first();
      await input.click();
      await wait(p, 400);
      const options = p.locator('[role="listbox"] [role="option"]:visible');
      show(`W-1 ${label.source} options`, (await options.allInnerTexts()).slice(0, 4));
      await options.first().click();
      await wait(p, 300);
      show(`W-1 ${label.source} value`, await input.inputValue());
    }
    await dlg(p).getByRole('button', { name: 'Transfer et' }).click();
    await wait(p, 1800);
    show('W-1 toasts', await toasts(p));
    if (await dlg(p).count()) show('W-1 left open', await mainLines(p, 'dialog'));
  });
  await closeAll(p);
  await step('R-1 Quba', () => bulk(p, 'R-1 Quba'));
  await step('R-2 Şamaxı', async () => {
    await farm(p, 'Şamaxı');
    await bulk(p, 'R-2 Şamaxı');
    await p.getByRole('textbox', { name: 'Materiallarda axtar' }).fill(material);
    await wait(p, 600);
    show('R-2 Şamaxı search', (await mainLines(p)).filter((t) => /qeyd|anbarı|kq|ədəd/.test(t)).slice(0, 8));
  });
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
