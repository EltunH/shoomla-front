// S3 group LF slice LF6, app side (owner Q407 b, OQ-2 c; inventories fieldwork-all-farms-journal FW-01a I-5, I-9 and
// fieldwork-all-farms-attendance FW-01b I-3, I-6, I-7): under «Bütün bağlar» Sahə işləri writes nothing (no row
// «Tamamla» / cancel, no detail «Tamamla» / water / PHI write, no «Davamiyyət yaz»), a writer reads the notice, and a
// header orchard writes again. sahib@ on http://localhost:5173 (MSW mock), one page, client route changes only.
// Usage: node scripts/parity/s3-lf/lf6-app.mjs [width=1280] > <outside the repo>
import { chromium, closeAll, dlg, farm, mainLines, show, spa, start, step, wait } from './lfx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const count = (p, name) => p.locator('main').getByRole('button', { name }).count();
const writes = async (p) => ({
  tamamla: await count(p, 'Tamamla'),
  cancel: await count(p, /səhər planını ləğv et$/),
  newPlan: await count(p, 'Yeni iş qeydi'),
  import: await count(p, 'İmport'),
  attendance: await count(p, 'Davamiyyət yaz'),
});
const notice = (p) => mainLines(p).then((all) => all.filter((t) => /^Bütün bağlar seçilib|^Bu rol yalnız/.test(t)));
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const openEntry = async (p, docNo) => {
  await p.locator('main').getByRole('button', { name: new RegExp(`${docNo}`) }).first().click();
  await wait(p, 1200);
  return [...new Set((await dlg(p).locator('button:visible').evaluateAll((b) => b.map((x) => (x.getAttribute('aria-label') ?? x.innerText).replace(/\s+/g, ' ').trim()))).filter(Boolean))];
};
const clearFilters = async (p) => {
  const clear = p.locator('main').getByRole('button', { name: 'Təmizlə' }).first();
  if (await clear.count()) { await clear.click(); await wait(p, 1200); }
};

try {
  const p = await start(browser, '/field-work', width);
  await step('R-1 all farms journal', async () => {
    await farm(p, 'Bütün bağlar');
    await spa(p, '/field-work');
    await p.getByRole('button', { name: 'Jurnal' }).first().click();
    await clearFilters(p);
    show('R-1 notice', await notice(p));
    show('R-1 writes', await writes(p));
    show('R-1 eye buttons', await count(p, /^Sİ-\d+ — bax|bax$/));
    show('R-1 overflow px', await overflow(p));
  });
  await step('R-2 detail of the pending Sİ-011', async () => {
    show('R-2 Sİ-011 detail buttons', await openEntry(p, 'Sİ-011'));
    await closeAll(p);
  });
  await step('R-3 water and PHI details', async () => {
    show('R-3 Sİ-018 detail buttons', await openEntry(p, 'Sİ-018'));
    await closeAll(p);
    show('R-3 Sİ-027 detail buttons', await openEntry(p, 'Sİ-027'));
    await closeAll(p);
  });
  await step('R-4 all farms attendance', async () => {
    await p.getByRole('button', { name: 'Davamiyyət tabeli' }).first().click();
    await wait(p, 1500);
    show('R-4 notice', await notice(p));
    show('R-4 writes', await writes(p));
    show('R-4 today line', (await mainLines(p)).filter((t) => /^Bu gün/.test(t)));
    show('R-4 sheet cards', (await mainLines(p)).filter((t) => /^(Daimi işçilər|Günəmuzd|Günlük tabel)/.test(t)));
    show('R-4 overflow px', await overflow(p));
  });
  await step('R-5 Quba header writes again', async () => {
    await farm(p, 'Quba');
    await wait(p, 1200);
    show('R-5 attendance writes', await writes(p));
    await p.getByRole('button', { name: 'Jurnal' }).first().click();
    await wait(p, 1200);
    await clearFilters(p);
    show('R-5 journal writes', await writes(p));
    show('R-5 notice', await notice(p));
    show('R-5 Sİ-018 detail buttons', await openEntry(p, 'Sİ-018'));
    await closeAll(p);
    show('R-5 Sİ-011 detail buttons', await openEntry(p, 'Sİ-011'));
    await closeAll(p);
    show('R-5 Sİ-027 detail buttons', await openEntry(p, 'Sİ-027'));
    await closeAll(p);
  });
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
