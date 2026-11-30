// Fix slice FX3b (docs/inventory/drafts/fx3b-p1-fixes.md): the P1 fixes outside the role editor, measured on
// http://localhost:5173 (dev server: npx vite). (1) Reyestr › Əməliyyatlar: the «Fertiqasiya» row (material text, no
// switch) next to «Məhsul yığımı» (owner 3a). (2) Sahə işləri › «Yeni iş qeydi»: the task picker's options (no base
// «Suvarma», B C4). (3) Operator and Aqronom: every `GET /v1/lakes` their screens make (B C8). (4) Archived farm (owner
// 6a): no seed farm is archived and the app has no farm archive, so the page's own mock archives Şamaxı Bağı (f2) while
// the screen still shows it active — a write then meets 422 F09-1 (its toast is printed) — and a header switch re-reads
// `/me`; then the shell notice and the write buttons of Reyestr, Sahə işləri and Maliyyə. Prints request bodies of
// every /v1 write, /v1 answers >= 400, console errors and page overflow.
// Usage: node scripts/parity/s3-bw/fx3b-app.mjs [width] > scripts/parity/s3-bw/out/fx3b-app-<width>.txt
import { readFileSync } from 'node:fs';
import { APP_URL, chromium } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const az = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
const tr = (key) => key.split('.').reduce((node, part) => node[part], az);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

async function open(email, path) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { errors: [], bad: [], writes: [], lakes: [] };
  page.on('console', (m) => m.type() === 'error' && log.errors.push(m.text().slice(0, 200)));
  page.on('request', (r) => {
    const path = new URL(r.url()).pathname;
    if (path.startsWith('/v1/') && r.method() !== 'GET')
      log.writes.push(`${r.method()} ${path} ${(r.postData() ?? '').slice(0, 300)}`);
  });
  page.on('response', async (r) => {
    const url = new URL(r.url());
    if (!url.pathname.startsWith('/v1/')) return;
    if (r.status() >= 400) {
      const rule = r.status() === 401 ? '' : ((await r.json().catch(() => null))?.error?.rule ?? '');
      log.bad.push(`${r.status()} ${r.request().method()} ${url.pathname} ${rule}`.trim());
    }
    if (url.pathname === '/v1/lakes') {
      const body = await r.json().catch(() => null);
      log.lakes.push(`${r.status()} ${url.search} items=${body?.data?.length ?? '-'}`);
    }
  });
  await page.goto(APP_URL + path);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  return { context, page, log };
}
const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const go = async (page, path) => {
  // A client-side navigation keeps the page's mock state (a reload would start the mock again).
  await page.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
};
const pickFarm = async (page, name) => {
  await page.getByRole('button', { name: new RegExp(`^${tr('shell.farmSwitcher')}`) }).click();
  await page.getByRole('menuitemradio', { name: new RegExp(name) }).click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
};
const rowTexts = (page, name) =>
  page.evaluate((n) => {
    const row = [...document.querySelectorAll('tbody tr')].find(
      (tr) => tr.querySelector('td')?.textContent.trim() === n,
    );
    if (!row) return null;
    return {
      cells: [...row.querySelectorAll('td')].map((td) => td.textContent.trim()),
      buttons: [...row.querySelectorAll('button, [role=switch]')].map(
        (b) => `${b.getAttribute('role') ?? 'button'}:${b.getAttribute('aria-label') ?? b.textContent.trim()}`,
      ),
    };
  }, name);
const has = async (page, role, name) => (await page.getByRole(role, { name }).count()) > 0;
const flush = (label, page, log) => async () => {
  show(`${label} overflow`, await overflow(page));
  show(`${label} /v1 writes`, log.writes);
  show(`${label} /v1 >= 400`, log.bad);
  show(`${label} console errors`, log.errors);
};

// (1) Reyestr › Əməliyyatlar, Sahib, Quba Bağı.
{
  const { context, page, log } = await open('sahib@shoomla.az', '/registry/tasks');
  await page.getByRole('table').waitFor();
  console.log(`== (1) Reyestr › Əməliyyatlar, sahib@, Quba Bağı @${width}`);
  show('Fertiqasiya row', await rowTexts(page, 'Fertiqasiya'));
  show('Məhsul yığımı row', await rowTexts(page, 'Məhsul yığımı'));
  show('Budama row', await rowTexts(page, 'Budama'));
  await flush('(1)', page, log)();

  // (2) Sahə işləri › «Yeni iş qeydi»: the task picker.
  await go(page, '/field-work');
  log.writes.length = 0;
  console.log(`== (2) plan task picker, sahib@, Quba Bağı @${width}`);
  await page.getByRole('button', { name: tr('fieldWork.add') }).click();
  const drawer = page.getByRole('dialog', { name: tr('fieldWork.plan.title') });
  await drawer.waitFor();
  const task = drawer.getByRole('combobox', { name: tr('fieldWork.plan.task') }).first();
  await task.click();
  await page.waitForTimeout(300);
  show(
    'task options',
    await task.evaluate((input) =>
      [...input.parentElement.querySelectorAll('[role=option]')].map((o) => o.textContent.trim()),
    ),
  );
  show('drawer overflow', await drawer.evaluate((d) => d.scrollWidth - d.clientWidth));
  await flush('(2)', page, log)();
  await context.close();
}

