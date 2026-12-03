// Gate LG round 1: the checker's own live run of /audit on the app (mock 5173 or real backend 5180).
// Usage: timeout 280 node scripts/parity/gates/lg/r1-app.mjs <appUrl> <width> <part> [email]
//   part sahib: head, bar, table, modal, search, dates, paging, sort, export, a write in another module (mock only)
//   part roles: every demo role: nav item, page or refusal, rows, export type
//   part backend: read-only walk for one login (email arg), no write
// Read only, apart from the sign-in rows and one party the sahib part writes into the page's own mock db.
import { launch } from '../bg5/lock.mjs';

const APP = process.argv[2] ?? 'http://localhost:5173';
let width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'sahib';
const who = process.argv[5] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await launch();

async function step(tag, fn) {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0].slice(0, 300));
  }
}

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
  await context.addInitScript(() => performance.setResourceTimingBufferSize(10000));
  const page = await context.newPage();
  const log = { audit: [], bad: [], contract: [], errors: [] };
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text();
    if (text.includes('does not match the contract') || text.includes('ZodError') || text.includes('parse'))
      log.contract.push(text.split('\n')[0].slice(0, 300));
    else log.errors.push(text.split('\n')[0].slice(0, 200));
  });
  page.on('pageerror', (e) => log.errors.push(`pageerror ${String(e).slice(0, 200)}`));
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (u.pathname === '/v1/audit' || u.pathname.startsWith('/v1/exports')) {
      const j = await r.json().catch(() => null);
      const s = new URLSearchParams(u.search);
      const keys = [...new Set([...s.keys()])].join(',');
      log.audit.push(
        `${r.status()} ${u.pathname} keys=${keys} q=${s.get('q') ?? '-'} from=${s.get('from') ?? '-'} to=${s.get('to') ?? '-'} page=${s.get('page') ?? '-'} sort=${s.get('sort') ?? '-'}/${s.get('dir') ?? '-'} type=${s.get('type') ?? '-'} farmId=${s.get('farmId') ?? '-'} n=${j?.data?.length ?? j?.data?.rowCount ?? '-'} total=${j?.meta?.total ?? '-'} ${j?.error?.code ?? ''} ${j?.error?.message ? String(j.error.message).slice(0, 80) : ''}`,
      );
    } else if (r.status() >= 400) {
      log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
    }
  });
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  return { context, page, log };
}
const settle = async (p, ms = 700) => {
  await p.waitForLoadState('networkidle').catch(() => {});
  await wait(p, ms);
};
/** In-app navigation by the nav link (no reload: the real backend session survives). */
async function openAudit(p) {
  if (width < 820) {
    const menu = p.getByRole('button', { name: /menyu|menu/i }).first();
    if (await menu.isVisible().catch(() => false)) {
      await menu.click();
      await wait(p, 400);
    }
  }
  const link = p.getByRole('link', { name: 'Audit jurnalı' }).first();
  if (!(await link.isVisible().catch(() => false))) return false;
  await link.click();
  await settle(p, 900);
  return true;
}
const box = (loc) =>
  loc.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.x)},${Math.round(r.y)}`;
  });
const styles = (loc, keys) =>
  loc.evaluate((el, ks) => {
    const c = getComputedStyle(el);
    return ks.map((k) => `${k}=${c[k]}`).join(' ');
  }, keys);
const flush = (tag, log) => {
  show(`${tag} requests`, log.audit.splice(0));
  if (log.bad.length) show(`${tag} other 4xx/5xx`, log.bad.splice(0));
  if (log.contract.length) show(`${tag} CONTRACT`, log.contract.splice(0));
  if (log.errors.length) show(`${tag} console errors`, log.errors.splice(0).slice(0, 5));
};
const countText = (p) =>
  p.locator('main section span.tnum').first().innerText().catch(() => null);
const search = (p) => p.getByPlaceholder('jurnalda axtar — kim / modul / dəyişiklik…');
const dates = (p) => p.locator('main section input[type="date"]');
const moreBtn = (p) => p.locator('main button', { hasText: /^Daha \d+ göstər/ });
const rowsShown = (p) => p.locator('main tbody tr').count();
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth);
const dlg = (p) => p.locator('[role="dialog"]');

async function modalMeasure(p) {
  return p.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    if (!d) return null;
    const r = d.getBoundingClientRect();
    const c = getComputedStyle(d);
    let ov = d.parentElement;
    while (ov && getComputedStyle(ov).position !== 'fixed') ov = ov.parentElement;
    const ovs = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor.startsWith('rgba(15, 23, 42'));
    const title = [...d.querySelectorAll('*')].find((e) => e.childElementCount === 0 && e.textContent.trim() === 'Audit qeydinin təfsilatı');
    const tr = title?.getBoundingClientRect();
    const tc = title && getComputedStyle(title);
    const x = d.querySelector('button');
    const xr = x?.getBoundingClientRect();
    const heads = [...d.querySelectorAll('h3')].map((h) => { const b = h.getBoundingClientRect(); return `${h.textContent.trim()} ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; });
    const ovc = ovs.map((o) => `z=${getComputedStyle(o).zIndex} bg=${getComputedStyle(o).backgroundColor} pad=${getComputedStyle(o).padding}`);
    return {
      card: `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.x)},${Math.round(r.y)} padding=${c.padding} r=${c.borderRadius} maxH=${c.maxHeight} overflowY=${c.overflowY}`,
      overlays: ovc,
      title: tr ? `${Math.round(tr.x)},${Math.round(tr.y)} ${tc.fontSize} ${tc.fontWeight} ${tc.color}` : null,
      x: xr ? `${Math.round(xr.x)},${Math.round(xr.y)} ${Math.round(xr.width)}x${Math.round(xr.height)} ${x.getAttribute('aria-label')}` : null,
      heads,
      lines: d.innerText.split('\n').filter(Boolean).slice(0, 22),
    };
  });
}
const focused = (p) =>
  p.evaluate(() => {
    const a = document.activeElement;
    if (!a || a === document.body) return 'body';
    return `${a.tagName.toLowerCase()}|${(a.getAttribute('aria-label') || a.getAttribute('title') || a.innerText || '').trim().slice(0, 30)}|inDialog=${!!a.closest('[role="dialog"]')}`;
  });

