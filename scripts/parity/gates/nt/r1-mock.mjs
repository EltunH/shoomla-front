// Gate NT round 1 (checker): mock app http://localhost:5173 measurements.
//   banner  - baxis@: the read-only banner on the ten pages + Reyestr › Tənzimləmələr (SettingsView neutral note).
//   all     - sahib@ under «Bütün bağlar»: the neutral all-farms banner on Reyestr customers / products (P:2683-2686).
//   wizard  - sahib@: NT-7 refused save on f1k2 with and without a held GET /v1/varieties (builder's side note), NT-8.
//   import  - sahib@: NT-6 off product text, NT-9 toast while the list read is held.
// Usage: timeout 280 node scripts/parity/gates/nt/r1-mock.mjs <part> <width> > scripts/parity/gates/nt/out/r1-mock-<part>-<width>.txt
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5173';
const part = process.argv[2] ?? 'banner';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

const browser = await launch();
try {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  const t0 = Date.now();
  const reqs = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/v1/')) reqs.push({ id: r, at: Date.now() - t0, line: `${r.method()} ${u.pathname}` }); });
  page.on('response', (r) => { const hit = reqs.find((x) => x.id === r.request()); if (hit) { hit.status = r.status(); hit.end = Date.now() - t0; } });
  const warnings = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') warnings.push(m.text().split('\n')[0].slice(0, 160)); });

  const login = async (email) => {
    await page.goto(`${APP}/login`);
    await page.getByLabel('E-poçt').fill(email);
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
    await page.waitForLoadState('networkidle');
    await wait(page, 800);
  };
  const go = async (to) => {
    await page.evaluate((path) => { window.history.pushState({}, '', path); window.dispatchEvent(new PopStateEvent('popstate')); }, to);
    await page.waitForLoadState('networkidle');
    await wait(page, 1000);
  };
  const B = (el) => {
    if (!el) return null;
    const c = getComputedStyle(el), r = el.getBoundingClientRect();
    return { box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height * 10) / 10}`, pad: c.padding, mar: c.margin,
      border: `${c.borderTopWidth} ${c.borderTopColor}`, bg: c.backgroundColor, rad: c.borderTopLeftRadius, fs: c.fontSize, col: c.color, ai: c.alignItems, gap: c.gap, lh: c.lineHeight };
  };
  const banner = (needle) => page.evaluate(([needle, src]) => {
    const B = new Function(`return ${src}`)();
    const text = [...document.querySelectorAll('main *')].find((e) => e.offsetParent && e.children.length === 0 && e.innerText.trim().startsWith(needle))
      ?? [...document.querySelectorAll('main div')].find((e) => e.offsetParent && e.innerText.trim().startsWith(needle) && e.querySelector('svg') == null);
    if (!text) return null;
    const b = text.closest('div:has(> svg)') ?? text.parentElement;
    const svg = b.querySelector('svg');
    const rb = b.getBoundingClientRect();
    const prev = b.previousElementSibling, next = b.nextElementSibling;
    return { banner: B(b), icon: svg && { ...B(svg), col: getComputedStyle(svg).color }, text: B(text),
      gapPrev: prev && Math.round(rb.top - prev.getBoundingClientRect().bottom), gapNext: next && Math.round(next.getBoundingClientRect().top - rb.bottom),
      docW: document.documentElement.scrollWidth };
  }, [needle, B.toString()]);

  if (part === 'banner') {
    await login('baxis@shoomla.az');
    const pages = ['/orchards', '/orchards/f1k1', '/plantings', '/field-work', '/materials', '/finance', '/agronomy', '/irrigation', '/registry/customers', '/registry/products'];
    for (const path of pages) await step(`B ${path}`, async () => { await go(path); show(`B ${path}`, await banner('Bu modulda rolunuz yalnız baxışdır')); });
    await step('B settings', async () => {
      await go('/registry/config');
      show('B /registry/config path', await page.evaluate(() => location.pathname));
      show('B /registry/config role banner', await banner('Bu modulda rolunuz yalnız baxışdır'));
      show('B /registry/config settings note', await banner('Tənzimləmələri yalnız Sahib yazır'));
    });
  }

  if (part === 'alerts') {
    await login('baxis@shoomla.az');
    await step('B /alerts', async () => {
      await go('/alerts');
      show('B /alerts path', await page.evaluate(() => location.pathname));
      show('B /alerts lines', await page.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 6)));
      show('B /alerts banner', await banner('Bu modulda rolunuz yalnız baxışdır'));
    });
  }

  if (part === 'all') {
    await login('teskilat@shoomla.az');
    await step('A switcher', async () => {
      const head = await page.evaluate(() => document.querySelector('header')?.innerText.replace(/\s+/g, ' ').slice(0, 160));
      show('A header', head);
    });
    for (const path of ['/registry/customers', '/registry/products']) {
      await step(`A ${path}`, async () => { await go(path); show(`A ${path}`, await banner('Bütün bağlar')); });
    }
  }

  const override = (kind) => page.evaluate(async (kind) => {
    const src = await (await fetch('/src/mocks/journal.ts')).text();
    const { http, HttpResponse, delay } = await import(src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1]);
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
    const { worker } = await import(new URL(url).pathname + new URL(url).search);
    worker.resetHandlers();
    if (kind === 'slowList' || kind === 'gapSlow') worker.use(http.get('*/v1/varieties', async () => { await delay(4000); return undefined; }));
    if (kind === 'gap' || kind === 'gapSlow') worker.use(http.patch('*/v1/parcels/:id', () => HttpResponse.json({ error: { code: 'VALIDATION', requestId: 'gate-gap', message: 'x', rule: '3.4.5-amount', details: { field: 'sectionGapCm' } } }, { status: 422 })));
  }, kind);

  if (part === 'wizard') {
    await login('sahib@shoomla.az');
    for (const kind of ['gap', 'gapSlow']) {
      await step(`W ${kind}`, async () => {
        await go('/orchards/f1k2');
        await page.getByRole('button', { name: 'Redaktə', exact: true }).first().click();
        await wait(page, 1200);
        const drawer = page.getByRole('dialog');
        const spacing = drawer.getByLabel('Cərgə arası', { exact: false });
        const before = await spacing.inputValue();
        if (kind === 'gap') {
          warnings.length = 0; reqs.length = 0;
          await spacing.fill('1000000000000'); await wait(page, 2000);
          show('P preview', reqs.filter((r) => r.line.includes('/parcels/preview')).map((r) => `${r.line} -> ${r.status ?? '-'}`));
          show('P contract warnings', warnings.filter((w) => /contract/i.test(w)));
          show('P next enabled', await drawer.getByRole('button', { name: 'Növbəti' }).isEnabled());
        }
        await spacing.fill(String(Number(before.replace(',', '.')) + 0.1).replace('.', ',')); await wait(page, 1200);
        await override(kind);
        for (let i = 0; i < 3; i += 1) { await wait(page, 700); await drawer.getByRole('button', { name: 'Növbəti' }).click(); await wait(page, 300); }
        await wait(page, 900);
        reqs.length = 0;
        const click = Date.now();
        await drawer.getByRole('button', { name: 'Yadda saxla' }).click();
        await page.getByText(/illik icarə məbləği/).first().waitFor({ timeout: 15000 }).catch(async (e) => {
          show(`W ${kind} no message; drawer`, (await drawer.innerText()).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 30));
          show(`W ${kind} requests`, reqs.map((r) => `${r.line} -> ${r.status ?? '-'}`));
          show(`W ${kind} toasts`, await page.evaluate(() => document.querySelector('[data-sonner-toaster], [data-toaster]')?.innerText ?? ''));
          throw e;
        });
        show(`W ${kind} message ms after click`, Date.now() - click);
        show(`W ${kind} step`, (await drawer.innerText()).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 3));
        show(`W ${kind} requests`, reqs.map((r) => `${r.line} ${r.at - (click - t0)}..${r.end === undefined ? '-' : r.end - (click - t0)} -> ${r.status ?? '-'}`));
        show(`W ${kind} docW`, await page.evaluate(() => document.documentElement.scrollWidth));
        await page.keyboard.press('Escape'); await wait(page, 600);
        const discard = page.getByRole('button', { name: /Bağla|Çıx|Ləğv|İmtina/ });
        if (await page.getByRole('dialog').count()) show(`W ${kind} after Escape dialogs`, await page.getByRole('dialog').evaluateAll((ds) => ds.map((d) => d.innerText.slice(0, 80))));
        if (await page.getByRole('dialog').count() && await discard.count()) { await discard.last().click(); await wait(page, 500); }
        await override('none');
      });
    }
  }

  if (part === 'import') {
    await login('sahib@shoomla.az');
    const openImport = async () => { await go('/registry/varieties'); await page.getByRole('button', { name: 'İmport', exact: true }).click(); await wait(page, 500); };
    await step('V NT-6', async () => {
      await openImport();
      await page.getByRole('dialog').getByRole('textbox').fill(['Sort adı;Məhsul;Yetişmə;Saxlama', 'Heyva G;Heyva;;', 'Naməlum G;Banan;;', 'Aktiv G;Alma;;', 'Kiçik G;heyva;;'].join('\n'));
      await wait(page, 2500);
      show('V rows', await page.getByRole('dialog').getByRole('list', { name: 'Önizləmə' }).getByRole('listitem').evaluateAll((items) => items.map((i) => i.textContent.replace(/\s+/g, ' ').trim())));
      show('V yaz', await page.getByRole('dialog').getByRole('button', { name: /^Yaz/ }).innerText());
      await page.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click(); await wait(page, 500);
    });
    await step('S NT-9', async () => {
      await override('slowList');
      await openImport();
      await page.getByRole('dialog').getByRole('textbox').fill(['Sort adı;Məhsul;Yetişmə;Saxlama', `Gate sort ${width};Alma;;`].join('\n'));
      await wait(page, 2500);
      const save = page.getByRole('dialog').getByRole('button', { name: /^Yaz — / });
      const click = Date.now();
      await save.click();
      await save.click({ timeout: 300 }).catch(() => show('S second click', 'refused (busy / gone)'));
      await page.getByText(/^İmport: 1 yeni, 0 ötürüldü$/).waitFor({ timeout: 15000 });
      const toast = Date.now() - click;
      await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 15000 });
      show('S toast / closed ms', [toast, Date.now() - click]);
      await wait(page, 4800);
      show('S import writes', reqs.filter((r) => r.line.includes('imports')).map((r) => `${r.line} -> ${r.status}`));
      show('S list shows the new row', await page.getByText(`Gate sort ${width}`).count());
      await override('none');
    });
  }
  show('console errors / warnings', warnings.slice(0, 8));
} finally {
  await browser.close();
}
