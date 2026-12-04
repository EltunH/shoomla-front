// Group AG slice AG2: the builder's own live run on the app of docs/inventory/drafts/ag2-agronomy-cards.md (AG2-1 ..
// AG2-46, B2-1 .. B2-20), measured like ag2-agronomy-cards-proto.mjs (O seed as it is, I injected states, A / R roles)
// so the lines compare tag by tag. Read only on the real backend (no write is sent); the mock states the seed lacks are
// injected into the page's own mock db through the module URL (`?t=`), never into a file.
// Usage: node scripts/parity/ag/ag2-agronomy-cards-app.mjs [appUrl] [width] [part] > scripts/parity/ag/out/ag2-agronomy-cards-app-<part>-<width>.txt
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend: one Sahib login only)
//   part: all (default, mock) | backend (1280, then 390 in the same session)
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  // The resource timing buffer (250 by default) would drop the mock modules' URLs in the dev server's module flood.
  await context.addInitScript(() => performance.setResourceTimingBufferSize(10000));
  const page = await context.newPage();
  const log = { agro: [], bad: [], contract: [], parse: [] };
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text().split('\n')[0].slice(0, 300);
    if (text.includes('does not match the contract')) log.contract.push(text);
    else if (/zod|parse|schema/i.test(text)) log.parse.push(text);
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (u.pathname === '/v1/agro-tasks') {
      const j = await r.json().catch(() => null);
      const keys = j?.data?.[0] ? Object.keys(j.data[0]).length : '-';
      log.agro.push(`${r.status()} ${decodeURIComponent(u.search)} n=${j?.data?.length ?? '-'} keys=${keys} ${j?.error?.code ?? ''}`.trim());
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
async function openAgronomy(p) {
  if (width < 768) return go(p, '/agronomy');
  await p.locator('nav a', { hasText: 'Aqronomluq' }).first().click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
}
async function farm(p, name) {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.getByRole('menuitemradio', { name }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
}

/** Every card with its parts' text and style, keys as the prototype script's (box, font, colours, spacing). */
const cards = (p) =>
  p.evaluate(() => {
    const S = (el) => {
      if (!el) return null;
      const c = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        t: el.innerText.trim().slice(0, 160),
        box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
        fs: c.fontSize,
        fw: c.fontWeight,
        col: c.color,
        bg: c.backgroundColor,
        bd: `${c.borderTopWidth} ${c.borderTopColor}`,
        r: c.borderRadius,
        pad: c.padding,
        gap: c.gap,
        lh: c.lineHeight,
        op: c.opacity,
        tnum: c.fontVariantNumeric,
      };
    };
    const list = document.querySelector('main ul[aria-label="Aqronom tövsiyələri"]');
    if (!list) return null;
    return {
      list: S(list),
      cards: [...list.children].map((c) => ({
        card: S(c),
        parts: [...c.children].map((ch, i) => {
          if (i === 0) return { line1: S(ch), spans: [...ch.children].map(S) };
          const btns = [...ch.querySelectorAll('button')];
          if (btns.length)
            return {
              row: S(ch),
              lines: [...ch.children].filter((x) => !x.querySelector('button') && x.tagName !== 'BUTTON').map(S),
              buttons: btns.map((b) => ({ ...S(b), svg: b.querySelector('svg')?.getAttribute('class') ?? null })),
            };
          const bs = [...ch.querySelectorAll('b')];
          return bs.length ? { struct: S(ch), label: S(bs[0]), items: [...ch.children].map((x) => x.innerText) } : S(ch);
        }),
      })),
      docW: document.documentElement.scrollWidth,
    };
  });
const buttonsPerCard = (p) =>
  p.evaluate(() =>
    [...(document.querySelector('main ul[aria-label="Aqronom tövsiyələri"]')?.children ?? [])].map(
      (c) => `${c.querySelector('[data-docno]')?.innerText}: ${[...c.querySelectorAll('button')].map((b) => b.innerText.trim()).join(', ')}`,
    ),
  );
const order = (p) =>
  p.evaluate(() =>
    [...(document.querySelector('main ul[aria-label="Aqronom tövsiyələri"]')?.children ?? [])].map((c) => {
      const chips = [...c.firstElementChild.children].map((s) => s.innerText.trim());
      return `${chips[0]} ${chips[2]}${c.querySelector('p.rounded-lg.border') ? ' late' : ''} ${chips[3]?.slice(0, 10)}`;
    }),
  );

/** States the seed lacks (inventory I): an executed line of today with a difference reason, a partial line. */
const inject = (p) =>
  p.evaluate(async () => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const dbUrl = names.find((n) => /\/src\/mocks\/db\.ts(\?|$)/.test(n));
    if (!dbUrl) return { error: 'db module url not listed' };
    const { db } = await import(dbUrl);
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const base = db.workEntries.find((e) => e.id === 'we-22');
    const rec = (no) => db.agroTasks.find((r) => r.farmId === 'f1' && r.docNo === no);
    db.workEntries.push(
      { ...structuredClone(base), id: 'we-ag2-1', docNo: 'Sİ-902', status: 'COMPLETED', businessDate: today, agronomy: { kind: 'DIFF', recommendationNo: 'AQ-003', missing: [], extra: [], reason: 'inj fərq' } },
      { ...structuredClone(base), id: 'we-ag2-2', docNo: 'Sİ-904', status: 'PARTIAL', businessDate: '2026-10-20' },
    );
    rec('AQ-003').entryIds.push('we-ag2-1');
    rec('AQ-005').entryIds.push('we-ag2-2');
    return { today, base: Boolean(base) };
  });

