// Gate BG6 round 1, checker B: FC4 weights on the prototype (owner data, Sahib, Quba Bağı): lot list «İlkin / Qalıq»,
// LT-001 card (sort table, QALIQ total), lot form «Cəmi» boundaries incl. 999.995 / 999.999 (P:12376 rounds the sum
// before `qtyKgStr` P:8212), Göndərmələr «Çəki». Writes nothing.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg6/B/B-weights-proto.mjs [width] > <scratch>/B-weights-proto-<width>.txt
import { finTab, modal, openFin, show } from '../../../fin-a/lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const rows = (p) => p.locator('main tr.agri-row, main tbody tr').evaluateAll((r) => r.slice(0, 6).map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 170)));
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    console.log(`${tag} FAILED: ${String(e).split('\n')[0]}`);
  }
};
try {
  const p = await openFin(browser, width, { tab: 'Saxlama lotları', farm: 'Quba Bağı' });
  await step('lots', async () => {
    show('L rows', await rows(p));
    show('L scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
    await p.locator('main tr', { hasText: 'LT-001' }).first().click();
    await wait(p, 700);
    const t = (await modal(p))?.text ?? [];
    const i = t.indexOf('SORT');
    show('L LT-001 sort table', t.slice(i, i + 16));
    const j = t.lastIndexOf('QALIQ');
    show('L LT-001 QALIQ total', t.slice(j, j + 3));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    const close = p.getByText('Bağla', { exact: true });
    if (await modal(p)) await close.last().click().catch(() => {});
    await wait(p, 400);
  });
  await step('form', async () => {
    await p.getByRole('button', { name: /Yeni lot/ }).first().click();
    await wait(p, 600);
    const kq = p.locator('input[placeholder="kq *"]').first();
    for (const v of ['999.99', '999.994', '999.995', '999.999', '1000']) {
      await kq.fill(v);
      await wait(p, 250);
      show(`F qty «${v}»`, (await modal(p))?.text?.filter((x) => /^Cəmi:/.test(x)));
    }
    await p.keyboard.press('Escape');
    await wait(p, 300);
    if (await modal(p)) await p.getByText('İmtina', { exact: true }).last().click().catch(() => {});
    await wait(p, 400);
  });
  await step('ship', async () => {
    await finTab(p, 'Göndərmələr');
    show('S rows', await rows(p));
    show('S scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
  });
} finally {
  await browser.close();
}
