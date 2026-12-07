// OA gate round 1, checker's own run: OA4 owner rule Q611 in the role editor (mock, writes only into the page's own
// mock) and the money readers per demo role. Usage: timeout 280 node scripts/parity/gates/oa/r1-money.mjs <width> [editor|readers]
import { overflow, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'editor';
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const browser = await launch();
async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => performance.setResourceTimingBufferSize(10000));
  const page = await context.newPage();
  const log = { writes: [], errors: [], bad: [] };
  page.on('console', (m) => m.type() === 'error' && log.errors.push(m.text().split('\n')[0].slice(0, 180)));
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (r.status() >= 400) log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
    if (r.request().method() === 'PUT' || (r.request().method() === 'POST' && !u.pathname.startsWith('/v1/auth'))) {
      const j = await r.json().catch(() => null);
      log.writes.push(`${r.status()} ${r.request().method()} ${u.pathname} ${(r.request().postData() ?? '').replace(/"updatedAt":"[^"]+",?/, '')} ${j?.error ? `${j.error.code} ${j.error.rule ?? ''}` : ''}`);
    }
  });
  await page.goto('http://localhost:5173/login');
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  return { page, log };
}
const go = async (p, to) => {
  await p.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await p.waitForLoadState('networkidle');
  await wait(p, 1000);
};
async function pickFarm(p, name) {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).first().click();
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).first().click();
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
}
const state = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role="dialog"]')].find((e) => /Rol icazələri/.test(e.innerText));
    if (!d) return null;
    const fin = d.querySelector('[role="group"][aria-label="Maliyyə"]');
    return {
      finance: [...(fin?.querySelectorAll('button') ?? [])].find((b) => b.getAttribute('aria-pressed') === 'true')?.innerText.trim(),
      finSwitches: [...d.querySelectorAll('[role="switch"]')].map((s) => s.getAttribute('aria-label')).filter((l) => l.startsWith('Maliyyə')).map((l) => `${l}=${d.querySelector(`[role="switch"][aria-label="${l}"]`).getAttribute('aria-checked')}`),
      busy: [...d.querySelectorAll('button, [role="switch"]')].filter((b) => b.disabled).length,
      overflow: `${document.documentElement.scrollWidth - window.innerWidth} / dialog ${d.scrollWidth - d.clientWidth}`,
    };
  });
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[data-toast]')].map((t) => {
      const r = t.getBoundingClientRect();
      return `${t.getAttribute('role')} «${t.innerText.replace(/\n/g, ' ')}» ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} inView=${r.left >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight}`;
    }),
  );
