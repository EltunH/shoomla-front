// Group NT slice NT1: the builder's own live run on the app (docs/inventory/drafts/nt-gate-nits.md NT-1 .. NT-5, NT-10,
// NT-11), measured like nt1-proto.mjs. In-app navigation only after ONE login per account (a reload ends the session).
//   banner - NT-10: the view-only banner on every page that shows it (baxis@ on the mock; sahib@ has none, so on the
//            real backend only the pages are opened and the banner's absence is logged).
//   alerts - NT-4: every /v1/alerts* request of one /alerts mount, with failed (aborted) ones.
//   lock   - NT-5 (mock only, writes to the in-page mock): Sahib grants muhasib@ «Dövr kilidini idarə edir», muhasib@
//            moves the lock forward, Sahib reads /alerts for the `period_lock_changed` row.
//   modal  - NT-11: the agronomy «Tövsiyə görülüb?» confirm card children (sahib@, mock).
//   texts  - NT-2 / NT-3 (mock): the archived-farm notice and the tara record «Təchizatçı» block button.
// Usage: node scripts/parity/nt/nt1-app.mjs [appUrl] [width] [part] > scripts/parity/nt/out/nt1-app-<part>-<width>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'banner';
const isReal = APP.includes('5180');
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width, height: 900 } });
const page = await context.newPage();
const reqs = [];
page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/v1/alerts')) reqs.push({ id: r, line: `${r.method()} ${u.pathname}${decodeURIComponent(u.search)}` }); });
page.on('requestfailed', (r) => { const hit = reqs.find((x) => x.id === r); if (hit) hit.failed = r.failure()?.errorText; });
page.on('response', (r) => { const hit = reqs.find((x) => x.id === r.request()); if (hit) hit.status = r.status(); });
const bad = [];
page.on('console', (m) => { if (m.type() === 'error') bad.push(m.text().split('\n')[0].slice(0, 200)); });

async function login(email) {
  if (!page.url().includes('/login')) await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 800);
}
async function logout() {
  if (width < 1024) { await page.getByRole('button', { name: /menyu|menu/i }).first().click(); await wait(page, 300); }
  await page.getByRole('button', { name: 'Çıxış' }).click();
  await page.waitForURL((url) => url.pathname.startsWith('/login'), { timeout: 15000 });
  await wait(page, 500);
}
const go = async (to) => {
  await page.evaluate((path) => { window.history.pushState({}, '', path); window.dispatchEvent(new PopStateEvent('popstate')); }, to);
  await page.waitForLoadState('networkidle');
  await wait(page, 1000);
};
const B = (el) => {
  if (!el) return null;
  const c = getComputedStyle(el), r = el.getBoundingClientRect();
  return {
    tag: el.tagName.toLowerCase(), t: (el.innerText || '').trim().replace(/\n/g, ' | ').slice(0, 60),
    box: `${Math.round(r.x)},${Math.round(r.y * 10) / 10} ${Math.round(r.width)}x${Math.round(r.height * 10) / 10}`,
    pad: c.padding, mar: c.margin, bt: `${c.borderTopWidth} ${c.borderTopColor}`, bb: `${c.borderBottomWidth} ${c.borderBottomColor}`,
    bs: `${c.borderLeftWidth} ${c.borderLeftColor}`, bg: c.backgroundColor, rad: c.borderTopLeftRadius, fs: c.fontSize,
    col: c.color, ai: c.alignItems, gap: c.gap, lh: c.lineHeight, disp: c.display,
  };
};
const defB = () => page.evaluate((src) => { window.__B = new Function(`return ${src}`)(); }, B.toString());

const BANNER = 'Bu modulda rolunuz yalnız baxışdır';
const PAGES = [
  ['Bağlar & Torpaq', '/orchards'], ['kvartal detail', isReal ? null : '/orchards/f1k1'], ['Əkmələr', '/plantings'],
  ['Sahə işləri', '/field-work'], ['Materiallar', '/materials'], ['Maliyyə', '/finance'], ['Aqronomluq', '/agronomy'],
  ['Suvarma', '/irrigation'], ['Reyestr müştərilər', '/registry/customers'], ['Reyestr məhsullar', '/registry/products'],
];

if (part === 'banner') {
  await login(isReal ? 'sahib@shoomla.az' : 'baxis@shoomla.az');
  await defB();
  for (const [name, path] of PAGES) {
    if (!path) continue;
    await step(`B ${name}`, async () => {
      await go(path);
      await defB();
      const r = await page.evaluate((needle) => {
        const text = [...document.querySelectorAll('main div')].find((e) => e.offsetParent && e.children.length === 0 && e.innerText.trim().startsWith(needle));
        if (!text) return null;
        const b = text.parentElement;
        const rb = b.getBoundingClientRect();
        const prev = b.previousElementSibling;
        const next = b.nextElementSibling;
        const svg = b.querySelector('svg');
        return {
          banner: __B(b), icon: __B(svg), iconCol: svg && getComputedStyle(svg).color, text: __B(text),
          prev: prev && { t: (prev.innerText || '').trim().slice(0, 30), gap: Math.round(rb.top - prev.getBoundingClientRect().bottom) },
          next: next && { t: (next.innerText || '').trim().slice(0, 30), gap: Math.round(next.getBoundingClientRect().top - rb.bottom) },
          docW: document.documentElement.scrollWidth,
        };
      }, BANNER);
      show(`B ${name}`, r ?? `no banner (${await page.evaluate(() => location.pathname)})`);
    });
  }
}

