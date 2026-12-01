// Gate BG3 round 1, checker A: LF1 «TERMİNOLOGİYA» toggle on the app (docs/inventory/drafts/land-term-toggle-lf1.md).
// Base look + hover, click l2 / l3, same button again, double click (PATCH count), custom and blank name from
// Tənzimləmələr, detail (no toggle), readers, Şamaxı keeps its own name, «Bütün bağlar», roles.
// The mock state lives in the page, so steps move inside the SPA (history push, no reload).
// Usage: node scripts/parity/gates/bg3/A/A-lf1-app.mjs [width]
import { openApp } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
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
  const label = [...document.querySelectorAll('span')].find((s) => s.offsetParent && /^TERM.NOLOG.YA$/i.test(s.innerText.trim()));
  if (!label) return null;
  const row = label.parentElement, r = row.getBoundingClientRect();
  return {
    row: `${Math.round(r.width)}x${Math.round(r.height)} x ${Math.round(r.x)} justify ${getComputedStyle(row).justifyContent} gap ${getComputedStyle(row).gap} mb ${getComputedStyle(row).marginBottom}`,
    label: `${label.innerText.trim()} | ${getComputedStyle(label).fontSize} ${getComputedStyle(label).fontWeight} ${getComputedStyle(label).color} ls ${getComputedStyle(label).letterSpacing}`,
    items: [...row.children].slice(1).map((e) => {
      const b = e.getBoundingClientRect(), c = getComputedStyle(e);
      const svg = e.querySelector('svg');
      return `${e.tagName} ${e.innerText.trim()} | ${Math.round(b.width)}x${Math.round(b.height)} | ${c.fontSize} ${c.fontWeight} ${c.color} | bg ${c.backgroundColor} | border ${c.borderTopColor} r ${c.borderTopLeftRadius} pad ${c.padding} | cursor ${c.cursor} | filter ${c.filter} | disabled ${e.disabled ?? '-'} | busy ${e.getAttribute('aria-busy')} | icon ${svg ? `${svg.getAttribute('class')} ${Math.round(svg.getBoundingClientRect().width)} ${getComputedStyle(svg).color}` : '-'} | title ${e.title || '-'}`;
    }),
  };
});
const labels = async (p) => (await toggle(p))?.items.map((s) => s.split(' | ')[0]);
const lines = (p, n = 400) => p.evaluate((n) => (document.querySelector('main') ?? document.body).innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n), n);
const terms = async (p) => [...new Set((await lines(p)).filter((t) => /kvartal|parsel|seksiya|blok|sahə/i.test(t)))].slice(0, 14);
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-toaster] > *')].map((e) => e.innerText.replace(/\n/g, ' ').trim()));
const termBtn = (p, i) => p.locator('span', { hasText: /^Terminologiya$/i }).first().locator('xpath=..').locator('button').nth(i);
let patches = 0;

const p = await launch().then(async (browser) => ({ browser, page: await openApp(browser, '/orchards', width) }));
const { browser } = p;
const page = p.page;
page.on('request', (r) => { if (r.method() === 'PATCH') patches += 1; });
try {
  await step('B-0 base', async () => {
    await spa(page, '/orchards');
    show('B-0 toggle', await toggle(page));
    await termBtn(page, 0).hover();
    await wait(page, 200);
    show('B-0 hover l2', (await toggle(page))?.items[0]);
    show('B-0 land terms', await terms(page));
    show('B-0 scrollWidth', await page.evaluate(() => document.documentElement.scrollWidth));
  });
  await step('B-1 Kvartal click', async () => {
    patches = 0;
    await termBtn(page, 0).click();
    await wait(page, 30);
    show('B-1 right after click', (await toggle(page))?.items);
    await wait(page, 1500);
    show('B-1 patches', patches);
    show('B-1 toasts', await toasts(page));
    show('B-1 labels', await labels(page));
    show('B-1 land terms', await terms(page));
  });
  await step('B-2 same again', async () => {
    patches = 0;
    await termBtn(page, 0).click();
    await wait(page, 1500);
    show('B-2', { patches, labels: await labels(page) });
  });
  await step('B-3 double click', async () => {
    patches = 0;
    await termBtn(page, 0).dblclick();
    await wait(page, 1800);
    show('B-3', { patches, labels: await labels(page), toasts: await toasts(page) });
  });
  await step('B-4 Seksiya', async () => {
    await wait(page, 1000);
    await termBtn(page, 1).click();
    await wait(page, 1500);
    show('B-4 labels', await labels(page));
  });
  await step('B-8 detail', async () => {
    await spa(page, '/orchards/f1k1');
    show('B-8 detail toggle', await toggle(page));
    show('B-8 detail terms', await terms(page));
  });
  for (const [tag, path] of [['plantings', '/plantings'], ['field-work', '/field-work'], ['settings', '/registry/config']]) {
    await step(`reader ${tag}`, async () => {
      await spa(page, path);
      show(`reader ${tag}`, await terms(page));
    });
  }
  await step('B-5 custom name', async () => {
    const input = page.getByRole('textbox', { name: '2-ci səviyyənin adı' });
    show('B-5 input value before', await input.inputValue());
    await input.fill('Sahə');
    await input.press('Enter');
    await wait(page, 1500);
    show('B-5 toasts', await toasts(page));
    await spa(page, '/orchards');
    show('B-5 labels', await labels(page));
    show('B-5 terms', await terms(page));
  });
  await step('B-6 click custom', async () => {
    await termBtn(page, 0).click();
    await wait(page, 1500);
    show('B-6 labels', await labels(page));
  });
  await step('B-7 blank name', async () => {
    await spa(page, '/registry/config');
    const input = page.getByRole('textbox', { name: '2-ci səviyyənin adı' });
    await input.fill('Parsel');
    await input.press('Enter');
    await wait(page, 1200);
    await input.fill('   ');
    await input.press('Enter');
    await wait(page, 1500);
    show('B-7 input after blank', await input.inputValue());
    await spa(page, '/orchards');
    show('B-7 labels', await labels(page));
  });
  await step('B-9 Şamaxı', async () => {
    await termBtn(page, 0).click();
    await wait(page, 1500);
    show('B-9 Quba set', await labels(page));
    await farm(page, 'Şamaxı');
    show('B-9 Şamaxı labels', await labels(page));
    await farm(page, 'Quba');
    show('B-9 Quba keeps', await labels(page));
  });
  await step('B-10 Bütün bağlar', async () => {
    await farm(page, 'Bütün bağlar');
    show('B-10 toggle', await toggle(page));
  });
  await page.context().close();

  for (const email of ['baxis@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az', 'menecer@shoomla.az', 'operator@shoomla.az']) {
    const r = await openApp(browser, '/orchards', width, 900, email);
    await step(`B-11 ${email}`, async () => {
      await spa(r, '/orchards');
      show(`B-11 ${email}`, await toggle(r));
      if (email === 'operator@shoomla.az') show('B-12 operator /orchards', await lines(r, 4));
    });
    await r.context().close();
  }
} finally {
  await browser.close();
}
