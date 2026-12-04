// Group NT slice NT2: the builder's own live run on the app (docs/inventory/drafts/nt-gate-nits.md NT-6 .. NT-9). ONE
// login, in-app navigation only (history push; a reload ends the session).
//   mock - sahib@ on http://localhost:5173 (states reached through the running MSW worker, `worker.use`):
//     V  NT-6: «Sortlar» › «İmport», paste a switched-off («Heyva»), an unknown («Banan») and a live («Alma») product.
//     S  NT-9: the list read `GET /v1/varieties` held 4 s, then «Yaz»: when the toast shows and the modal closes.
//     P  NT-8: «2-ci kvartal» (f1k2) › «Redaktə», «Cərgə arası» 1000000000000: the preview answers and contract warnings.
//     W  NT-7: `PATCH /v1/parcels/:id` answered 422 3.4.5-amount `sectionGapCm`, the save: step, callout, gap input.
//   real - sahib@ on http://localhost:5180, no writes: «İmport» dry run of the same paste (a dry run writes nothing),
//          the edit wizard of the first kvartal with the huge spacing (the preview read), closed without a save.
// Usage: node scripts/parity/nt/nt2-app.mjs [appUrl] [width] > scripts/parity/nt/out/nt2-app-<mock|real>-<width>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const isReal = APP.includes('5180');
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
const t0 = Date.now();
const reqs = [];
page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/v1/')) reqs.push({ id: r, at: Date.now() - t0, line: `${r.method()} ${u.pathname}` }); });
page.on('response', (r) => { const hit = reqs.find((x) => x.id === r.request()); if (hit) { hit.status = r.status(); hit.end = Date.now() - t0; } });
const warnings = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') warnings.push({ at: Date.now() - t0, text: m.text().split('\n')[0].slice(0, 160) }); });

await page.goto(`${APP}/login`);
await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
await page.getByLabel('Parol').fill('demo1234');
await page.getByRole('button', { name: 'Daxil ol' }).click();
await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
await page.waitForLoadState('networkidle');
await wait(page, 800);
const go = async (to) => {
  await page.evaluate((path) => { window.history.pushState({}, '', path); window.dispatchEvent(new PopStateEvent('popstate')); }, to);
  await page.waitForLoadState('networkidle');
  await wait(page, 1000);
};
/** Handlers added to the running MSW worker (mock only). */
const override = (kind) =>
  page.evaluate(async (kind) => {
    const src = await (await fetch('/src/mocks/journal.ts')).text();
    const { http, HttpResponse, delay } = await import(src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1]);
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
    const { worker } = await import(new URL(url).pathname + new URL(url).search);
    if (kind === 'slowList') worker.use(http.get('*/v1/varieties', async () => { await delay(4000); return undefined; }));
    if (kind === 'gap') {
      // Drop S's held list read first: the wizard's error path refreshes the parcel reads (varieties among them).
      worker.resetHandlers();
      worker.use(http.patch('*/v1/parcels/:id', () => HttpResponse.json({ error: { code: 'VALIDATION', requestId: 'nt2-gap', message: 'Contract yearly amount would pass what the register can hold', rule: '3.4.5-amount', details: { field: 'sectionGapCm' } } }, { status: 422 })));
    }
  }, kind);
const PASTE = ['Sort adı;Məhsul;Yetişmə;Saxlama', 'Heyva BF;Heyva;;', 'Naməlum BF;Banan;;', 'Aktiv BF;Alma;;'].join('\n');
const preview = () => page.getByRole('dialog').getByRole('list', { name: 'Önizləmə' }).getByRole('listitem').evaluateAll((items) => items.map((i) => [...i.children].map((c) => c.textContent).join(' ')));
const counts = () => page.getByRole('dialog').locator('text=/\\d+ yeni · /').first().innerText().catch(() => null);
const openImport = async () => {
  await go('/registry/varieties');
  await page.getByRole('button', { name: 'İmport', exact: true }).click();
  await wait(page, 500);
};

