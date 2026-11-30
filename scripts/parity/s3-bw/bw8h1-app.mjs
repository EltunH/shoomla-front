// Group BW8h sub-slice BW8h1 (docs/inventory/drafts/bw8h-materials-tara.md H1-1 .. H1-18): the stock reads on the
// backend contract (`StockLineResponseDTO`, `BatchResponseDTO` without `state`, `DisposalResponseDTO`; summary, field
// state and the orphan moves on their pending routes). Measured on http://localhost:5173 (dev server: npx vite). The
// Sahib on Quba Bağı: the Anbar groups (Anbarda / Yararsız / Sahədə işlək), the Topaz and Parsinka lines, a category
// card, the search «anbarı»; an opening stock import of «Əlcək» (an OPENING line «Quba Bağı anbarı»); a refresh;
// Şamaxı: a count of «Anker» at 0 → 3 (a STOCKTAKE line «Sayım · today»); «Bütün bağlar»; the other readers of the same
// stock: the finance Ziyan «Material» picker and the field-work «Tamamla» batch picker (Sİ-014). Then the Operator (no
// money, no write), the Viewer and the Mühasib (read), the Aqronom (no Materiallar). After every write and every refresh
// it prints the /v1 answers >= 400 and the console errors, the stock calls (method, path, query keys), the texts, overflow.
// Usage: node scripts/parity/s3-bw/bw8h1-app.mjs [width] > scripts/parity/s3-bw/out/bw8h1-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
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
const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1500);
};
const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1500);
};
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );

