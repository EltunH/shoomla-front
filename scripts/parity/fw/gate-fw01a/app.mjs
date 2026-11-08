// Gate FW-01a (round 1), app side: Sahə işləri journal under «Bütün bağlar» (MSW seed).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw01a/app.mjs <mode> [width] [email]
//   mode main    : counter, rows, labels per orchard, kvartal options, every filter, search, empty state, layout
//   mode actions : detail / Tamamla / cancel on the Şamaxı row, real cancel + refresh, PHI resolve + refresh,
//                  «Yeni iş qeydi» orchard, farm switch back
//   mode roles   : switcher options, buttons and row actions for the given email
//   mode fail    : Şamaxı task-types answer 500 (then retry), and a slow Şamaxı catalogue
import { chromium, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';

const mode = process.argv[2] ?? 'main';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4] ?? 'sahib@shoomla.az';

export async function farm(p, name) {
  await p.locator('button[aria-label^="Bağ seçimi:"]').click();
  await p.waitForTimeout(300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await p.waitForTimeout(1200);
}

const card = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('section')].find((s) => /Sahə işləri jurnalı/.test(s.querySelector('h2')?.innerText ?? ''));
    if (!c) return { notice: document.querySelector('main')?.innerText.slice(0, 300) };
    const hdr = c.firstElementChild;
    const sels = [...hdr.querySelectorAll('select')];
    return {
      dates: [...hdr.querySelectorAll('input[type=date]')].map((i) => i.value),
      selects: sels.map((s) => s.value),
      kvOpts: [...(sels[0]?.options ?? [])].map((o) => `${o.text} = ${o.value}`),
      chips: [...hdr.querySelectorAll('span')].filter((s) => / qeyd$|tərsdir/.test(s.innerText.trim())).map((s) => s.innerText.trim()),
      rows: [...c.querySelectorAll('tbody tr')].map((r) => {
        const td = [...r.children];
        return `${td[0].innerText.replace(/\n/g, ' ')} | ${td[1].innerText} | ${td[2].innerText.replace(/\n/g, ' / ')} | ${td[3].innerText.replace(/\n/g, ' / ')} | ${td[6].innerText.replace(/\n/g, ' / ')} | acts: ${[...td[7].querySelectorAll('button')].map((b) => b.innerText.trim() || b.title).join(',')}`;
      }),
      empty: [...c.querySelectorAll('p')].map((x) => x.innerText).filter((t) => /qeyd yoxdur/.test(t)),
      emptyBtn: [...c.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Filtri təmizlə'),
    };
  });
const sel = (p, n) => p.locator('main section select').nth(n);
const dialog = (p) => p.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].map((d) => d.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 70)));
const clear = (p) => p.getByRole('button', { name: 'Təmizlə', exact: true }).click().then(() => p.waitForTimeout(700));

