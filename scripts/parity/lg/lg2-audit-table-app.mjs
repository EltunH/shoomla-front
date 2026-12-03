// Group LG slice LG2: the builder's own live run on the app of docs/inventory/drafts/lg2-audit-table.md (LG2-1 ..
// LG2-27, B2-1 .. B2-22), measured like lg2-audit-table-proto.mjs so the lines compare tag by tag (T table, B badges,
// I initials, L long diff, H hover, C clicks, K keyboard, S sort, W phone scroll, R roles). Read only.
// Usage: node scripts/parity/lg/lg2-audit-table-app.mjs [appUrl] [width] [part]
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend: one Sahib login only)
//   part: all (default, mock) | backend
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { audit: [], bad: [], contract: [] };
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('does not match the contract'))
      log.contract.push(m.text().split('\n')[0].slice(0, 300));
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (u.pathname === '/v1/audit') {
      const j = await r.json().catch(() => null);
      log.audit.push(
        `${r.status()} sort=${u.searchParams.get('sort') ?? '-'} dir=${u.searchParams.get('dir') ?? '-'} n=${j?.data?.length ?? '-'} total=${j?.meta?.total ?? '-'} ${j?.error?.code ?? ''}`.trim(),
      );
    } else if (r.status() >= 400) {
      const j = await r.json().catch(() => null);
      log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname} ${j?.error?.code ?? ''}`.trim());
    }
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
const go = async (p, to) => {
  await p.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
};
const wide = async (p) => {
  await p.getByLabel('Başlanğıc tarix').fill('2020-01-01');
  await p.waitForLoadState('networkidle');
  await wait(p, 700);
};

/** The table: scroller, head cells and the first `n` rows with each cell's styles (as the prototype script). */
const table = (p, n = 1) =>
  p.evaluate((n) => {
    const css = (el, keys) => {
      if (!el) return null;
      const c = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.left)} | ${keys.map((k) => `${k}=${c[k]}`).join(' ')}`;
    };
    const t = document.querySelector('main table');
    if (!t) return 'no table';
    const box = t.parentElement;
    const th = [...t.querySelectorAll('th')];
    const trs = [...t.querySelectorAll('tbody tr')].slice(0, n);
    const headOf = (h) => h.querySelector('button') ?? h;
    return {
      scroller: css(box, ['overflowX', 'transform', 'scale']) + ` scrollW=${box.scrollWidth}`,
      table: css(t, ['tableLayout', 'minWidth', 'borderCollapse', 'transform', 'scale']),
      headRow: css(t.querySelector('thead tr'), ['backgroundColor']),
      heads: th.map((h) => `${h.innerText.trim()} ${css(h, ['padding', 'fontSize', 'fontWeight', 'letterSpacing', 'textTransform', 'color', 'whiteSpace', 'textAlign', 'position', 'right', 'backgroundColor'])} cursor=${getComputedStyle(headOf(h)).cursor} userSelect=${getComputedStyle(headOf(h)).userSelect} tabIndex=${headOf(h).tabIndex} ariaSort=${h.getAttribute('aria-sort')}`),
      rows: trs.map((tr) => {
        const td = [...tr.children];
        const spans = td[0].querySelectorAll('span');
        const [av, name] = spans;
        const badge = td[3]?.querySelector('span');
        const btn = td[5]?.querySelector('button');
        return {
          tr: css(tr, ['borderTop', 'cursor', 'backgroundColor']),
          kimTd: css(td[0], ['padding']),
          avatar: `${av?.innerText.trim()} ${css(av, ['borderRadius', 'backgroundColor', 'color', 'fontSize', 'fontWeight', 'flexShrink'])}`,
          name: `${name?.innerText.trim()} title=${name?.title ?? ''} ${css(name, ['fontSize', 'fontWeight', 'color', 'textOverflow', 'overflow', 'whiteSpace'])}`,
          when: `${td[1].innerText.trim()} ${css(td[1], ['fontSize', 'color', 'whiteSpace', 'fontVariantNumeric', 'padding'])}`,
          module: `${td[2].innerText.trim()} title=${td[2].title} ${css(td[2], ['fontSize', 'color', 'textOverflow', 'overflow', 'whiteSpace'])}`,
          opTd: css(td[3], ['textAlign']),
          badge: `${badge?.innerText.trim()} ${css(badge, ['padding', 'borderRadius', 'fontSize', 'fontWeight', 'backgroundColor', 'color'])}`,
          diff: `title=${td[4].title.slice(0, 80)} ${css(td[4], ['fontSize', 'color', 'textOverflow', 'overflow', 'whiteSpace', 'fontVariantNumeric'])}`,
          baxTd: css(td[5], ['position', 'right', 'backgroundColor', 'borderLeft', 'padding', 'textAlign']),
          baxBtn: `title=${btn?.title} ${css(btn, ['border', 'backgroundColor', 'borderRadius', 'cursor'])} btnLeft=${Math.round(btn?.getBoundingClientRect().left ?? 0)} iconColor=${btn?.querySelector('svg') ? getComputedStyle(btn.querySelector('svg')).color : ''} icon=${btn?.querySelector('svg')?.getAttribute('class')?.match(/lucide-(\w+)/)?.[1] ?? ''}`,
        };
      }),
      docW: document.documentElement.scrollWidth,
    };
  }, n);

