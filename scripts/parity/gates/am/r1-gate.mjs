// AM group gate, round 1 checker. One browser at a time (bg5 lock), in-app navigation only after the one login of a
// context (pushState + popstate, never a reload). Mock state is changed only inside the page's own MSW modules.
// Usage: timeout 280 node scripts/parity/gates/am/r1-gate.mjs <part> [width] [user] > scripts/parity/gates/am/out/r1-<part>-....txt
// Parts: am1 | am2 | maya | am3 | am4 | am5 | roles | backend
import { launch } from '../bg5/lock.mjs';

const part = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const user = process.argv[4] ?? 'sahib@shoomla.az';
const MOCK = 'http://localhost:5173';
const REAL = 'http://localhost:5180';
const FUEL = 'Yanacaq sayım toleransı (%)';
const TITLE =
  'Ödəniş qrafiki (S2d) — klik dövrü dəyişir: həftəlik → 2 həftəlik → aylıq. Gün Tənzimləmələrdən.';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

const browser = await launch();
try {
  const contexts = [];
  const open = async (app, email, w = width) => {
    const context = await browser.newContext({ viewport: { width: w, height: 900 } });
    contexts.push(context);
    const page = await context.newPage();
    const log = { reqs: [], bad: [] };
    page.on('response', async (r) => {
      const u = new URL(r.url());
      if (!u.pathname.startsWith('/v1/')) return;
      const method = r.request().method();
      const watched =
        /payroll-today|wages\/categories|pay-period|void-check|\/cancel$|maya\/explain|irrigation\/lakes|\/v1\/lakes|farm-settings|parties\/|alerts/.test(
          u.pathname,
        );
      if (method !== 'GET' || watched) {
        let body = null;
        if (method !== 'GET' || /void-check|pay-period/.test(u.pathname))
          body = await r.json().catch(() => null);
        log.reqs.push(
          `${method} ${u.pathname}${u.search} ${r.status()}${method === 'GET' ? '' : ` sent=${(r.request().postData() ?? '').slice(0, 160)}`}${body ? ` answer=${JSON.stringify(body?.data ?? body?.error ?? null).slice(0, 200)}` : ''}`,
        );
      } else if (r.status() >= 400) log.bad.push(`${r.status()} ${method} ${u.pathname}`);
    });
    page.on('console', (m) => {
      if (m.type() === 'error' || /contract|zod/i.test(m.text()))
        log.bad.push(m.text().split('\n')[0].slice(0, 220));
    });
    page.on('pageerror', (e) => log.bad.push(`pageerror ${String(e).slice(0, 200)}`));
    await page.goto(`${app}/login`);
    await page.getByLabel('E-poçt').fill(email);
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 });
    await page.waitForLoadState('networkidle');
    const flush = (tag) => {
      show(`${tag} requests`, log.reqs.splice(0));
      if (log.bad.length) show(`${tag} errors`, log.bad.splice(0));
    };
    return { page, flush };
  };
  const step = async (tag, fn) => {
    try {
      await fn();
    } catch (e) {
      show(`${tag} FAILED`, String(e).split('\n')[0].slice(0, 300));
    }
  };
  const go = async (page, path) => {
    await page.evaluate((p) => {
      window.history.pushState({}, '', p);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(900);
  };
  const overflow = (page) =>
    page.evaluate(() => `${document.documentElement.scrollWidth}/${window.innerWidth}`);
  const style = (locator) =>
    locator.evaluate((e) => {
      const s = getComputedStyle(e);
      const b = e.getBoundingClientRect();
      return `${e.tagName} ${Math.round(b.width)}x${Math.round(b.height)}|${s.fontSize} ${s.fontWeight} ${s.color}|bg ${s.backgroundColor}|border ${s.borderTopWidth} ${s.borderTopColor}|r ${s.borderRadius}|${s.cursor}|disabled=${e.disabled ?? '-'}`;
    });
  const toasts = (page) => page.locator('[data-toast]').allTextContents();
  // MSW answers inside the page's service worker, so Playwright routes never see the calls: the app's own `fetch` is
  // wrapped instead (apiClient calls the global at call time). Rules: {re, method?, delay?, status?, body?, map?}.
  const installFetch = (page) =>
    page.evaluate(() => {
      if (window.__gate) return;
      window.__gate = { rules: [] };
      const orig = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method) ?? 'GET').toUpperCase();
        for (const r of window.__gate.rules) {
          if (!new RegExp(r.re).test(url) || (r.method && r.method !== method)) continue;
          if (r.delay) await new Promise((res) => setTimeout(res, r.delay));
          if (r.status)
            return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
          if (r.map) {
            const res = await orig(input, init);
            const json = await res.json();
            // eslint-disable-next-line no-new-func
            const out = new Function('json', r.map)(json);
            return new Response(JSON.stringify(out), { status: res.status, headers: { 'content-type': 'application/json' } });
          }
        }
        return orig(input, init);
      };
    });
  const setRules = (page, rules) => page.evaluate((r) => (window.__gate.rules = r), rules);
  /** Run `fn(modules)` inside the page with the mock modules the app runs on (by their served URLs). */
  const inMock = (page, fn, arg) =>
    page.evaluate(
      async ({ src, arg: a }) => {
        const urls = performance.getEntriesByType('resource').map((e) => e.name);
        const load = async (name) => {
          const url = urls.find((n) => new RegExp(`/src/mocks/${name}\\.ts(\\?|$)`).test(n));
          return url ? import(/* @vite-ignore */ url) : null;
        };
        // eslint-disable-next-line no-new-func
        return new Function('load', 'arg', `return (${src})(load, arg);`)(load, a);
      },
      { src: fn.toString(), arg },
    );
  const todayRows = (page) =>
    page
      .getByRole('heading', { name: 'Verəcəyik — bu gün' })
      .locator('xpath=ancestor::section[1]')
      .locator(':scope > div')
      .evaluateAll((list) => list.map((row) => row.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 220)));
  const payables = async (page) => {
    await page.getByRole('button', { name: /^Verəcək — kənar/ }).first().click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(700);
    const section = page
      .getByRole('heading', { name: /^Verəcək — kənar tərəflər/ })
      .locator('xpath=ancestor::section[1]');
    return section
      .locator('[data-row] span, [data-row] button')
      .filter({ hasText: /növbəti/ })
      .evaluateAll((list) =>
        list.map((e) => `${e.tagName}|${e.textContent}|${getComputedStyle(e).cursor}|${e.closest('[data-row]')?.innerText.split('\n')[0]}`),
      );
  };
  const openKassa = async (page) => {
    await go(page, '/finance?tab=cash');
  };

  if (part === 'am1') {
    const { page, flush } = await open(MOCK, user);
    await step('seed months', async () =>
      show(
        'seed',
        await inMock(page, async (load) => {
          const { db } = await load('db');
          const base = db.financeEvents.find((e) => e.kind === 'EXPENSE' && e.farmId === 'f1');
          const owed = (id, docNo, note, businessDate) => ({
            ...base, id, docNo, note, businessDate, kind: 'EXPENSE', categoryId: 'fc-f1-labour', partyId: 'emp-f1-1',
            amount: 80000, payment: 'OWED', status: 'CONFIRMED', voidReason: null, lines: null, machineId: null,
            dueDate: null, assignedById: null, paidById: null, createdAt: `${businessDate}T09:00:00.000Z`,
          });
          const party = db.parties.find((p) => p.id === 'emp-f1-1');
          db.financeEvents = [
            owed('ev-g-08', 'MW-801', '2026-08 aylıq maaşı', '2026-08-31'),
            owed('ev-g-09', 'MW-802', '2026-09 aylıq maaşı', '2026-09-30'),
            owed('ev-g-x1', 'XR-901', 'avans', '2026-09-10'),
            ...db.financeEvents,
          ];
          return `party ${party ? party.name : 'missing'}, events ${db.financeEvents.length}`;
        }),
      ),
    );
    await step('K1', async () => {
      await openKassa(page);
      show('K1 today rows', await todayRows(page));
      show('K1 overflow', await overflow(page));
    });
    flush('K1');
    let chip;
    await step('K2', async () => {
      show('K2 chips', await payables(page));
      chip = page.getByRole('button', { name: TITLE }).first();
      show('K2 chip style', await style(chip));
    });
    flush('K2');
    await step('K3 Tab + Enter', async () => {
      await chip.focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      show('K3 focus', await page.evaluate(() => `${document.activeElement?.tagName}|${getComputedStyle(document.activeElement).outlineStyle}|${getComputedStyle(document.activeElement).boxShadow.slice(0, 60)}`));
      const before = await chip.textContent();
      await page.keyboard.press('Enter');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(800);
      show('K3 enter', `${before} -> ${await chip.textContent()} | ${JSON.stringify(await toasts(page))}`);
    });
    flush('K3 enter');
    await step('K4 double click', async () => {
      const before = await chip.textContent();
      await chip.dblclick();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(900);
      show('K4 dbl', `${before} -> ${await chip.textContent()}`);
    });
    flush('K4 dbl (count PUTs)');
    await step('K5 500', async () => {
      await installFetch(page);
      for (const [status, code] of [[500, 'INTERNAL'], [403, 'FORBIDDEN_SCOPE']]) {
        await setRules(page, [{ re: 'pay-period', method: 'PUT', status, body: { error: { code, message: 'x', requestId: 'g' } } }]);
        const before = await chip.textContent();
        await chip.click();
        await page.waitForTimeout(1200);
        show(`K5 after ${status}`, `${before} -> ${await chip.textContent()} | ${JSON.stringify((await toasts(page)).slice(-1))} | ${await style(chip)}`);
      }
      await setRules(page, []);
    });
    flush('K5');
    await step('K6 confirm the salaries, months row', async () => {
      await openKassa(page);
      for (let i = 0; i < 2; i += 1) {
        const btn = page.getByRole('button', { name: /^Təsdiqlə/ }).first();
        if (!(await btn.count())) break;
        await btn.click();
        await page.waitForTimeout(800);
        const d = page.getByRole('dialog').last();
        if (await d.isVisible().catch(() => false)) {
          show(`K6 dialog ${i}`, (await d.innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 200));
          const ok = d.getByRole('button', { name: /Təsdiqlə|Hesabla|Yadda saxla/ }).last();
          await ok.click();
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(1000);
          if (await d.isVisible().catch(() => false)) await page.keyboard.press('Escape');
        }
      }
      await openKassa(page);
      show('K6 today rows', await todayRows(page).catch((e) => String(e).slice(0, 100)));
      show('K6 overflow', await overflow(page));
    });
    flush('K6');
  }

  if (part === 'months') {
    const { page, flush } = await open(MOCK, user);
    await step('confirm the salaries', async () => {
      await openKassa(page);
      show('before', await todayRows(page));
      for (let i = 0; i < 2; i += 1) {
        const btn = page.getByRole('button', { name: /Təsdiqlə/ }).first();
        show(`button ${i}`, (await btn.count()) ? await btn.getAttribute('aria-label') ?? await btn.innerText() : 'none');
        if (!(await btn.count())) break;
        await btn.click();
        await page.waitForTimeout(900);
        const d = page.getByRole('dialog').last();
        if (await d.isVisible().catch(() => false)) {
          show(`dialog ${i}`, (await d.innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 300));
          const buttons = await d.getByRole('button').allInnerTexts();
          show(`dialog ${i} buttons`, buttons);
          for (const b of await d.getByRole('button', { name: 'Veriləcək', exact: true }).all()) await b.click();
          await page.waitForTimeout(500);
          const boxes = await d.locator('input[role="combobox"], [role="combobox"]').all();
          show(`dialog ${i} pickers`, boxes.length);
          for (const box of boxes) {
            await box.click().catch(() => {});
            await page.waitForTimeout(300);
            const opt = page.getByRole('option').first();
            if (await opt.count()) await opt.click().catch(() => {});
            await page.waitForTimeout(300);
          }
          const ok = d.getByRole('button', { name: /^Təsdiqlə/ }).last();
          show(`dialog ${i} confirm`, await style(ok));
          if (await ok.isEnabled()) await ok.click({ timeout: 5000 });
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(1200);
          show(`toasts ${i}`, await toasts(page));
          if (await d.isVisible().catch(() => false)) await page.keyboard.press('Escape');
        }
      }
      await page.waitForTimeout(800);
      show('after', await todayRows(page));
      show('overflow', await overflow(page));
    });
    flush('months');
  }

  if (part === 'am2') {
    const { page, flush } = await open(MOCK, user);
    const dialog = () => page.getByRole('dialog', { name: 'Maliyyə qeydini ləğv et?' });
    const confirm = () => dialog().getByRole('button', { name: 'Ləğv et', exact: true });
    const callout = () => dialog().locator('div').filter({ hasText: /xərclənib|bağlayar|kassasını/ }).last();
    const seed = (mode) =>
      inMock(
        page,
        async (load, what) => {
          const { db } = await load('db');
          const day = (n) => {
            const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000 + n * 864e5);
            return d.toISOString().slice(0, 10);
          };
          const receipt = (id, docNo, direction, amount, businessDate) => ({
            id, docNo, direction, amount, farmId: 'f1', partyId: 'pty-c-02', partyKind: 'PARTY', targets: [],
            assignedById: null, executedById: 'emp-f1-1', note: null, status: 'CONFIRMED', voidReason: null,
            businessDate, createdAt: new Date().toISOString(),
          });
          db.payments = db.payments.filter((p) => !p.id.startsWith('pay-g-'));
          if (what === 'today') {
            db.payments.push(receipt('pay-g-in', 'ÖD-901', 'IN', 30000, day(0)));
            db.payments.push(receipt('pay-g-out', 'ÖD-990', 'OUT', 5000000, day(0)));
          } else if (what === 'retro') {
            // In 10 days ago, a big outflow 5 days ago, a big inflow today: only a past day goes below zero.
            db.payments.push(receipt('pay-g-in', 'ÖD-901', 'IN', 30000, day(-10)));
            db.payments.push(receipt('pay-g-out', 'ÖD-990', 'OUT', 5000000, day(-5)));
            db.payments.push(receipt('pay-g-in2', 'ÖD-902', 'IN', 6000000, day(0)));
          } else if (what === 'free') {
            db.payments.push(receipt('pay-g-in', 'ÖD-901', 'IN', 30000, day(0)));
          }
          return `${what}: ${db.payments.filter((p) => p.id.startsWith('pay-g-')).map((p) => `${p.docNo} ${p.direction} ${p.amount} ${p.businessDate}`).join(', ')}`;
        },
        mode,
      );
    const openVoid = async (tag) => {
      await openKassa(page);
      await page.getByRole('button', { name: 'ÖD-901 ödənişini ləğv et' }).first().click();
      await page.waitForTimeout(150);
    };
    const close = async () => {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      if (await dialog().isVisible()) {
        await dialog().getByRole('button', { name: /İmtina|Bağla/ }).first().click().catch(() => {});
        await page.waitForTimeout(300);
      }
      return !(await dialog().isVisible());
    };
    await step('V1 today short', async () => {
      show('seed', await seed('today'));
      await openVoid();
      await page.waitForTimeout(900);
      show('V1 dialog', await style(dialog()));
      show('V1 callout', (await callout().count()) ? await callout().innerText() : 'none');
      await dialog().getByRole('textbox', { name: 'Ləğv səbəbi' }).fill('səhv yazılıb');
      show('V1 button with reason', await style(confirm()));
      await confirm().click({ force: true });
      await page.waitForTimeout(500);
      show('V1 open after click', await dialog().isVisible());
      show('V1 closed', await close());
    });
    flush('V1');
    await step('V2 retro', async () => {
      show('seed', await seed('retro'));
      await openVoid();
      await page.waitForTimeout(900);
      show('V2 callout', (await callout().count()) ? await callout().innerText() : 'none');
      await dialog().getByRole('textbox', { name: 'Ləğv səbəbi' }).fill('səhv yazılıb');
      show('V2 button with reason', await style(confirm()));
      show('V2 closed', await close());
    });
    flush('V2');
    await step('V3 pending check', async () => {
      show('seed', await seed('free'));
      await installFetch(page);
      await setRules(page, [{ re: 'void-check', delay: 2500 }]);
      await openVoid();
      await dialog().getByRole('textbox', { name: 'Ləğv səbəbi' }).fill('səhv yazılıb');
      show('V3 button while pending', await style(confirm()));
      await page.waitForTimeout(3000);
      show('V3 button after answer', await style(confirm()));
      show('V3 closed', await close());
      await setRules(page, []);
    });
    flush('V3');
    await step('V4 check 500 then cancel 409', async () => {
      await setRules(page, [
        { re: 'void-check', status: 500, body: { error: { code: 'INTERNAL', message: 'x', requestId: 'g' } } },
        {
          re: '/payments/[^/]+/cancel',
          method: 'POST',
          status: 409,
          body: { error: { code: 'HARD_CAP_RETRO', message: 'x', requestId: 'g', details: { farmId: 'f1', day: '2026-11-20', closing: -4500, balance: 1200, amount: 30000 } } },
        },
      ]);
      await openVoid();
      await page.waitForTimeout(900);
      show('V4 callout after failed check', (await callout().count()) ? await callout().innerText() : 'none');
      show('V4 button no reason', await style(confirm()));
      await dialog().getByRole('textbox', { name: 'Ləğv səbəbi' }).fill('səhv yazılıb');
      show('V4 button with reason', await style(confirm()));
      await confirm().click();
      await page.waitForTimeout(900);
      show('V4 callout after 409', (await callout().count()) ? await callout().innerText() : 'none');
      show('V4 button after 409', await style(confirm()));
      show('V4 toasts', await toasts(page));
      show('V4 closed', await close());
      await setRules(page, []);
    });
    flush('V4');
    await step('V5 outflow void: no check', async () => {
      await page.getByRole('button', { name: 'ÖD-990 ödənişini ləğv et' }).first().click().catch(() => {});
      const out = page.getByRole('button', { name: /ödənişini ləğv et$/ });
      show('V5 void buttons', await out.allTextContents().catch(() => []));
      show('V5 dialog open', await dialog().isVisible());
      if (await dialog().isVisible()) {
        await page.waitForTimeout(700);
        show('V5 callout', (await callout().count()) ? await callout().innerText() : 'none');
        show('V5 closed', await close());
      }
    });
    flush('V5 (no void-check expected)');
    await step('V6 KS operation in', async () => {
      const ks = page.getByRole('button', { name: /^KS-\d+.*ləğv et$/ });
      show('V6 KS void buttons', (await ks.allTextContents().catch(() => [])).slice(0, 4));
      const names = await page.getByRole('button', { name: /ləğv et$/ }).evaluateAll((l) => l.map((e) => e.getAttribute('aria-label') ?? e.textContent).slice(0, 12));
      show('V6 all void buttons', names);
    });
    flush('V6');
  }

  if (part === 'maya') {
    const { page, flush } = await open(MOCK, user);
    let entryId = null;
    for (const name of ['KS-001 əməliyyatını ləğv et', 'KS-006 əməliyyatını ləğv et', 'ÖD-001 ödənişini ləğv et']) {
      await step(`void ${name}`, async () => {
        await openKassa(page);
        await page.getByRole('button', { name }).first().click();
        await page.waitForTimeout(1200);
        const d = page.getByRole('dialog').last();
        show(name, (await d.innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 260));
        await page.keyboard.press('Escape');
        await page.waitForTimeout(300);
        if (await d.isVisible().catch(() => false)) await d.getByRole('button', { name: /İmtina|Bağla/ }).first().click().catch(() => {});
      });
      flush(name);
    }
    await step('entry id', async () => {
      entryId = await inMock(page, async (load) => {
        const { db } = await load('db');
        const e = db.workEntries.find((w) => w.farmId === 'f1' && w.status === 'COMPLETED');
        return e ? e.id : null;
      });
      show('work entry', entryId);
    });
    await installFetch(page);
    await setRules(page, [
      {
        re: 'maya/explain',
        map: `const sources = ['MATERIAL', 'FUEL', 'TARA', 'CARRY_IN'];
          const items = Array.isArray(json?.data?.items) ? json.data.items : Array.isArray(json?.data) ? json.data : [];
          const keys = [];
          for (const share of items) {
            const key = share.eventId ?? share.docNo;
            if (!keys.includes(key)) keys.push(key);
            const i = keys.indexOf(key);
            if (i < 4) {
              share.source = sources[i];
              share.eventId = i === 0 || i === 3 ? null : share.eventId;
              share.workEntryId = i === 0 ? ${JSON.stringify(entryId)} : null;
              share.docNo = ['Sİ-GATE', 'YN-GATE', 'TAM-GATE', null][i];
            }
          }
          window.__gateShape = Object.keys(json?.data ?? {}).join(',') + ' n=' + items.length;
          return json;`,
      },
    ]);
    const openMaya = async () => {
      await go(page, '/finance');
      const btn = page.locator('button:visible, a:visible').filter({ hasText: /^Maya/ }).first();
      await btn.click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1200);
    };
    await step('Maya', async () => {
      await openMaya();
      show('explain shape', await page.evaluate(() => window.__gateShape ?? 'not read'));
      const card = page.getByRole('heading', { name: /Xərc-izahat/ }).locator('xpath=ancestor::section[1]');
      const recs = card.locator('button').filter({ hasText: /₼/ });
      show('records', (await recs.allInnerTexts()).slice(0, 6).map((t) => t.replace(/\s*\n\s*/g, ' | ').slice(0, 120)));
      for (const label of ['Sİ-GATE', 'YN-GATE', 'TAM-GATE', 'CARRY']) {
        await step(`line ${label}`, async () => {
          await openMaya();
          const c = page.getByRole('heading', { name: /Xərc-izahat/ }).locator('xpath=ancestor::section[1]');
          const rec =
            label === 'CARRY'
              ? c.locator('button').filter({ hasText: /\d{2}\.\d{2}\.\d{4} · —/ }).first()
              : c.locator('button').filter({ hasText: label }).first();
          show(`${label} record`, (await rec.innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 140));
          await rec.click();
          await page.waitForTimeout(500);
          if ((await page.getByRole('dialog').count()) === 0) {
            const sub = rec.locator('xpath=following::button[1]');
            show(`${label} expanded, sub line`, (await sub.innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 120));
            await sub.click();
            await page.waitForTimeout(500);
          }
          const line = page.getByRole('dialog').last();
          const full = line.getByRole('button', { name: 'Tam qeydə bax' });
          show(`${label} button`, await style(full));
          if (await full.isEnabled()) {
            await full.click();
            await page.waitForTimeout(1500);
            const dialogs = await page.getByRole('dialog').evaluateAll((list) => list.map((d) => d.innerText.split('\n').slice(0, 2).join(' | ').slice(0, 140)));
            const selected = await page.locator('[aria-selected="true"], [aria-current="page"], [aria-pressed="true"]').allInnerTexts().catch(() => []);
            show(`${label} after`, { url: new URL(page.url()).pathname + new URL(page.url()).search, dialogs, h1: await page.locator('h1').first().innerText().catch(() => ''), selected: selected.map((s) => s.slice(0, 40)).slice(0, 8) });
            await page.keyboard.press('Escape');
            await page.waitForTimeout(400);
          } else {
            await page.keyboard.press('Escape');
          }
        });
        flush(label);
      }
    });
    flush('Maya');
  }

  if (part === 'am3') {
    const { page, flush } = await open(MOCK, user);
    let supplier = null;
    await step('supplier', async () => {
      supplier = await inMock(page, async (load) => {
        const { db } = await load('db');
        return db.parties.find((p) => p.id === 'pty-s-03')?.name ?? null;
      });
      show('supplier pty-s-03', supplier);
    });
    await step('rename through the registry form', async () => {
      await go(page, '/registry/suppliers');
      await page.getByRole('button', { name: `Redaktə et: ${supplier}` }).first().click();
      await page.waitForTimeout(600);
      const form = page.getByRole('dialog').last();
      const name = form.getByRole('textbox').first();
      show('form name before', await name.inputValue());
      await name.fill(`${supplier} (gate)`);
      await form.getByRole('button', { name: 'Yadda saxla' }).click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(900);
      show('toasts', await toasts(page));
    });
    flush('rename');
    await step('record written after the rename', async () =>
      show(
        'seed after',
        await inMock(page, async (load) => {
          const { db } = await load('db');
          const base = db.financeEvents.find((e) => e.partyId === 'pty-s-03' && e.kind === 'EXPENSE');
          db.financeEvents.push({ ...base, id: 'fe-gate-after', docNo: 'MS-777', note: 'gate after rename', createdAt: new Date().toISOString() });
          return base ? `${base.docNo} copied as MS-777` : 'no base';
        }),
      ),
    );
    const tabTo = async (name) => {
      const target = page.locator('button:visible, a:visible').filter({ hasText: name }).first();
      if (!(await target.count())) {
        await page.locator('nav button[aria-expanded="false"]').last().click().catch(() => {});
        await page.waitForTimeout(300);
      }
      await page.locator('button:visible, a:visible').filter({ hasText: name }).first().click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(900);
    };
    const spans = async (tag) => {
      const list = page.locator('span').filter({ hasText: /qeyddə köhnə ad:/ });
      const n = await list.count();
      const texts = [];
      for (let i = 0; i < Math.min(n, 5); i += 1) texts.push(`${(await list.nth(i).innerText()).slice(0, 160)} || ${await style(list.nth(i))}`);
      show(`${tag} old-name spans ${n}`, texts);
      const after = page.locator('tr, li, [data-row]').filter({ hasText: 'MS-777' });
      if (await after.count()) show(`${tag} MS-777 row`, (await after.first().innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 220));
      show(`${tag} overflow`, await overflow(page));
    };
    await step('Məsrəf', async () => {
      await go(page, '/finance');
      await tabTo(/^Məsrəf/);
      await spans('Məsrəf');
    });
    flush('Məsrəf');
    await step('Sərmayə', async () => {
      await tabTo(/^Sərmayə/);
      await spans('Sərmayə');
    });
    flush('Sərmayə');
    await step('Kassa', async () => {
      await tabTo(/^Kassa/);
      await spans('Kassa');
      show('Kassa (gate) names', await page.getByText(/\(gate\)/).count());
    });
    flush('Kassa');
  }

  if (part === 'am4') {
    const users = user === 'all' ? ['sahib@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az', 'teskilat@shoomla.az', 'yeni@shoomla.az', 'menecer@shoomla.az'] : [user];
    for (const email of users) {
      const { page, flush } = await open(MOCK, email);
      if (email.startsWith('sahib')) {
        await step('seed PLANNED lake', async () =>
          show(
            'seed',
            await inMock(page, async (load) => {
              const { LAKES } = await load('fixtures');
              const lake = LAKES.find((l) => l.farmId === 'f1' && !l.archived);
              if (!lake) return 'no f1 lake';
              LAKES.push({ ...lake, id: 'lake-gate-plan', name: 'Gate Plan gölü', status: 'PLANNED', volumeMilli: null, dimensions: null, source: null, sources: [], parcelIds: [] });
              LAKES.push({ ...lake, id: 'lake-gate-arch', name: 'Gate arxiv gölü', archived: true, archivedAt: new Date().toISOString() });
              return `added from ${lake.name}`;
            }),
          ),
        );
      }
      await step(`${email} land`, async () => {
        if (!email.startsWith('teskilat')) await go(page, '/orchards');
        else await go(page, '/orchards');
        const tiles = page.locator('[data-lake-tile]');
        const n = await tiles.count();
        const out = [];
        for (let i = 0; i < n; i += 1) {
          const tile = tiles.nth(i);
          const pill = tile.locator('span.rounded-full').first();
          out.push(`${(await tile.innerText()).replace(/\s*\n\s*/g, ' | ')} || pill ${await style(pill)}`);
        }
        show(`${email} tiles ${n}`, out);
        show(`${email} empty`, await page.getByText(/Hələ göl yoxdur/).count());
        show(`${email} overflow`, await overflow(page));
      });
      flush(email);
    }
  }

  if (part === 'am5') {
    const { page, flush } = await open(MOCK, user);
    const input = () => page.getByRole('textbox', { name: FUEL });
    await step('settings', async () => {
      await go(page, '/registry/config');
      const count = await input().count();
      show('fuel input', count ? await style(input()) : 'none');
      if (!count) {
        show('fuel text', await page.getByText(FUEL).locator('xpath=ancestor::div[2]').innerText().catch(() => 'none'));
        return;
      }
      for (const value of ['', 'abc', '-1', '2.5', '101', '2']) {
        await input().fill(value);
        await input().press('Enter');
        await page.waitForTimeout(500);
        const err = await input().getAttribute('aria-describedby');
        const msg = err ? await page.locator(`[id="${err}"]`).innerText().catch(() => '') : '';
        show(`typed '${value}'`, `invalid=${await input().getAttribute('aria-invalid')} msg=${msg} value=${await input().inputValue()}`);
      }
      await input().fill('7');
      await input().press('Escape');
      await page.waitForTimeout(400);
      show('Escape after 7', await input().inputValue());
      await input().fill('0');
      await input().press('Tab');
      await page.waitForTimeout(900);
      show('0 + Tab', `${await input().inputValue()} | ${JSON.stringify(await toasts(page))}`);
      await input().fill('2');
      await input().press('Enter');
      await page.waitForTimeout(900);
      show('restore 2', `${await input().inputValue()} | ${JSON.stringify(await toasts(page))}`);
      show('overflow', await overflow(page));
    });
    flush('settings');
    await step('alerts', async () => {
      await go(page, '/alerts');
      const chip = page.getByRole('button', { name: /^Texnika · \d+$/ });
      show('chip', (await chip.count()) ? await chip.first().innerText() : 'none');
      if (await chip.count()) {
        await chip.first().click();
        await page.waitForTimeout(700);
        show(
          'rows',
          await page.evaluate(() =>
            [...(document.querySelector('[aria-label="Siqnallar"]')?.querySelectorAll('li') ?? [])].map((li) =>
              li.innerText.split('\n').map((l) => l.trim()).filter(Boolean).join(' | ').slice(0, 200),
            ),
          ),
        );
      }
      show('overflow', await overflow(page));
    });
    flush('alerts');
  }

  if (part === 'roles') {
    const all = ['sahib@shoomla.az', 'muhasib@shoomla.az', 'menecer@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az', 'yeni@shoomla.az', 'sezon@shoomla.az', 'sezonbaxis@shoomla.az', 'teskilat@shoomla.az'];
    const users = user === 'a' ? all.slice(0, 5) : user === 'b' ? all.slice(5) : [user];
    for (const email of users) {
      const { page, flush } = await open(MOCK, email);
      await step(`${email}`, async () => {
        const r = {};
        await go(page, '/finance?tab=cash');
        r.path = new URL(page.url()).pathname;
        if (r.path.startsWith('/finance')) {
          r.today = (await todayRows(page).catch(() => [])).filter((x) => /qrafik|ay maaş/.test(x)).slice(0, 3);
          r.chips = await payables(page).catch((e) => `no payables: ${String(e).slice(0, 60)}`);
          r.cashOverflow = await overflow(page);
        }
        await go(page, '/orchards');
        r.landPath = new URL(page.url()).pathname;
        r.tiles = await page.locator('[data-lake-tile]').evaluateAll((l) => l.map((t) => t.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 160)));
        r.landOverflow = await overflow(page);
        await go(page, '/registry/config');
        r.cfgPath = new URL(page.url()).pathname;
        r.fuelInput = await page.getByRole('textbox', { name: FUEL }).count();
        r.fuelText = await page.getByText(FUEL).count();
        await go(page, '/alerts');
        r.alertsPath = new URL(page.url()).pathname;
        r.texnika = await page.getByRole('button', { name: /^Texnika · \d+$/ }).allInnerTexts().catch(() => []);
        r.alertsOverflow = await overflow(page);
        show(email, r);
      });
      flush(email);
      await page.context().close();
    }
  }

  if (part === 'norm') {
    const { page, flush } = await open(MOCK, user);
    await step('seed norm + inspection', async () =>
      show(
        'seed',
        await inMock(page, async (load) => {
          const { MACHINES } = await load('machinery');
          const mtz = MACHINES.find((m) => m.id === 'mc-f1-mtz82');
          const other = MACHINES.find((m) => m.farmId === 'f1' && m.id !== 'mc-f1-mtz82' && m.id !== 'mc-f1-sprayer' && !m.deletedAt);
          const day = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
          if (mtz) mtz.fuelNormMilli = 1000;
          if (other) other.inspectionDueOn = day;
          return `mtz ${mtz ? 'norm 1 L/h' : 'missing'}, ${other ? `${other.id} inspection ${day}` : 'no other'}`;
        }),
      ),
    );
    await step('alerts', async () => {
      await go(page, '/alerts');
      const chip = page.getByRole('button', { name: /^Texnika · \d+$/ });
      show('chip', await chip.first().innerText());
      await chip.first().click();
      await page.waitForTimeout(700);
      show('rows', await page.evaluate(() => [...(document.querySelector('[aria-label="Siqnallar"]')?.querySelectorAll('li') ?? [])].map((li) => li.innerText.split('\n').map((l) => l.trim()).filter(Boolean).join(' | ').slice(0, 200))));
      const first = page.locator('[aria-label="Siqnallar"] li').first();
      await first.click();
      await page.waitForTimeout(900);
      show('row click', new URL(page.url()).pathname + new URL(page.url()).search);
    });
    flush('alerts');
    await step('dashboard', async () => {
      await go(page, '/');
      show('dashboard path', new URL(page.url()).pathname);
      await page.getByText('Baxım vaxtı çatan texnika').first().waitFor({ timeout: 15000 });
      show('service tile', await page.getByText('Baxım vaxtı çatan texnika').first().locator('xpath=ancestor::*[self::a or self::button][1]').innerText().then((t) => t.replace(/\s*\n\s*/g, ' | ').slice(0, 160)).catch(() => 'none'));
    });
    flush('dashboard');
  }

  if (part === 'all') {
    for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az', 'muhasib@shoomla.az', 'teskilat@shoomla.az']) {
      const { page, flush } = await open(MOCK, email);
      await step(`${email} all`, async () => {
        const picked = await page.evaluate(async () => {
          const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /useFarmScopeStore\.ts/.test(n));
          if (!url) return 'store not listed';
          const { useFarmScopeStore } = await import(/* @vite-ignore */ url);
          useFarmScopeStore.getState().select('all');
          return useFarmScopeStore.getState().selection;
        });
        await page.waitForTimeout(800);
        const r = { picked, switcher: await page.locator('header').innerText().then((t) => t.split('\n').slice(0, 3).join(' | ')).catch(() => '') };
        await go(page, '/finance?tab=cash');
        r.chips = await payables(page).catch((e) => `no payables: ${String(e).slice(0, 60)}`);
        await go(page, '/orchards');
        r.tiles = await page.locator('[data-lake-tile]').evaluateAll((l) => l.map((t) => t.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 120)));
        await go(page, '/registry/config');
        r.fuelInput = await page.getByRole('textbox', { name: FUEL }).count();
        r.fuelRow = await page.getByText(FUEL).first().locator('xpath=ancestor::div[2]').innerText().then((t) => t.replace(/\s*\n\s*/g, ' | ').slice(0, 200)).catch(() => 'none');
        await go(page, '/alerts');
        r.texnika = await page.getByRole('button', { name: /^Texnika · \d+$/ }).allInnerTexts().catch(() => []);
        r.overflow = await overflow(page);
        show(email, r);
      });
      flush(email);
      await page.context().close();
    }
  }

  if (part === 'backend') {
    const { page, flush } = await open(REAL, 'sahib@shoomla.az', 1280);
    const pass = async (w) => {
      await page.setViewportSize({ width: w, height: 900 });
      await step(`${w} kassa`, async () => {
        await go(page, '/finance?tab=cash');
        show(`${w} today rows`, (await todayRows(page).catch(() => [])).slice(0, 4));
        show(`${w} chips`, await payables(page).catch((e) => String(e).slice(0, 80)));
        await go(page, '/finance?tab=cash');
        const voids = page.getByRole('button', { name: /ödənişini ləğv et$|ləğv et$/ });
        show(`${w} void buttons`, (await voids.evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')))).slice(0, 6));
        const inBtn = voids.first();
        if (await inBtn.count()) {
          await inBtn.click();
          await page.waitForTimeout(1500);
          const d = page.getByRole('dialog').last();
          show(`${w} void dialog`, [(await d.innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 300), await style(d)]);
          await page.keyboard.press('Escape');
          await page.waitForTimeout(400);
          if (await d.isVisible()) await d.getByRole('button', { name: /İmtina|Bağla/ }).first().click().catch(() => {});
        }
        show(`${w} overflow`, await overflow(page));
      });
      flush(`${w} kassa`);
      for (const [tab, re] of [['expenses', /^Məsrəf/], ['income', /^Gəlir/], ['capex', /^Sərmayə/], ['maya', /^Maya/]]) {
        await step(`${w} ${tab}`, async () => {
          let target = page.locator('button:visible, a:visible').filter({ hasText: re }).first();
          if (!(await target.count())) {
            await page.locator('nav button[aria-expanded="false"]').last().click().catch(() => {});
            await page.waitForTimeout(300);
            target = page.locator('button:visible, a:visible').filter({ hasText: re }).first();
          }
          await target.click();
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(1200);
          show(`${w} ${tab} old-name spans`, await page.locator('span').filter({ hasText: /qeyddə köhnə ad/ }).count());
          if (tab === 'maya') {
            const card = page.getByRole('heading', { name: /Xərc-izahat/ }).locator('xpath=ancestor::section[1]');
            const recs = card.locator('button').filter({ hasText: /₼/ });
            show(`${w} maya records`, (await recs.allInnerTexts().catch(() => [])).slice(0, 5).map((x) => x.replace(/\s*\n\s*/g, ' | ').slice(0, 120)));
            if (await recs.count()) {
              await recs.first().click();
              await page.waitForTimeout(600);
              const full = page.getByRole('dialog').last().getByRole('button', { name: 'Tam qeydə bax' });
              show(`${w} maya button`, (await full.count()) ? await style(full) : 'none');
              await page.keyboard.press('Escape');
            }
          }
          show(`${w} ${tab} overflow`, await overflow(page));
        });
        flush(`${w} ${tab}`);
      }
      await step(`${w} land`, async () => {
        await go(page, '/orchards');
        show(`${w} tiles`, await page.locator('[data-lake-tile]').evaluateAll((l) => l.map((t) => t.innerText.replace(/\s*\n\s*/g, ' | '))));
        show(`${w} lakes empty`, await page.getByText(/Hələ göl yoxdur/).count());
        show(`${w} overflow`, await overflow(page));
      });
      flush(`${w} land`);
      await step(`${w} settings`, async () => {
        await go(page, '/registry/config');
        const i = page.getByRole('textbox', { name: FUEL });
        show(`${w} fuel`, (await i.count()) ? `${await i.inputValue()} | ${await style(i)}` : 'none');
        show(`${w} overflow`, await overflow(page));
      });
      flush(`${w} settings`);
      await step(`${w} alerts`, async () => {
        await go(page, '/alerts');
        show(`${w} texnika`, await page.getByRole('button', { name: /^Texnika · \d+$/ }).allInnerTexts().catch(() => []));
        show(`${w} overflow`, await overflow(page));
      });
      flush(`${w} alerts`);
    };
    await pass(1280);
    await pass(390);
  }
  for (const c of contexts) await c.close().catch(() => {});
} finally {
  await browser.close();
}
