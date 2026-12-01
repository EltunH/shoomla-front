// Gate BG1b round 2: worker categories and staff readers. G-14 what the accepted rate texts write («12.», «,5», women's
// «0» / «.») and how the row and the edit form read them back; G-12 «Bütün bağlar» as teskilat@ (workers «Bağ»
// column / card line) and the other catalogue tabs keep their columns; G-2 Kamran's status switch, detail and the
// Kassa «Verəcək — kənar» line with its amount.
// Usage: node …/r2/both.mjs …/r2/registry-r2b.mjs [width]
import { dlg, financeTab, go, launchLocked, linesWith, pickFarm, recordWrites, resetWrites, show, signOutIn, start, step, track, wait, width, writes } from './lib.mjs';

const browser = await launchLocked();
const phone = width < 768;
const label = (p, re) => dlg(p).getByLabel(re);
const headers = (p) => p.locator('main table thead th').evaluateAll((t) => t.filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()));
const rowText = (p, name) => p.evaluate((n) => {
  const items = [...document.querySelectorAll('main table tbody tr, main ul[aria-label] > li')].filter((e) => e.getClientRects().length && e.innerText.includes(n));
  return items.map((e) => e.innerText.replace(/\s*\n\s*/g, ' | ').trim());
}, name);
async function addCategory(p, name, rate, rateF) {
  await p.getByRole('button', { name: 'Yeni kateqoriya' }).first().click(); await wait(p, 500);
  await label(p, /^Kateqoriya adı/).fill(name);
  await label(p, /^Günəmuzd qiyməti — kişi/).fill(rate);
  await label(p, /^Günəmuzd qiyməti — qadın/).fill(rateF); await wait(p, 250);
  const save = dlg(p).getByRole('button', { name: 'Əlavə et' });
  const disabled = await save.isDisabled();
  if (!disabled) { await save.click(); await wait(p, 1200); }
  else await dlg(p).getByRole('button', { name: 'Ləğv et' }).click();
  return disabled;
}

try {
  const page = await start(browser, '/registry/workers', width, 'sahib@shoomla.az');
  const bad = track(page);
  await recordWrites(page);
  await step('G-14 writes', async () => {
    for (const [name, rate, rateF] of [['R2 Nöqtə', '12.', '0'], ['R2 Vergül', ',5', ',5'], ['R2 Tək nöqtə', '20', '.']]) {
      await resetWrites(page);
      const disabled = await addCategory(page, name, rate, rateF);
      show(`G-14 «${rate}» / «${rateF}» @${width}`, { disabled, writes: (await writes(page)).filter((w) => w.method === 'POST').map((w) => `${w.status} ${w.body}`) });
      if (!disabled) show(`G-14 row ${name}`, await rowText(page, name));
    }
  });
  await step('G-14 edit reads back', async () => {
    const row = page.locator('main table tbody tr, main ul[aria-label] > li').filter({ hasText: 'R2 Nöqtə' }).first();
    await row.getByRole('button', { name: /Redaktə/ }).first().click(); await wait(page, 500);
    show('G-14 edit R2 Nöqtə rates', [await label(page, /^Günəmuzd qiyməti — kişi/).inputValue(), await label(page, /^Günəmuzd qiyməti — qadın/).inputValue()]);
    await label(page, /^Günəmuzd qiyməti — qadın/).fill('15'); await wait(page, 200); await resetWrites(page);
    await dlg(page).getByRole('button', { name: 'Yadda saxla' }).click(); await wait(page, 1200);
    show('G-14 edit women 15 writes', (await writes(page)).filter((w) => w.method !== 'GET').map((w) => `${w.method} ${w.status} ${w.body}`));
    await row.getByRole('button', { name: /Redaktə/ }).first().click(); await wait(page, 500);
    await label(page, /^Günəmuzd qiyməti — qadın/).fill('0'); await wait(page, 200); await resetWrites(page);
    await dlg(page).getByRole('button', { name: 'Yadda saxla' }).click(); await wait(page, 1200);
    show('G-14 edit women back to 0 writes', (await writes(page)).filter((w) => w.method !== 'GET').map((w) => `${w.method} ${w.status} ${w.body}`));
    show('G-14 row after', await rowText(page, 'R2 Nöqtə'));
  });

  await step('G-2 Kamran', async () => {
    await go(page, '/registry/staff');
    show(`G-2 Kamran row @${width}`, await rowText(page, 'Kamran Əliyev'));
    const sw = page.locator('main table tbody tr, main ul[aria-label] > li').filter({ hasText: 'Kamran Əliyev' }).first().getByRole('switch');
    show('G-2 Kamran status switch: count / enabled', [await sw.count(), (await sw.count()) ? !(await sw.isDisabled()) : null]);
    await go(page, '/finance'); await financeTab(page, width, 'Kassa'); await wait(page, 800);
    const card = page.locator('main').getByRole('button', { name: /Verəcək — kənar/ }).first();
    if (await card.count()) { await card.click(); await wait(page, 900); }
    const all = (await page.locator('main').innerText()).split('\n').map((t) => t.trim()).filter(Boolean);
    const i = all.findIndex((t) => t.includes('Kamran'));
    show('G-2 Kassa «Verəcək — kənar» around Kamran', i < 0 ? 'not found' : all.slice(Math.max(0, i - 2), i + 4));
    show('G-2 Kamran lines count', all.filter((t) => t.includes('Kamran')).length);
    show('G-2 4xx', bad());
  });

  // teskilat@'s two orchards hold no worker category (empty list, informative); the Sahib's two hold nine.
  for (const [who, one] of [['teskilat@shoomla.az', 'Sezon Bağı'], ['sahib@shoomla.az', 'Şamaxı Bağı']]) {
    await step(`G-12 ${who}`, async () => {
      const p2 = await start(browser, '/registry/workers', width, who);
      await run12(p2, track(p2), who, one);
      await p2.context().close();
    });
  }
  async function run12(page, bad, who, one) {
    await pickFarm(page, 'Bütün bağlar'); await wait(page, 900);
    show(`G-12 ${who} all: headers @${width}`, await headers(page));
    const items = await page.evaluate(() => [...document.querySelectorAll('main table tbody tr, main ul[aria-label] > li')].filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s*\n\s*/g, ' | ').trim().slice(0, 90)));
    show(`G-12 ${who} all: rows`, items.length ? items : (await page.locator('main').innerText()).split('\n').filter((t) => /qeyd yoxdur/.test(t)));
    for (const tab of ['staff', 'customers', 'suppliers']) {
      await go(page, `/registry/${tab}`); await wait(page, 600);
      show(`G-12 ${who} all ${tab} headers`, phone ? 'phone: cards' : await headers(page));
    }
    await go(page, '/registry/workers'); await pickFarm(page, one); await wait(page, 900);
    show(`G-12 ${who} one farm (${one}): headers`, await headers(page));
    show('G-12 4xx', bad());
  }
  show('no side scroll', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
} finally {
  await browser.close();
}
