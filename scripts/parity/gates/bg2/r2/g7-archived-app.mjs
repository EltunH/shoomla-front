// Gate BG2 round 2, G-7 / G-8 (commit 5c70c145): Reyestr › Tənzimləmələr on an archived farm (Şamaxı archived in the
// page's mock, as round 1 C-settings-app.mjs did) and the readers of the changed mock writes and role note:
// the salary start row, the role callout, the mock's PATCH / salary-start / initial-investment (422 F09-1 there, 200 on
// the active farm), Sərmayə pencil, the salary start save on an active farm, other roles' callout on an active farm.
// Usage: node scripts/parity/gates/bg2/r2/g7-archived-app.mjs [width] > <scratchpad>/g7-archived-app-<width>.txt
import { flush, go, open, overflow, pickFarm, show, toasts, tr, wait } from '../lib.mjs';
import { launch } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const settingsView = (page) =>
  page.evaluate(() => {
    const main = document.querySelector('main');
    const lines = main.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
    return {
      roleNote: lines.filter((t) => /Sahib yazır/.test(t)),
      archivedNotice: [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /^Bu bağ arxivdədir/.test(e.textContent.trim())).length,
      salaryRow: lines.filter((t) => /arxivdəki bağa|yalnız Sahib|başlayır|dəyişdirilmir|Maaş uçotunun/.test(t)),
      monthInputs: main.querySelectorAll('input[type=month]').length,
      confirm: [...main.querySelectorAll('button')].filter((b) => /Təsdiqlə/.test(b.textContent)).length,
      enabledInputs: [...main.querySelectorAll('input, select, textarea')].filter((e) => !e.disabled).map((e) => e.getAttribute('aria-label') || e.name || e.type),
    };
  });
async function archive(page, id) {
  await page.evaluate(async (farmId) => {
    const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/src/mocks/fixtures.ts'));
    const mod = await import(urls.at(-1) ?? '/src/mocks/fixtures.ts');
    mod.FARMS.find((farm) => farm.id === farmId).status = 'ARCHIVED';
  }, id);
}
/** A write through the page's own fetch (the MSW worker answers), with the session's bearer. */
const call = (page, auth, method, path, body) =>
  page.evaluate(
    async ([verb, url, header, payload]) => {
      const r = await fetch(url, { method: verb, headers: { Authorization: header, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const j = await r.json().catch(() => null);
      return `${r.status} ${j?.error?.code ?? ''} ${j?.error?.rule ?? ''}`.trim();
    },
    [method, `http://localhost:3000/v1${path}`, auth, body],
  );
async function pencil(page) {
  // The Sərmayə tab first (round 1's archived check counted on the Kassa tab, where the card is not shown).
  const tab = page.getByRole('button', { name: 'Sərmayə', exact: true });
  if (!(await tab.count())) {
    const more = page.locator('main nav button[aria-expanded]').first();
    if (await more.count()) { await more.click(); await wait(page, 300); }
  }
  await page.getByRole('button', { name: 'Sərmayə', exact: true }).first().click();
  await wait(page, 900);
  const head = page.locator('main h2').filter({ hasText: new RegExp(`^${tr('finance.capex.initial')}$`) }).first();
  return { card: (await head.locator('xpath=../..').innerText().catch(() => '(no card)')).replace(/\n+/g, ' | ').slice(0, 160), pencil: await head.locator('xpath=following-sibling::button').count() };
}
const thisMonth = new Date().toISOString().slice(0, 7);

const browser = await launch();
try {
  console.log(`== sahib @${width}`);
  await step('sahib', async () => {
    const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/registry/config' });
    let auth = null;
    page.on('request', (r) => { const h = r.headers().authorization; if (h) auth = h; });
    show('Quba (active)', await settingsView(page));
    await pickFarm(page, 'Şamaxı Bağı');
    show('Şamaxı active', await settingsView(page));
    await archive(page, 'f2');
    await pickFarm(page, 'Quba Bağı');
    await pickFarm(page, 'Şamaxı Bağı');
    await wait(page, 600);
    show('Şamaxı archived (G-7, G-8)', await settingsView(page));
    show('overflow', await overflow(page));
    const settings = await page.evaluate(async (header) => (await (await fetch('http://localhost:3000/v1/farm-settings?farmId=f2', { headers: { Authorization: header } })).json()), auth);
    const token = settings.updatedAt ?? settings.data?.updatedAt;
    show('archived f2 PUT salary-start', await call(page, auth, 'PUT', '/farm-settings/salary-start', { farmId: 'f2', month: thisMonth }));
    show('archived f2 PATCH normPct', await call(page, auth, 'PATCH', '/farm-settings', { farmId: 'f2', updatedAt: token, normPct: 75 }));
    show('archived f2 PUT initial-investment', await call(page, auth, 'PUT', '/farm-settings/initial-investment', { farmId: 'f2', updatedAt: token, amount: 100000 }));
    const quba = await page.evaluate(async (header) => (await (await fetch('http://localhost:3000/v1/farm-settings?farmId=f1', { headers: { Authorization: header } })).json()), auth);
    const qToken = quba.updatedAt ?? quba.data?.updatedAt;
    show('active f1 PATCH normPct', await call(page, auth, 'PATCH', '/farm-settings', { farmId: 'f1', updatedAt: qToken, normPct: 76 }));
    await go(page, '/finance');
    show('archived: Sərmayə pencil (as round 1)', await pencil(page));
    await pickFarm(page, 'Quba Bağı');
    show('active Quba: Sərmayə pencil (locator check)', await pencil(page));
    await go(page, '/registry/config');
    await pickFarm(page, 'Quba Bağı');
    show('Quba after the archive (active)', await settingsView(page));
    flush('sahib', log);
    await context.close();
  });

  console.log(`== sahib, active Şamaxı (fresh page): salary start save through the UI @${width}`);
  await step('sahib-ui', async () => {
    const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/registry/config' });
    await pickFarm(page, 'Şamaxı Bağı');
    const month = page.locator('main input[type=month]');
    await month.fill(thisMonth);
    await page.getByRole('button', { name: /Təsdiqlə/ }).click();
    await wait(page, 400);
    const dialog = page.getByRole('alertdialog').or(page.getByRole('dialog')).last();
    const ok = dialog.getByRole('button').filter({ hasNotText: /İmtina|Ləğv|×/ }).last();
    show('confirm dialog', (await dialog.innerText()).split('\n').filter(Boolean).slice(0, 4));
    await ok.dblclick();
    await wait(page, 1200);
    show('writes', log.writes.filter((w) => w.includes('salary-start')));
    show('toasts', await toasts(page));
    show('after', await settingsView(page));
    flush('sahib-ui', log);
    await context.close();
  });

  for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az']) {
    console.log(`== ${email} @${width}`);
    await step(email, async () => {
      const { context, page, log } = await open(browser, { email, width, path: '/registry/config' });
      show('Quba (active)', await settingsView(page));
      await archive(page, 'f2');
      await pickFarm(page, 'Şamaxı Bağı');
      await wait(page, 600);
      show('Şamaxı archived', await settingsView(page));
      show('overflow', await overflow(page));
      flush(email, log);
      await context.close();
    });
  }
} finally {
  await browser.close();
}