// (3) Lakes reads per role.
for (const [email, path] of [
  ['operator@shoomla.az', '/field-work'],
  ['aqronom@shoomla.az', '/orchards'],
]) {
  const { context, page, log } = await open(email, path);
  await page.waitForTimeout(800);
  console.log(`== (3) ${email} ${path} @${width}`);
  if (path === '/field-work') {
    // The pending base «Suvarma» line Sİ-016 (from before, B C4): «Tamamla» opens with its water block and the lakes.
    const clear = page.getByRole('button', { name: tr('common.actions.clear') });
    if (await clear.count()) await clear.first().click();
    const row = page.locator('tr').filter({ hasText: 'Sİ-016' });
    await row.getByRole('button', { name: tr('fieldWork.journal.complete') }).click();
    const dialog = page.getByRole('dialog', { name: tr('fieldWork.complete.title') });
    await dialog.waitFor();
    await page.waitForTimeout(600);
    show('Sİ-016 «Tamamla»: water hours field', await dialog.getByLabel(tr('fieldWork.water.hours'), { exact: false }).count());
    show('Sİ-016 «Tamamla»: lake picker', await dialog.getByRole('combobox', { name: tr('fieldWork.water.lake') }).count());
    show('dialog overflow', await dialog.evaluate((d) => d.scrollWidth - d.clientWidth));
  }
  show('GET /v1/lakes answers', log.lakes);
  await flush('(3)', page, log)();
  await context.close();
}

// (4) Archived farm, Sahib.
{
  const { context, page, log } = await open('sahib@shoomla.az', '/registry/tasks');
  await page.getByRole('table').waitFor();
  await pickFarm(page, 'Şamaxı Bağı');
  console.log(`== (4) archived Şamaxı Bağı, sahib@ @${width}`);
  await page.evaluate(async () => {
    const { FARMS } = await import('/src/mocks/fixtures.ts');
    FARMS.find((farm) => farm.id === 'f2').status = 'ARCHIVED';
  });
  log.writes.length = 0;
  // The screen still shows f2 active: the Budama material toggle meets the backend's refusal.
  const budama = page.locator('tbody tr').filter({ has: page.getByRole('cell', { name: 'Budama', exact: true }) });
  await budama.getByRole('button', { name: tr('registry.catalog.tasks.material.toggleOff') }).click();
  await page.waitForTimeout(400);
  show(
    'toast after a write on the archived farm',
    await page.evaluate(() =>
      [...document.querySelectorAll('[data-sonner-toast], [role=status], [role=alert]')]
        .map((e) => e.textContent.trim())
        .filter(Boolean),
    ),
  );
  show('the write', log.writes);
  show('its answer', log.bad);
  // A header switch re-reads /me: f2 comes back archived.
  await pickFarm(page, 'Quba Bağı');
  await pickFarm(page, 'Şamaxı Bağı');
  log.bad.length = 0;
  log.writes.length = 0;
  show('switcher label', await page.getByRole('button', { name: new RegExp(`^${tr('shell.farmSwitcher')}`) }).getAttribute('aria-label'));
  show('shell notice', await page.getByText(tr('shell.archivedFarmNotice')).count());
  show('role notice (readOnlyRole)', await page.getByText(tr('common.readOnlyRole')).count());
  show('Reyestr «Yeni əməliyyat»', await has(page, 'button', tr('registry.catalog.primary.tasks')));
  show('Budama row (archived)', await rowTexts(page, 'Budama'));
  show('Fertiqasiya row (archived)', await rowTexts(page, 'Fertiqasiya'));
  show('Reyestr overflow', await overflow(page));

  await go(page, '/field-work');
  show('field work: shell notice', await page.getByText(tr('shell.archivedFarmNotice')).count());
  show('field work: «Yeni iş qeydi»', await has(page, 'button', tr('fieldWork.add')));
  show('field work: «Tamamla» buttons', await page.getByRole('button', { name: tr('fieldWork.journal.complete') }).count());
  show('field work: cancel buttons', await page.getByRole('button', { name: /ləğv/i }).count());
  show('field work overflow', await overflow(page));

  await go(page, '/finance?tab=cash');
  show('finance cash: «Kassa əməliyyatı»', await has(page, 'button', tr('finance.tabs.cash.action')));
  show('finance cash overflow', await overflow(page));
  await go(page, '/finance?tab=opex');
  show('finance opex: «Yeni məsrəf»', await has(page, 'button', tr('finance.tabs.opex.action')));
  show('finance opex: void buttons', await page.getByRole('button', { name: /ləğv/i }).count());
  show('finance opex overflow', await overflow(page));
  show('(4) /v1 writes after the switch', log.writes);
  show('(4) /v1 >= 400 after the switch', log.bad);
  show('(4) console errors', log.errors);
  await context.close();
}

await browser.close();
