// Gate BG5 round 1, checker A: BW8h1 reads (docs/inventory/drafts/bw8h-materials-tara.md H1-1 .. H1-10, H1-14, H1-17)
// on http://localhost:5173: the calls and their query keys, the lines (labels, prices, quantities), «Bütün bağlar» for
// sahib@ / teskilat@ / bos@ / sezonbaxis@, sezon@ (stocktake batch, bulk meta), yeni@ (empty orchard), en labels, the
// read roles. Read only. Usage: node scripts/parity/gates/bg5/A/app-h1a.mjs [width] > <scratchpad>/app-h1a-<width>.txt
import { dialog, flush, open, overflow, pickFarm, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { cards, groups, initFor, openLines, stockCalls } from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (page, tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
  }
};
const writeButtons = (page) =>
  page.locator('main button').evaluateAll((a) =>
    [...new Set(a.filter((b) => b.offsetParent).map((b) => b.innerText.trim()))].filter((t) => /^(İmport|İxrac|Alış|Transfer|Sayım|Toplu qiymət ver|Import|Export|Purchase|Count)$/.test(t)),
  );

async function session(browser, { email, farm = '', lang = '', tag }, fn) {
  // The sign-in page reads the language too: set after the sign-in, then a reload (prints «RELOAD», intended).
  const { page, log, context } = await open(browser, { email, path: '/materials', width, init: initFor({ farm }) });
  try {
    if (lang) {
      await page.evaluate((l) => localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: l }, version: 1 })), lang);
      await page.reload();
      await page.waitForLoadState('networkidle');
    }
    if (!new URL(page.url()).pathname.startsWith('/materials')) show(`${tag} landed`, page.url());
    await wait(page, 900);
    console.log(`== ${tag} ${email} farm=${farm || 'default'} lang=${lang || 'az'} @${width}`);
    await fn(page, log);
    show(`${tag} overflow`, await overflow(page));
    flush(tag, log);
  } finally {
    await context.close();
  }
}

const browser = await launch();
try {
  await session(browser, { email: 'sahib@shoomla.az', tag: 'H1-1 Quba' }, async (page, log) => {
    await pickFarm(page, 'Quba Bağı');
    log.reqs.length = 0;
    await pickFarm(page, 'Şamaxı Bağı');
    await pickFarm(page, 'Quba Bağı');
    show('H1-1/H1-6/H1-10/H1-12 calls (Şamaxı→Quba)', stockCalls(log));
    show('H1-10 cards', await cards(page));
    show('H1-1 groups', await groups(page));
    show('H1-7/H1-8 Anbarda lines', await openLines(page, 'Anbarda', 12));
    show('H1-9 Yararsız lines', await openLines(page, 'Yararsız'));
    show('H1-12 field lines', await openLines(page, 'Sahədə işlək', 4));
    show('H1-10 strip / banner', await page.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').filter((t) => /Anbar dəyəri|qiymətli partiya|alış qiyməti yoxdur/.test(t))));
    await step(page, 'H1-17 alert', async () => {
      show('H1-17 «minimum» texts on page', await page.evaluate(() => (document.body.innerText.match(/[^\n]*minimum[^\n]*/gi) ?? []).slice(0, 5)));
    });
  });

  await session(browser, { email: 'sahib@shoomla.az', lang: 'en', farm: 'f1', tag: 'H1-1 en' }, async (page) => {
    show('H1-1 en groups', await groups(page));
    show('H1-1 en In stock lines', await openLines(page, 'In stock', 4));
  });

  await session(browser, { email: 'sahib@shoomla.az', tag: 'H1-2 sahib all' }, async (page, log) => {
    await pickFarm(page, 'Quba Bağı');
    log.reqs.length = 0;
    await pickFarm(page, 'Bütün bağlar');
    show('H1-2 calls', stockCalls(log));
    show('H1-2 groups', await groups(page));
    show('H1-2 Anbarda lines', await openLines(page, 'Anbarda', 6));
    show('H1-2 write buttons', await writeButtons(page));
  });

  for (const email of ['teskilat@shoomla.az', 'bos@shoomla.az', 'sezonbaxis@shoomla.az']) {
    await session(browser, { email, tag: `H1-2 ${email}` }, async (page, log) => {
      show('switcher', await page.getByRole('button', { name: /^Bağ seçimi/ }).first().innerText().catch(() => 'n/a'));
      show('calls', stockCalls(log));
      show('cards', await cards(page));
      show('groups', await groups(page));
      show('write buttons', await writeButtons(page));
      show('main head', (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 300));
    });
  }

  await session(browser, { email: 'sezon@shoomla.az', tag: 'H1-7 sezon' }, async (page) => {
    show('switcher', await page.getByRole('button', { name: /^Bağ seçimi/ }).first().innerText().catch(() => 'n/a'));
    show('groups', await groups(page));
    show('Anbarda lines', await openLines(page, 'Anbarda', 6));
    const bulk = page.getByRole('button', { name: 'Toplu qiymət ver' });
    show('bulk button', await bulk.count());
    if (await bulk.count()) {
      await bulk.click();
      await wait(page, 900);
      show('bulk rows', await dialog(page).locator('li').evaluateAll((a) => a.map((li) => li.innerText.replace(/\s+/g, ' '))));
      await page.keyboard.press('Escape');
    }
  });

  await session(browser, { email: 'yeni@shoomla.az', tag: 'empty orchard' }, async (page) => {
    show('cards', await cards(page));
    show('groups', await groups(page));
    show('main', (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 500));
  });

  for (const email of ['operator@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az', 'menecer@shoomla.az']) {
    await session(browser, { email, farm: 'f1', tag: `H1-14 ${email}` }, async (page, log) => {
      show('banner', await page.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').filter((t) => /yalnız baxışdır/.test(t))));
      show('placeholder', await page.getByRole('textbox', { name: 'Materiallarda axtar' }).getAttribute('placeholder'));
      show('write buttons', await writeButtons(page));
      show('cards', await cards(page));
      show('strip / banner', await page.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').filter((t) => /Anbar dəyəri|qiymətli partiya|alış qiyməti yoxdur/.test(t))));
      show('Anbarda lines', await openLines(page, 'Anbarda', 3));
      show('Yararsız lines', await openLines(page, 'Yararsız', 2));
      show('calls', stockCalls(log));
    });
  }
} finally {
  await browser.close();
}
