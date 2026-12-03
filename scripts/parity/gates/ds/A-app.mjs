// DS group gate round 1, checker A (DS1, DS2, DS3): the app side, read only.
// Usage: timeout 280 node scripts/parity/gates/ds/A-app.mjs <appUrl> <width> <part>
//   appUrl http://localhost:5173 (mock) | http://localhost:5180 (real backend)
//   part: sahib | clicks | derive | roles | farms | real
import { launch } from '../bg5/lock.mjs';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'sahib';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0].slice(0, 300)); } };
const browser = await launch();

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { bad: [], contract: [], reads: [] };
  page.on('console', (m) => {
    if (m.type() === 'error') log.contract.push(m.text().split('\n')[0].slice(0, 240));
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (/^\/v1\/(dashboard\/(summary|signals)|balances\/summary|finance\/payroll-today)/.test(u.pathname)) {
      const j = await r.json().catch(() => null);
      log.reads.push(`${r.status()} ${u.pathname}${u.search} ${JSON.stringify(j?.data ?? j?.error ?? null).slice(0, 500)}`);
    }
    if (r.status() >= 400) log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search}`);
  });
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 1200);
  return { context, page, log };
}
const go = async (p, to) => {
  await p.evaluate((path) => { window.history.pushState({}, '', path); window.dispatchEvent(new PopStateEvent('popstate')); }, to);
  await p.waitForLoadState('networkidle');
  await wait(p, 1000);
};
async function pickFarm(p, name) {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await wait(p, 300);
  await p.getByRole('menuitemradio', { name: new RegExp(name) }).first().click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
}
const here = (p) => { const u = new URL(p.url()); return `${u.pathname}${u.search}`; };
const toastText = (p) => p.evaluate(() => [...document.querySelectorAll('[role="status"],[role="alert"],[data-sonner-toast],li')].map((e) => e.innerText.trim()).filter((t) => t.includes('rolunuza')).slice(0, 2));

/** The dashboard as rendered: hero, strip, blocks, with the key computed styles. */
const dump = (p, full = false) =>
  p.evaluate((full) => {
    const sec = document.querySelector('main section[aria-label="Siqnallar"]');
    const blocks = document.querySelector('[data-testid="dashboard-blocks"]');
    const hero = sec?.previousElementSibling;
    const cs = (el) => getComputedStyle(el);
    const box = (el) => { const c = cs(el); const r = el.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} bd ${c.borderTopWidth} ${c.borderTopColor} r ${c.borderTopLeftRadius} pad ${c.padding}`; };
    const txt = (el) => el.innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' | ');
    const out = {
      head: document.querySelector('main h1')?.innerText,
      hero: hero ? [...hero.children].map((c) => txt(c) + (full ? ` {${box(c)}; val ${cs(c.children[1]).fontSize} ${cs(c.children[1]).color}}` : ` {${cs(c).backgroundColor}; val ${cs(c.children[1]).color}}`)) : null,
      heroGrid: hero ? `${cs(hero).gridTemplateColumns} gap ${cs(hero).gap} mb ${cs(hero).marginBottom}` : null,
      strip: sec ? [...sec.children].map((c) => `${c.dataset.signal ?? c.tagName}${c.dataset.info === 'true' ? '+info' : ''}: ${txt(c)}${full ? ` {${box(c)}}` : ''}`) : null,
      stripRow: sec && full ? `${cs(sec).display} gap ${cs(sec).gap} pb ${cs(sec).paddingBottom} bb ${cs(sec).borderBottomWidth} ${cs(sec).borderBottomColor} m ${cs(sec).margin}` : undefined,
      borc: blocks ? [...(blocks.children[0]?.children[1]?.children ?? [])].map((c) => `${txt(c)} segs ${[...(c.children[2]?.children ?? [])].map((s) => s.style.width).join('/')}${full ? ` {${box(c)}}` : ''}`) : null,
      il: blocks ? [...(blocks.children[1]?.children[1]?.children ?? [])].map((c) => `${txt(c)}${full ? ` {${box(c)}}` : ''}`) : null,
      grids: blocks && full ? `${cs(blocks).gridTemplateColumns} gap ${cs(blocks).gap}; borc ${cs(blocks.children[0].children[1]).gridTemplateColumns}; il ${cs(blocks.children[1].children[1]).gridTemplateColumns} gap ${cs(blocks.children[1].children[1]).gap}` : undefined,
      blockErr: blocks?.querySelector('[role="alert"]') ? txt(blocks) : undefined,
      overflow: `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`,
    };
    return out;
  }, full);

