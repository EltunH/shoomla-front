// DS group gate, round 2 (checker): live re-check of the round 1 fixes G-2, G-7, G-8. Read only (the mock `db` is
// changed in the page's own memory for G-7, nothing is written to a server).
// Usage: timeout 280 node scripts/parity/gates/ds/R2-app.mjs <appUrl> <width> <part>
//   part kassa  - G-2 on Sahib (Quba, «Bütün bağlar"), mouse and Enter, chips, reload, signal cards, DS3 card, alerts
//   part roles  - G-2 for Mühasib and Viewer (mock)
//   part recent - G-8 rows for sezon@ / teskilat@, G-7 with an archived kvartal (mock db changed in memory)
//   part seed   - G-8 the two seed lines' fields in the live mock db, and sezon@'s other screens
import { launch } from '../bg5/lock.mjs';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'kassa';
const isMock = APP.includes('5173');
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0].slice(0, 300));
  }
};
const money = (text) => {
  if (!text) return null;
  const clean = text.replace(/[\s  ]/g, '').replace('−', '-').replace(/[^\d,.-]/g, '').replace(',', '.');
  return clean === '' ? null : Number(clean);
};

const browser = await launch();
try {
  async function openAs(email) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    const log = { bad: [], errors: [], reads: [] };
    page.on('console', (m) => {
      if (m.type() === 'error') log.errors.push(m.text().split('\n')[0].slice(0, 240));
    });
    page.on('request', (r) => {
      const u = new URL(r.url());
      if (u.pathname.startsWith('/v1/')) log.reads.push(`${r.method()} ${u.pathname}${u.search}`);
    });
    page.on('response', (r) => {
      const u = new URL(r.url());
      if (u.pathname.startsWith('/v1/') && r.status() >= 400)
        log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search}`);
    });
    await page.goto(`${APP}/login`);
    await page.getByLabel('E-poçt').fill(email);
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
    await page.waitForLoadState('networkidle');
    await wait(page, 900);
    return { context, page, log };
  }
  const pickFarm = async (p, name) => {
    await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
    await p.getByRole('menuitemradio', { name: new RegExp(name) }).click();
    await p.waitForLoadState('networkidle');
    await wait(p, 900);
  };
  const here = (p) => `${new URL(p.url()).pathname}${decodeURIComponent(new URL(p.url()).search)}`;
  const go = async (p, to) => {
    await p.evaluate((path) => {
      window.history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, to);
    await p.waitForLoadState('networkidle');
    await wait(p, 1200);
  };
  const s1 = (p) =>
    p.evaluate(() => {
      const link = [...document.querySelectorAll('main section[aria-label="Siqnallar"] a')].find((a) =>
        a.querySelector('[data-label]')?.textContent.startsWith('İşçilərə borc'),
      );
      return link ? link.querySelector('[data-value]')?.textContent.replace(/[\s  ]+/g, ' ') : null;
    });
  // «Verəcək — kənar»: every aria-pressed chip, the rows as «name | type | amount», and the empty text.
  const payables = (p) =>
    p.evaluate(() => {
      const head = [...document.querySelectorAll('main h3')].find((h) => h.textContent.startsWith('Verəcək — kənar'));
      const section = head?.closest('section');
      if (!section) return null;
      const chips = [...section.querySelectorAll('button[aria-pressed]')].map(
        (b) => `${b.textContent.trim()}${b.getAttribute('aria-pressed') === 'true' ? ' [on]' : ''}`,
      );
      const rows = [...section.querySelectorAll('div.border-t')]
        .filter((row) => row.querySelector('.text-body'))
        .map((row) => {
          const name = row.querySelector('.text-body')?.childNodes[0]?.textContent?.trim() ?? '';
          const type = row.querySelector('span.inline-block')?.textContent?.trim() ?? '';
          const amount = row.querySelector('span.tnum.flex-none')?.textContent?.replace(/[\s  ]+/g, ' ').trim() ?? '';
          return `${name} | ${type} | ${amount}`;
        });
      const empty = section.querySelector('p')?.textContent?.trim() ?? null;
      return { chips, rows, empty };
    });
  const sumRows = (list, types) =>
    list?.rows
      .filter((r) => !types || types.includes(r.split(' | ')[1]))
      .reduce((s, r) => s + (money(r.split(' | ')[2]) ?? 0), 0);
  const round = (n) => (n === null || n === undefined ? n : Math.round(n * 100) / 100);

  async function s1Check(page, tag, how) {
    await go(page, '/');
    const value = await s1(page);
    show(`${tag} S1 value`, value);
    const link = page.locator('main section[aria-label="Siqnallar"] a', { hasText: 'İşçilərə borc' });
    if (how === 'enter') {
      await link.focus();
      await page.keyboard.press('Enter');
    } else await link.click();
    await page.waitForLoadState('networkidle');
    await wait(page, 1400);
    show(`${tag} S1 ${how} url`, here(page));
    const list = await payables(page);
    show(`${tag} S1 ${how} list`, list);
    const sig = money((value ?? '').split('·')[0]);
    show(`${tag} S1 ${how} sum rows = signal`, `${round(sumRows(list))} vs ${sig} -> ${round(sumRows(list)) === sig ? 'equal' : 'DIFFERENT'}`);
    return list;
  }

  async function chip(page, tag, name) {
    const sec = page.locator('main section', { has: page.getByRole('heading', { name: /^Verəcək — kənar/ }) });
    await sec.getByRole('button', { name, exact: true }).click();
    await wait(page, 700);
    const list = await payables(page);
    show(`${tag} chip ${name} url`, here(page));
    show(`${tag} chip ${name} list`, list);
    return list;
  }

  if (part === 'kassa') {
    const runs = isMock ? [['sahib@shoomla.az', null], ['sahib@shoomla.az', 'Bütün bağlar']] : [['sahib@shoomla.az', null], ['baxis@shoomla.az', null]];
    for (const [email, farm] of runs) {
      const tag = `K ${email.split('@')[0]} ${farm ?? 'default'}`;
      const { context, page, log } = await openAs(email);
      await step(`${tag}`, async () => {
        if (farm) await pickFarm(page, farm);
        const full = await s1Check(page, tag, 'click');
        // The whole Verəcək list after «Hamısı», to see every type behind the signal.
        const all = await chip(page, tag, 'Hamısı');
        const types = [...new Set((all?.rows ?? []).map((r) => r.split(' | ')[1]))];
        show(`${tag} types in Hamısı`, types);
        show(`${tag} Hamısı sum İşçi + İşçi / briqada`, round(sumRows(all, ['İşçi', 'İşçi / briqada'])));
        show(`${tag} link rows count vs Hamısı İşçi+briqada count`, `${full?.rows.length} vs ${(all?.rows ?? []).filter((r) => ['İşçi', 'İşçi / briqada'].includes(r.split(' | ')[1])).length}`);
        await s1Check(page, tag, 'enter');
        if (isMock) {
          await page.reload();
          await page.waitForLoadState('networkidle');
          await wait(page, 1400);
          show(`${tag} reload url`, here(page));
          show(`${tag} reload chips`, (await payables(page))?.chips);
        }
        for (const name of ['İşçi / briqada', 'İşçi', 'Hamısı']) {
          await step(`${tag} chip ${name}`, async () => {
            await go(page, '/finance?tab=cash&section=payable&type=EMPLOYEE,WORKER');
            await chip(page, tag, name);
          });
        }
        // A second pick after the first: one type, the URL stays without `type`.
        await step(`${tag} two picks`, async () => {
          await go(page, '/finance?tab=cash&section=payable&type=EMPLOYEE,WORKER');
          await chip(page, `${tag} pick1`, 'İşçi');
          await chip(page, `${tag} pick2`, 'İşçi / briqada');
        });
        // Edge URLs: an unknown value with a known one, an empty value, a single type.
        for (const q of ['type=FOO,WORKER', 'type=', 'type=SUPPLIER', 'type=WORKER,WORKER']) {
          await step(`${tag} edge ${q}`, async () => {
            await go(page, '/');
            await go(page, `/finance?tab=cash&section=payable&${q}`);
            const l = await payables(page);
            show(`${tag} edge ${q} chips`, l?.chips);
            show(`${tag} edge ${q} rows`, l?.rows.length);
          });
        }
        // The section cards «Alacaq — kənar» / «Verəcək — kənar» after a typed link.
        await step(`${tag} section cards`, async () => {
          await go(page, '/');
          await go(page, '/finance?tab=cash&section=payable&type=EMPLOYEE,WORKER');
          await page.getByRole('button', { name: /^Alacaq — kənar/ }).click();
          await wait(page, 800);
          show(`${tag} Alacaq card url`, here(page));
          const rec = await page.evaluate(() => {
            const head = [...document.querySelectorAll('main h3')].find((h) => h.textContent.startsWith('Alacaq — kənar'));
            const section = head?.closest('section');
            return section
              ? [...section.querySelectorAll('button[aria-pressed]')].map(
                  (b) => `${b.textContent.trim()}${b.getAttribute('aria-pressed') === 'true' ? ' [on]' : ''}`,
                )
              : null;
          });
          show(`${tag} Alacaq chips`, rec);
          await page.getByRole('button', { name: /^Verəcək — kənar/ }).click();
          await wait(page, 900);
          show(`${tag} Verəcək card url`, here(page));
          show(`${tag} Verəcək card chips`, (await payables(page))?.chips);
        });
        await step(`${tag} DS3 Verəcək card`, async () => {
          await go(page, '/');
          await page.locator('main a', { hasText: /^Verəcək/ }).first().click();
          await page.waitForLoadState('networkidle');
          await wait(page, 1200);
          show(`${tag} DS3 Verəcək url`, here(page));
          show(`${tag} DS3 Verəcək chips`, (await payables(page))?.chips);
        });
        await step(`${tag} alerts finance rows`, async () => {
          await go(page, '/alerts');
          const rows = await page.evaluate(() =>
            [...document.querySelectorAll('main button, main a')]
              .map((b) => b.textContent.replace(/\s+/g, ' ').trim())
              .filter((t) => /borc|ödəniş|verəcək|alacaq/i.test(t))
              .slice(0, 8),
          );
          show(`${tag} alerts finance-like rows`, rows);
          const target = page.locator('main button, main a').filter({ hasText: /verəcək:/i }).first();
          if ((await target.count()) > 0) {
            await target.click();
            await page.waitForLoadState('networkidle');
            await wait(page, 1200);
            show(`${tag} alert click url`, here(page));
            show(`${tag} alert click chips`, (await payables(page))?.chips ?? 'no payables section');
          }
        });
      });
      show(`${tag} overflow`, await page.evaluate(() => `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`));
      show(`${tag} bad`, log.bad);
      show(`${tag} console errors`, log.errors);
      await context.close();
    }
  }

  if (part === 'roles') {
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az', 'menecer@shoomla.az']) {
      const tag = `R ${email.split('@')[0]}`;
      const { context, page, log } = await openAs(email);
      await step(tag, async () => {
        await s1Check(page, tag, 'click');
        await chip(page, tag, 'İşçi');
      });
      show(`${tag} bad`, log.bad);
      show(`${tag} console errors`, log.errors);
      await context.close();
    }
  }

  const recentRows = (p) =>
    p.evaluate(() =>
      [...document.querySelectorAll('[data-recent-row]')].map((row) =>
        [...row.querySelectorAll('td')].map((td) => td.textContent.trim()).join(' | '),
      ),
    );
  const pills = (p) =>
    p.evaluate(() =>
      [...document.querySelectorAll('[data-recent-row] td:last-child span')].map((s) => {
        const cs = getComputedStyle(s);
        return `${s.textContent.trim()} ${cs.backgroundColor} ${cs.color}`;
      }),
    );
  const yieldRows = (p) =>
    p.evaluate(() =>
      [...document.querySelectorAll('[data-yield-row]')].map(
        (row) => `${row.querySelector('[data-name]')?.textContent} ${row.querySelector('[data-figure]')?.textContent}`,
      ),
    );

  if (part === 'recent' || part === 'g7') {
    for (const [email, farms] of part === 'g7' ? [] : [
      ['sezon@shoomla.az', ['default', 'Böyük Bağ']],
      ['teskilat@shoomla.az', ['Bütün bağlar', 'Sezon Bağı']],
      ['sezonbaxis@shoomla.az', ['default']],
    ]) {
      const { context, page, log } = await openAs(email);
      for (const farm of farms) {
        await step(`RC ${email} ${farm}`, async () => {
          if (farm !== 'default') await pickFarm(page, farm);
          await go(page, '/');
          show(`RC ${email.split('@')[0]} ${farm} recent`, await recentRows(page));
          show(`RC ${email.split('@')[0]} ${farm} pills`, await pills(page));
          show(`RC ${email.split('@')[0]} ${farm} yield`, await yieldRows(page));
        });
      }
      show(`RC ${email} overflow`, await page.evaluate(() => `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`));
      show(`RC ${email} bad`, log.bad);
      show(`RC ${email} console errors`, log.errors);
      await context.close();
    }
    if (isMock) {
      // G-7: archive the kvartal of Sahib's first recent row in the page's mock db; the row keeps its label.
      const { context, page, log } = await openAs('sahib@shoomla.az');
      await step('G7', async () => {
        await go(page, '/');
        const before = await recentRows(page);
        show('G7 before', before);
        const res = await page.evaluate(async () => {
          const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n));
          if (!url) return 'db module not found';
          const { db } = await import(url);
          const rows = db.workEntries.filter((e) => e.farmId === 'f1').toSorted((a, b) => (b.businessDate + b.docNo).localeCompare(a.businessDate + a.docNo));
          const parcel = db.parcels.find((p) => p.id === rows[0]?.parcelId);
          if (!parcel) return 'no parcel';
          parcel.status = 'ARCHIVED';
          return `archived ${parcel.id} (position ${parcel.position}) of ${rows[0].docNo}`;
        });
        show('G7 change', res);
        const seen = [];
        page.on('response', async (r) => {
          const u = new URL(r.url());
          if (u.pathname !== '/v1/parcels') return;
          try {
            const body = await r.json();
            const rows = body.items ?? body.data ?? body;
            const hit = Array.isArray(rows) ? rows.find((row) => row.id === 'f1k1') : null;
            if (hit) seen.push(`${u.search} f1k1 status ${hit.status}`);
          } catch {
            /* not JSON */
          }
        });
        const landBefore = log.reads.filter((r) => r.includes('/parcels')).length;
        // The land list is cached 30 s (`STALE_MS`, queryClient.ts): wait past it so the next mount reads it again.
        await wait(page, 32000);
        await go(page, '/orchards');
        await go(page, '/');
        await wait(page, 800);
        show('G7 after', await recentRows(page));
        const landReads = log.reads.filter((r) => r.includes('/parcels')).slice(landBefore);
        show('G7 parcel reads after change (orchards + home)', landReads);
        show('G7 f1k1 in /v1/parcels answers', seen);
      });
      show('G7 bad', log.bad);
      show('G7 console errors', log.errors);
      await context.close();
    }
  }

  if (part === 'seed') {
    const { context, page, log } = await openAs('sezon@shoomla.az');
    await step('SEED fields', async () => {
      const res = await page.evaluate(async () => {
        const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n));
        if (!url) return 'db module not found';
        const { db } = await import(url);
        const rows = db.workEntries.filter((e) => ['we-s4-1', 'we-s4-2'].includes(e.id));
        const pick = (e) => ({
          id: e.id, docNo: e.docNo, status: e.status, farmId: e.farmId, parcelId: e.parcelId, taskName: e.taskName,
          crew: e.crew.length, staff: e.staffIds.length, harvest: e.harvest.length, materials: e.materials.length,
          attendees: e.attendeeIds.length, wageStatus: e.wageStatus, wageTotal: e.wageTotal, wageDocNo: e.wageDocNo,
          finance: e.financeRecords.length, machine: e.machineId, water: e.water, responsible: e.responsibleName,
          actualMilli: e.actualMilli, cancelReason: e.cancelReason,
        });
        const f4Lines = db.workEntries.filter((e) => e.farmId === 'f4' || e.farmId === 'f5').map((e) => e.id);
        const finRefs = (db.financeEvents ?? []).filter((e) => JSON.stringify(e).includes('we-s4-')).length;
        return { rows: rows.map(pick), f4f5Lines: f4Lines, financeEventsReferencing: finRefs };
      });
      show('SEED db', res);
    });
    // Other screens of sezon@ «Sezon Bağı»: journal, tabel, wages (Məsrəf), Maya, stock: what they show now.
    const screens = [
      ['journal', '/field-work'],
      ['tabel', '/field-work?tab=attendance'],
      ['finance opex', '/finance?tab=opex'],
      ['finance maya', '/finance?tab=cost-price'],
      ['stock', '/stock'],
    ];
    for (const [name, path] of screens) {
      await step(`SEED ${name}`, async () => {
        await go(page, path);
        const text = await page.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ').slice(0, 900));
        show(`SEED ${name} url`, here(page));
        show(`SEED ${name} text`, text);
      });
    }
    show('SEED bad', log.bad);
    show('SEED console errors', log.errors);
    await context.close();
  }
} finally {
  await browser.close();
}
