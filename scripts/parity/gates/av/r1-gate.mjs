// AV gate round 1, app side (mock 5173): the checker's own probes. Read only on the server: the mock lives in the page;
// `fw` changes the in-page farm setting f1.dosePct, `exp` closes one load in the in-page mock db; nothing is saved.
// Usage: node scripts/parity/gates/av/r1-gate.mjs <part> <width> [role]
//   parts: auth (logged out login / forgot / reset), roles (one role over the changed screens), fw (FW-21 flows),
//          exp (D-14 + D-15 + F2-16 on one drawer), capex (M-15 debt lines on a capex / expense debt)
import { launch } from '../bg5/lock.mjs';
import { openApp, APP_URL } from '../../proto.mjs';

const part = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const role = process.argv[4] ?? 'sahib';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const btn = (p, re) => p.locator('button:visible').filter({ hasText: re });
const dlg = (p) => p.locator('[role="dialog"]').last();
const spaGo = async (p, path) => {
  await p.evaluate((path) => {
    const idx = (history.state?.idx ?? 0) + 1;
    history.pushState({ usr: null, key: `g${idx}`, idx }, '', path);
    dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
  }, path);
  await wait(p, 1600);
};
const inMock = (p, file, fnSrc) =>
  p.evaluate(
    async ({ file, fnSrc }) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const url = names.find((n) => n.includes(`/src/mocks/${file}`)) ?? `/src/mocks/${file}`;
      const mod = await import(url);
      return new Function('mod', `return (${fnSrc})(mod)`)(mod);
    },
    { file, fnSrc },
  );
const geo = async (loc) => {
  if (!(await loc.count())) return 'none';
  return loc.first().evaluate((e) => {
    const r = e.getBoundingClientRect();
    const c = getComputedStyle(e);
    const n = (v) => Math.round(v * 10) / 10;
    return `${e.tagName} @${n(r.x)},${n(r.y)} ${n(r.width)}x${n(r.height)} ${c.fontSize}/${c.fontWeight} pad ${c.padding} ${c.color} bg ${c.backgroundColor} pos ${c.position}`;
  });
};
const toasts = (p) => p.locator('[data-toast]').allInnerTexts();
const dialogText = (p) => dlg(p).innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean));
const headOf = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    if (!d) return null;
    const h = d.firstElementChild;
    return { buttons: [...h.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || b.innerText.trim()), text: h.innerText.replace(/\s+/g, ' ').slice(0, 80) };
  });