const WATCHED = /^\/v1\/(materials\/(stock|batches|field|stock-summary|catalog)|stock-disposals|units|imports|stocktakes)/;
function watch(p) {
  const log = { bad: [], calls: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!WATCHED.test(url.pathname)) return;
    const query = [...url.searchParams.entries()]
      .map(([key, value]) => (key === 'farmId' ? `${key}=${value}` : key))
      .join('&');
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) body = ` body {${Object.keys(json).toSorted().join(',')}}`;
    } catch {}
    log.calls.push(`${r.method()} ${url.pathname} ?${query}${body}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 240);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${url.replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}
const flush = (log, tag) => {
  show(`${tag} calls`, [...new Set(log.calls)]);
  show(`${tag} bad`, log.bad);
  log.calls.length = 0;
  log.bad.length = 0;
};

/** Every group head and its material rows (text of each row line). */
const groups = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('section')]
      .filter((section) => section.querySelector('h2'))
      .map((section) => ({
        group: section.querySelector('h2').textContent.trim(),
        rows: [...section.querySelectorAll('div.relative.border-t')].map((row) =>
          row.innerText.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim(),
        ),
      })),
  );
const stateCards = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('button[aria-pressed]')]
      .map((b) => b.innerText.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim())
      .filter(Boolean),
  );
/**
 * The opened lines of a material row in a group. The row toggle covers the whole row; at 390 the row wraps and its
 * «Transfer» / «Sayım» buttons sit on the toggle's centre (they intercept a centre click), so click near the row start,
 * where a user taps the name.
 */
const linesOf = async (group, name) => {
  const section = page.locator('section', { has: page.getByRole('heading', { name: group }) });
  const button = section.getByRole('button', { name }).first();
  const atStart = { position: { x: 8, y: 8 } };
  await button.click(atStart);
  await wait(page, 400);
  const lines = await button
    .locator('xpath=../..')
    .evaluate((row) =>
      [...row.children].slice(1).map((line) => line.innerText.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim()),
    );
  await button.click(atStart);
  return lines;
};
const openAs = async (email, path = '/materials') => {
  page = await openApp(browser, path, width, 900, email);
  const log = watch(page);
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith(path)) await go(page, path);
  return log;
};
const refresh = async (log, tag) => {
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 1500);
  flush(log, `${tag} refresh`);
};

console.log(`== width ${width} ==`);
let log = await openAs('sahib@shoomla.az');
await pickFarm(page, 'Quba Bağı');
await refresh(log, 'H1-1 Quba');
show('H1-1 Quba cards', await stateCards());
show('H1-1 / H1-4 Quba groups', await groups());
show('H1-1 overflow', await overflow(page));
flush(log, 'H1-1 open');

await step('H1-6 / H1-7 / H1-8 lines', async () => {
  show('H1-7 Topaz lines', await linesOf('Anbarda', /^Topaz 100 EC/));
  show('H1-7 Parsinka lines', await linesOf('Anbarda', /^Parsinka/));
  show('H1-9 Parsinka unusable lines', await linesOf('Yararsız', /^Parsinka/));
});

await step('H1-5 category card', async () => {
  await page.getByRole('button', { name: /^Gübrə-dərman/ }).click();
  await wait(page, 600);
  show('H1-5 Gübrə-dərman groups', await groups());
  await page.getByRole('button', { name: /^Gübrə-dərman/ }).click();
  await wait(page, 400);
});

await step('H1-18 search «anbarı»', async () => {
  const box = page.getByRole('textbox', { name: 'Materiallarda axtar' });
  await box.fill('anbarı');
  await wait(page, 600);
  show('H1-18 chip', clean(await page.getByTestId('stock-search-count').innerText()));
  show('H1-18 groups', await groups());
  await box.fill('');
  await wait(page, 400);
});

await step('H1-7 opening import «Əlcək»', async () => {
  await page.getByRole('button', { name: 'İmport' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await dialog.getByRole('textbox').first().fill('Material;Miqdar;Qiymət (₼/vahid);Qeyd\nƏlcək;12;0,5;canlı yoxlama');
  await wait(page, 2500);
  const write = dialog.getByRole('button', { name: /^Yaz — / });
  await write.click();
  await wait(page, 2000);
  show('H1-7 import toasts', await toasts(page));
  show('H1-7 Əlcək lines', await linesOf('Anbarda', /^Əlcək/));
  flush(log, 'H1-7 import write');
});

await refresh(log, 'Quba');
show('Quba after refresh groups', await groups());
flush(log, 'Quba after refresh');

await step('H1-7 Şamaxı count «Anker» 0 → 3', async () => {
  await pickFarm(page, 'Şamaxı Bağı');
  await wait(page, 800);
  show('Şamaxı groups', await groups());
  const section = page.locator('section', { has: page.getByRole('heading', { name: 'Anbarda' }) });
  const row = section.getByRole('button', { name: /^Anker/ }).first().locator('xpath=..');
  await row.getByRole('button', { name: 'Sayım' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await dialog.getByRole('textbox').first().fill('3');
  await wait(page, 1500);
  const reason = dialog.getByRole('textbox').nth(1);
  if (await reason.count()) await reason.fill('canlı yoxlama sayımı');
  await wait(page, 500);
  await dialog.getByRole('button', { name: /Yadda saxla|Təsdiqlə|Saxla/ }).last().click();
  await wait(page, 2000);
  show('H1-7 count toasts', await toasts(page));
  show('H1-7 Anker lines', await linesOf('Anbarda', /^Anker/));
  flush(log, 'H1-7 count write');
});
await refresh(log, 'Şamaxı');

await step('H1-2 «Bütün bağlar»', async () => {
  await pickFarm(page, 'Bütün bağlar');
  await wait(page, 1000);
  show('H1-2 all groups', await groups());
  show('H1-2 overflow', await overflow(page));
  flush(log, 'H1-2 all farms');
});

await step('H1-15 finance Ziyan «Material» picker', async () => {
  await pickFarm(page, 'Quba Bağı');
  await go(page, '/finance?tab=write-offs');
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Yeni', exact: true }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Ziyan qeydi' });
  await dialog.waitFor();
  await dialog.getByRole('combobox', { name: 'Kateqoriya' }).selectOption('MATERIAL');
  await wait(page, 800);
  const material = dialog.getByRole('combobox', { name: /^Material/ });
  await material.click();
  await wait(page, 800);
  show('H1-15 options', (await dialog.getByRole('option').allInnerTexts()).map(clean));
  // The dialog's native selects (Kateqoriya, farm) list `option`s too and are not clickable: pick a stock option.
  await dialog.getByRole('option', { name: /— anbarda/ }).first().click();
  await wait(page, 400);
  show('H1-15 unit field', await dialog.getByRole('textbox', { name: /^Vahid/ }).inputValue().catch(() => 'n/a'));
  show('H1-15 overflow', await overflow(page));
  await page.keyboard.press('Escape');
  flush(log, 'H1-15 Ziyan picker');
});

await step('H1-16 field-work «Tamamla» batch picker', async () => {
  await go(page, '/field-work');
  const clear = page.getByRole('button', { name: 'Təmizlə' });
  if (await clear.count()) await clear.first().click();
  await wait(page, 1000);
  await page.locator('tr', { hasText: 'Sİ-014' }).getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: /Tamamla|tamamla/ });
  await dialog.waitFor();
  await wait(page, 1500);
  const picker = dialog.getByLabel('Material seç', { exact: false }).first();
  await picker.click();
  await wait(page, 600);
  show('H1-16 options', (await dialog.getByRole('option').allInnerTexts()).map(clean));
  show('H1-16 overflow', await overflow(page));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  flush(log, 'H1-16 complete picker');
});
await page.context().close();

for (const email of ['operator@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az']) {
  await step(`H1-14 ${email}`, async () => {
    log = await openAs(email);
    await wait(page, 1000);
    await refresh(log, `H1-14 ${email}`);
    show(`H1-14 ${email} groups`, await groups());
    show(
      `H1-14 ${email} write buttons`,
      await page.getByRole('button', { name: /^(Alış|İmport|Toplu qiymət ver|Sayım|Transfer)$/ }).count(),
    );
    show(`H1-14 ${email} Topaz lines`, await linesOf('Anbarda', /^Topaz 100 EC/));
    show(`H1-14 ${email} overflow`, await overflow(page));
    flush(log, `H1-14 ${email}`);
    await page.context().close();
  });
}
await step('H1-14 aqronom', async () => {
  log = await openAs('aqronom@shoomla.az', '/materials');
  await wait(page, 1000);
  show('H1-14 aqronom path', new URL(page.url()).pathname);
  show('H1-14 aqronom nav link', await page.getByRole('link', { name: 'Materiallar' }).count());
  flush(log, 'H1-14 aqronom');
  await page.context().close();
});
await browser.close();
