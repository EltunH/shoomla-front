// OA gate round 1, checker's own real-backend run: app 5180 / API 5000, ONE Owner login, in-app navigation only, no
// write (a non-GET to /v1 other than auth is logged and would be a finding). 1280 first, then 390 in the same page.
// Usage: timeout 280 node scripts/parity/gates/oa/r1-backend.mjs > scripts/parity/gates/oa/out/r1-backend.txt
import { show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const browser = await launch();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const bad = [];
  const errors = [];
  const writes = [];
  const reads = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().split('\n')[0].slice(0, 200)));
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/v1/') && r.method() !== 'GET' && !u.pathname.startsWith('/v1/auth')) writes.push(`${r.method()} ${u.pathname}`);
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    const j = r.status() >= 400 || u.pathname === '/v1/audit' || u.pathname.startsWith('/v1/dashboard') ? await r.json().catch(() => null) : null;
    if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${u.pathname} ${j?.error?.code ?? ''} ${j?.error?.rule ?? ''}`.trim());
    if (u.pathname === '/v1/audit') {
      const s = u.searchParams;
      reads.push(`${r.status()} audit ${['farmId', 'module', 'operation', 'rejected', 'page'].map((k) => (s.has(k) ? `${k}=${s.getAll(k).join('|').slice(0, 60)}` : '')).filter(Boolean).join(' ')} n=${j?.data?.length ?? '-'} total=${j?.meta?.total ?? '-'}`);
    }
    if (u.pathname === '/v1/dashboard/summary') reads.push(`${r.status()} dashboard payable ${JSON.stringify(j?.data?.payable ?? j?.payable ?? null)} expected ${j?.data?.expected ?? '-'}`);
  });
  const flush = (tag) => show(`${tag} reads`, reads.splice(0));
  const go = async (to) => {
    await page.evaluate((path) => {
      window.history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, to);
    await page.waitForLoadState('networkidle');
    await wait(page, 1300);
  };
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const barGeom = () =>
    page.evaluate(() => {
      const bar = document.querySelector('main section')?.firstElementChild;
      if (!bar) return 'no bar';
      const items = [...bar.querySelectorAll('select, input, button')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => {
        const b = e.getBoundingClientRect();
        return { n: (e.getAttribute('aria-label') ?? e.textContent.trim()).slice(0, 14), x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
      });
      const over = [];
      for (let i = 0; i < items.length; i += 1)
        for (let j = i + 1; j < items.length; j += 1) {
          const a = items[i];
          const b = items[j];
          if (a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5) over.push(`${a.n}×${b.n}`);
        }
      return { items, over, outside: items.filter((i) => i.x < 0 || i.x + i.w > window.innerWidth).map((i) => i.n) };
    });
  await page.goto('http://localhost:5180/login');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 1500);
  flush('login');
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await wait(page, 600);
    const T = `R${width}`;
    await step(`${T} audit`, async () => {
      await go('/audit');
      flush(`${T} audit open`);
      show(`${T} audit bar`, await barGeom());
      show(`${T} audit overflow`, await overflow());
      const mod = page.getByRole('combobox', { name: 'Modul', exact: true }).first();
      const op = page.getByRole('combobox', { name: 'Əməliyyat', exact: true }).first();
      const chip = page.getByRole('button', { name: 'Yalnız rədd' }).first();
      if (width === 1280) {
        await mod.selectOption({ label: 'Bağlar & Torpaq' });
        await wait(page, 1300);
        flush(`${T} module land`);
        await mod.selectOption({ index: 0 });
        await op.selectOption({ label: 'yaradıldı' });
        await wait(page, 1300);
        flush(`${T} op yaradıldı`);
        show(`${T} op yaradıldı body`, (await page.locator('main section').first().innerText()).replace(/\s+/g, ' ').slice(-90));
        await op.selectOption({ label: 'çıxış etdi' });
        await wait(page, 1300);
        flush(`${T} op çıxış etdi`);
        await op.selectOption({ index: 0 });
        await chip.click();
        await wait(page, 1300);
        flush(`${T} rejected`);
        show(`${T} rejected rows`, await page.locator('main table tbody tr').evaluateAll((rows) => rows.slice(0, 3).map((r) => r.innerText.replace(/\s+/g, ' ').slice(0, 100))));
        await page.getByRole('button', { name: '× Təmizlə' }).click();
        await wait(page, 1300);
        flush(`${T} clear`);
        await page.getByRole('button', { name: /^Bağ seçimi/ }).first().click();
        await wait(page, 400);
        const menu = await page.getByRole('menuitemradio').allInnerTexts();
        show(`${T} orchard menu`, menu);
        const all = page.getByRole('menuitemradio', { name: /Bütün bağlar/ });
        if (await all.count()) {
          await all.first().click();
          await page.waitForLoadState('networkidle');
          await wait(page, 1300);
          flush(`${T} Bütün bağlar`);
          await page.getByRole('button', { name: /^Bağ seçimi/ }).first().click();
          await page.getByRole('menuitemradio').filter({ hasNotText: 'Bütün bağlar' }).first().click();
          await page.waitForLoadState('networkidle');
          await wait(page, 1300);
          flush(`${T} back to the orchard`);
        } else await page.keyboard.press('Escape');
      }
      const view = page.getByRole('button', { name: /^Bax/ }).first();
      if (await view.count()) {
        await view.click();
        await wait(page, 700);
        const d = await page.getByRole('dialog').first().boundingBox();
        show(`${T} detail`, d && `${Math.round(d.x)},${Math.round(d.y)} ${Math.round(d.width)}x${Math.round(d.height)}`);
        await page.keyboard.press('Escape');
        await wait(page, 600);
        show(`${T} after Escape`, `${await page.getByRole('dialog').count()} dialogs, focus ${await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim().slice(0, 20))}`);
        await view.click();
        await wait(page, 700);
        await page.mouse.click(4, 600);
        await wait(page, 600);
        show(`${T} after outside`, `${await page.getByRole('dialog').count()} dialogs, focus ${await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim().slice(0, 20))}`);
      }
    });
    await step(`${T} dashboard`, async () => {
      await go('/');
      flush(`${T} dashboard`);
      show(`${T} Verəcək card`, (await page.getByRole('link', { name: /^Verəcək/ }).first().innerText().catch(() => 'none')).replace(/\n+/g, ' | '));
      show(`${T} dashboard overflow`, await overflow());
    });
    await step(`${T} kassa`, async () => {
      await go('/finance?tab=cash');
      const t = await page.evaluate(() => (document.querySelector('main') ?? document.body).innerText);
      const i = t.indexOf('Verəcək — kənar');
      show(`${T} kassa card`, i < 0 ? 'none' : t.slice(i, i + 60).replace(/\n+/g, ' | '));
      show(`${T} Təchizatçısız lines`, (t.match(/Təchizatçısız/g) ?? []).length);
      show(`${T} kassa overflow`, await overflow());
    });
    await step(`${T} agronomy`, async () => {
      await go('/agronomy');
      const cards = await page.evaluate(() => [...document.querySelectorAll('ul[aria-label="Aqronom tövsiyələri"] > li')].map((li) => li.innerText.replace(/\n/g, ' | ').slice(0, 120)));
      show(`${T} agro cards`, cards.filter((c) => /bütün bağ/.test(c)).slice(0, 2));
      await page.getByRole('button', { name: '+ Tövsiyə yaz' }).click();
      await wait(page, 1200);
      show(`${T} agro form`, await page.evaluate(() => {
        const d = document.querySelector('div[role="dialog"]');
        if (!d) return null;
        const s = d.querySelectorAll('select')[1];
        const b = s.getBoundingClientRect();
        return { label: d.querySelector(`label[for="${s.id}"]`)?.innerText, value: s.value, first: s.options[0]?.text, n: s.options.length, box: `${Math.round(b.width)}x${Math.round(b.height)}`, line: d.querySelector('[data-testid="agro-missing"]')?.innerText ?? null, overflow: d.scrollWidth - d.clientWidth };
      }));
      await page.getByRole('button', { name: 'İmtina' }).click();
      await wait(page, 500);
    });
    await step(`${T} roles`, async () => {
      await go('/registry/users');
      for (const label of ['Baxış', 'Operator']) {
        const b = page.getByRole('button', { name: `Rolun icazələrini redaktə et: ${label}` }).first();
        if (!(await b.isVisible().catch(() => false))) {
          show(`${T} role ${label}`, 'no edit button');
          continue;
        }
        await b.click();
        await wait(page, 900);
        show(`${T} role ${label}`, await page.evaluate(() => {
          const d = [...document.querySelectorAll('[role="dialog"]')].find((e) => /Rol icazələri/.test(e.innerText));
          if (!d) return null;
          const fin = d.querySelector('[role="group"][aria-label="Maliyyə"]');
          return {
            finance: [...(fin?.querySelectorAll('button') ?? [])].find((x) => x.getAttribute('aria-pressed') === 'true')?.innerText.trim(),
            money: [...d.querySelectorAll('[role="switch"]')].map((s) => s.getAttribute('aria-label')).filter((l) => /Pul/.test(l)),
            overflow: `${document.documentElement.scrollWidth - window.innerWidth} / ${d.scrollWidth - d.clientWidth}`,
          };
        }));
        await page.keyboard.press('Escape');
        await wait(page, 500);
      }
    });
  }
  show('writes (must be none)', writes);
  show('bad', bad);
  show('errors', errors);
  show('still logged in', !new URL(page.url()).pathname.startsWith('/login'));
} finally {
  await browser.close();
}
