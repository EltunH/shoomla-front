// Group LG slice LG3: the builder's own live run on the app of docs/inventory/drafts/lg3-audit-filters-paging.md
// (LG3-1 .. LG3-22, B3-1 .. B3-31), tagged like lg3-audit-filters-paging-proto.mjs so the lines compare (T Tab, Q search
// edges, L limit, D dates, C «Təmizlə», P paging, W boxes, F orchard, R roles). Read only, apart from login rows the
// mock run appends to the page's own mock db (the paging needs more than 100 rows in the default window).
// Usage: node scripts/parity/lg/lg3-audit-filters-paging-app.mjs [appUrl] [width] [part]
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend: one Sahib login only)
//   part: all (default, mock) | backend
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const day = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  // The default buffer keeps 250 entries: the mock module URLs (with their `?t=`) come later.
  await context.addInitScript(() => performance.setResourceTimingBufferSize(10000));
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
      const s = u.searchParams;
      log.audit.push(
        `${r.status()} q=${s.get('q') ?? '-'} from=${(s.get('from') ?? '-').slice(0, 10)} to=${(s.get('to') ?? '-').slice(0, 10)} page=${s.get('page')} limit=${s.get('limit')} sort=${s.get('sort') ?? '-'} n=${j?.data?.length ?? '-'} total=${j?.meta?.total ?? '-'} ${j?.error?.code ?? ''} ${j?.error?.details ? JSON.stringify(j.error.details).slice(0, 120) : ''}`.trim(),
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
  await settle(p);
};
const settle = async (p, ms = 700) => {
  await p.waitForLoadState('networkidle');
  await wait(p, ms);
};

/** Appends `n` sign-in rows of the signed-in user to the page's mock db (the instance the MSW worker reads). */
const seed = (p, email, n) =>
  p.evaluate(
    async ([email, n]) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const auditUrl = names.find((x) => /\/src\/mocks\/audit\.ts(\?|$)/.test(x));
      const fixUrl = names.find((x) => /\/src\/mocks\/fixtures\.ts(\?|$)/.test(x));
      if (!auditUrl || !fixUrl) return { error: 'module url not listed', auditUrl, fixUrl };
      const { logAudit } = await import(auditUrl);
      const { USERS } = await import(fixUrl);
      const user = USERS.find((u) => u.email === email);
      for (let i = 0; i < n; i += 1) logAudit(user, { sourceModule: 'auth', operation: 'login', diff: [] });
      return { added: n };
    },
    [email, n],
  );

/** The bar, the count, the badge, the hint, the rows and the paging button as the user sees them. */
const state = (p) =>
  p.evaluate(() => {
    const sec = document.querySelector('main section');
    if (!sec) return 'no section';
    const spans = [...sec.querySelectorAll('span')];
    const more = [...sec.querySelectorAll('button')].find((b) => b.innerText.startsWith('Daha'));
    return {
      inputs: [...sec.querySelectorAll('input')].map((i) => `${i.type}=${i.value}`),
      count: spans.find((s) => /^[\d\s]+\+? \/ \S+ qeyd/.test(s.innerText))?.innerText ?? null,
      bad: spans.some((s) => s.innerText.trim() === 'Aralıq tərsdir'),
      hint: sec.querySelector('#audit-search-hint')?.innerText ?? null,
      empty: sec.innerText.includes('Seçilmiş aralıqda qeyd yoxdur'),
      sort: [...sec.querySelectorAll('th[aria-sort="ascending"], th[aria-sort="descending"]')].map(
        (th) => `${th.innerText.trim()} ${th.getAttribute('aria-sort')}`,
      ),
      rows: sec.querySelectorAll('tbody tr').length,
      first: sec.querySelector('tbody tr')?.innerText.replace(/\n/g, ' | ').slice(0, 90) ?? '',
      more: more ? `${more.innerText}${more.disabled ? ' (disabled)' : ''}` : null,
      alert: sec.querySelector('[role=alert]')?.innerText.split('\n').join(' / ') ?? null,
    };
  });