const browser = await launch();
try {
  if (part === 'auth') {
    for (const path of ['/login', '/forgot-password', '/reset-password?token=gate-token']) {
      await step(`AUTH ${path}`, async () => {
        const ctx = await browser.newContext({ viewport: { width, height: 900 } });
        const p = await ctx.newPage();
        await p.goto(APP_URL + path);
        await wait(p, 1800);
        show(`AUTH ${width} ${path}`, await p.evaluate(() => {
          const b = (e) => {
            if (!e) return null;
            const r = e.getBoundingClientRect();
            return `${e.tagName} ${Math.round(r.width * 10) / 10}x${Math.round(r.height * 10) / 10}@${Math.round(r.x)},${Math.round(r.y * 10) / 10}`;
          };
          const inp = document.querySelector('input');
          let box = inp;
          while (box && getComputedStyle(box).maxWidth !== '380px') box = box.parentElement;
          const logo = document.querySelector('aside svg, aside img');
          return {
            url: location.pathname,
            innerH: innerHeight,
            scrollH: document.documentElement.scrollHeight,
            aside: b(document.querySelector('aside')),
            logo: b(logo),
            main: b(document.querySelector('main')),
            form380: b(box),
            firstInput: b(inp),
            buttons: [...document.querySelectorAll('main button')].map((x) => `${x.innerText.trim().slice(0, 24)} ${b(x)}`),
            h1: document.querySelector('main h1, main h2')?.innerText,
          };
        }));
        await ctx.close();
      });
    }
  }

  if (part === 'roles') {
    const p = await openApp(browser, '/', width, 900, `${role}@shoomla.az`);
    const errors = [];
    const machineCalls = [];
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
    p.on('response', (r) => { if (/\/v1\/machines(\/options)?\?/.test(r.url())) machineCalls.push(`${r.status()} ${r.url().replace(/^.*\/v1/, '')}`); });
    try {
      await wait(p, 1500);
      show(`ROLE ${role} ${width} landing`, p.url().replace(APP_URL, ''));
      await step('NAV', async () => {
        if (width < 820) { await p.locator('header button:visible').first().click(); await wait(p, 700); }
        show('NAV rows', await p.evaluate(() => [...document.querySelectorAll('a[href]')].filter((a) => a.getBoundingClientRect().width > 150 && a.closest('nav, aside, [role="dialog"]')).slice(0, 4).map((a) => `${a.innerText.trim()} ${Math.round(a.getBoundingClientRect().height * 10) / 10} @${Math.round(a.getBoundingClientRect().y)} pad ${getComputedStyle(a).padding}`)));
        if (width < 820) { await p.keyboard.press('Escape'); await wait(p, 500); }
      });
      await step('REC', async () => {
        await spaGo(p, '/finance?tab=opex');
        show('REC url', p.url().replace(APP_URL, ''));
        const v = p.locator('main button[title="Ətraflı bax"]:visible, main button[aria-label$="ətraflı bax"]:visible');
        show('REC openers', await v.count());
        if (!(await v.count())) return;
        await v.first().click();
        await wait(p, 1200);
        show('REC head', await headOf(p));
        show('REC footer Bağla', await geo(dlg(p).getByRole('button', { name: 'Bağla' })));
        show('REC lines', (await dialogText(p)).slice(0, 14));
        await p.keyboard.press('Escape');
        await wait(p, 500);
        show('REC after Escape dialogs', await p.locator('[role="dialog"]').count());
      });
      await step('ZY', async () => {
        await spaGo(p, '/finance?tab=write-offs');
        show('ZY url', p.url().replace(APP_URL, ''));
        const y = btn(p, /^Yeni/);
        show('ZY Yeni', await y.count());
        if (!(await y.count())) return;
        await y.first().click();
        await wait(p, 900);
        const cat = dlg(p).locator('select').filter({ has: p.locator('option', { hasText: 'Texnika' }) }).first();
        if (!(await cat.count())) { show('ZY cat', 'no Texnika category'); return; }
        await cat.selectOption({ label: 'Texnika' });
        await wait(p, 1500);
        const mach = dlg(p).locator('select').filter({ has: p.locator('option', { hasText: /maşın seçin/ }) }).first();
        show('ZY options', await mach.evaluate((s) => [...s.options].map((o) => o.text)));
        await mach.selectOption({ index: 1 });
        await wait(p, 700);
        show('ZY description', await dlg(p).getByRole('textbox', { name: /^Nə zərər gördü/ }).inputValue().catch(() => 'none'));
        show('ZY hint', await dlg(p).locator('p').filter({ hasText: /Reyestr toxunulmur/ }).first().innerText().catch(() => 'none'));
        await p.keyboard.press('Escape');
        await wait(p, 500);
      });
      await step('LOT', async () => {
        await spaGo(p, '/finance?tab=storage-lots');
        const y = btn(p, /^Yeni lot$/);
        show('LOT Yeni lot', await y.count());
        if (!(await y.count())) return;
        await y.first().click();
        await wait(p, 900);
        const alis = dlg(p).getByRole('button', { name: /^Alış/ });
        if (!(await alis.count())) { show('LOT Alış', 'none'); return; }
        await alis.first().click();
        await wait(p, 1500);
        const od = dlg(p).getByRole('combobox', { name: /^Ödəyən/ });
        show('LOT Ödəyən', (await od.count()) ? await od.inputValue() : 'none');
        await p.keyboard.press('Escape');
        await wait(p, 500);
      });
      await step('MAYA', async () => {
        await spaGo(p, '/finance?tab=cost-price');
        show('MAYA url', p.url().replace(APP_URL, ''));
        show('MAYA seasons link', await geo(p.locator('main a').filter({ hasText: 'Sezonları idarə et' })));
      });
      await step('FW', async () => {
        await spaGo(p, '/field-work');
        show('FW url', p.url().replace(APP_URL, ''));
        const th = p.locator('th').filter({ hasText: 'Əməliyyat' });
        show('FW th', await geo(th));
      });
      show('ROLE machine calls', machineCalls);
      show('ROLE console errors', errors.slice(0, 8));
    } finally {
      await p.context().close();
    }
  }

  if (part === 'fw') {
    const p = await openApp(browser, '/field-work', width, 900);
    const posts = [];
    p.on('request', (r) => { if (r.method() === 'POST' && /\/complete$/.test(r.url())) posts.push(r.url()); });
    const open = async (doc) => {
      const row = p.locator('tr').filter({ hasText: doc }).filter({ has: p.getByRole('button', { name: 'Tamamla' }) }).first();
      if (!(await row.count())) { show(`FW ${doc}`, 'no pending row with Tamamla'); return false; }
      await row.getByRole('button', { name: 'Tamamla' }).click();
      await wait(p, 1800);
      return true;
    };
    const state = async (tag) => {
      const t = await dialogText(p);
      show(`${tag} head/dose`, t.filter((x) => /hədd ±|DOZA/i.test(x)));
      show(`${tag} no-rec`, t.filter((x) => /tövsiyəsi olmadan|Tövsiyədən fərq/.test(x)));
      show(`${tag} reason input`, await dlg(p).getByLabel('Tövsiyədən fərq səbəbi').count());
    };
    try {
      await wait(p, 1500);
      show('FW pending sprays', await p.locator('tr').filter({ hasText: /Dərmanlama|Çiləmə/ }).filter({ has: p.getByRole('button', { name: 'Tamamla' }) }).allInnerTexts().then((a) => a.map((x) => x.replace(/\s+/g, ' ').slice(0, 60))));
      await step('FW Sİ-014', async () => {
        if (!(await open('Sİ-014'))) return;
        await state('FW Sİ-014 open');
        await dlg(p).getByLabel('Tövsiyədən fərq səbəbi').fill('ab');
        const save = dlg(p).getByRole('button', { name: /^Tamamla|Yadda saxla|Təsdiqlə/ }).last();
        show('FW save button', await save.innerText().catch(() => 'none'));
        await save.click().catch(() => {});
        await wait(p, 1200);
        show('FW after ab: errors', (await dialogText(p)).filter((x) => /səbəb|Səbəb/.test(x)).slice(0, 6));
        show('FW complete POSTs', posts.length);
        const nm = dlg(p).getByText(/Materialsız tamamla/);
        if (await nm.count()) {
          await nm.first().click();
          await wait(p, 1500);
          await state('FW Sİ-014 materialsız');
        } else show('FW materialsız', 'none');
        await p.keyboard.press('Escape');
        await wait(p, 600);
        if (await p.locator('[role="dialog"]').count()) { await btn(p, /^İmtina$|^Bağla$/).last().click().catch(() => {}); await wait(p, 500); }
      });
      await step('FW Sİ-015 prune', async () => {
        if (!(await open('Sİ-015'))) return;
        await state('FW Sİ-015');
        await p.keyboard.press('Escape');
        await wait(p, 600);
      });
      await step('FW Sİ-031 linked', async () => {
        if (!(await open('Sİ-031'))) return;
        await state('FW Sİ-031');
        await p.keyboard.press('Escape');
        await wait(p, 600);
      });
      await step('FW dosePct 35', async () => {
        show('FW set f1 dosePct', await inMock(p, 'fixtures.ts', '(m) => { m.FARM_SETTINGS.f1.dosePct = 35; return m.FARM_SETTINGS.f1.dosePct; }'));
        await spaGo(p, '/finance');
        await spaGo(p, '/field-work');
        if (!(await open('Sİ-014'))) return;
        await state('FW Sİ-014 dose35');
        await p.keyboard.press('Escape');
      });
    } finally {
      await p.context().close();
    }
  }

  if (part === 'exp') {
    const p = await openApp(browser, '/finance?tab=shipments', width, 900);
    try {
      await wait(p, 1500);
      await p.getByRole('button', { name: 'GS-001 — partiya kartını aç' }).click();
      await wait(p, 1200);
      await btn(p, /Xərc əlavə et/).first().click();
      await wait(p, 1500);
      show('EXP chips', await dlg(p).locator('li').allInnerTexts());
      show('EXP add list', await dlg(p).locator('select').evaluateAll((ss) => ss.map((s) => [...s.options].map((o) => o.text).join(' / ')).filter((x) => /göndərmə/.test(x))));
      show('EXP close GS-001', await inMock(p, 'db.ts', `(m) => {
        const e = m.db.financeEvents.find((x) => x.docNo === 'GS-001');
        m.db.shipmentClosures.set(e.id, { closedAt: '2026-10-30T09:00:00.000Z', closedByName: 'Elçin Şəfa',
          figures: { lines: [], fullCost: 0, fullPerKgE4: null, revenuePerKgE4: 0, net: 0, netPerKgE4: null, marginPercent: null } });
        return e.id;
      }`));
      const before = await inMock(p, 'db.ts', '(m) => m.db.financeEvents.length');
      await dlg(p).getByRole('textbox', { name: /^Məbləğ/ }).first().fill('50');
      // A retro record (no payer field), as av4-app's SHIP flow.
      await dlg(p).getByRole('button', { name: /^Köhnə qeyd$/ }).click();
      await wait(p, 800);
      const date = dlg(p).locator('input[type="date"]').first();
      await date.fill('2025-06-01');
      await wait(p, 2200);
      const save = dlg(p).getByRole('button', { name: /^Məsrəfi qeyd et$/ });
      show('EXP closed season + closed load: alerts', await dlg(p).getByRole('alert').allInnerTexts());
      show('EXP texts', (await dialogText(p)).filter((x) => /BAĞLI|bağlı|Qeyd/.test(x)).slice(0, 8));
      show('EXP save disabled', await save.isDisabled());
      await save.click({ force: true, timeout: 3000 }).catch(() => {});
      await wait(p, 700);
      show('EXP toast 1', await toasts(p));
      await dlg(p).getByRole('textbox', { name: /^Qeyd/ }).fill('gec faktura');
      await wait(p, 1500);
      await save.click({ force: true, timeout: 3000 }).catch(() => {});
      await wait(p, 900);
      show('EXP toast 2 (note given)', await toasts(p));
      show('EXP written', `${before} -> ${await inMock(p, 'db.ts', '(m) => m.db.financeEvents.length')}`);
      // D-15 on the same drawer: farm → Şamaxı.
      const farmSel = dlg(p).locator('select').filter({ has: p.locator('option', { hasText: 'Şamaxı Bağı' }) }).first();
      if (await farmSel.count()) {
        await farmSel.selectOption({ label: 'Şamaxı Bağı' });
        await wait(p, 2500);
        show('EXP Şamaxı chips', await dlg(p).locator('li').allInnerTexts());
        show('EXP Şamaxı alerts', await dlg(p).getByRole('alert').allInnerTexts());
        show('EXP Şamaxı save disabled', await save.isDisabled());
        await farmSel.selectOption({ label: 'Quba Bağı' });
        await wait(p, 2500);
        show('EXP back Quba alerts', await dlg(p).getByRole('alert').allInnerTexts());
        show('EXP back Quba save disabled', await save.isDisabled());
      } else show('EXP farm select', 'none');
      show('EXP written end', `${before} -> ${await inMock(p, 'db.ts', '(m) => m.db.financeEvents.length')}`);
    } finally {
      await p.context().close();
    }
  }

  if (part === 'lot') {
    const p = await openApp(browser, '/finance?tab=storage-lots', width, 900, `${role}@shoomla.az`);
    try {
      await wait(p, 1500);
      const y = btn(p, /^Yeni lot$/);
      show(`LOT ${role} Yeni lot`, await y.count());
      if (await y.count()) {
        await y.first().click();
        await wait(p, 900);
        await dlg(p).getByRole('button', { name: /^Alış/ }).first().click();
        await wait(p, 1500);
        const od = dlg(p).getByRole('combobox', { name: /^Ödəyən/ });
        show(`LOT ${role} Ödəyən`, (await od.count()) ? await od.inputValue() : 'none');
      }
    } finally {
      await p.context().close();
    }
  }

  if (part === 'capex') {
    const p = await openApp(browser, '/finance?tab=capex', width, 900);
    try {
      await wait(p, 1500);
      for (const tab of ['capex', 'opex']) {
        if (tab === 'opex') await spaGo(p, '/finance?tab=opex');
        const rows = p.locator('main tbody tr:visible').filter({ hasText: /qismən|nisyə|verilməyib|ödənilməyib/i });
        show(`${tab} debt rows`, await rows.count());
        if (!(await rows.count())) continue;
        await rows.first().locator('button[title="Ətraflı bax"], button[aria-label$="ətraflı bax"]').first().click();
        await wait(p, 1200);
        const t = await dialogText(p);
        show(`${tab} detail`, t.filter((x) => /Status|Ödənilib|QALIQ|KÖHNƏDƏN|qismən|nisyə|^[A-ZƏ]{2}-\d/.test(x)).slice(0, 10));
        await p.keyboard.press('Escape');
        await wait(p, 500);
      }
    } finally {
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