const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, email, '/field-work');
  await p.waitForTimeout(1000);

  if (mode === 'main') {
    const one = await card(p);
    show('M1 Quba default', { chips: one.chips, rows: one.rows.length });
    await farm(p, 'Şamaxı Bağı');
    const two = await card(p);
    show('M2 Şamaxı default', { chips: two.chips, rows: two.rows, kvOpts: two.kvOpts });
    await farm(p, 'Bütün bağlar');
    const a = await card(p);
    show('M3 all default', { dates: a.dates, chips: a.chips, rows: a.rows.length, notice: a.notice });
    show('M3b all default rows', a.rows);
    show('M4 kvartal options', a.kvOpts);
    await clear(p);
    const c = await card(p);
    show('M5 cleared', { chips: c.chips, rows: c.rows.length, order: c.rows.map((r) => r.split(' | ')[0]) });
    // every merged / single kvartal option
    for (const o of a.kvOpts) {
      const v = o.split(' = ')[1];
      if (!v) continue;
      await sel(p, 0).selectOption(v);
      await p.waitForTimeout(600);
      const k = await card(p);
      show(`M6 kvartal ${o}`, { chips: k.chips, parcels: [...new Set(k.rows.map((r) => r.split(' | ')[2]))] });
    }
    await sel(p, 0).selectOption('');
    for (const v of ['PENDING', 'COMPLETED', 'PARTIAL', 'BELOW_NORM', 'DOSE_DEVIATION', 'PHI', 'CANCELLED']) {
      await sel(p, 1).selectOption(v);
      await p.waitForTimeout(600);
      const k = await card(p);
      show(`M7 status ${v}`, { chips: k.chips, docs: k.rows.map((r) => r.split(' | ')[0]) });
    }
    await sel(p, 1).selectOption('');
    for (const v of ['GENERAL', 'IRRIGATION', 'SPRAY_FERT']) {
      await sel(p, 2).selectOption(v);
      await p.waitForTimeout(600);
      const k = await card(p);
      show(`M8 group ${v}`, { chips: k.chips, docs: k.rows.map((r) => r.split(' | ')[0]) });
    }
    await sel(p, 2).selectOption('');
    const q = p.locator('main section input[type=search]');
    for (const v of ['Sİ-01', 'sİ-01', 'si-01', 'SI-01', 'Vasif', 'Göylər', 'parsel', 'Topaz', 'ZZZQQQ']) {
      await q.fill(v);
      await p.waitForTimeout(400);
      const k = await card(p);
      show(`M9 search «${v}»`, { chips: k.chips, docs: k.rows.map((r) => r.split(' | ')[0]), empty: k.empty, emptyBtn: k.emptyBtn });
    }
    await p.getByRole('button', { name: 'Filtri təmizlə' }).click();
    await p.waitForTimeout(600);
    show('M10 after «Filtri təmizlə»', { chips: (await card(p)).chips, rows: (await card(p)).rows.length });
    const dates = p.locator('main section input[type=date]');
    await dates.nth(0).fill('2026-12-01');
    await dates.nth(1).fill('2026-01-01');
    await p.waitForTimeout(700);
    const r = await card(p);
    show('M11 reversed range', { chips: r.chips, rows: r.rows.length, empty: r.empty });
    await clear(p);
    show('M12 layout', await p.evaluate(() => {
      const t = document.querySelector('main section table');
      const sc = t.parentElement;
      const th = t.querySelector('th:last-child');
      const x0 = Math.round(th.getBoundingClientRect().x);
      sc.scrollLeft = 400;
      const x1 = Math.round(th.getBoundingClientRect().x);
      sc.scrollLeft = 0;
      return { scroller: Math.round(sc.getBoundingClientRect().width), table: Math.round(t.getBoundingClientRect().width), thX: [x0, x1], docW: document.documentElement.scrollWidth, vw: innerWidth };
    }));
  }

  if (mode === 'actions') {
    await farm(p, 'Bütün bağlar');
    await clear(p);
    const row = (doc) => p.locator('main tbody tr', { hasText: doc });
    show('A1 Şamaxı rows under all', (await card(p)).rows.filter((r) => /Sİ-013|Sİ-030/.test(r)));
    await row('Sİ-030').locator('td').first().click();
    await p.waitForTimeout(800);
    show('A2 detail Sİ-030 (Şamaxı)', await dialog(p));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
    await row('Sİ-013').getByRole('button', { name: 'Tamamla' }).click();
    await p.waitForTimeout(1500);
    show('A3 Tamamla Sİ-013 (Şamaxı)', await dialog(p));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(500);
    await row('Sİ-013').locator('button[title^="Səhər planını"]').click();
    await p.waitForTimeout(800);
    show('A4 cancel dialog Sİ-013', await dialog(p));
    const before = await card(p);
    await p.locator('[role="dialog"] textarea, [role="dialog"] input').first().fill('gate FW-01a ləğv');
    await p.locator('[role="dialog"]').getByRole('button', { name: /^Ləğv et$/ }).last().click();
    await p.waitForTimeout(1500);
    // a confirm step may follow (destructive rule)
    if (await p.locator('[role="dialog"]').count()) {
      show('A4b second step', await dialog(p));
      await p.locator('[role="dialog"]').last().getByRole('button', { name: /Ləğv et|Bəli|Təsdiq/ }).last().click().catch(() => {});
      await p.waitForTimeout(1500);
    }
    const after = await card(p);
    show('A5 after cancel', { before: before.chips, after: after.chips, row: after.rows.find((r) => /Sİ-013/.test(r)) });
    // PHI resolution on Sİ-027 (Quba) from the all-farms journal: does the row chip refresh?
    show('A6 Sİ-027 row before', after.rows.find((r) => /Sİ-027/.test(r)));
    await row('Sİ-027').locator('button[title="Ətraflı bax"]').click();
    await p.waitForTimeout(800);
    const resolve = p.locator('[role="dialog"]').getByRole('button', { name: /həll edildi/i }).first();
    if (await resolve.count()) {
      await resolve.click();
      await p.waitForTimeout(400);
      await p.locator('[role="dialog"] input').last().fill('gate FW-01a PHI');
      await p.locator('[role="dialog"]').getByRole('button', { name: /Təsdiq|Yadda saxla|həll edildi/i }).last().click();
      await p.waitForTimeout(1500);
      show('A7 detail after resolve', (await dialog(p)).flat().filter((t) => /PHI|həll/i.test(t)).slice(0, 6));
    } else show('A7 no resolve button', await dialog(p));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(1500);
    show('A8 Sİ-027 row after resolve (all farms)', (await card(p)).rows.find((r) => /Sİ-027/.test(r)));
    await farm(p, 'Quba Bağı');
    await clear(p);
    show('A9 Sİ-027 row in Quba journal', (await card(p)).rows.find((r) => /Sİ-027/.test(r)));
    await farm(p, 'Bütün bağlar');
    await clear(p);
    show('A10 Sİ-027 row back in all (remount)', (await card(p)).rows.find((r) => /Sİ-027/.test(r)));
    // «Yeni iş qeydi» under all farms
    await p.getByRole('button', { name: 'Yeni iş qeydi' }).click();
    await p.waitForTimeout(1200);
    show('A11 plan drawer «Bağ»', await p.evaluate(() => {
      const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
      const s = d?.querySelector('select');
      return s ? { value: s.options[s.selectedIndex]?.text, disabled: s.disabled, opts: [...s.options].map((o) => o.text) } : d?.innerText.slice(0, 300);
    }));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(500);
    // filters, then a switch back to one orchard
    await sel(p, 1).selectOption('COMPLETED');
    await p.waitForTimeout(600);
    show('A12 all + COMPLETED', (await card(p)).chips);
    await farm(p, 'Quba Bağı');
    const q = await card(p);
    show('A13 Quba after switch', { dates: q.dates, selects: q.selects, chips: q.chips });
  }

  if (mode === 'roles') {
    await p.locator('button[aria-label^="Bağ seçimi:"]').click().catch(() => {});
    await p.waitForTimeout(300);
    const items = await p.getByRole('menuitemradio').allInnerTexts().catch(() => []);
    show(`R1 ${email} switcher`, items.map((t) => t.replace(/\n/g, ' / ')));
    await p.keyboard.press('Escape');
    if (items.some((t) => t.startsWith('Bütün bağlar'))) {
      await farm(p, 'Bütün bağlar');
      await clear(p).catch(() => {});
    }
    show(`R2 ${email} page`, await p.evaluate(() => ({
      url: location.pathname,
      head: [...document.querySelectorAll('main button')].slice(0, 6).map((b) => b.innerText.trim()).filter(Boolean),
      banner: /yalnız baxışdır/.test(document.querySelector('main')?.innerText ?? ''),
    })));
    const c = await card(p);
    show(`R3 ${email} journal`, { chips: c.chips, rows: c.rows?.length, notice: c.notice, pending: c.rows?.filter((r) => /Gözləyir|gözləyir/.test(r)).slice(0, 3), sample: c.rows?.slice(0, 2) });
  }

  if (mode === 'fail' || mode === 'slow') {
    await p.evaluate(async (mode) => {
      const src = await (await fetch('/src/mocks/handlers/fieldWork.ts')).text();
      const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
      const { http, HttpResponse, delay } = await import(mswUrl);
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
      const { worker } = await import(new URL(url).pathname + new URL(url).search);
      window.__gateFail = true;
      worker.use(
        http.get('*/task-types', async ({ request }) => {
          if (new URL(request.url).searchParams.get('farmId') !== 'f2') return undefined;
          if (mode === 'slow') { await delay(4000); return undefined; }
          if (!window.__gateFail) return undefined;
          return HttpResponse.json({ error: { code: 'INTERNAL', message: 'gate' } }, { status: 500 });
        }),
      );
    }, mode);
    await p.locator('button[aria-label^="Bağ seçimi:"]').click();
    await p.waitForTimeout(300);
    await p.getByRole('menuitemradio', { name: /^Bütün bağlar/ }).click();
    await p.waitForTimeout(mode === 'slow' ? 1500 : 6000);
    show(`X1 ${mode} main`, await p.evaluate(() => {
      const m = document.querySelector('main');
      return { text: m.innerText.split('\n').filter(Boolean).slice(0, 14), skeleton: m.querySelectorAll('[class*="animate-pulse"]').length, alert: [...m.querySelectorAll('[role="alert"]')].map((a) => a.innerText) };
    }));
    if (mode === 'fail') {
      await p.evaluate(() => { window.__gateFail = false; });
      await p.getByRole('button', { name: /Yenidən|Təkrar/ }).first().click().catch((e) => show('X2 no retry', String(e).slice(0, 80)));
      await p.waitForTimeout(2500);
      const c = await card(p);
      show('X2 after retry', { chips: c.chips, rows: c.rows?.length, notice: c.notice });
    } else {
      await p.waitForTimeout(4000);
      const c = await card(p);
      show('X2 after slow load', { chips: c.chips, rows: c.rows?.length });
    }
  }
} finally {
  await browser.close();
}