/** Boxes and styles: the bar's controls, the paging button and its wrapper, the badge, the page width. */
const boxes = (p) =>
  p.evaluate(() => {
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return `${Math.round(r.left)},${Math.round(r.top + scrollY)} ${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    const sec = document.querySelector('main section');
    const bar = sec.firstElementChild;
    const more = [...sec.querySelectorAll('button')].find((b) => b.innerText.startsWith('Daha'));
    const badge = [...sec.querySelectorAll('span')].find((s) => s.innerText.trim() === 'Aralıq tərsdir');
    const css = (el, keys) => {
      if (!el) return null;
      const c = getComputedStyle(el);
      return keys.map((k) => `${k}=${c[k]}`).join(' ');
    };
    return {
      bar: box(bar),
      controls: [...bar.querySelectorAll('input, button, span.rounded-chip')].map(
        (el) => `${el.tagName.toLowerCase()}${el.type ? `[${el.type}]` : ''} ${box(el)}`,
      ),
      moreBtn: more ? `${box(more)} | ${css(more, ['borderColor', 'borderRadius', 'padding', 'minHeight', 'fontSize', 'fontWeight', 'color', 'backgroundColor', 'cursor'])}` : null,
      moreWrap: more ? `${box(more.parentElement)} | ${css(more.parentElement, ['display', 'justifyContent', 'padding', 'borderTopWidth', 'borderTopColor'])}` : null,
      badge: badge ? `${box(badge)} | ${css(badge, ['backgroundColor', 'color', 'borderColor', 'borderRadius', 'padding', 'fontSize', 'fontWeight'])} icon=${box(badge.querySelector('svg'))}` : null,
      docW: document.documentElement.scrollWidth,
    };
  });

const search = (p) => p.getByRole('textbox', { name: 'jurnalda axtar — kim / modul / dəyişiklik…' });
const typeSearch = async (p, value) => {
  await search(p).fill(value);
  await settle(p, 900);
};
const setDate = async (p, label, value) => {
  await p.getByLabel(label).fill(value);
  await settle(p);
};
const clickMore = async (p) => {
  await p.getByRole('button', { name: /^Daha \d+ göstər/ }).click();
  await settle(p);
};
const clear = (p) => p.getByRole('button', { name: '× Təmizlə' });
/**
 * A double click on the same «more» element (click `detail` 1, then 2). Playwright's `dblclick` aims at one point:
 * the 50 new rows push the button down, so its second click lands on a table row and opens the detail dialog.
 */
const doubleClickMore = async (p) => {
  await p.evaluate(() => {
    const button = [...document.querySelectorAll('main section button')].find((b) => b.innerText.startsWith('Daha'));
    for (const detail of [1, 2]) button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail }));
  });
  await settle(p);
  show('dialogs open', await p.getByRole('dialog').count());
};

/** The state after a step and how many /v1/audit reads the step made. */
async function step(p, log, tag, action) {
  const before = log.audit.length;
  await action();
  show(tag, { ...(await state(p)), reads: log.audit.slice(before) });
}

async function mockRun() {
  const SAHIB = 'sahib@shoomla.az';
  const { page: p, log } = await openAs(SAHIB);
  show('seed', await seed(p, SAHIB, 230));
  await go(p, '/audit');
  show('start', { ...(await state(p)), reads: log.audit });
  await step(p, log, 'T Tab ×4 from the search, no typing', async () => {
    await search(p).focus();
    for (let i = 0; i < 4; i += 1) await p.keyboard.press('Tab');
    await settle(p, 500);
    show('T focus', await p.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.innerText ?? ''}`));
  });
  show(`W boxes ${width}`, await boxes(p));

  for (const value of ['e', 'ab', '---', '   ', 'giriş', 'login', 'Sahib'])
    await step(p, log, `Q «${value}»`, () => typeSearch(p, value));
  await step(p, log, 'Q Enter in the search', async () => {
    await search(p).press('Enter');
    await settle(p);
  });
  await step(p, log, 'Q 101 characters typed', async () => {
    await search(p).fill('');
    await search(p).pressSequentially('x'.repeat(101), { delay: 0 });
    await settle(p, 900);
    show('Q value length', await search(p).inputValue().then((v) => v.length));
  });

  await step(p, log, 'L search emptied', () => typeSearch(p, ''));
  await step(p, log, 'L more', () => clickMore(p));
  await step(p, log, 'L «login» (new search)', () => typeSearch(p, 'login'));
  await step(p, log, 'L more on «login»', () => clickMore(p));
  await step(p, log, 'L «login  » (same trimmed value)', () => typeSearch(p, 'login  '));
  await step(p, log, 'L search emptied after more', () => typeSearch(p, ''));

  await step(p, log, 'D more, then from = today − 10', async () => {
    await clickMore(p);
    await setDate(p, 'Başlanğıc tarix', day(-10));
  });
  await step(p, log, 'D from cleared', () => setDate(p, 'Başlanğıc tarix', ''));
  await step(p, log, 'D to cleared', () => setDate(p, 'Son tarix', ''));
  await step(p, log, 'D one day = today', async () => {
    await setDate(p, 'Başlanğıc tarix', day(0));
  });
  await step(p, log, 'D same from again', () => setDate(p, 'Başlanğıc tarix', day(0)));
  await step(p, log, 'D from one day after to', () => setDate(p, 'Başlanğıc tarix', day(1)));
  show(`W reversed badge ${width}`, await boxes(p));
  await step(p, log, 'D reversed + search «giriş»', () => typeSearch(p, 'giriş'));

  await step(p, log, 'C after reversed + search', async () => {
    await clear(p).click();
    await settle(p);
  });
  await step(p, log, 'C on the default state', async () => {
    await clear(p).click();
    await settle(p);
  });
  await step(p, log, 'C more, range, sort Kim, then «× Təmizlə» (rows asked for kept)', async () => {
    await clickMore(p);
    await setDate(p, 'Başlanğıc tarix', day(-3));
    await p.locator('main th button', { hasText: 'Kim' }).click();
    await settle(p);
    await clear(p).click();
    await settle(p, 900);
  });
  await step(p, log, 'C range + search + sort, then a double click', async () => {
    await setDate(p, 'Başlanğıc tarix', day(-3));
    await typeSearch(p, 'login');
    await clear(p).dblclick();
    await settle(p, 900);
  });

  await step(p, log, 'P «Sahib» (last page case)', () => typeSearch(p, 'Sahib'));
  await step(p, log, 'P search emptied', () => typeSearch(p, ''));
  await step(p, log, 'P double click «more» (rows read before)', () => doubleClickMore(p));
  await step(p, log, 'P double click «more» (a request)', () => doubleClickMore(p));
  await step(p, log, 'P Space on «more»', async () => {
    await p.locator('main section button', { hasText: /^Daha \d+ göstər/ }).focus({ timeout: 5000 });
    await p.keyboard.press(' ');
    await settle(p);
  });
  await step(p, log, 'P Enter on «more»', async () => {
    await p.locator('main section button', { hasText: /^Daha \d+ göstər/ }).focus({ timeout: 5000 });
    await p.keyboard.press('Enter');
    await settle(p);
  });
  await step(p, log, 'P sort Modul after «more»', async () => {
    await p.locator('main th button', { hasText: 'Modul' }).click();
    await settle(p, 900);
  });
  await step(p, log, 'P «more» until the last page', async () => {
    for (let i = 0; i < 6; i += 1) {
      const more = p.getByRole('button', { name: /^Daha \d+ göstər/ });
      if ((await more.count()) === 0) break;
      await more.click();
      await settle(p);
    }
  });
  await step(p, log, 'F header orchard changed', async () => {
    try {
      await p.getByRole('button', { name: /^Bağ seçimi/ }).first().click();
      await wait(p, 300);
      const options = p.getByRole('menuitemradio');
      show('F options', await options.allInnerTexts());
      await options.nth(1).click();
      await settle(p, 900);
    } catch (e) {
      show('F FAILED', String(e).slice(0, 200));
    }
  });
  show('bad', log.bad);
  show('contract', log.contract);
  await p.context().close();

  for (const email of ['baxis@shoomla.az', 'muhasib@shoomla.az', 'menecer@shoomla.az', 'teskilat@shoomla.az']) {
    const { page: r, log: rl } = await openAs(email);
    await go(r, '/audit');
    await step(r, rl, `R ${email} start`, async () => undefined);
    await step(r, rl, `R ${email} from 2020-01-01 + «login»`, async () => {
      await setDate(r, 'Başlanğıc tarix', '2020-01-01');
      await typeSearch(r, 'login');
    });
    await r.context().close();
  }
}

