// Group LF pre-gate reader check, item 5 (LF5 stock, sahib@, one page): the search chip and the group counts on both
// state groups and the category cards; Şamaxı «Anker» at 0 (Sayım, no Transfer), its Sayım +5 and what follows (row,
// Transfer, bulk-price meta, the «Tamamla» batch picker); a Quba → Şamaxı transfer of unpriced «Karbamid» and the bulk
// price meta of both orchards after it; the write-off entry of the stock rows.
// Usage: node scripts/parity/s3-lf/lfx-stock.mjs [width=1280] > <outside the repo>
import { chromium, closeAll, dlg, farm, mainLines, show, spa, start, step, toasts, wait } from './lfx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const groups = (p) => p.evaluate(() => {
  const chip = document.querySelector('[data-testid="stock-search-count"]')?.innerText ?? null;
  const list = [...document.querySelectorAll('main section')].filter((s) => s.querySelector('h2')).map((s) => {
    const count = [...s.querySelectorAll('span')].find((e) => /^\d+ qeyd$/.test(e.innerText.trim()));
    const rows = [...s.querySelectorAll('button[aria-expanded]')].map((b) => b.parentElement.innerText.replace(/\n+/g, ' | '));
    return `${s.querySelector('h2').innerText} · ${count?.innerText ?? 'no count'} · rows ${rows.length}: ${rows.slice(0, 5).join(' ; ')}`;
  });
  return { chip, list };
});
const search = async (p, q) => { await p.getByRole('textbox', { name: 'Materiallarda axtar' }).fill(q); await wait(p, 600); };
// The row box: its toggle button has no text (it covers the row), the name is a sibling span.
const rowOf = (p, name) => p.locator('main section div.relative').filter({ has: p.locator(':scope > span', { hasText: new RegExp(`^${name}`) }) }).first();
async function bulk(p, tag) {
  const open = p.getByRole('button', { name: 'Toplu qiymət ver' });
  if (!(await open.count())) { show(`${tag} bulk`, 'no button'); return; }
  await open.click();
  await wait(p, 1000);
  show(`${tag} bulk`, await dlg(p).locator('li').evaluateAll((l) => l.map((x) => x.innerText.replace(/\n+/g, ' | '))));
  await closeAll(p);
}

let sprayDoc = '';
/** The «Tamamla» material picker of the Şamaxı spray plan: the batches offered (IN_STOCK only, a 0 batch never). */
async function batchPicker(p, tag) {
  await spa(p, '/field-work');
  await p.getByRole('button', { name: 'Jurnal' }).first().click();
  await wait(p, 900);
  await p.locator('main tr, main li').filter({ hasText: sprayDoc }).first().getByRole('button', { name: 'Tamamla' }).click();
  await wait(p, 1500);
  const picker = dlg(p).locator('input[role="combobox"][id*="-mat-"]').first();
  if (!(await picker.count())) { show(`${tag} batch picker`, 'none'); return; }
  await picker.click();
  await wait(p, 600);
  show(`${tag} batch options`, (await p.locator('[role="listbox"] > [role="option"]:visible').allInnerTexts()).map((t) => t.replace(/\n+/g, ' ')));
}