async function sahib(email, isBackend) {
  const { page: p, log } = await openAs(email);
  flush('login', log);
  await step('H', async () => {
    const ok = await openAudit(p);
    show('H nav opened', { ok, path: new URL(p.url()).pathname });
    show('H count', await countText(p));
    show('H dates', [await dates(p).nth(0).inputValue(), await dates(p).nth(1).inputValue()]);
    show('H boxes', {
      title: await box(p.locator('main h1').first()),
      export: await box(p.locator('main button', { hasText: 'İxrac' }).first()),
      card: await box(p.locator('main section').first()),
      search: await box(search(p)),
      from: await box(dates(p).nth(0)),
      to: await box(dates(p).nth(1)),
      count: await box(p.locator('main section span.tnum').first()),
      clear: await box(p.locator('main section button', { hasText: 'Təmizlə' })),
      docW: await overflow(p),
    });
    show('H th', await p.locator('main thead th').evaluateAll((ths) => ths.map((t) => `${t.innerText.trim()} ${Math.round(t.getBoundingClientRect().width)} ${t.getAttribute('aria-sort') ?? ''}`)));
    const tr = p.locator('main tbody tr').first();
    show('H row1', {
      box: await box(tr),
      text: (await tr.innerText()).replace(/\s+/g, ' ').slice(0, 160),
      badge: await styles(tr.locator('td').nth(3).locator('span'), ['backgroundColor', 'color', 'fontSize', 'padding', 'borderRadius']),
      bax: await box(tr.locator('button')),
    });
    show('H rows', await rowsShown(p));
    show('H more', (await moreBtn(p).count()) ? `${await moreBtn(p).innerText()} ${await box(moreBtn(p))}` : 'none');
    flush('H', log);
  });

  await step('M modal', async () => {
    const tr = p.locator('main tbody tr').first();
    const bax = tr.locator('button');
    await bax.focus();
    await p.keyboard.press('Enter');
    await wait(p, 600);
    show('M dialogs after Enter', await dlg(p).count());
    show('M focus after open', await focused(p));
    show('M measure', await modalMeasure(p));
    await p.keyboard.press('Escape');
    await wait(p, 300);
    show('M after Escape', await dlg(p).count());
    await p.mouse.click(5, 450);
    await wait(p, 300);
    show('M after outside click', await dlg(p).count());
    const walk = [];
    for (let i = 0; i < 3; i += 1) {
      await p.keyboard.press('Tab');
      walk.push(await focused(p));
    }
    show('M Tab walk', walk);
    show('M body lock', await p.evaluate(() => `${getComputedStyle(document.body).overflow} ${document.body.style.pointerEvents}`));
    await dlg(p).getByRole('button').first().click();
    await wait(p, 500);
    show('M after ×', await dlg(p).count());
    show('M focus after close', await focused(p));
    // Row click, double click.
    await tr.locator('td').nth(2).dblclick();
    await wait(p, 600);
    show('M dialogs after row double click', await dlg(p).count());
    await dlg(p).getByRole('button').first().click();
    await wait(p, 400);
    flush('M', log);
  });

  await step('Q search', async () => {
    await search(p).click();
    await search(p).pressSequentially('ab', { delay: 60 });
    await wait(p, 800);
    show('Q «ab» hint', await p.locator('#audit-search-hint').innerText().catch(() => 'none'));
    await search(p).fill('');
    await wait(p, 500);
    flush('Q ab', log);
    await search(p).pressSequentially('logi', { delay: 80 });
    await wait(p, 1200);
    show('Q «logi» count', await countText(p));
    show('Q «logi» rows', await rowsShown(p));
    flush('Q logi (expect one q=logi read)', log);
    await search(p).fill('x'.repeat(101));
    show('Q 101 → length', (await search(p).inputValue()).length);
    await search(p).fill('   ');
    await wait(p, 700);
    show('Q blanks hint', await p.locator('#audit-search-hint').count());
    await p.locator('main section button', { hasText: 'Təmizlə' }).click();
    await settle(p);
    show('Q after Təmizlə', { value: await search(p).inputValue(), count: await countText(p) });
    flush('Q rest', log);
  });

  await step('D dates', async () => {
    const [from0, to0] = [await dates(p).nth(0).inputValue(), await dates(p).nth(1).inputValue()];
    const next = (() => {
      const d = new Date(`${to0}T12:00:00`);
      d.setDate(d.getDate() + 1);
      return d.toISOString().slice(0, 10);
    })();
    await dates(p).nth(0).fill(next);
    await settle(p);
    show('D reversed', {
      badge: await p.locator('main section', { hasText: 'Aralıq tərsdir' }).count(),
      count: await countText(p),
      empty: await p.locator('main', { hasText: 'Seçilmiş aralıqda qeyd yoxdur' }).count(),
      badgeStyle: await styles(p.locator('main section span', { hasText: 'Aralıq tərsdir' }).first(), ['backgroundColor', 'color', 'borderTopColor', 'fontSize', 'fontWeight', 'padding', 'borderRadius']),
    });
    flush('D reversed (expect none)', log);
    await dates(p).nth(0).fill('');
    await settle(p);
    show('D from cleared', [await dates(p).nth(0).inputValue(), from0]);
    await dates(p).nth(1).fill('');
    await settle(p);
    show('D to cleared', [await dates(p).nth(1).inputValue(), to0]);
    await dates(p).nth(0).fill('2026-01-01');
    await settle(p, 1000);
    show('D wide count', await countText(p));
    flush('D', log);
  });

  await step('P paging', async () => {
    show('P before', { rows: await rowsShown(p), more: (await moreBtn(p).count()) ? await moreBtn(p).innerText() : 'none', count: await countText(p) });
    if (!(await moreBtn(p).count())) return;
    show('P more style', await styles(moreBtn(p), ['fontSize', 'fontWeight', 'color', 'padding', 'borderRadius', 'minHeight', 'borderTopColor']));
    show('P more box', await box(moreBtn(p)));
    // Double click: two clicks on the same element, 60 ms apart.
    await moreBtn(p).dblclick({ position: { x: 20, y: 10 } });
    await settle(p, 1000);
    show('P after double click', { rows: await rowsShown(p), dialogs: await dlg(p).count(), more: (await moreBtn(p).count()) ? await moreBtn(p).innerText() : 'none', count: await countText(p) });
    if (await dlg(p).count()) {
      await dlg(p).getByRole('button').first().click();
      await wait(p, 300);
    }
    flush('P', log);
  });

  await step('S sort', async () => {
    await p.locator('main thead th button').first().click();
    await settle(p, 900);
    show('S after Kim', {
      th: await p.locator('main thead th').first().innerText(),
      aria: await p.locator('main thead th').first().getAttribute('aria-sort'),
      rows: await rowsShown(p),
      error: await p.locator('main [role="alert"]').count(),
      thead: await p.locator('main thead').count(),
    });
    flush('S Kim', log);
    await p.locator('main thead th').nth(4).click();
    await settle(p, 400);
    flush('S «Köhnə → Yeni» click (expect none)', log);
  });

  if (!isBackend) {
    await step('W write in another module', async () => {
      // Leave the sort: Təmizlə keeps it, so re-open the page by the nav.
      const before = await countText(p);
      const res = await p.evaluate(async () => {
        const names = performance.getEntriesByType('resource').map((e) => e.name);
        const apiUrl = names.find((x) => /\/src\/shared\/api\/apiClient\.ts(\?|$)/.test(x));
        const fixUrl = names.find((x) => /\/src\/mocks\/fixtures\.ts(\?|$)/.test(x));
        if (!apiUrl || !fixUrl) return { error: 'module url', apiUrl, fixUrl };
        const { apiCommand } = await import(apiUrl);
        const { USERS } = await import(fixUrl);
        const user = USERS.find((u) => u.email === 'sahib@shoomla.az');
        await apiCommand('/parties', { method: 'POST', body: { clientUuid: crypto.randomUUID(), farmId: user.farms[0].id, type: 'SUPPLIER', name: 'Gate LG tədarükçü' } });
        return { farm: user.farms[0].name };
      });
      show('W party POST', res);
      await openAudit(p).catch(() => false);
      await p.locator('main section button', { hasText: 'Təmizlə' }).click();
      await settle(p, 900);
      await search(p).fill('Gate LG');
      await settle(p, 1200);
      show('W count before / after', [before, await countText(p)]);
      show('W row', (await p.locator('main tbody tr').first().innerText().catch(() => 'none')).replace(/\s+/g, ' ').slice(0, 200));
      await search(p).fill('');
      await settle(p);
      flush('W', log);
    });
  }

  await step('X export', async () => {
    await search(p).fill('logi');
    await settle(p, 1000);
    const pageCount = await countText(p);
    await p.locator('main button', { hasText: 'İxrac' }).first().click();
    await wait(p, 700);
    const sel = p.locator('select:visible').filter({ has: p.locator('option[value="audit"]') });
    show('X type before', (await sel.count()) ? await sel.inputValue() : 'no audit option');
    if (!(await sel.count())) return;
    await sel.selectOption('audit');
    await settle(p, 900);
    const drawer = p.locator('[role="dialog"]').last();
    show('X hint', { pageCount, drawer: (await drawer.innerText()).split('\n').filter(Boolean).slice(0, 8) });
    const btn = drawer.getByRole('button', { name: /İxrac et/ });
    const dl = p.waitForEvent('download', { timeout: 8000 }).catch(() => null);
    await btn.dblclick();
    const file = await dl;
    await settle(p, 900);
    show('X download', file ? file.suggestedFilename() : 'none');
    if (file) {
      const path = await file.path();
      const { readFileSync } = await import('node:fs');
      const text = readFileSync(path, 'utf8');
      show('X file head', { bom: text.charCodeAt(0) === 0xfeff, crlf: text.includes('\r\n'), lines: text.split('\r\n').length, first: text.split('\r\n').slice(0, 3) });
    }
    show('X toast', await p.locator('[data-toast]').allInnerTexts().catch(() => []));
    show('X drawer open', await p.locator('[role="dialog"]').count());
    flush('X (expect one file request)', log);
    await search(p).fill('');
    await settle(p, 900);
    show('X newest row', (await p.locator('main tbody tr').first().innerText().catch(() => 'none')).replace(/\s+/g, ' ').slice(0, 200));
    flush('X after', log);
  });
  show('END docW', await overflow(p));
  if (!isBackend) return;
  // The same session at 390: leave the page and come back by the nav (no reload), then the head, table and modal.
  await step('N 390', async () => {
    width = 390;
    await p.setViewportSize({ width: 390, height: 900 });
    await wait(p, 500);
    const menu = p.getByRole('button', { name: /menyu|menu/i }).first();
    if (await menu.isVisible().catch(() => false)) {
      await menu.click();
      await wait(p, 400);
    }
    await p.getByRole('link', { name: 'İdarə paneli' }).first().click().catch(() => {});
    await settle(p, 900);
    show('N path after leaving', new URL(p.url()).pathname);
    show('N opened', await openAudit(p));
    show('N count', await countText(p));
    show('N boxes', {
      export: await box(p.locator('main button', { hasText: 'İxrac' }).first()),
      card: await box(p.locator('main section').first()),
      search: await box(search(p)),
      from: await box(dates(p).nth(0)),
      to: await box(dates(p).nth(1)),
      docW: await overflow(p),
      thead: await p.locator('main thead').count(),
      rows: await rowsShown(p),
    });
    if (await rowsShown(p)) {
      await p.locator('main tbody tr').first().locator('button').click();
      await wait(p, 600);
      show('N modal', await modalMeasure(p));
      await dlg(p).getByRole('button').first().click();
      await wait(p, 400);
      show('N focus after close', await focused(p));
    }
    flush('N', log);
  });
}

