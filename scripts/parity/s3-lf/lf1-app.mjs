// S3 group LF slice LF1, app side (docs/inventory/drafts/land-term-toggle-lf1.md B-1 .. B-15): the «TERMİNOLOGİYA»
// buttons on http://localhost:5173 (MSW mock). The mock state lives in the page, so every later step moves inside the
// SPA (history push, no reload): the toggle, then every term reader (land list / detail, Əkmələr, Sahə işləri,
// Materiallar, İdarə paneli, Tənzimləmələr), then Şamaxı keeps its own term; the roles and «Bütün bağlar» in new pages.
// Usage: node scripts/parity/s3-lf/lf1-app.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 700) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const spa = async (p, path) => {
  await p.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
};
async function farm(p, name) {
  await p.locator('button[aria-label^="Bağ seçimi"]').first().click();
  await wait(p, 300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await wait(p, 1200);
}
const toggle = (p) => p.evaluate(() => {
  const label = [...document.querySelectorAll('span')].find((s) => /^TERM.NOLOG.YA$/i.test(s.innerText.trim()));
  if (!label) return null;
  const row = label.parentElement, r = row.getBoundingClientRect();
  return {
    row: `${Math.round(r.width)}x${Math.round(r.height)} justify ${getComputedStyle(row).justifyContent} gap ${getComputedStyle(row).gap} mb ${getComputedStyle(row).marginBottom}`,
    label: `${label.innerText.trim()} | ${getComputedStyle(label).fontSize} ${getComputedStyle(label).fontWeight} ${getComputedStyle(label).color}`,
    items: [...row.children].slice(1).map((e) => {
      const b = e.getBoundingClientRect(), c = getComputedStyle(e);
      return `${e.tagName} ${e.innerText.trim()} | ${Math.round(b.width)}x${Math.round(b.height)} | ${c.fontSize} ${c.fontWeight} ${c.color} | bg ${c.backgroundColor} | border ${c.borderTopColor} r ${c.borderTopLeftRadius} | cursor ${c.cursor} | disabled ${e.disabled ?? '-'} | title ${e.title || '-'}`;
    }),
  };
});
const lines = (p, n = 400) => p.evaluate((n) => (document.querySelector('main') ?? document.body).innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n), n);
const terms = async (p) => [...new Set((await lines(p)).filter((t) => /kvartal|parsel|seksiya|blok/i.test(t)))].slice(0, 14);
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((e) => e.innerText.trim()));
const click = async (p, name) => {
  const label = p.locator('span', { hasText: /^Terminologiya$/i }).first();
  await label.locator('xpath=..').getByRole('button', { name }).click();
};

const p = await openApp(browser, '/orchards', width);
try {
  await step('B-0 base', async () => {
    await spa(p, '/orchards');
    show('B-0 toggle', await toggle(p));
    show('B-0 land terms', await terms(p));
  });
  await step('B-1 Kvartal click', async () => {
    await click(p, 'Kvartal');
    await wait(p, 150);
    show('B-1 while pending', await toggle(p));
    await wait(p, 1500);
    show('B-1 toast', await toasts(p));
    show('B-1 toggle', (await toggle(p))?.items);
    show('B-1 land terms', await terms(p));
  });
  await step('B-4 Seksiya click', async () => {
    await click(p, 'Seksiya');
    await wait(p, 1500);
    show('B-4 toggle', (await toggle(p))?.items);
  });
  await step('B-8 detail', async () => {
    const row = p.locator('main a:visible').filter({ hasText: /parsel/ }).first();
    await row.click();
    await wait(p, 1500);
    show('B-8 detail toggle', await toggle(p));
    show('B-8 detail terms', await terms(p));
  });
  for (const [tag, path] of [
    ['plantings', '/plantings'],
    ['field-work', '/field-work'],
    ['materials', '/materials'],
    ['dashboard', '/'],
    ['settings', '/registry/config'],
  ]) {
    await step(`reader ${tag}`, async () => {
      await spa(p, path);
      show(`reader ${tag}`, await terms(p));
      if (tag === 'dashboard') show('reader dashboard head', await lines(p, 4));
      show(`reader ${tag} top search`, await p.locator('header input[type=search]').first().getAttribute('placeholder').catch(() => null));
    });
  }
  await step('settings chips', async () => {
    show('settings chips', await p.evaluate(() => [...document.querySelectorAll('[role=group]')].filter((g) => /səviyyənin adı/.test(g.getAttribute('aria-label') ?? '')).map((g) => `${g.getAttribute('aria-label')}: ${[...g.querySelectorAll('button')].map((b) => `${b.innerText.trim()}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''}`).join(' / ')}`)));
  });
  await step('B-9 Şamaxı', async () => {
    await spa(p, '/orchards');
    await farm(p, 'Şamaxı');
    show('B-9 Şamaxı toggle', (await toggle(p))?.items);
    await click(p, 'Parsel');
    await wait(p, 1500);
    show('B-9 Şamaxı after click', (await toggle(p))?.items);
    show('B-9 Şamaxı terms', await terms(p));
    await farm(p, 'Quba');
    show('B-9 Quba keeps', (await toggle(p))?.items);
    show('B-9 Quba terms', await terms(p));
  });
  await step('B-10 Bütün bağlar', async () => {
    await farm(p, 'Bütün bağlar');
    show('B-10 toggle', await toggle(p));
  });
} finally {
  await p.context().close();
}

for (const email of ['baxis@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az', 'menecer@shoomla.az', 'operator@shoomla.az']) {
  const r = await openApp(browser, '/orchards', width, 900, email);
  await step(`B-11 ${email}`, async () => {
    await spa(r, '/orchards');
    show(`B-11 ${email}`, await toggle(r));
    if (email === 'operator@shoomla.az') show('B-12 operator /orchards', (await lines(r, 6)));
  });
  await r.context().close();
}
await browser.close();
