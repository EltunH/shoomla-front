// Group LF pre-gate reader check, item 2 (LF2 live trees, sahib@, one page): after each planting write in Əkmələr the
// land reads are taken again inside the SPA: KPI «Ümumi ağac», ledger row / phone card trees, orchard and group
// summaries, the kvartal detail «Ölçü», «Bütün bağlar» KPI, the kvartal CSV. Writes: a new planting on Şamaxı f2k4 (0
// trees), a loss on Quba f1k1, its void, a replant on a f1k1 loss, the delete of the f2k4 planting, a season close.
// Usage: node scripts/parity/s3-lf/lfx-trees.mjs [width=1280] > <outside the repo>
import { chromium, closeAll, dlg, exportRows, farm, landKpis, landSize, landTrees, mainLines, show, spa, start, step, termHits, toasts, wait } from './lfx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const rowOf = (trees, name) => (trees.rows ?? trees.cards ?? []).filter((r) => r.startsWith(name));

async function read(p, tag, orchard, parcel, name) {
  await spa(p, '/orchards');
  await farm(p, orchard);
  const kpi = await landKpis(p);
  const trees = await landTrees(p);
  show(`${tag} ${orchard} KPI trees`, kpi?.find((k) => /ağac/.test(k)));
  show(`${tag} ${orchard} ${name}`, rowOf(trees, name));
  show(`${tag} ${orchard} summaries`, trees.summaries.slice(0, 3));
  await spa(p, `/orchards/${parcel}`);
  show(`${tag} ${parcel} Ölçü`, await landSize(p));
}
async function failText(p, tag) {
  if (await dlg(p).count()) show(`${tag} dialog`, (await mainLines(p, 'dialog')).slice(0, 12));
  show(`${tag} toasts`, await toasts(p));
}
const panelPlantings = (p) => p.locator('main section[aria-label] li > button');