try {
  const p = await start(browser, '/materials', width);
  await step('S-1 category cards', async () => {
    const cards = p.locator('main button[aria-pressed]');
    show('S-1 cards', (await cards.allInnerTexts()).map((c) => c.replace(/\n+/g, ' ')).slice(0, 10));
    await search(p, 'a');
    show('S-1 «a» all categories', await groups(p));
    // The store category cards only («N qeyd ·»): not the Anbar / Tara tabs, not the machine cards (registry links).
    for (const label of ['İnventar', 'Gübrə-dərman', 'Ting']) {
      const card = cards.filter({ hasText: new RegExp(`^${label}`) }).filter({ hasText: /qeyd ·/ }).first();
      await card.click();
      await wait(p, 700);
      show(`S-1 «a» card ${label}`, await groups(p));
      await card.click();
      await wait(p, 500);
    }
    await search(p, '');
  });
  await step('S-2 Şamaxı Anker 0', async () => {
    await farm(p, 'Şamaxı');
    await search(p, 'Anker');
    show('S-2 «Anker»', await groups(p));
    show('S-2 Anker buttons', await rowOf(p, 'Anker').locator('button').allInnerTexts());
    await search(p, '');
    await bulk(p, 'S-2 Şamaxı');
  });
  await step('W-0 Şamaxı spray plan', async () => {
    await spa(p, '/field-work');
    await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
    await wait(p, 1500);
    await dlg(p).getByPlaceholder('iş növü axtar…').first().fill('Dərmanlama');
    await wait(p, 400);
    await p.getByRole('option', { name: /^Dərmanlama/ }).first().click();
    await wait(p, 400);
    await dlg(p).getByLabel('Gündəlik qiymət, ₼').first().fill('25');
    await wait(p, 1200);
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 1800);
    sprayDoc = /Sİ-\d+/.exec((await toasts(p)).join(' '))?.[0] ?? '';
    show('W-0 plan', sprayDoc);
  });
  await closeAll(p);
  await step('R-0 Tamamla batch picker before Sayım (Şamaxı)', () => batchPicker(p, 'R-0'));
  await closeAll(p);
  await spa(p, '/materials');
  await step('W-1 Sayım Anker +5', async () => {
    await rowOf(p, 'Anker').getByRole('button', { name: 'Sayım' }).click();
    await wait(p, 900);
    show('W-1 dialog', (await mainLines(p, 'dialog')).slice(0, 8));
    await dlg(p).getByPlaceholder('anbarda neçə var?').fill('5');
    await wait(p, 500);
    const reason = dlg(p).getByPlaceholder(/^məs\. sınıq/);
    if (await reason.count()) await reason.fill('əvvəl səhv sayılıb');
    await dlg(p).locator('button[type=submit]').click();
    await wait(p, 1800);
    show('W-1 toasts', await toasts(p));
    if (await dlg(p).count()) show('W-1 left open', (await mainLines(p, 'dialog')).slice(-6));
  });
  await closeAll(p);
  await step('R-1 after Sayım', async () => {
    await search(p, 'Anker');
    show('R-1 «Anker»', await groups(p));
    show('R-1 Anker buttons', await rowOf(p, 'Anker').locator('button').allInnerTexts());
    await search(p, '');
    await bulk(p, 'R-1 Şamaxı');
  });
  await step('W-2 transfer Karbamid Quba → Şamaxı', async () => {
    await farm(p, 'Quba');
    await bulk(p, 'W-2 Quba before');
    await rowOf(p, 'Karbamid').getByRole('button', { name: 'Transfer' }).click();
    await wait(p, 1000);
    show('W-2 dialog', (await mainLines(p, 'dialog')).slice(0, 10));
    await dlg(p).getByPlaceholder(/^neçə /).fill('10');
    for (const label of [/^İstəyən/, /^Təhvil verən/]) {
      const input = dlg(p).getByLabel(label).first();
      if (await input.count()) { await input.click(); await wait(p, 300); await p.locator('[role="listbox"] > [role="option"]:visible').first().click(); await wait(p, 300); }
    }
    await wait(p, 900);
    show('W-2 split', (await mainLines(p, 'dialog')).filter((t) => /MA-|qiymətsiz|st-|·/.test(t)).slice(0, 6));
    await dlg(p).locator('button[type=submit]').click();
    await wait(p, 1800);
    show('W-2 toasts', await toasts(p));
    if (await dlg(p).count()) show('W-2 left open', (await mainLines(p, 'dialog')).slice(-6));
  });
  await closeAll(p);
  await step('R-2 after transfer', async () => {
    await bulk(p, 'R-2 Quba');
    await search(p, 'Karbamid');
    show('R-2 Quba «Karbamid»', await groups(p));
    await search(p, '');
    await farm(p, 'Şamaxı');
    await bulk(p, 'R-2 Şamaxı');
    await search(p, 'Karbamid');
    show('R-2 Şamaxı «Karbamid»', await groups(p));
    await search(p, 'Şamaxı Bağı anbarı');
    show('R-2 Şamaxı «Şamaxı Bağı anbarı»', await groups(p));
    await search(p, '');
  });
  await step('R-3 row expand and write-off entry', async () => {
    await rowOf(p, 'Anker').locator('button[aria-expanded]').click();
    await wait(p, 700);
    const block = rowOf(p, 'Anker').locator('xpath=..');
    show('R-3 Anker expanded', (await block.innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 12));
    show('R-3 Anker line buttons', await block.locator('button').evaluateAll((b) => b.map((x) => x.getAttribute('aria-label') ?? (x.title || x.innerText.trim()))));
  });
  await step('R-4 Tamamla batch picker after Sayım and transfer (Şamaxı)', () => batchPicker(p, 'R-4'));
  await closeAll(p);
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
