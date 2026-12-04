// Group NT slice NTF: the builder's own live run of the NT gate nits G-1 .. G-3 (docs/inventory/drafts/nt-gate-nits.md
// NT-34 .. NT-38). In-app navigation only after each login (history push; a reload ends the session).
//   mock (http://localhost:5173), part `banner`: baxis@ Reyestr › Tənzimləmələr and /alerts, muhasib@ /alerts (the
//        banner frame, its neighbours, overflow); sahib@ /alerts and Tənzimləmələr (no banner).
//   mock, part `wait`: sahib@, a held read (4 s, the running MSW worker), then:
//     W   f1k2 › «Redaktə», «Cərgə arası» +0,1, the PATCH answered 422 `sectionGapCm`, `GET /v1/varieties` held: the
//         message time after «Yadda saxla».
//     W2  the same wizard saved for real (no change), `GET /v1/varieties` held: the drawer close time.
//     W3  the same, `GET /v1/parcels/f1k2` held: the drawer waits for the parcel's own detail (kept on purpose).
//     J   Sahə işləri › «İmport», one row, `GET /v1/work-entries` held: toast and close time after «Yaz».
//     S   Materiallar › «İmport», one row, `GET /v1/materials/stock` held: toast and close time after «Yaz».
//   real (http://localhost:5180): ONE sahib@shoomla.az login, 1280 then 390 (resized, no reload): Tənzimləmələr and
//        /alerts (no banner for the Sahib, requests), the first kvartal's edit wizard opened and closed (no save).
// Usage: node scripts/parity/nt/ntf-app.mjs [appUrl] [width] [banner|wait] > scripts/parity/nt/out/ntf-<...>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'banner';
const isReal = APP.includes('5180');
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
const t0 = Date.now();
const reqs = [];
const writes = [];
page.on('request', (r) => { const u = new URL(r.url()); if (!u.pathname.startsWith('/v1/')) return; reqs.push({ id: r, at: Date.now() - t0, line: `${r.method()} ${u.pathname}` }); if (r.method() !== 'GET') writes.push(`${r.method()} ${u.pathname}`); });
page.on('requestfailed', (r) => { const hit = reqs.find((x) => x.id === r); if (hit) hit.failed = r.failure()?.errorText; });
page.on('response', (r) => { const hit = reqs.find((x) => x.id === r.request()); if (hit) { hit.status = r.status(); hit.end = Date.now() - t0; } });
const warnings = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') warnings.push(m.text().split('\n')[0].slice(0, 180)); });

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
  if (page.viewportSize().width < 1024) { await page.getByRole('button', { name: /menyu|menu/i }).first().click(); await wait(page, 300); }
  await page.getByRole('button', { name: 'Çıxış' }).click();
  await page.waitForURL((url) => url.pathname.startsWith('/login'), { timeout: 15000 });
  await wait(page, 500);
}
const go = async (to) => {
  await page.evaluate((path) => { window.history.pushState({}, '', path); window.dispatchEvent(new PopStateEvent('popstate')); }, to);
  await page.waitForLoadState('networkidle');
  await wait(page, 1000);
};
const lines = (text, n = 12) => text.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, n);

/** The banner whose text starts with `needle`: frame, icon, the gaps to its neighbours, page overflow. */
const banner = (needle) => page.evaluate((needle) => {
  const B = (el) => {
    if (!el) return null;
    const c = getComputedStyle(el), r = el.getBoundingClientRect();
    return {
      box: `${Math.round(r.x)},${Math.round(r.y * 10) / 10} ${Math.round(r.width)}x${Math.round(r.height * 10) / 10}`,
      pad: c.padding, mar: c.margin, border: `${c.borderTopWidth} ${c.borderTopColor}`, bg: c.backgroundColor,
      rad: c.borderTopLeftRadius, fs: c.fontSize, col: c.color, ai: c.alignItems, gap: c.gap, lh: c.lineHeight,
    };
  };
  const text = [...document.querySelectorAll('main div')].find((e) => e.offsetParent && e.children.length === 0 && e.innerText.trim().startsWith(needle));
  if (!text) return null;
  const b = text.parentElement, rb = b.getBoundingClientRect(), svg = b.querySelector('svg');
  const prev = b.previousElementSibling, next = b.nextElementSibling;
  return {
    text: text.innerText.trim(), banner: B(b), icon: svg && { ...B(svg), color: getComputedStyle(svg).color },
    prev: prev && { t: (prev.innerText || '').trim().slice(0, 30), gap: Math.round(rb.top - prev.getBoundingClientRect().bottom) },
    next: next && { t: (next.innerText || '').trim().slice(0, 30), gap: Math.round(next.getBoundingClientRect().top - rb.bottom) },
    docW: document.documentElement.scrollWidth,
  };
}, needle);
const ROLE = 'Bu modulda rolunuz yalnız baxışdır';
const SETTINGS = 'Tənzimləmələri yalnız Sahib yazır';
const anyBanner = async () => ({ role: Boolean(await banner(ROLE)), settings: Boolean(await banner(SETTINGS)) });