try {
  const p = await start(browser, '/orchards', width);
  await step('R-0', () => read(p, 'R-0', 'Şamaxı', 'f2k4', '2-ci parsel'));
  await step('R-0 Quba', () => read(p, 'R-0', 'Quba', 'f1k1', '1-ci kvartal'));

  await step('W-1 new planting f2k4', async () => {
    await spa(p, '/orchards');
    await farm(p, 'Şamaxı');
    await spa(p, '/plantings?parcel=f2k4');
    await p.getByRole('button', { name: /^\+ Əkmə$/ }).first().click();
    await wait(p, 900);
    await dlg(p).getByPlaceholder('sort axtar…').first().click();
    await wait(p, 300);
    await p.locator('[role="listbox"] > [role="option"]').first().click();
    await wait(p, 300);
    const rows = dlg(p).locator('fieldset input');
    await rows.nth(0).fill('1');
    await rows.nth(1).fill('2');
    await wait(p, 900);
    await dlg(p).getByRole('button', { name: 'Əkməni yarat' }).click();
    await wait(p, 1800);
    show('W-1 toasts', await toasts(p));
    await failText(p, 'W-1');
  });
  await closeAll(p);
  await step('R-1', () => read(p, 'R-1', 'Şamaxı', 'f2k4', '2-ci parsel'));

  await step('W-2 loss f1k1', async () => {
    await spa(p, '/orchards');
    await farm(p, 'Quba');
    await spa(p, '/plantings?parcel=f1k1');
    await panelPlantings(p).first().click();
    await wait(p, 400);
    await p.getByRole('button', { name: 'İtki / köçür' }).first().click();
    await wait(p, 700);
    await dlg(p).getByPlaceholder('məs. 12').fill('10');
    await wait(p, 400);
    await dlg(p).locator('button[type=submit]').click();
    await wait(p, 1800);
    show('W-2 toasts', await toasts(p));
    await failText(p, 'W-2');
  });
  await closeAll(p);
  await step('R-2', () => read(p, 'R-2', 'Quba', 'f1k1', '1-ci kvartal'));

  await step('W-3 loss void f1k1', async () => {
    await spa(p, '/plantings?parcel=f1k1&tab=history');
    const buttons = (await p.locator('main button:visible').allInnerTexts()).concat(await p.locator('main button:visible').evaluateAll((b) => b.map((x) => x.getAttribute('aria-label') ?? x.title ?? '')));
    show('W-3 history buttons', [...new Set(buttons.map((b) => b.trim()).filter((b) => /sil|ləğv|əkin/i.test(b)))].slice(0, 8));
    await p.getByRole('button', { name: /itki qeydini sil|^Ləğv et$/ }).first().click();
    await wait(p, 700);
    await dlg(p).getByRole('textbox').fill('say səhv yazılıb');
    await dlg(p).getByRole('button', { name: 'Ləğv et' }).click();
    await wait(p, 1800);
    show('W-3 toasts', await toasts(p));
    await failText(p, 'W-3');
  });
  await closeAll(p);
  await step('R-3', () => read(p, 'R-3', 'Quba', 'f1k1', '1-ci kvartal'));

  await step('W-4 replant f1k1', async () => {
    await spa(p, '/plantings?parcel=f1k1&tab=history');
    await p.getByRole('button', { name: /^Yenidən əkin$/ }).first().click();
    await wait(p, 900);
    show('W-4 dialog', (await mainLines(p, 'dialog')).slice(0, 8));
    await dlg(p).getByLabel(/^Əkilən ağac sayı/).fill('5');
    await wait(p, 400);
    await dlg(p).getByRole('button', { name: 'Əkildi qeyd et' }).click();
    await wait(p, 1800);
    show('W-4 toasts', await toasts(p));
    await failText(p, 'W-4');
  });
  await closeAll(p);
  await step('R-4', () => read(p, 'R-4', 'Quba', 'f1k1', '1-ci kvartal'));

  await step('W-5 delete f2k4 planting', async () => {
    await spa(p, '/orchards');
    await farm(p, 'Şamaxı');
    await spa(p, '/plantings?parcel=f2k4');
    await panelPlantings(p).first().click();
    await wait(p, 400);
    await p.getByRole('button', { name: /^Sil$/ }).first().click();
    await wait(p, 900);
    show('W-5 confirm', (await mainLines(p, 'dialog')).slice(0, 6));
    await dlg(p).getByRole('button', { name: /^Sil$/ }).last().click();
    await wait(p, 1800);
    show('W-5 toasts', await toasts(p));
    await failText(p, 'W-5');
  });
  await closeAll(p);
  await step('R-5', () => read(p, 'R-5', 'Şamaxı', 'f2k4', '2-ci parsel'));

  await step('W-6 season close', async () => {
    await spa(p, '/orchards');
    await farm(p, 'Quba');
    await spa(p, '/plantings');
    await p.getByRole('button', { name: /^İdarə et/ }).first().click();
    await wait(p, 900);
    await p.getByRole('button', { name: 'Sezonu bağla' }).first().click();
    await wait(p, 1500);
    show('W-6 dialog terms', await termHits(p, 'dialog'));
    const reason = dlg(p).locator('textarea');
    if (await reason.count()) await reason.first().fill('yoxlama üçün bağlanır');
    await wait(p, 400);
    await dlg(p).getByRole('button', { name: 'Sezonu bağla' }).click();
    await wait(p, 1800);
    show('W-6 toasts', await toasts(p));
    await failText(p, 'W-6');
  });
  await closeAll(p);
  await step('R-6', () => read(p, 'R-6', 'Quba', 'f1k1', '1-ci kvartal'));
  await step('R-7 all farms + csv', async () => {
    await spa(p, '/orchards');
    await farm(p, 'Bütün bağlar');
    show('R-7 all KPI trees', (await landKpis(p))?.find((k) => /ağac/.test(k)));
    show('R-7 all summaries', (await landTrees(p)).summaries.slice(0, 4));
    const r = await exportRows(p, 'kvartal');
    show('R-7 csv head', r.head);
    show('R-7 csv f1k1 / f2k4', (r.rows ?? []).filter((x) => /"1-ci kvartal";"Alma"|"2-ci parsel"/.test(x)));
    await closeAll(p);
    await spa(p, '/plantings');
    show('R-7 all plantings trees', (await mainLines(p)).filter((t) => /ağac/.test(t)).slice(0, 10));
  });
  show('alive', await p.evaluate(() => window.__alive === 1));
  await p.context().close();
  const a = await start(browser, '/orchards', width, 'aqronom@shoomla.az');
  await step('R-8 aqronom', async () => {
    show('R-8 aqronom KPI trees', (await landKpis(a))?.find((k) => /ağac/.test(k)));
    show('R-8 aqronom f1k1', rowOf(await landTrees(a), '1-ci kvartal'));
    await spa(a, '/orchards/f1k1');
    show('R-8 aqronom f1k1 Ölçü', await landSize(a));
  });
} finally {
  await browser.close();
}