async function backendRun() {
  const { page: p, log } = await openAs('sahib@shoomla.az');
  // In-app navigation only: a reload ends the session (BR-02).
  await p.getByRole('link', { name: 'Audit jurnalı' }).first().click();
  await settle(p, 900);
  show('start', { ...(await state(p)), reads: log.audit });
  await step(p, log, 'D from 2026-01-01', () => setDate(p, 'Başlanğıc tarix', '2026-01-01'));
  show(`W boxes ${width}`, await boxes(p));
  for (const value of ['ab', '---', 'giriş', 'login', 'sahib'])
    await step(p, log, `Q «${value}»`, () => typeSearch(p, value));
  await step(p, log, 'L search emptied', () => typeSearch(p, ''));
  await step(p, log, 'P more', () => clickMore(p));
  await step(p, log, 'P double click «more»', () => doubleClickMore(p));
  await step(p, log, 'D from 2026-10-21 (rows asked for kept)', () => setDate(p, 'Başlanğıc tarix', '2026-10-21'));
  await step(p, log, 'D one day 2026-10-21', () => setDate(p, 'Son tarix', '2026-10-21'));
  await step(p, log, 'D reversed (to 2026-10-20)', () => setDate(p, 'Son tarix', '2026-10-20'));
  show(`W reversed badge ${width}`, await boxes(p));
  await step(p, log, 'C «× Təmizlə»', async () => {
    await clear(p).click();
    await settle(p, 900);
  });
  await step(p, log, 'C on the default state', async () => {
    await clear(p).click();
    await settle(p);
  });
  // The other width in the same session (one login only).
  const other = width === 1280 ? 390 : 1280;
  await p.setViewportSize({ width: other, height: 900 });
  await setDate(p, 'Başlanğıc tarix', '2026-01-01');
  show(`W boxes ${other}`, await boxes(p));
  await setDate(p, 'Son tarix', '2025-12-31');
  show(`W reversed badge ${other}`, await boxes(p));
  await setDate(p, 'Son tarix', day(0));
  // Last: the head sort the backend does not take (owner Q682 a: the list error).
  await step(p, log, 'S Kim on the real backend', async () => {
    await p.locator('main th button', { hasText: 'Kim' }).click();
    await settle(p, 900);
  });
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
