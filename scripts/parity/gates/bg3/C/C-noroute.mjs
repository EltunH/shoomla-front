// Gate BG3 checker C: the «route the backend lacks» rows of docs/inventory/drafts/bw8f-plantings.md (F1-12, F1-13,
// F1-14, F2-6, F2-17, F3-8, F3-15, F4-9, F4-14): the running MSW worker answers 404 NOT_FOUND on every pending route
// (preview, parcel-summary, kpis, plantings/{id}/seasons, row-trees, delete-check, replant-check, seasons status,
// close-checks), as the real backend would (page.route cannot see service-worker answers). The Sahib on Quba reads the
// list, the card, «Tarixçə», the loss dialog with rows, the replant dialog, «Əkməni sil?», the drawer, the Sezonlar panel
// and the close dialog. Prints the texts, the disabled states, the /v1 writes and every console error.
// Usage: node scripts/parity/gates/bg3/C/C-noroute.mjs [width] > scripts/parity/gates/bg3/C/out/C-noroute-<width>.txt
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean);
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
const go = async (path) => {
  await page.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(page, 1500);
};
const pickFarm = async (name) => {
  await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await page.getByText(name, { exact: true }).last().click();
  await wait(page, 1500);
};
const log = { writes: [], bad: [] };
const flush = (tag) => {
  show(`${tag} writes`, log.writes);
  show(`${tag} bad`, log.bad);
  log.writes.length = 0;
  log.bad.length = 0;
};
const dialog = () => page.getByRole('dialog');
const panel = () => page.getByRole('region', { name: 'Alma · 1-ci kvartal' });