// Real backend: ONE Sahib login, /alerts mount reads, then every banner page at 1280 and (resized, no reload) 390.
if (part === 'real') {
  await login('sahib@shoomla.az');
  reqs.length = 0;
  await go('/alerts');
  await wait(page, 1500);
  show('R /alerts mount requests', reqs.map((r) => `${r.line} -> ${r.status ?? '-'}${r.failed ? ` FAILED ${r.failed}` : ''}`));
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    for (const [name, path] of PAGES) {
      if (!path) continue;
      await step(`R ${w} ${name}`, async () => {
        await go(path);
        const r = await page.evaluate((needle) => ({
          path: location.pathname,
          banner: [...document.querySelectorAll('main div')].some((e) => e.children.length === 0 && e.innerText.trim().startsWith(needle)),
          head: (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 2),
          docW: document.documentElement.scrollWidth,
        }), BANNER);
        show(`R ${w} ${name}`, r);
      });
    }
  }
}

if (part === 'alerts') {
  await login('sahib@shoomla.az');
  reqs.length = 0;
  await go('/alerts');
  await wait(page, 1500);
  show('A /alerts mount requests', reqs.map((r) => `${r.line} -> ${r.status ?? '-'}${r.failed ? ` FAILED ${r.failed}` : ''}`));
}

if (part === 'lock') {
  await login('sahib@shoomla.az');
  await step('L1 Sahib grants muhasib@', async () => {
    await go('/registry/users');
    const row = page.locator('tr', { hasText: 'muhasib@' }).first();
    show('L1 row', (await row.innerText()).replace(/\s+/g, ' ').slice(0, 120));
    await row.getByRole('button', { name: 'Kassa icazəsi — kim pul verə / qəbul edə bilər' }).click(); await wait(page, 500);
    await page.getByRole('dialog').getByRole('switch', { name: 'Dövr kilidini idarə edir' }).click(); await wait(page, 800);
    show('L1 toasts', await page.evaluate(() => document.querySelector('[data-toaster]')?.innerText ?? ''));
    await page.keyboard.press('Escape'); await wait(page, 300);
  });
  await step('L2 muhasib@ moves the lock forward', async () => {
    await logout();
    await login('muhasib@shoomla.az');
    await go('/finance');
    await page.getByRole('button', { name: /Dövr kilidi/ }).first().click(); await wait(page, 600);
    const dlg = page.getByRole('dialog');
    show('L2 dialog', (await dlg.innerText()).replace(/\n+/g, ' | ').slice(0, 400));
    await dlg.getByRole('button', { name: 'Keçən ayın sonu' }).click(); await wait(page, 300);
    const save = dlg.getByRole('button', { name: /Yadda saxla|Kilidi qoy|Saxla/ }).last();
    show('L2 save', await save.innerText());
    await save.click(); await wait(page, 1200);
    show('L2 toasts', await page.evaluate(() => document.querySelector('[data-toaster]')?.innerText ?? ''));
  });
  await step('L3 Sahib reads /alerts', async () => {
    await logout();
    await login('sahib@shoomla.az');
    await go('/alerts');
    const lines = await page.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean));
    show('L3 lock rows', lines.filter((l) => /kilid/i.test(l)));
    show('L3 head', lines.slice(0, 12));
  });
}

if (part === 'modal') {
  await login('sahib@shoomla.az');
  await go('/agronomy');
  await defB();
  await step('M «Tövsiyə görülüb?»', async () => {
    await page.locator('main button', { hasText: /^Görülüb$/ }).first().click(); await wait(page, 600);
    show('M card', await page.evaluate(() => {
      const c = document.querySelector('[role=dialog]');
      const kids = [...c.children].map((k, i) => ({ gapAbove: i ? Math.round((k.getBoundingClientRect().y - c.children[i - 1].getBoundingClientRect().bottom) * 10) / 10 : null, ...__B(k) }));
      return { card: __B(c), kids, body: [...c.children[1].querySelectorAll(':scope > *')].map(__B) };
    }));
  });
}

if (part === 'texts') {
  await login('sahib@shoomla.az');
  await step('T archived notice (Şamaxı archived in the mock?)', async () => {
    show('T notice', await page.evaluate(() => [...document.querySelectorAll('main div')].find((e) => e.children.length === 0 && e.innerText.includes('arxivdədir'))?.innerText ?? 'not on screen (header farm not archived)'));
  });
}
show('console errors', bad.slice(0, 8));
await browser.close();
