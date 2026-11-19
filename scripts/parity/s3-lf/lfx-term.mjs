// Group LF pre-gate reader check, item 1 (LF1 term toggle, sahib@, one page): the land «TERMİNOLOGİYA» buttons turn
// Quba to Parsel / Blok and Şamaxı to Kvartal / Seksiya (each the opposite of its seed), then every term reader
// outside the land list is read inside the SPA: Əkmələr (list, «Yeni əkmə» drawer, season close dialog), Sahə işləri
// (journal, plan drawer incl. «Bağ» → the other orchard, «Tamamla», detail, import modal), Materiallar (both tabs),
// Maliyyə Məsrəf drawer, the kvartal export (hint, file header), header search, Tənzimləmələr; then Şamaxı and
// «Bütün bağlar» the same. A raw «{{…}}» or a word of the other term is the defect sign.
// Usage: node scripts/parity/s3-lf/lfx-term.mjs [width=1280] > <outside the repo>
import { chromium, closeAll, dlg, exportRows, farm, financeTab, show, spa, start, step, termAttrs, termHits, toasts, wait } from './lfx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const termButton = (p, name) => p.locator('span', { hasText: /^Terminologiya$/i }).first().locator('xpath=..').getByRole('button', { name });
async function toggle(p, from) {
  await termButton(p, from).click();
  await wait(p, 1600);
  return toasts(p);
}
async function dialogRead(p, tag, open) {
  await step(tag, async () => {
    await open();
    await wait(p, 1200);
    show(`${tag} text`, await termHits(p, 'dialog'));
    show(`${tag} attrs`, await termAttrs(p, 'dialog'));
  });
  await closeAll(p);
}
async function readers(p, tag) {
  await step(`${tag} plantings`, async () => {
    await spa(p, '/plantings');
    show(`${tag} plantings`, await termHits(p));
    show(`${tag} plantings attrs`, await termAttrs(p));
  });
  await dialogRead(p, `${tag} planting drawer`, () => p.getByRole('button', { name: 'Yeni əkmə' }).first().click());
  await dialogRead(p, `${tag} season close`, async () => {
    await p.getByRole('button', { name: /Sezonu bağla|bağla$/ }).first().click();
  });
  await step(`${tag} field-work`, async () => {
    await spa(p, '/field-work');
    show(`${tag} journal`, await termHits(p));
    show(`${tag} journal attrs`, await termAttrs(p));
    show(`${tag} header search`, await termAttrs(p, 'header'));
  });
  await dialogRead(p, `${tag} plan drawer`, () => p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click());
  await step(`${tag} plan drawer other orchard`, async () => {
    await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
    await wait(p, 1200);
    const sel = dlg(p).getByRole('combobox', { name: /^Bağ/ }).first();
    const opts = await sel.locator('option').allInnerTexts();
    const checked = await sel.evaluate((s) => s.options[s.selectedIndex]?.text);
    const other = opts.find((o) => o !== checked);
    await sel.selectOption({ label: other });
    await wait(p, 1800);
    show(`${tag} plan drawer «Bağ» ${other} text`, await termHits(p, 'dialog'));
    show(`${tag} plan drawer «Bağ» ${other} attrs`, await termAttrs(p, 'dialog'));
  });
  await closeAll(p);
  await dialogRead(p, `${tag} complete`, () => p.getByRole('button', { name: /— tamamla$|^Tamamla$/ }).first().click());
  await dialogRead(p, `${tag} detail`, () => p.getByRole('button', { name: /ətraflı bax$/ }).first().click());
  await dialogRead(p, `${tag} import`, () => p.getByRole('button', { name: /İmport/ }).first().click());
  await step(`${tag} materials`, async () => {
    await spa(p, '/materials');
    show(`${tag} materials Anbarda`, await termHits(p));
    await p.getByRole('button', { name: /^Sahədə/ }).first().click();
    await wait(p, 1200);
    show(`${tag} materials Sahədə`, await termHits(p));
  });
  await step(`${tag} finance`, async () => {
    await financeTab(p, width, 'Məsrəf');
    show(`${tag} Məsrəf list`, (await termHits(p)).words.slice(0, 6));
  });
  await dialogRead(p, `${tag} Məsrəf drawer`, () => p.getByRole('button', { name: 'Yeni məsrəf' }).first().click());
  await step(`${tag} export kvartal`, async () => {
    await spa(p, '/orchards');
    const r = await exportRows(p, 'kvartal');
    show(`${tag} export kvartal`, { options: r.options?.length, hint: r.hint, head: r.head, row1: r.rows?.[0] });
    await closeAll(p);
  });
}

try {
  const p = await start(browser, '/orchards', width);
  await step('T-0 toggles', async () => {
    show('T-0 Quba Kvartal→', await toggle(p, 'Kvartal'));
    show('T-0 Quba Seksiya→', await toggle(p, 'Seksiya'));
    await farm(p, 'Şamaxı');
    show('T-0 Şamaxı Parsel→', await toggle(p, 'Parsel'));
    show('T-0 Şamaxı Blok→', await toggle(p, 'Blok'));
    await farm(p, 'Quba');
    show('T-0 Quba land', (await termHits(p)).words.slice(0, 6));
  });
  await readers(p, 'Quba');
  await step('settings', async () => {
    await spa(p, '/registry/config');
    show('settings chips', await p.evaluate(() => [...document.querySelectorAll('[role=group]')].filter((g) => /səviyyənin adı/.test(g.getAttribute('aria-label') ?? '')).map((g) => `${g.getAttribute('aria-label')}: ${[...g.querySelectorAll('button')].map((b) => `${b.innerText.trim()}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''}`).join(' / ')}`)));
  });
  await spa(p, '/orchards');
  await farm(p, 'Şamaxı');
  await readers(p, 'Şamaxı');
  await spa(p, '/orchards');
  await farm(p, 'Bütün bağlar');
  await step('all land', async () => show('all land', (await termHits(p)).words.slice(0, 10)));
  await step('all plantings', async () => { await spa(p, '/plantings'); show('all plantings', await termHits(p)); });
  await step('all field-work', async () => {
    await spa(p, '/field-work');
    show('all journal', await termHits(p));
    show('all journal attrs', await termAttrs(p));
    show('all new plan button', await p.getByRole('button', { name: 'Yeni iş qeydi' }).count());
  });
  await step('all materials', async () => { await spa(p, '/materials'); show('all materials', await termHits(p)); });
  await step('all export kvartal', async () => {
    await spa(p, '/orchards');
    const r = await exportRows(p, 'kvartal');
    show('all export kvartal', { hint: r.hint, head: r.head, row1: r.rows?.[0], rowŞ: r.rows?.find((x) => /parsel|kvartal/.test(x) && /Şamaxı/.test(x)) });
    await closeAll(p);
  });
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