async function roles() {
  for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az', 'teskilat@shoomla.az', 'yeni@shoomla.az', 'bos@shoomla.az']) {
    await step(`R ${email}`, async () => {
      const { context, page: p, log } = await openAs(email);
      log.audit.length = 0;
      const nav = await p.getByRole('link', { name: 'Audit jurnalı' }).count();
      let res = { nav };
      if (nav) {
        await openAudit(p);
        res = { ...res, path: new URL(p.url()).pathname, count: await countText(p), rows: await rowsShown(p), empty: await p.locator('main', { hasText: 'Seçilmiş aralıqda qeyd yoxdur' }).count(), banner: await p.locator('main', { hasText: 'yalnız baxış' }).count() };
        await dates(p).nth(0).fill('2026-01-01');
        await settle(p, 900);
        res.wideCount = await countText(p);
        res.modules = [...new Set(await p.locator('main tbody tr td:nth-child(3)').allInnerTexts())];
        await p.locator('main button', { hasText: 'İxrac' }).first().click();
        await wait(p, 700);
        res.auditType = await p.locator('select:visible option[value="audit"]').count();
        if (res.auditType) {
          await p.locator('select:visible').filter({ has: p.locator('option[value="audit"]') }).selectOption('audit');
          await settle(p, 800);
          res.hint = (await p.locator('[role="dialog"]').last().innerText()).split('\n').find((l) => l.includes('sətir')) ?? null;
        }
      } else {
        await p.evaluate(() => {
          window.history.pushState({}, '', '/audit');
          window.dispatchEvent(new PopStateEvent('popstate'));
        });
        await settle(p, 900);
        res = { ...res, typedPath: new URL(p.url()).pathname, toast: await p.locator('[data-toast]').allInnerTexts().catch(() => []) };
      }
      show(`R ${email}`, res);
      flush(`R ${email}`, log);
      await context.close();
    });
  }
}

try {
  if (part === 'sahib') await sahib('sahib@shoomla.az', false);
  if (part === 'roles') await roles();
  if (part === 'backend') await sahib(who, true);
} finally {
  await browser.close();
}