try {
  if (part === 'all') {
    const { page: p, log } = await openAs('sahib@shoomla.az');
    await openAgronomy(p);
    show('O path', new URL(p.url()).pathname);
    show('O order', await order(p));
    show('O cards', await cards(p));
    show('Q agro requests', log.agro);
    show('Q other failures', log.bad);
    show('Q contract', log.contract);
    show('Q parse', log.parse);
    await p.context().close();
    // A fresh session: the states are injected before the list is read (the cached list would not read them again).
    const { page: q, log: ql } = await openAs('sahib@shoomla.az');
    show('I inject', await inject(q));
    await openAgronomy(q);
    show('I order', await order(q));
    show('I cards', await cards(q));
    show('I requests', ql.agro);
    await q.context().close();

    for (const [email, farmName] of [
      ['aqronom@shoomla.az', null],
      ['baxis@shoomla.az', null],
      ['menecer@shoomla.az', null],
      ['teskilat@shoomla.az', /Bütün bağlar/],
    ]) {
      const { page: r, log: rl } = await openAs(email);
      await openAgronomy(r);
      if (farmName) await farm(r, farmName);
      show(`A ${email} buttons`, await buttonsPerCard(r));
      if (farmName) show(`A ${email} order`, (await order(r)).slice(0, 8));
      show(`A ${email} requests`, rl.agro);
      await r.context().close();
    }
  }
  if (part === 'backend') {
    const { page: p, log } = await openAs('sahib@shoomla.az');
    await openAgronomy(p);
    await farm(p, /Demo Bağı/).catch((e) => show('F Demo Bağı switch failed', String(e).slice(0, 120)));
    show('B order', await order(p));
    show('B cards 1280', await cards(p));
    // The same session at 390 (one login only: the API throttles it; a reload would end the session, BR-02).
    await p.setViewportSize({ width: 390, height: 900 });
    await wait(p, 900);
    show('B cards 390', await cards(p));
    show('Q agro requests', log.agro);
    show('Q other failures', log.bad);
    show('Q contract', log.contract);
    show('Q parse', log.parse);
    await p.context().close();
  }
} finally {
  await browser.close();
}