/** A GET of the running MSW worker held 4 s, or the PATCH refusal (mock only). */
const override = (kind, path) =>
  page.evaluate(async ({ kind, path }) => {
    const src = await (await fetch('/src/mocks/journal.ts')).text();
    const { http, HttpResponse, delay } = await import(src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1]);
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
    const { worker } = await import(new URL(url).pathname + new URL(url).search);
    if (kind === 'reset') worker.resetHandlers();
    if (kind === 'slow') worker.use(http.get(`*${path}`, async () => { await delay(4000); return undefined; }));
    if (kind === 'gap') worker.use(http.patch('*/v1/parcels/:id', () => HttpResponse.json({ error: { code: 'VALIDATION', requestId: 'ntf-gap', message: 'Contract yearly amount would pass what the register can hold', rule: '3.4.5-amount', details: { field: 'sectionGapCm' } } }, { status: 422 })));
  }, { kind, path });
const sinceClick = (click) => reqs.map((r) => `${r.line} start ${r.at - click} end ${r.end === undefined ? '-' : r.end - click} -> ${r.status ?? r.failed ?? '-'}`);

if (!isReal && part === 'banner') {
  show('== width', width);
  await login('baxis@shoomla.az');
  await step('G1 baxis@ /registry/config', async () => { await go('/registry/config'); show('G1 baxis@ config', await banner(SETTINGS) ?? 'no banner'); show('G1 baxis@ config role banner too', Boolean(await banner(ROLE))); });
  await step('G2 baxis@ /alerts', async () => { await go('/alerts'); show('G2 baxis@ alerts', await banner(ROLE) ?? 'no banner'); });
  await logout();
  await login('muhasib@shoomla.az');
  await step('G2 muhasib@ /alerts', async () => { await go('/alerts'); show('G2 muhasib@ alerts', await banner(ROLE) ?? 'no banner'); });
  await step('G1 muhasib@ /registry/config', async () => { await go('/registry/config'); show('G1 muhasib@ config', await banner(SETTINGS) ?? 'no banner'); });
  await logout();
  await login('sahib@shoomla.az');
  await step('G2 sahib@ /alerts', async () => { await go('/alerts'); show('G2 sahib@ alerts (banners)', await anyBanner()); });
  await step('G1 sahib@ /registry/config', async () => { await go('/registry/config'); show('G1 sahib@ config (banners)', await anyBanner()); });
}

/** f1k2 › «Redaktə», spacing + bump, three «Növbəti»; returns the drawer. */
async function wizardToSave(bump) {
  await go('/orchards/f1k2');
  await page.getByRole('button', { name: 'Redaktə', exact: true }).first().click();
  await wait(page, 1200);
  const drawer = page.getByRole('dialog');
  const spacing = drawer.getByLabel('Cərgə arası', { exact: false });
  const before = await spacing.inputValue();
  if (bump) await spacing.fill(String(Number(before.replace(',', '.')) + bump).replace('.', ','));
  for (let i = 0; i < 3; i += 1) {
    await wait(page, 900);
    await drawer.getByRole('button', { name: 'Növbəti' }).click();
  }
  await wait(page, 900);
  return drawer;
}
async function importHeld(tag, path, button, paste, held) {
  await go(path);
  await page.getByRole('button', { name: button, exact: true }).first().click();
  await wait(page, 500);
  await page.getByRole('dialog').getByRole('textbox').fill(paste);
  await wait(page, 2500);
  show(`${tag} counts`, await page.getByRole('dialog').locator('text=/\\d+ yeni · /').first().innerText().catch(() => null));
  await override('slow', held);
  reqs.length = 0;
  const click = Date.now() - t0;
  await page.getByRole('dialog').getByRole('button', { name: /^Yaz — / }).click();
  await page.getByText(/^İmport: \d+ yeni, \d+ ötürüldü$/).first().waitFor({ timeout: 15000 });
  const toast = Date.now() - t0 - click;
  await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 15000 });
  const closed = Date.now() - t0 - click;
  await wait(page, 4500);
  show(`${tag} toast ms after click`, toast);
  show(`${tag} modal closed ms after click`, closed);
  show(`${tag} requests (ms after click)`, sinceClick(click).filter((x) => x.includes(held) || x.startsWith('POST')));
  await override('reset');
}