/** Open detail dialogs. */
const dialogs = (p) => p.evaluate(() => document.querySelectorAll('[role="dialog"]').length);
const closeX = async (p) => {
  await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
  await wait(p, 400);
};
const heads = (p) => p.evaluate(() => [...document.querySelectorAll('main th')].map((h) => h.innerText.trim()));

async function mockRun() {
  const { page: p, log } = await openAs('sahib@shoomla.az');
  await go(p, '/audit');
  await wide(p);
  show('T table', await table(p, 2));

  // B: one row per badge class the mock data holds (the table rows, search is LG3).
  show(
    'B badges',
    await p.evaluate(() => {
      const seen = new Map();
      for (const span of document.querySelectorAll('main tbody tr td:nth-child(4) span')) {
        const c = getComputedStyle(span);
        const key = span.innerText.trim();
        if (!seen.has(key)) seen.set(key, `${key}|${c.backgroundColor}|${c.color}`);
      }
      return [...seen.values()];
    }),
  );
  show(
    'I initials / modules',
    await p.evaluate(() => {
      const seen = new Map();
      for (const tr of document.querySelectorAll('main tbody tr')) {
        const td = tr.children;
        const key = `${td[0].innerText.trim().replace(/\n/g, ' / ')} · ${td[2].innerText.trim()}`;
        seen.set(key, true);
      }
      return [...seen.keys()];
    }),
  );
  show(
    'L long diff',
    await p.evaluate(() => {
      const tds = [...document.querySelectorAll('main tbody tr td:nth-child(5)')];
      const long = tds.sort((a, b) => b.scrollWidth - a.scrollWidth)[0];
      return long ? { text: long.innerText.slice(0, 60), title: long.title.slice(0, 200), clipped: long.scrollWidth > long.clientWidth } : 'no row';
    }),
  );
  const tr = p.locator('main tbody tr').first();
  await tr.hover();
  await wait(p, 300);
  show('H hover bg', await tr.evaluate((e) => getComputedStyle(e).backgroundColor));
  await p.mouse.move(5, 5);

  await tr.locator('td').nth(2).click();
  await wait(p, 400);
  show('C row click dialogs', await dialogs(p));
  await p.keyboard.press('Escape');
  await wait(p, 300);
  show('C after Escape dialogs', await dialogs(p));
  await closeX(p);
  await tr.locator('button[title="Ətraflı bax"]').click();
  await wait(p, 400);
  show('C Bax click dialogs', await dialogs(p));
  await closeX(p);
  await tr.locator('td').nth(2).dblclick();
  await wait(p, 400);
  show('C double click dialogs', await dialogs(p));
  await closeX(p);
  show('C after close dialogs', await dialogs(p));

  await p.getByLabel('Son tarix').focus();
  const seen = [];
  for (let i = 0; i < 10; i++) {
    await p.keyboard.press('Tab');
    await wait(p, 80);
    seen.push(await p.evaluate(() => { const a = document.activeElement; return `${a.tagName.toLowerCase()}:${(a.innerText || a.value || a.title || '').trim().slice(0, 20)}`; }));
  }
  show('K tab after the to date', seen);
  for (const key of ['Enter', ' ']) {
    await tr.locator('button[title="Ətraflı bax"]').focus();
    await p.keyboard.press(key);
    await wait(p, 400);
    show(`K Bax ${key === ' ' ? 'Space' : key} dialogs`, await dialogs(p));
    if (await dialogs(p)) await closeX(p);
  }
  show('K focus after × close', await p.evaluate(() => { const a = document.activeElement; return `${a.tagName.toLowerCase()}:${(a.innerText || a.title || '').trim().slice(0, 20)}`; }));

  const firstRow = () => p.evaluate(() => document.querySelector('main tbody tr')?.innerText.replace(/\n/g, ' | ').slice(0, 120));
  for (const [name, times] of [['Kim', 3], ['Nə vaxt', 1], ['Modul', 2], ['Əməliyyat', 2]]) {
    for (let i = 0; i < times; i++) {
      await p.locator('main th button', { hasText: name }).click();
      await p.waitForLoadState('networkidle');
      await wait(p, 500);
      show(`S ${name} ${i + 1}`, { heads: await heads(p), first: await firstRow() });
    }
  }
  await p.locator('main th', { hasText: 'Köhnə' }).click();
  await p.locator('main th', { hasText: 'Bax' }).click();
  await wait(p, 300);
  show('S click «Köhnə → Yeni» / «Bax» heads', await heads(p));
  await p.getByLabel('Başlanğıc tarix').fill('2026-01-01');
  await p.waitForLoadState('networkidle');
  await wait(p, 500);
  show('S after a range change', await heads(p));
  await p.getByRole('button', { name: '× Təmizlə' }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 500);
  show('S after Təmizlə', await heads(p));
  await p.locator('main th button', { hasText: 'Modul' }).focus();
  await p.keyboard.press('Enter');
  await wait(p, 500);
  show('S keyboard Enter on Modul', await heads(p));

  await wide(p);
  const geo = () =>
    p.evaluate(() => {
      const t = document.querySelector('main table');
      const box = t.parentElement;
      const r = (e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.left)}..${Math.round(b.right)}`; };
      const row = t.querySelector('tbody tr');
      return { box: r(box), table: r(t), row: r(row), cells: [...row.children].map(r), bax: r(row.children[5].querySelector('button')), scrollW: box.scrollWidth, clientW: box.clientWidth, scrollLeft: box.scrollLeft, docW: document.documentElement.scrollWidth, scrollbarTop: box.getBoundingClientRect().top };
    });
  show('W before scroll', await geo());
  for (const left of [200, 540]) {
    await p.evaluate((x) => { document.querySelector('main table').parentElement.scrollLeft = x; }, left);
    await wait(p, 300);
    show(`W after scrollLeft ${left}`, await geo());
  }
  show('requests', log.audit);
  show('bad', log.bad);
  show('contract', log.contract);
  await p.context().close();

  for (const email of ['baxis@shoomla.az', 'muhasib@shoomla.az', 'teskilat@shoomla.az']) {
    const { page: r, log: rl } = await openAs(email);
    await go(r, '/audit');
    await wide(r);
    const t = await table(r, 1);
    show(`R ${email}`, typeof t === 'string' ? t : { heads: await heads(r), first: await r.evaluate(() => document.querySelector('main tbody tr')?.innerText.replace(/\n/g, ' | ')), cells: await r.evaluate(() => document.querySelector('main tbody tr')?.children.length), requests: rl.audit });
    await r.context().close();
  }
}

async function backendRun() {
  const { page: p, log } = await openAs('sahib@shoomla.az');
  // In-app navigation only: a reload ends the session (BR-02).
  await p.getByRole('link', { name: 'Audit jurnalı' }).first().click();
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
  await p.getByLabel('Başlanğıc tarix').fill('2026-01-01');
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
  show('T table', await table(p, 2));
  show(
    'I rows (kim · when · modul · badge · change)',
    await p.evaluate(() =>
      [...document.querySelectorAll('main tbody tr')].slice(0, 40).map((tr) => [...tr.children].slice(0, 5).map((td) => td.innerText.trim().replace(/\n/g, ' / ')).join(' · ')),
    ),
  );
  show(
    'B badges',
    await p.evaluate(() => {
      const seen = new Map();
      for (const span of document.querySelectorAll('main tbody tr td:nth-child(4) span')) {
        const c = getComputedStyle(span);
        seen.set(span.innerText.trim(), `${span.innerText.trim()}|${c.backgroundColor}|${c.color}`);
      }
      return [...seen.values()];
    }),
  );
  await p.locator('main tbody tr').first().locator('button[title="Ətraflı bax"]').click();
  await wait(p, 400);
  show('C Bax click dialogs', await dialogs(p));
  await closeX(p);
  // The other width in the same session (one login only).
  await p.setViewportSize({ width: width === 1280 ? 390 : 1280, height: 900 });
  await wait(p, 600);
  show(`T table at ${width === 1280 ? 390 : 1280}`, await table(p, 1));
  await p.evaluate(() => { document.querySelector('main table').parentElement.scrollLeft = 200; });
  await wait(p, 300);
  show('W bax after scrollLeft 200', await p.evaluate(() => { const b = document.querySelector('main tbody tr button').getBoundingClientRect(); return `${Math.round(b.left)}..${Math.round(b.right)} docW=${document.documentElement.scrollWidth}`; }));
  await p.locator('main th button', { hasText: 'Kim' }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
  show('S Kim on the real backend (Q682 a: the list error)', { heads: await heads(p), main: await p.evaluate(() => document.querySelector('main section')?.innerText.split('\n').slice(-4)) });
  show('requests', log.audit);
  show('bad', log.bad);
  show('contract', log.contract);
  await p.context().close();
}

try {
  if (part === 'all') await mockRun();
  if (part === 'backend') await backendRun();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
