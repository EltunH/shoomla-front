// Gate BG5 round 1, checker A: app side of OA6 (docs/inventory/drafts/oa-small-slices.md S6-1 .. S6-15) on
// http://localhost:5173, Quba Bağı (f1): the «Anbarda» rows per category card for every reader role, the stock answer
// keys, the en labels, and edited stock answers (a fetch wrapper set per context: the line's category removed, Topaz's
// line said INVENTORY, an unknown category, a 500). Read only.
// Usage: node scripts/parity/gates/bg5/A/app-oa6.mjs [width] > <scratchpad>/app-oa6-<width>.txt
import { flush, open, overflow, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const CARDS_AZ = ['İnventar', 'Gübrə-dərman', 'Ting'];
const CARDS_EN = ['Inventory', 'Fertilisers & chemicals', 'Saplings'];

/** Init script: farm f1, optional en, and a fetch wrapper editing `GET /v1/materials/stock` answers by `mode`. */
const initFor = (mode, lang) => ({
  content: `
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'f1' }, version: 1 }));
    ${lang ? `localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: '${lang}' }, version: 1 }));` : ''}
    const MODE = ${JSON.stringify(mode)};
    if (MODE) {
      const orig = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        if (!/\\/v1\\/materials\\/stock\\?/.test(url)) return orig(input, init);
        if (MODE === 'fail500') return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'gate' } }), { status: 500, headers: { 'content-type': 'application/json' } });
        const res = await orig(input, init);
        const json = await res.clone().json();
        for (const row of json.data ?? []) {
          if (MODE === 'noCategory') delete row.category;
          if (MODE === 'topazInventory' && /Topaz/.test(row.name)) row.category = 'INVENTORY';
          if (MODE === 'unknown' && /Topaz/.test(row.name)) row.category = 'FOO';
          if (MODE === 'nullCategory' && /Topaz/.test(row.name)) row.category = null;
        }
        return new Response(JSON.stringify(json), { status: res.status, headers: { 'content-type': 'application/json' } });
      };
    }`,
});

const anbarda = (page, heading) =>
  page.evaluate((heading) => {
    const h = [...document.querySelectorAll('h2')].find((e) => e.innerText.trim() === heading);
    const section = h?.closest('section');
    return section
      ? [...section.querySelectorAll('button[aria-expanded]')].map(
          (b) => document.getElementById(b.getAttribute('aria-labelledby').split(' ')[0])?.textContent.trim(),
        )
      : null;
  }, heading);

async function run(browser, { email, mode = '', lang = '', tag }) {
  // The sign-in page reads the language too: the language is set after the sign-in, before the reload below.
  const { page, log, context } = await open(browser, { email, path: '/materials', width, init: initFor(mode, '') });
  if (lang) await page.evaluate((l) => localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: l }, version: 1 })), lang);
  const keys = [];
  page.on('response', async (r) => {
    if (!/\/v1\/materials\/stock\?/.test(r.url()) || !r.ok()) return;
    const json = await r.json().catch(() => null);
    const row = json?.data?.[0];
    if (row) keys.push(Object.keys(row).toSorted().join(','));
    for (const item of json?.data ?? []) keys.push(`${item.name}=${item.category}`);
  });
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 1200);
  console.log(`== ${tag} ${email} mode=${mode || '-'} lang=${lang || 'az'} @${width}`);
  const heading = lang === 'en' ? 'In stock' : 'Anbarda';
  const main = (await page.locator('main').innerText()).replace(/\n+/g, ' | ');
  if (!(await page.locator('h2').count())) {
    show('main', main.slice(0, 300));
    show('retry buttons', await page.getByRole('button', { name: /Yenidən|Retry|Try again/i }).count());
  } else {
    show('Hamısı rows', await anbarda(page, heading));
    for (const name of lang === 'en' ? CARDS_EN : CARDS_AZ) {
      const card = page.locator('main button[aria-pressed]', { hasText: name }).first();
      await card.click();
      await wait(page, 300);
      show(`card ${name} pressed=${await card.getAttribute('aria-pressed')}`, await anbarda(page, heading));
      show(`card ${name} groups`, await page.locator('main h2').allInnerTexts());
      await card.click();
      await wait(page, 200);
    }
  }
  show('stock keys/categories', [...new Set(keys)]);
  show('overflow', await overflow(page));
  show('h2 headings', await page.locator('main h2').allInnerTexts());
  flush(tag, log);
  await context.close();
}

const browser = await launch();
try {
  // `rest` (argv 3) skips the five reader roles (a re-run of the edited-answer cases only).
  const roles = process.argv[3] === 'rest' ? [] : ['operator@shoomla.az', 'sahib@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az', 'menecer@shoomla.az'];
  for (const email of roles) {
    await run(browser, { email, tag: 'S6-1..4/9/11' });
  }
  await run(browser, { email: 'operator@shoomla.az', lang: 'en', tag: 'S6-12' });
  await run(browser, { email: 'sahib@shoomla.az', mode: 'topazInventory', tag: 'S6-6' });
  await run(browser, { email: 'operator@shoomla.az', mode: 'noCategory', tag: 'S6-8' });
  await run(browser, { email: 'sahib@shoomla.az', mode: 'noCategory', tag: 'S6-7' });
  await run(browser, { email: 'sahib@shoomla.az', mode: 'unknown', tag: 'S6-10' });
  await run(browser, { email: 'operator@shoomla.az', mode: 'nullCategory', tag: 'S6-x null category' });
  await run(browser, { email: 'operator@shoomla.az', mode: 'fail500', tag: 'S6-14' });
  // S6-15: the Aqronom.
  const { page, log, context } = await open(browser, { email: 'aqronom@shoomla.az', path: '/materials', width });
  await wait(page, 1200);
  show('S6-15 aqronom path', new URL(page.url()).pathname);
  show('S6-15 aqronom nav link', await page.getByRole('link', { name: 'Materiallar' }).count());
  flush('S6-15', log);
  await context.close();
} finally {
  await browser.close();
}