try {
  if (part === 'sahib') {
    const { context, page: p, log } = await openAs('sahib@shoomla.az');
    show('S landing', here(p));
    await go(p, '/');
    show('S Quba', await dump(p, true));
    await step('S tab', async () => {
      await p.getByRole('button', { name: 'İxrac' }).focus();
      const walk = [];
      for (let i = 0; i < 14; i += 1) {
        await p.keyboard.press('Tab');
        walk.push(await p.evaluate(() => `${document.activeElement.tagName} ${(document.activeElement.innerText ?? '').split('\n')[0].slice(0, 30)}`));
      }
      show('S tab walk', walk);
    });
    await step('S drawer', async () => {
      await p.getByRole('button', { name: 'İxrac' }).click();
      await wait(p, 700);
      const dlg = () => p.evaluate(() => { const d = document.querySelector('[role="dialog"]'); return d ? d.innerText.split('\n').filter(Boolean).slice(0, 8).join(' | ') : 'closed'; });
      show('S drawer open', await dlg());
      await p.keyboard.press('Escape'); await wait(p, 500);
      show('S drawer after Escape', (await dlg()).slice(0, 30));
      await p.mouse.click(5, 450); await wait(p, 500);
      show('S drawer after outside click', (await dlg()).slice(0, 30));
      if ((await dlg()) !== 'closed') { await p.getByRole('button', { name: 'Ləğv et' }).click(); await wait(p, 500); }
      show('S drawer after Ləğv et', (await dlg()).slice(0, 30));
    });
    await step('S all', async () => {
      await pickFarm(p, 'Bütün bağlar');
      await go(p, '/');
      show('S Bütün bağlar', await dump(p));
    });
    await step('S Şamaxı', async () => {
      await pickFarm(p, 'Şamaxı');
      await go(p, '/');
      show('S Şamaxı', await dump(p));
    });
    show('S reads', log.reads.slice(-12));
    show('S bad', log.bad);
    show('S console errors', log.contract);
    await context.close();
  }

  if (part === 'clicks') {
    const { context, page: p } = await openAs('sahib@shoomla.az');
    const targets = [
      ['H1', 'main a:has([data-value])', 0], ['H2', 'main a:has([data-value])', 1], ['H3', 'main a:has([data-value])', 2],
    ];
    for (const [tag, sel, i] of targets) {
      for (const how of ['click', 'Enter']) {
        await step(`K ${tag} ${how}`, async () => {
          await go(p, '/');
          const l = p.locator(sel).nth(i);
          if (how === 'click') await l.click(); else { await l.focus(); await p.keyboard.press('Enter'); }
          await wait(p, 1200);
          show(`K ${tag} ${how}`, here(p));
        });
      }
    }
    const sigs = ['İşçilərə borc', 'Gecikmiş alacaq', 'Norma altı', 'Baxım vaxtı', 'Davamiyyət'];
    for (const s of sigs) {
      for (const how of ['click', 'Enter']) {
        await step(`K sig ${s} ${how}`, async () => {
          await go(p, '/');
          const l = p.locator('main section[aria-label="Siqnallar"] a').filter({ hasText: s }).first();
          if (how === 'click') await l.click(); else { await l.focus(); await p.keyboard.press('Enter'); }
          await wait(p, 1500);
          const st = await p.evaluate(() => ({
            tabs: [...document.querySelectorAll('main [role="tab"][aria-selected="true"]')].map((b) => b.innerText.trim()).slice(0, 3),
            pressed: [...document.querySelectorAll('main button[aria-pressed="true"]')].map((b) => b.innerText.split('\n')[0].trim()).slice(0, 6),
            selects: [...document.querySelectorAll('main select')].map((x) => x.selectedOptions[0]?.innerText.trim()).slice(0, 6),
            month: [...document.querySelectorAll('main input[type="month"]')].map((x) => x.value),
          }));
          show(`K sig ${s} ${how}`, { path: here(p), ...st });
          if (s === 'İşçilərə borc' && how === 'click') {
            const rows = await p.evaluate(() => { const h = [...document.querySelectorAll('main h3')].find((e) => e.innerText.includes('Verəcək')); const sec = h?.closest('section'); return sec ? sec.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 40) : null; });
            show('K S1 payables section', rows);
            await step('K S1 all chip', async () => {
              const h = p.locator('main section').filter({ has: p.locator('h3', { hasText: 'Verəcək' }) }).first();
              await h.getByRole('button', { name: 'Hamısı' }).first().click(); await wait(p, 800);
              show('K S1 after Hamısı', await h.innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 40)));
              show('K S1 url after Hamısı', here(p));
            });
          }
        });
      }
    }
    const blocks = ['Alacaq', 'Verəcək', 'Gəlir', 'Xərc', 'Sərmayə', 'Ziyan'];
    for (const [i, b] of blocks.entries()) {
      await step(`K block ${b}`, async () => {
        await go(p, '/');
        const l = p.locator('[data-testid="dashboard-blocks"] a').filter({ hasText: new RegExp(`^${b}`) }).first();
        if (i % 2) await l.click(); else { await l.focus(); await p.keyboard.press('Enter'); }
        await wait(p, 1200);
        const pressed = await p.evaluate(() => [...document.querySelectorAll('main [aria-selected="true"], main button[aria-pressed="true"]')].map((x) => x.innerText.split('\n')[0].trim()).slice(0, 4));
        show(`K block ${b} ${i % 2 ? 'click' : 'Enter'}`, { path: here(p), pressed });
      });
    }
    await context.close();
  }

  if (part === 'derive') {
    // Change a source record in the live mock state and see the cards follow (no fixed demo numbers).
    const { context, page: p, log } = await openAs('sahib@shoomla.az');
    await go(p, '/');
    show('D before', await dump(p));
    const res = await p.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n));
      if (!url) return 'db module not found';
      const { db } = await import(url);
      const year = String(new Date().getFullYear());
      const inc = db.financeEvents.find((e) => e.kind === 'INCOME' && e.status !== 'VOID' && e.businessDate.startsWith(year));
      if (!inc) return 'no income this year';
      inc.amount += 100000;
      return `income ${inc.id} farm ${inc.farmId} +100000 qəpik -> ${inc.amount}`;
    });
    show('D change', res);
    await go(p, '/finance');
    await go(p, '/');
    show('D after', await dump(p));
    show('D reads', log.reads.filter((r) => r.includes('summary')).slice(-2));
    await context.close();
  }

  if (part === 'roles') {
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az']) {
      await step(`R ${email}`, async () => {
        const { context, page: p, log } = await openAs(email);
        show(`R ${email} landing`, here(p));
        await go(p, '/');
        const d = await dump(p);
        const banner = await p.evaluate(() => document.querySelector('main')?.innerText.includes('yalnız baxış') ?? false);
        show(`R ${email}`, { ...d, banner });
        show(`R ${email} bad`, log.bad);
        await context.close();
      });
    }
    for (const email of ['operator@shoomla.az', 'aqronom@shoomla.az']) {
      await step(`R ${email}`, async () => {
        const { context, page: p, log } = await openAs(email);
        show(`R ${email} landing`, { path: here(p), toast: await toastText(p), nav: await p.evaluate(() => [...document.querySelectorAll('nav a')].map((a) => a.innerText.trim()).filter(Boolean).slice(0, 12)) });
        await p.goto(`${APP}/`); await p.waitForLoadState('networkidle'); await wait(p, 1000);
        show(`R ${email} URL /`, { path: here(p), toast: await toastText(p) });
        await p.goto(`${APP}/finance`); await p.waitForLoadState('networkidle'); await wait(p, 1000);
        show(`R ${email} URL /finance`, { path: here(p), toast: await toastText(p) });
        show(`R ${email} dashboard reads`, log.reads);
        await context.close();
      });
    }
  }

  if (part === 'farms') {
    for (const [email, farms] of [
      ...(process.argv[5] === 'all'
        ? [['teskilat@shoomla.az', ['Bütün bağlar']], ['bos@shoomla.az', ['Bütün bağlar']]]
        : [
            ['teskilat@shoomla.az', [null]],
            ['bos@shoomla.az', [null]],
            ['yeni@shoomla.az', [null]],
            ['sezon@shoomla.az', [null, 'Böyük Bağ', 'Bütün bağlar']],
            ['sezonbaxis@shoomla.az', [null]],
          ]),
    ]) {
      await step(`F ${email}`, async () => {
        const { context, page: p, log } = await openAs(email);
        show(`F ${email} landing`, here(p));
        for (const farm of farms) {
          if (farm) await pickFarm(p, farm);
          await go(p, '/');
          const hdr = await p.getByRole('button', { name: /^Bağ seçimi/ }).innerText().catch(() => '?');
          show(`F ${email} ${farm ?? 'own'} [${hdr.replace(/\n/g, ' ')}]`, await dump(p));
        }
        show(`F ${email} reads`, log.reads);
        show(`F ${email} bad`, log.bad);
        await context.close();
      });
    }
  }

  if (part === 'fail') {
    // A failed summary / signals read (500 once), then the retry; and /balances/summary refused (lines «—»).
    const { context, page: p } = await openAs('sahib@shoomla.az');
    let failSummary = true;
    let failSignals = true;
    await p.route('**/v1/dashboard/summary**', (r) => (failSummary ? r.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: { code: 'INTERNAL', message: 'x' } }) }) : r.continue()));
    await p.route('**/v1/dashboard/signals**', (r) => (failSignals ? r.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: { code: 'INTERNAL', message: 'x' } }) }) : r.continue()));
    await p.route('**/v1/balances/summary**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 'NOT_FOUND', message: 'x' } }) }));
    await go(p, '/finance');
    await go(p, '/');
    await wait(p, 4000);
    const state = () => p.evaluate(() => ({
      alerts: [...document.querySelectorAll('main [role="alert"]')].map((a) => a.innerText.split('\n').filter(Boolean).join(' | ').slice(0, 120)),
      retries: [...document.querySelectorAll('main button')].filter((b) => /Yenidən/.test(b.innerText)).length,
      head: !!document.querySelector('main h1'),
      export: [...document.querySelectorAll('main button')].some((b) => b.innerText.includes('İxrac')),
    }));
    show('E failed', await state());
    failSummary = false;
    failSignals = false;
    await p.getByRole('button', { name: /Yenidən/ }).first().click();
    await wait(p, 2500);
    show('E after first retry', await state());
    show('E after first retry dump', await dump(p));
    await context.close();
  }

  if (part === 'real') {
    for (const email of ['sahib@shoomla.az', 'baxis@shoomla.az']) {
      await step(`B ${email}`, async () => {
        const { context, page: p, log } = await openAs(email);
        show(`B ${email} landing`, here(p));
        await go(p, '/');
        show(`B ${email}`, await dump(p, true));
        show(`B ${email} reads`, log.reads);
        show(`B ${email} bad`, log.bad);
        show(`B ${email} console errors`, log.contract);
        await context.close();
      });
    }
  }
} catch (e) {
  show('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
