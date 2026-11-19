// Group LF pre-gate reader check, item 4 (LF4 plan drawer «Bağ», sahib@, one page): a plan saved for Şamaxı from the
// Quba header (MTZ-892 + its driver), then read: the Quba journal (absent), the Şamaxı journal (present), «Bütün bağlar»
// journal (present, no «Yeni iş qeydi»; which row writes are still offered), the Şamaxı staff sheet; then «Tamamla» from
// Şamaxı's journal and the Məsrəf auto lines of both orchards. Last, the «Bütün bağlar» write entry points of the
// other screens (Əkmələr, land list and detail, Materiallar, Sahə işləri «Davamiyyət yaz»).
// Usage: node scripts/parity/s3-lf/lfx-plan.mjs [width=1280] > <outside the repo>
import { chromium, closeAll, dlg, farm, financeTab, mainLines, show, spa, start, step, toasts, wait } from './lfx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
let docNo = '';
const journalHits = async (p, tag) => {
  await spa(p, '/field-work');
  await p.getByRole('button', { name: 'Jurnal' }).first().click();
  await wait(p, 1000);
  const rows = p.locator('main tr, main li').filter({ hasText: docNo });
  show(`${tag} rows with ${docNo}`, await rows.evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 160))));
  show(`${tag} row buttons`, await rows.first().locator('button').evaluateAll((b) => b.map((x) => x.getAttribute('aria-label') ?? x.innerText.trim())).catch(() => []));
  show(`${tag} «Yeni iş qeydi»`, await p.getByRole('button', { name: 'Yeni iş qeydi' }).count());
};
const buttons = async (p) => [...new Set((await p.locator('main button:visible').evaluateAll((b) => b.map((x) => (x.getAttribute('aria-label') ?? x.innerText).replace(/\s+/g, ' ').trim()))).filter(Boolean))];

try {
  const p = await start(browser, '/field-work', width);
  await step('W-1 plan for Şamaxı from Quba', async () => {
    await spa(p, '/field-work');
    await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
    await wait(p, 1500);
    await dlg(p).getByLabel('Bağ', { exact: true }).selectOption({ label: 'Şamaxı Bağı' });
    await wait(p, 2000);
    show('W-1 after pick', { kv: await dlg(p).getByPlaceholder(/axtar…$/).nth(1).inputValue().catch(() => null), machines: await dlg(p).getByLabel(/^Texnika/).evaluate((s) => [...s.options].map((o) => o.text)) });
    await dlg(p).getByLabel(/^Texnika/).selectOption({ index: 1 });
    await wait(p, 800);
    const driver = dlg(p).getByLabel(/^Sürücü/).first();
    show('W-1 drivers', await driver.evaluate((s) => [...s.options].map((o) => o.text)).catch(() => 'none'));
    if (await driver.count()) await driver.selectOption({ index: 1 }).catch(() => {});
    await dlg(p).getByPlaceholder('iş növü axtar…').first().fill('Budama');
    await wait(p, 400);
    await p.getByRole('option', { name: /^Budama/ }).first().click();
    await wait(p, 400);
    await dlg(p).getByLabel('Gündəlik qiymət, ₼').first().fill('25');
    await wait(p, 1200);
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 1800);
    const shown = await toasts(p);
    docNo = /Sİ-\d+/.exec(shown.join(' '))?.[0] ?? '';
    show('W-1 toasts', shown);
    if (await dlg(p).count()) show('W-1 left open', (await mainLines(p, 'dialog')).slice(-8));
  });
  await closeAll(p);
  await step('R-1 Quba journal', () => journalHits(p, 'R-1 Quba'));
  await step('R-2 Şamaxı journal', async () => { await farm(p, 'Şamaxı'); await journalHits(p, 'R-2 Şamaxı'); });
  await step('R-3 all farms journal', async () => { await farm(p, 'Bütün bağlar'); await journalHits(p, 'R-3 all'); });
  await step('R-4 all farms attendance', async () => {
    await p.getByRole('button', { name: 'Davamiyyət tabeli' }).first().click();
    await wait(p, 1200);
    show('R-4 all «Davamiyyət yaz»', await p.getByRole('button', { name: 'Davamiyyət yaz' }).count());
  });
  await step('W-2 complete in Şamaxı', async () => {
    await farm(p, 'Şamaxı');
    await spa(p, '/field-work');
    await p.getByRole('button', { name: 'Jurnal' }).first().click();
    await wait(p, 900);
    await p.locator('main tr, main li').filter({ hasText: docNo }).first().getByRole('button', { name: 'Tamamla' }).first().click();
    await wait(p, 1500);
    await dlg(p).getByLabel(/^Axşam: faktiki kəmiyyət/).fill('130');
    for (const label of [/^Tapşırıq verən/, /^Ödəyən/]) {
      const input = dlg(p).getByLabel(label);
      if (await input.count()) { await input.click(); await wait(p, 300); await p.locator('[role="listbox"] > [role="option"]:visible').first().click(); await wait(p, 300); }
    }
    await wait(p, 1000);
    await dlg(p).getByRole('button', { name: 'İşi tamamla' }).click();
    await wait(p, 2000);
    const reason = dlg(p).locator('[name="belowNormReason"]');
    if (await reason.count()) { await reason.fill('yoxlama üçün'); await dlg(p).getByRole('button', { name: 'İşi tamamla' }).click(); await wait(p, 2000); }
    show('W-2 toasts', await toasts(p));
    if (await dlg(p).count()) show('W-2 left open', (await mainLines(p, 'dialog')).filter((t) => /məcburi|seçin|yazın|olmaz|xəta|simvol/i.test(t)).slice(0, 8));
  });
  await closeAll(p);
  for (const orchard of ['Şamaxı', 'Quba']) {
    await step(`R-5 ${orchard} Məsrəf`, async () => {
      await farm(p, orchard);
      await financeTab(p, width, 'Məsrəf');
      show(`R-5 ${orchard} Məsrəf ${docNo}`, (await mainLines(p)).filter((t) => t.includes(docNo)).slice(0, 4));
    });
  }
  await step('R-6 all farms other screens', async () => {
    await farm(p, 'Bütün bağlar');
    await spa(p, '/plantings');
    show('R-6 Əkmələr buttons', (await buttons(p)).filter((b) => /Yeni|Əkmə|İtki|Sil|bağla|İdarə/.test(b)).slice(0, 10));
    await p.getByRole('button', { name: /^İdarə et/ }).first().click();
    await wait(p, 900);
    show('R-6 Sezonlar panel writes', (await buttons(p)).filter((b) => /bağla|aç|Sezonu|arxiv/i.test(b)).slice(0, 10));
    await spa(p, '/orchards');
    show('R-6 land buttons', (await buttons(p)).filter((b) => /əlavə|Yeni|İmport/.test(b)).slice(0, 10));
    await spa(p, '/orchards/f1k1');
    show('R-6 land detail buttons', (await buttons(p)).filter((b) => /Redaktə|Arxiv|Sil|İtki|əkin|İş/.test(b)).slice(0, 10));
    await spa(p, '/materials');
    show('R-6 materials buttons', (await buttons(p)).filter((b) => /Yeni|Sayım|Transfer|Qəbz|qiymət|İmport/i.test(b)).slice(0, 10));
  });
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
