// Gate BG5 round 1, checker A: BW8h1 failure rows and other readers (H1-2 refused read, H1-11 summary 404, H1-12
// field 404, H1-13 orphan move 404, H1-18 search without `place`, H1-15 finance Ziyan picker, H1-16 field-work
// «Tamamla» picker) on http://localhost:5173 as sahib@, answers edited in the page (fetch wrapper, `h.mjs` initFor).
// The orphan dialog's confirm is clicked against a 404 (nothing is written). Usage: node …/app-h1b.mjs [width]
import { dialog, dialogText, flush, open, overflow, pickFarm, show, toastAfter, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { cards, groups, initFor, openLines } from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (page, tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
  }
};
async function session(browser, { email = 'sahib@shoomla.az', farm = 'f1', mode = '', path = '/materials', tag }, fn) {
  const { page, log, context } = await open(browser, { email, path, width, init: initFor({ farm, mode }) });
  try {
    await wait(page, 1200);
    console.log(`== ${tag} mode=${mode || '-'} @${width}`);
    await step(page, tag, () => fn(page, log));
    show(`${tag} overflow`, await overflow(page));
    show(`${tag} writes`, log.writes);
    flush(tag, log);
  } finally {
    await context.close();
  }
}

const browser = await launch();
try {
  for (const email of ['teskilat@shoomla.az', 'sezonbaxis@shoomla.az', 'bos@shoomla.az']) {
    await session(browser, { email, farm: 'all', tag: `H1-2 all ${email}` }, async (page, log) => {
      show('switcher', await page.getByRole('button', { name: /^Bağ seçimi/ }).first().innerText().catch(() => 'n/a'));
      show('calls', [...new Set(log.reqs.filter((r) => /materials\/(stock|batches|field|stock-summary)|stock-disposals/.test(r)))]);
      show('cards', await cards(page));
      show('groups', await groups(page));
      show('Anbarda lines', await openLines(page, 'Anbarda', 4));
      show('buttons', await page.locator('main button').evaluateAll((a) => [...new Set(a.filter((b) => b.offsetParent).map((b) => b.innerText.trim()))].filter((t) => /^(İmport|İxrac|Alış|Transfer|Sayım|Toplu qiymət ver)$/.test(t))));
      show('notices', await page.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').filter((t) => /Bütün bağlar|yalnız baxış|qiyməti yoxdur/.test(t))));
    });
  }

  await session(browser, { mode: 'sum404', tag: 'H1-11' }, async (page) => {
    show('cards', await cards(page));
    show('groups', await groups(page));
    show('strip/banner', await page.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').filter((t) => /Anbar dəyəri|qiymətli partiya|alış qiyməti yoxdur|Toplu/.test(t))));
    show('skeleton / error', await page.evaluate(() => ({ busy: document.querySelectorAll('main [aria-busy="true"], main .animate-pulse').length, retry: [...document.querySelectorAll('main button')].filter((b) => /Yenidən/.test(b.innerText)).length })));
    await page.getByRole('textbox', { name: 'Materiallarda axtar' }).fill('parsinka');
    await wait(page, 300);
    show('search parsinka groups', await groups(page));
  });

  await session(browser, { mode: 'field404', tag: 'H1-12' }, async (page) => {
    show('cards', await cards(page));
    show('groups', await groups(page));
  });

  await session(browser, { mode: 'stockFail', farm: 'all', tag: 'H1-2 refused all' }, async (page) => {
    show('main', (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 300));
    show('retry', await page.getByRole('button', { name: 'Yenidən cəhd et' }).count());
  });

  await session(browser, { mode: 'noPlace', tag: 'H1-18' }, async (page) => {
    await page.getByRole('textbox', { name: 'Materiallarda axtar' }).fill('anbarı');
    await wait(page, 400);
    show('chip', await page.getByTestId('stock-search-count').innerText().catch(() => null));
    show('groups', await groups(page));
  });
  await session(browser, { tag: 'H1-18 with place' }, async (page) => {
    await page.getByRole('textbox', { name: 'Materiallarda axtar' }).fill('anbarı');
    await wait(page, 400);
    show('chip', await page.getByTestId('stock-search-count').innerText().catch(() => null));
    show('groups', await groups(page));
  });

  await session(browser, { mode: 'orphan404', tag: 'H1-13' }, async (page, log) => {
    const field = await openLines(page, 'Sahədə işlək', 1);
    show('first field row', field);
    const h = page.locator('main section', { has: page.getByRole('heading', { name: 'Sahədə işlək' }) });
    await h.locator('button[aria-expanded]').first().click({ position: { x: 8, y: 8 } });
    await wait(page, 300);
    const pill = page.getByRole('button', { name: 'anbara qaytar' }).first();
    show('return pills', await page.getByRole('button', { name: 'anbara qaytar' }).count());
    await pill.click();
    await wait(page, 600);
    show('dialog', await dialogText(page));
    const confirm = dialog(page).getByRole('button', { name: 'Anbara qaytar' });
    log.writes.length = 0;
    await confirm.dblclick();
    show('toasts', await toastAfter(page));
    await wait(page, 600);
    show('writes after dblclick', log.writes);
    show('dialog still open', await page.getByRole('dialog').count());
    show('confirm enabled', await confirm.isEnabled().catch(() => 'n/a'));
    await page.keyboard.press('Escape');
    await wait(page, 400);
    show('dialog after Escape', await page.getByRole('dialog').count());
    const loss = page.getByRole('button', { name: 'ziyan yaz' }).first();
    await loss.click();
    await wait(page, 600);
    show('loss dialog', await dialogText(page));
    log.writes.length = 0;
    await dialog(page).getByRole('button', { name: 'Ziyan yaz' }).click();
    show('loss toasts', await toastAfter(page));
    show('loss writes', log.writes);
    show('loss dialog still open', await page.getByRole('dialog').count());
    await page.keyboard.press('Escape');
  });

  await session(browser, { tag: 'H1-15 Ziyan picker', path: '/finance?tab=write-offs' }, async (page) => {
    await wait(page, 1200);
    await page.getByRole('button', { name: 'Yeni', exact: true }).first().click();
    const d = page.getByRole('dialog', { name: 'Ziyan qeydi' });
    await d.waitFor();
    await d.getByRole('combobox', { name: 'Kateqoriya' }).selectOption('MATERIAL');
    await wait(page, 800);
    await d.getByRole('combobox', { name: /^Material/ }).click();
    await wait(page, 800);
    show('options', (await d.getByRole('option').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()));
    await page.keyboard.press('Escape');
  });

  await session(browser, { tag: 'H1-16 Tamamla picker', path: '/field-work' }, async (page) => {
    await wait(page, 1000);
    const clear = page.getByRole('button', { name: 'Təmizlə' });
    if (await clear.count()) await clear.first().click();
    await wait(page, 800);
    const row = page.locator('tr', { hasText: 'Sİ-014' });
    show('Sİ-014 rows', await row.count());
    await row.getByRole('button', { name: 'Tamamla' }).first().click();
    const d = page.getByRole('dialog').last();
    await d.waitFor();
    await wait(page, 1500);
    await d.getByLabel('Material seç', { exact: false }).first().click();
    await wait(page, 600);
    show('options', (await d.getByRole('option').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()));
    await page.keyboard.press('Escape');
  });
} finally {
  await browser.close();
}