if (!isReal && part === 'wait') {
  show('== width', width);
  await login('sahib@shoomla.az');
  await step('W refusal with GET /v1/varieties held', async () => {
    const drawer = await wizardToSave(0.1);
    await override('gap');
    await override('slow', '/v1/varieties');
    reqs.length = 0;
    const click = Date.now() - t0;
    await drawer.getByRole('button', { name: 'Yadda saxla' }).click();
    await page.getByText(/illik icarə məbləği/).first().waitFor({ timeout: 15000 });
    show('W message ms after click', Date.now() - t0 - click);
    show('W step', lines(await drawer.innerText(), 3));
    await wait(page, 4500);
    show('W requests (ms after click)', sinceClick(click).filter((x) => /varieties|parcels/.test(x)));
    show('W docW', await page.evaluate(() => document.documentElement.scrollWidth));
    await override('reset');
    await page.getByRole('button', { name: 'Bağla' }).first().click();
    await wait(page, 600);
  });
  for (const [tag, held] of [['W2', '/v1/varieties'], ['W3', '/v1/parcels/f1k2']]) {
    await step(`${tag} saved edit with GET ${held} held`, async () => {
      const drawer = await wizardToSave(0);
      await override('slow', held);
      reqs.length = 0;
      const click = Date.now() - t0;
      await drawer.getByRole('button', { name: 'Yadda saxla' }).click();
      await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 15000 });
      show(`${tag} drawer closed ms after click`, Date.now() - t0 - click);
      await wait(page, 4500);
      show(`${tag} requests (ms after click)`, sinceClick(click).filter((x) => /varieties|PATCH|parcels\/f1k2/.test(x)));
      await override('reset');
    });
  }
  await step('J journal import, GET /v1/work-entries held', () =>
    importHeld('J', '/field-work', 'İmport', ['Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd', `0${width === 390 ? 3 : 2}.08.2026;Budama;Alma bağı · 1-ci kvartal;;;;ntf ${width}`].join('\n'), '/v1/work-entries'));
  await step('S stock import, GET /v1/materials/stock held', () =>
    importHeld('S', '/materials', 'İmport', ['Material;Miqdar;Qiymət (₼/vahid);Qeyd', `Anker;${width === 390 ? 3 : 2};;ntf ${width}`].join('\n'), '/v1/materials/stock'));
}

if (isReal) {
  await login('sahib@shoomla.az');
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    show('== width', w);
    for (const [tag, path] of [['R config', '/registry/config'], ['R alerts', '/alerts']]) {
      await step(tag, async () => {
        reqs.length = 0;
        await go(path);
        show(`${tag} heading + lines`, lines(await page.locator('main').innerText(), 6));
        show(`${tag} banners`, await anyBanner());
        show(`${tag} requests`, reqs.map((r) => `${r.line} -> ${r.status ?? r.failed ?? '-'}`));
        show(`${tag} docW`, await page.evaluate(() => document.documentElement.scrollWidth));
      });
    }
    await step('R wizard open', async () => {
      await go('/orchards');
      const first = page.locator('main a[href^="/orchards/"]').first();
      show('R kvartal', await first.innerText({ timeout: 8000 }).catch(() => 'none'));
      await first.click({ timeout: 8000 });
      await wait(page, 1500);
      const edit = page.getByRole('button', { name: 'Redaktə', exact: true }).first();
      show('R edit aria-disabled', await edit.getAttribute('aria-disabled'));
      await edit.click({ timeout: 8000 });
      await wait(page, 1500);
      const drawer = page.getByRole('dialog');
      show('R wizard', lines(await drawer.innerText(), 6));
      show('R docW', await page.evaluate(() => document.documentElement.scrollWidth));
      await drawer.getByRole('button', { name: 'Bağla' }).first().click();
      await wait(page, 600);
      show('R wizard closed (no save)', !(await page.getByRole('dialog').count()));
    });
  }
  show('R non-GET requests of the whole run (login / refresh expected)', writes);
}
show('console errors / warnings', warnings.slice(0, 10));
await browser.close();