const browser = await launch();
try {
  console.log(`== width ${width} ==`);
  // The override goes in on the login page, before the app's first plantings read (no cached figures).
  page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  await page.goto('http://localhost:5173/plantings');
  await page.getByLabel('E-poçt').waitFor();
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (!url.pathname.startsWith('/v1/') || r.method() === 'GET') return;
    log.writes.push(`${r.method()} ${url.pathname}${url.search} ${(r.postData() ?? '').slice(0, 200)}`);
  });
  page.on('response', (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400)
      log.bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  page.on('console', (m) => {
    if (m.type() === 'error' && !/status of 404/.test(m.text())) log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  await page.evaluate(async () => {
    const src = await (await fetch('/src/mocks/handlers/plantings.ts')).text();
    const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
    const { http, HttpResponse } = await import(mswUrl);
    const url = performance
      .getEntriesByType('resource')
      .map((e) => e.name)
      .find((n) => n.includes('/src/mocks/browser.ts'));
    const { worker } = await import(new URL(url).pathname + new URL(url).search);
    const none = () =>
      HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'Cannot GET', requestId: 'gate' } }, { status: 404 });
    worker.use(
      http.post('*/v1/plantings/preview', none),
      http.get('*/v1/plantings/parcel-summary', none),
      http.get('*/v1/plantings/kpis', none),
      http.get('*/v1/plantings/:id/seasons', none),
      http.get('*/v1/plantings/:id/row-trees', none),
      http.get('*/v1/plantings/:id/delete-check', none),
      http.get('*/v1/plantings/:id/losses/:lossId/replant-check', none),
      http.get('*/v1/seasons/:id/status', none),
      http.get('*/v1/seasons/:id/close-checks', none),
    );
  });
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith('/plantings')) await go('/plantings');
  await pickFarm('Quba Bağı');

  await step('F1-12 / F1-13 list and KPIs', async () => {
    await go('/plantings');
    show(
      'main text',
      lines(await page.locator('main').innerText())
        .filter((l) => !/^Sezon|^Fuji|^Gala|^Golden|^Rozblov/.test(l))
        .slice(0, 40),
    );
  });
  flush('list');

  await step('F1-14 card and «Tarixçə»', async () => {
    await go('/plantings?parcel=f1k1');
    show('panel', lines(await panel().innerText()).slice(0, 14));
    await go('/plantings?parcel=f1k1&tab=history');
    show('history', lines(await panel().innerText()));
  });
  flush('card');

  await step('F3-8 loss dialog rows 60-62', async () => {
    await go('/plantings?parcel=f1k1');
    const loss = panel().getByRole('button', { name: 'İtki / köçür', exact: true });
    if (!(await loss.isVisible())) await panel().getByRole('button', { name: /^Fuji/ }).click();
    await loss.click();
    await dialog().getByLabel('Səbəb', { exact: true }).waitFor();
    await dialog().getByLabel(/^Cərgə №si/).fill('63');
    await dialog().getByLabel(/^İtən ağac sayı/).fill('2');
    await wait(page, 1200);
    show('loss dialog', lines(await dialog().innerText()));
    const save = dialog().getByRole('button', { name: 'İtkini qeyd et', exact: true });
    show('save disabled', await save.isDisabled());
    if (!(await save.isDisabled())) await save.click();
    await wait(page, 1500);
    show('dialogs open', await dialog().count());
  });
  flush('loss');

  await step('F3-15 replant dialog', async () => {
    await go('/plantings?parcel=f1k1&tab=history');
    await panel().getByRole('button', { name: 'Yenidən əkin', exact: true }).first().click();
    await wait(page, 1200);
    show('replant dialog', lines(await dialog().innerText()));
    const ok = dialog().getByRole('button', { name: 'Əkildi qeyd et', exact: true });
    show('replant save disabled', await ok.isDisabled().catch(() => 'absent'));
    await page.keyboard.press('Escape');
    await wait(page, 500);
  });
  flush('replant');

  await step('F2-17 «Əkməni sil?»', async () => {
    await go('/plantings?parcel=f1k1');
    const del = panel().getByRole('button', { name: 'Sil', exact: true });
    if (!(await del.isVisible())) await panel().getByRole('button', { name: /^Fuji/ }).click();
    await del.click();
    await wait(page, 1200);
    show('delete dialog', lines(await dialog().innerText()));
    const ok = dialog().getByRole('button', { name: 'Sil', exact: true });
    show('delete disabled', await ok.isDisabled().catch(() => 'absent'));
    await page.keyboard.press('Escape');
    await wait(page, 500);
  });
  flush('delete');

  await step('F2-6 drawer without preview', async () => {
    await go('/plantings');
    await page.getByRole('button', { name: 'Yeni əkmə', exact: true }).first().click();
    await wait(page, 1200);
    await dialog().getByLabel('Bağ', { exact: true }).selectOption({ label: 'Şamaxı Bağı' });
    await wait(page, 1200);
    await dialog().getByLabel('Parsel', { exact: true }).click();
    await dialog().getByRole('option', { name: 'Alma bağı · 2-ci parsel', exact: true }).click();
    await dialog().getByLabel('başlanğıc').first().fill('30');
    await dialog().getByLabel('son', { exact: true }).first().fill('31');
    await wait(page, 1800);
    show('calc', lines(await dialog().getByRole('region', { name: /Canlı hesablama/ }).innerText()));
    const ok = dialog().getByRole('button', { name: 'Əkməni yarat', exact: true });
    show('create disabled', await ok.isDisabled());
    if (!(await ok.isDisabled())) await ok.click();
    await wait(page, 1800);
    show('dialogs open', await dialog().count());
    if (await dialog().count()) {
      show('drawer alerts', await dialog().locator('[role=alert]').allInnerTexts());
      show('toasts', await page.locator('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]').allInnerTexts());
      await page.keyboard.press('Escape');
    }
  });
  flush('drawer');

  await step('F4-9 / F4-14 Sezonlar and close', async () => {
    await pickFarm('Quba Bağı');
    await go('/plantings');
    show('strip', await page.locator('p', { hasText: /→ açıq|→ Açıq/i }).allInnerTexts());
    await page.getByRole('button', { name: 'İdarə et ›' }).click();
    const seasons = page.getByRole('region', { name: 'Sezonlar' });
    await seasons.waitFor();
    await wait(page, 1500);
    show('sort rows', (await page.locator('[data-season-sort-row]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ')));
    show('season text', lines(await seasons.innerText()).slice(0, 30));
    await seasons.getByRole('button', { name: 'Sezonu bağla', exact: true }).first().click();
    await dialog().waitFor();
    await wait(page, 1500);
    show('close dialog', lines(await dialog().innerText()));
    const ok = dialog().getByRole('button', { name: 'Sezonu bağla', exact: true });
    show('close disabled before reason', await ok.isDisabled());
    await dialog().getByRole('textbox').last().fill('abc');
    await wait(page, 300);
    show('close disabled «abc»', await ok.isDisabled());
    if (!(await ok.isDisabled())) await ok.click();
    await wait(page, 1800);
    show('dialogs open', await dialog().count());
  });
  flush('seasons');
} finally {
  await browser.close();
}