// The real backend: one login for both widths (the viewport resized, no reload).
for (const w of isReal ? [1280, 390] : [width]) {
await page.setViewportSize({ width: w, height: 900 });
show('== width', w);
await step('V NT-6 off product text', async () => {
  await openImport();
  reqs.length = 0;
  await page.getByRole('dialog').getByRole('textbox').fill(PASTE);
  await wait(page, 2500);
  show('V counts', await counts());
  show('V rows', await preview().catch((e) => `no preview: ${String(e).split('\n')[0]}`));
  show('V requests', reqs.map((r) => `${r.line} -> ${r.status ?? '-'}`));
  await page.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
  await wait(page, 500);
});

if (!isReal) {
  await step('S NT-9 save while the list read is held 4 s', async () => {
    await override('slowList');
    await openImport();
    await page.getByRole('dialog').getByRole('textbox').fill(['Sort adı;Məhsul;Yetişmə;Saxlama', `NT2 sort ${width};Alma;;`].join('\n'));
    await wait(page, 2500);
    show('S counts', await counts());
    const save = page.getByRole('dialog').getByRole('button', { name: /^Yaz — / });
    reqs.length = 0;
    const click = Date.now() - t0;
    await save.click();
    await page.getByText(/^İmport: 1 yeni, 0 ötürüldü$/).waitFor({ timeout: 15000 });
    const toast = Date.now() - t0;
    await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 15000 });
    const closed = Date.now() - t0;
    await wait(page, 4500);
    show('S toast ms after click', toast - click);
    show('S modal closed ms after click', closed - click);
    show('S requests (ms after click)', reqs.map((r) => `${r.line} start ${r.at - click} end ${r.end === undefined ? '-' : r.end - click} -> ${r.status ?? '-'}`));
    show('S list shows the new row', await page.getByText(`NT2 sort ${width}`).count());
  });
}

await step('P NT-8 preview at a 1e12 m row spacing', async () => {
  await go(isReal ? '/orchards' : '/orchards/f1k2');
  if (isReal) {
    const first = page.locator('main a[href^="/orchards/"]').first();
    show('P real kvartal', await first.innerText().catch(() => 'none'));
    await first.click();
    await wait(page, 1500);
  }
  await page.getByRole('button', { name: 'Redaktə', exact: true }).first().click();
  await wait(page, 1200);
  const drawer = page.getByRole('dialog');
  const spacing = drawer.getByLabel('Cərgə arası', { exact: false });
  const before = await spacing.inputValue();
  show('P spacing before', before);
  reqs.length = 0;
  warnings.length = 0;
  await spacing.fill('1000000000000');
  await wait(page, 2000);
  show('P preview requests', reqs.filter((r) => r.line.includes('/parcels/preview')).map((r) => `${r.line} -> ${r.status ?? '-'}`));
  show('P contract warnings', warnings.filter((w) => /contract/i.test(w.text)).map((w) => w.text));
  show('P drawer text', (await drawer.innerText()).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 30));
  show('P next enabled', await drawer.getByRole('button', { name: 'Növbəti' }).isEnabled());
  await spacing.fill(String(Number(before.replace(',', '.')) + 0.1).replace('.', ','));
  await wait(page, 1200);
  if (isReal) {
    await page.keyboard.press('Escape');
    await wait(page, 600);
    show('P real drawer closed (no save)', !(await page.getByRole('dialog').count()));
    return;
  }
  await step('W NT-7 save refused on the gap (no sections)', async () => {
    await override('gap');
    for (let i = 0; i < 3; i += 1) {
      await wait(page, 800);
      await drawer.getByRole('button', { name: 'Növbəti' }).click();
      await wait(page, 400);
      show(`W after «Növbəti» ${i + 1}`, (await drawer.innerText()).split('\n').map((x) => x.trim()).filter(Boolean).slice(1, 2));
    }
    await wait(page, 500);
    reqs.length = 0;
    await drawer.getByRole('button', { name: 'Yadda saxla' }).click();
    for (const ms of [150, 400, 1000]) {
      await wait(page, ms);
      show(`W +${ms} dialogs`, await page.getByRole('dialog').evaluateAll((ds) => ds.map((d) => d.innerText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 3).join(' | '))));
      show(`W +${ms} message`, await page.getByText(/illik icarə məbləği/).allInnerTexts());
      show(`W +${ms} live regions`, await page.locator('[role=alert], [role=status], [aria-live]').allInnerTexts());
      show(`W +${ms} body tail`, (await page.locator('body').innerText()).split('\n').map((x) => x.trim()).filter(Boolean).slice(-6));
    }
    await wait(page, 1500);
    show('W requests', reqs.map((r) => `${r.line} -> ${r.status ?? '-'}`));
    show('W toasts', await page.evaluate(() => document.querySelector('[data-toaster], [data-sonner-toaster]')?.innerText ?? ''));
    show('W drawer text', (await drawer.innerText()).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 24));
    show('W checkboxes (label: checked)', await drawer.getByRole('checkbox').evaluateAll((cs) => cs.map((c) => `${c.labels?.[0]?.textContent?.trim()}: ${c.checked}`)));
    show('W callout', await drawer.locator('[role=alert], [role=status]').allInnerTexts());
    show('W gap input count', await drawer.getByLabel(/ara məsafə|arası boşluq|Boşluq/i).count());
    show('W docW', await page.evaluate(() => document.documentElement.scrollWidth));
  });
});
}
show('console errors / warnings', warnings.slice(0, 8));
await browser.close();
