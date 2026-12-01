// Gate BG3 round 2, G-26 (fix 78e37adc, row F4-19b of docs/inventory/drafts/bw8f-plantings.md): one Quba season's
// harvest on every reader after the seed change (Sİ-035 f1k3 Golden 1,5 t 24.10 in the Topaz PHI, Sİ-036 f1k4 Redhaven
// 4 t 15.08, PARCEL_HARVEST_KG f1k1 {Golden 3000, Fuji 1000}, f1k3 {Golden 2000}). Sahib, Quba Bağı, one page:
// Əkmələr KPI and kvartal rows / cards; Sezonlar sort table, ₼/kq, «mayaya»; «Sezonu bağla» harvest facts (Alma,
// Şaftalı; Escape, nothing closed); Maliyyə Maya tab; Gəlir summary, the «Yeni gəlir» Golden stock line and the PHI box
// at 100 / 500 / 2000 kq (no save); Sahə işləri journal counter and a search for Sİ-035 / Sİ-036; Bağlar & Torpaq
// f1k1 / f1k3 / f1k4 detail harvest lines and timeline counts; Materiallar «Anbar». Prints /v1 >= 400, console, overflow.
// Usage: node scripts/parity/gates/bg3/r2/r2-g26-harvest-readers.mjs <width> > scripts/parity/gates/bg3/r2/out/r2-g26-<width>.txt
import { go, launch, lines, open, overflow, pickFarm, show, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const main = async () => lines(await page.locator('main').innerText());
const weights = (all) => all.filter((t) => /\d\s?(t|kq)\b|yığıl|yığım/.test(t));

try {
  const opened = await open(browser, '/plantings', width);
  page = opened.page;
  const log = opened.log;
  console.log(`== width ${width} ==`);
  await go(page, '/plantings');
  await pickFarm(page, 'Quba Bağı');

  await step('Əkmələr', async () => {
    show('KPI', (await page.locator('main [role=group]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()));
    show('kvartal rows / cards', (await page.locator('main li').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).filter((t) => /kvartal/.test(t)).slice(0, 6));
    show('overflow list', await overflow(page));
  });

  const seasons = () => page.getByRole('region', { name: 'Sezonlar' });
  await step('Sezonlar', async () => {
    const manage = page.getByRole('button', { name: 'İdarə et ›' });
    await manage.first().waitFor();
    if (!(await seasons().isVisible())) await manage.first().click();
    await seasons().waitFor();
    await wait(page, 1500);
    show('sort rows', (await page.locator('[data-season-sort-row]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()));
    show('mayaya lines', (await main()).filter((t) => /mayaya/.test(t)));
    show('overflow panel', await overflow(page));
  });

  await step('Sezonu bağla', async () => {
    for (const n of [0, 1]) {
      await seasons().getByRole('button', { name: 'Sezonu bağla', exact: true }).nth(n).click();
      const dialog = page.getByRole('dialog').last();
      await dialog.waitFor();
      await wait(page, 1500);
      show(`close dialog ${n} title + harvest fact`, lines(await dialog.innerText()).filter((t) => /sezonu bağla|Yığım faktı|yığım/i.test(t)).slice(0, 4));
      await page.keyboard.press('Escape');
      await wait(page, 500);
    }
  });

  await step('Maliyyə Maya', async () => {
    await go(page, '/finance?tab=cost-price');
    await wait(page, 1200);
    show('Maya lines with weights', weights(await main()).slice(0, 30));
    show('overflow maya', await overflow(page));
  });

  await step('Gəlir', async () => {
    await go(page, '/finance?tab=income');
    await wait(page, 1200);
    show('Gəlir lines with weights', weights(await main()).slice(0, 16));
    await page.getByRole('button', { name: 'Yeni gəlir', exact: true }).first().click();
    const drawer = page.getByRole('dialog', { name: 'Yeni gəlir' });
    await drawer.waitFor();
    const sort = drawer.getByRole('combobox', { name: /^Məhsul & sort/ });
    await sort.click();
    await sort.fill('Golden');
    await wait(page, 500);
    await page.getByRole('option', { name: /^Golden — Alma/ }).first().click();
    await wait(page, 1200);
    show('Golden stock line', lines(await drawer.innerText()).filter((t) => /^Bu sezon: yığılıb/.test(t)));
    const qty = drawer.getByRole('textbox', { name: /^Miqdar/ });
    for (const kg of ['100', '500', '2000']) {
      await qty.fill(kg);
      await wait(page, 1500);
      const text = lines(await drawer.innerText());
      show(`Miqdar ${kg}: PHI / stock texts`, text.filter((t) => /PHI|Sİ-0|partiya|qalıq|yığım/.test(t)).slice(0, 6));
    }
    show('overflow drawer', await overflow(page));
    await page.keyboard.press('Escape');
    await wait(page, 600);
    const discard = page.getByRole('button', { name: /^(Bağla|Çıx|Ləğv|İmtina)/ });
    if (await page.getByRole('dialog').count()) await discard.last().click().catch(() => {});
  });

  await step('Sahə işləri', async () => {
    await go(page, '/field-work');
    await wait(page, 1200);
    show('journal counter', (await main()).filter((t) => /\d+ \/ \d+ qeyd/.test(t)));
    const search = page.getByPlaceholder(/axtar: sənəd/);
    for (const q of ['Sİ-035', 'Sİ-036']) {
      await search.fill(q);
      await wait(page, 1200);
      show(`search ${q}`, (await main()).filter((t) => /\d+ \/ \d+ qeyd|Sİ-03[56]|Golden|Redhaven|1,5 t|4 t/.test(t)).slice(0, 8));
    }
    await search.fill('');
    show('overflow journal', await overflow(page));
  });

  await step('Bağlar & Torpaq', async () => {
    for (const id of ['f1k1', 'f1k3', 'f1k4']) {
      await go(page, `/orchards/${id}`);
      await wait(page, 1000);
      const all = await main();
      show(`${id} harvest lines`, all.filter((t) => /\d\s?(t|kq)\b/.test(t) && !/ha\b/.test(t)).slice(0, 8));
      const head = page.getByRole('button', { name: /^Tarixçə \d+ hadisə/ });
      show(`${id} timeline head`, (await head.count()) ? (await head.first().innerText()).replace(/\s+/g, ' ') : null);
      if ((await head.count()) && (await head.first().getAttribute('aria-expanded')) !== 'true') await head.first().click();
      await wait(page, 600);
      show(`${id} timeline Sİ-035/036/harvest rows`, (await page.getByTestId('timeline-row').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).filter((t) => /Sİ-03[56]|yığım|Yığım/.test(t)).slice(0, 6));
      show(`${id} overflow`, await overflow(page));
    }
  });

  await step('Materiallar Anbar', async () => {
    await go(page, '/materials');
    await wait(page, 1200);
    const all = await main();
    show('Anbar lines', all.length);
    show('Anbar harvest / fruit lines', all.filter((t) => /Golden|Redhaven|yığım|Sİ-03[56]/.test(t)).slice(0, 6));
    show('overflow anbar', await overflow(page));
  });

  show('/v1 >= 400', log.bad);
  show('console', log.errors);
} finally {
  await browser.close();
}