const openRole = async (p, label) => {
  const b = p.getByRole('button', { name: `Rolun icazələrini redaktə et: ${label}` }).first();
  if (!(await b.isVisible().catch(() => false))) return false;
  await b.click();
  await wait(p, 800);
  return true;
};
const closeRole = async (p) => {
  await p.keyboard.press('Escape');
  await wait(p, 400);
  const x = p.locator('[role="dialog"] button[aria-label="Bağla"]').first();
  if (await x.isVisible().catch(() => false)) await x.click();
  await wait(p, 500);
};
const click = async (p, name, opts = {}) => {
  const t = p.getByRole('button', { name, exact: true }).first();
  if (opts.dbl) await t.dblclick();
  else await t.click();
  await wait(p, 1200);
};
const money = (p) => p.getByRole('switch', { name: 'Maliyyə: Pul məbləğlərini görür' }).first();
try {
  if (part === 'editor') {
    const { page, log } = await openAs('sahib@shoomla.az');
    await go(page, '/registry/users');
    await pickFarm(page, 'Quba Bağı');
    for (const label of ['Baxış', 'Mühasib', 'Menecer', 'Aqronom', 'Operator']) {
      await step(label, async () => {
        if (!(await openRole(page, label))) return show(label, 'no edit button');
        show(`${label} open`, await state(page));
        await closeRole(page);
      });
    }
    await step('operator flow', async () => {
      await openRole(page, 'Operator');
      let n = log.writes.length;
      await click(page, 'Maliyyə: Baxır', { dbl: true });
      show('B5 dbl Baxır toasts', await toasts(page));
      show('B5 writes', log.writes.slice(n));
      show('B5 state', await state(page));
      await money(page).click();
      await wait(page, 1200);
      show('money on', await state(page));
      n = log.writes.length;
      await click(page, 'Maliyyə: Baxır', { dbl: true });
      show('B6 dbl Baxır writes', log.writes.slice(n));
      show('B6 state', await state(page));
      n = log.writes.length;
      await click(page, 'Maliyyə: Görmür');
      show('B7 writes', log.writes.slice(n));
      show('B7 state', await state(page));
      await money(page).click();
      await wait(page, 1200);
      await click(page, 'Maliyyə: Tam');
      show('B8 toasts', await toasts(page));
      show('B8 state', await state(page));
      await closeRole(page);
      show('dialogs after Escape', await page.getByRole('dialog').count());
    });
    await step('stored inconsistent', async () => {
      const r = await page.evaluate(async () => {
        const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/roles\.ts(\?|$)/.test(n));
        if (!url) return 'no roles module';
        const { roleMatrixOf } = await import(url);
        const row = roleMatrixOf('f1').find((x) => x.role === 'OPERATOR');
        row.modules = { ...row.modules, finance: 'VIEW' };
        row.toggles = row.toggles.map((t) => (t.module === 'finance' && t.key === 'SEE_MONEY' ? { ...t, on: false } : t));
        return `${row.modules.finance} money=${row.toggles.find((t) => t.key === 'SEE_MONEY').on}`;
      });
      show('arranged', r);
      await pickFarm(page, 'Şamaxı Bağı');
      await pickFarm(page, 'Quba Bağı');
      await openRole(page, 'Operator');
      show('stored open', await state(page));
      const n = log.writes.length;
      await click(page, 'Maliyyə: Tam');
      show('stored Tam writes', log.writes.slice(n));
      show('stored Tam toasts', await toasts(page));
      await click(page, 'Maliyyə: Görmür');
      show('stored Görmür writes', log.writes.slice(n));
      show('stored Görmür state', await state(page));
      await closeRole(page);
    });
    await step('created role', async () => {
      const add = page.getByRole('button', { name: /Yeni rol/ }).first();
      show('Yeni rol button', await add.count());
      if (!(await add.count())) return;
      await add.click();
      await wait(page, 700);
      const d = page.getByRole('dialog').last();
      await d.getByRole('textbox').first().fill('GateRol');
      await d.getByRole('button', { name: /Yarat|Yadda saxla|Əlavə et/ }).last().click();
      await wait(page, 1500);
      show('created writes', log.writes.slice(-2));
      if (await page.getByRole('dialog').count()) await closeRole(page);
      if (!(await openRole(page, 'GateRol'))) return show('GateRol', 'no edit button');
      show('created open', await state(page));
      const n = log.writes.length;
      await click(page, 'Maliyyə: Baxır');
      show('created Baxır toasts', await toasts(page));
      show('created Baxır writes', log.writes.slice(n));
      await closeRole(page);
    });
    show('overflow', await overflow(page));
    show('bad', log.bad);
    show('errors', log.errors);
  } else {
    // Money readers per demo role: the amount marks on the changed screens (no write).
    for (const email of ['sahib@shoomla.az', 'muhasib@shoomla.az', 'menecer@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az', 'teskilat@shoomla.az']) {
      await step(email, async () => {
        const { page, log } = await openAs(email);
        const out = [];
        for (const path of ['/', '/finance?tab=cash', '/field-work', '/materials', '/audit', '/agronomy']) {
          await go(page, path);
          const t = await page.evaluate(() => (document.querySelector('main') ?? document.body).innerText);
          out.push(`${path} → ${new URL(page.url()).pathname}${new URL(page.url()).search} ₼×${(t.match(/₼/g) ?? []).length} Təchizatçısız×${(t.match(/Təchizatçısız/g) ?? []).length}`);
        }
        show(`${email} switcher`, await page.getByRole('button', { name: /^Bağ seçimi/ }).first().innerText().catch(() => 'none'));
        show(`${email} pages`, out);
        show(`${email} overflow`, await overflow(page));
        show(`${email} bad`, log.bad);
        show(`${email} errors`, log.errors);
        show(`${email} writes`, log.writes);
        await page.context().close();
      });
    }
  }
} finally {
  await browser.close();
}
