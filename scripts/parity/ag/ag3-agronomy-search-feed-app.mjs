// Group AG slice AG3: the builder's own live run on the app of docs/inventory/drafts/ag3-agronomy-search-feed.md (AG3-1 ..
// AG3-30, B3-1 .. B3-22), measured like ag3-agronomy-search-feed-proto.mjs (S search box, Q queries, T Tab, E Escape,
// X × click, O orchard / view switch, F feed, I injected feed rows, R roles). Read only on the real backend (no write);
// the mock states the seed lacks are injected into the page's own mock db through the module URL (`?t=`), never a file.
// Usage: node scripts/parity/ag/ag3-agronomy-search-feed-app.mjs [appUrl] [width] [part] > scripts/parity/ag/out/ag3-agronomy-search-feed-app-<part>-<width>.txt
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend: one Sahib login only)
//   part: all (default, mock) | backend (1280, then 390 in the same session)
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const BOX = 'Tövsiyə axtar: AQ-№, hədəf, preparat, kvartal, status…';

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  // The resource timing buffer (250 by default) would drop the mock modules' URLs in the dev server's module flood.
  await context.addInitScript(() => performance.setResourceTimingBufferSize(10000));
  const page = await context.newPage();
  const log = { feed: [], bad: [], contract: [], parse: [] };
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text().split('\n')[0].slice(0, 300);
    if (text.includes('does not match the contract')) log.contract.push(text);
    else if (/zod|parse|schema/i.test(text)) log.parse.push(text);
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (u.pathname === '/v1/work-entries' || u.pathname === '/v1/task-types') {
      const j = await r.json().catch(() => null);
      log.feed.push(`${r.status()} ${u.pathname}${decodeURIComponent(u.search)} n=${j?.data?.length ?? '-'} ${j?.error?.code ?? ''}`.trim());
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
async function nav(p, label, path) {
  if (width < 768) return go(p, path);
  await p.locator('nav a', { hasText: label }).first().click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
}
const openAgronomy = (p) => nav(p, 'Aqronomluq', '/agronomy');
async function farm(p, name) {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.getByRole('menuitemradio', { name }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
}

const S = (el) => {
  if (!el) return null;
  const c = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return {
    t: (el.innerText ?? '').trim().slice(0, 140),
    box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
    fs: c.fontSize,
    fw: c.fontWeight,
    col: c.color,
    bg: c.backgroundColor,
    bd: `${c.borderTopWidth} ${c.borderTopColor}`,
    bdb: `${c.borderBottomWidth} ${c.borderBottomColor}`,
    r: c.borderRadius,
    pad: c.padding,
    mt: c.marginTop,
    mb: c.marginBottom,
    gap: c.gap,
    lh: c.lineHeight,
    cur: c.cursor,
    tnum: c.fontVariantNumeric,
  };
};
/** The search box, its icon, input, × and the no-hit line. */
const searchBox = (p) =>
  p.evaluate(
    ([BOX, src]) => {
      const S = new Function(`return ${src}`)();
      const input = document.querySelector(`input[aria-label="${BOX}"]`);
      if (!input) return null;
      const box = input.parentElement;
      const none = [...document.querySelectorAll('main p')].find((x) => x.innerText.trim() === 'Uyğun tövsiyə tapılmadı.');
      return {
        box: S(box),
        icon: { ...S(box.querySelector('svg')), cls: box.querySelector('svg')?.getAttribute('class') },
        input: { ...S(input), value: input.value, placeholder: input.placeholder, border: getComputedStyle(input).borderTopStyle },
        x: S(box.querySelector('button')),
        none: S(none),
      };
    },
    [BOX, S.toString()],
  );
const docNos = (p) =>
  p.evaluate(() =>
    [...(document.querySelector('main ul[aria-label="Aqronom tövsiyələri"]')?.children ?? [])].map(
      (c) => c.querySelector('[data-docno]')?.innerText ?? c.querySelector('p')?.innerText?.slice(0, 30),
    ),
  );
const head = (p) => p.evaluate(() => document.querySelector('main h1')?.parentElement?.innerText.replace(/\n/g, ' | '));
async function type(p, text) {
  await p.getByLabel(BOX).fill(text);
  await wait(p, 250);
}
/** The feed card: head, sub, icon and the rows (line 1, result) with their styles. */
const feed = (p) =>
  p.evaluate((src) => {
    const S = new Function(`return ${src}`)();
    const card = document.querySelector('main section[aria-label="Müşahidə lenti"]');
    if (!card) return null;
    const h = card.querySelector('h2');
    return {
      card: S(card),
      head: S(h),
      icon: { ...S(h.querySelector('svg')), cls: h.querySelector('svg')?.getAttribute('class') },
      sub: S(h.querySelector('span')),
      rows: [...card.querySelectorAll('li')].map((li) => ({ row: S(li), line: S(li.children[0]), result: S(li.children[1]) })),
    };
  }, S.toString());
const feedLines = async (p) => (await feed(p))?.rows.map((r) => `${r.line.t} | ${r.result.t}`) ?? null;

/** Feed states the seed lacks (inventory I): observation lines of every status, one without a note, more than 8, f2. */
const inject = (p) =>
  p.evaluate(async () => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const dbUrl = names.find((n) => /\/src\/mocks\/db\.ts(\?|$)/.test(n));
    if (!dbUrl) return { error: 'db module url not listed' };
    const { db } = await import(dbUrl);
    const day = (n) => new Date(Date.now() - n * 86400000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const base = db.workEntries.find((e) => e.id === 'we-27');
    const add = (docNo, extra) => db.workEntries.push({ ...structuredClone(base), id: `we-${docNo}`, docNo, ...extra });
    add('Sİ-911', { status: 'COMPLETED', businessDate: day(1), note: 'inj 911 tamamlandı' });
    add('Sİ-912', { status: 'PARTIAL', businessDate: day(2), note: 'inj 912 yarımçıq' });
    add('Sİ-913', { status: 'COMPLETED', businessDate: day(3), note: null });
    add('Sİ-914', { status: 'PARTIAL', businessDate: day(4), note: null });
    add('Sİ-915', { status: 'COMPLETED', businessDate: day(5), note: 'inj 915', taskTypeId: 'tt-f1-u-look' });
    add('Sİ-916', { status: 'PENDING', businessDate: day(1), note: null });
    add('Sİ-917', { status: 'CANCELLED', businessDate: day(1), note: null });
    for (let i = 0; i < 4; i += 1) add(`Sİ-92${i}`, { status: 'COMPLETED', businessDate: day(20 + i), note: `inj old ${i}` });
    add('Sİ-930', { farmId: 'f2', parcelId: 'f2k1', taskTypeId: 'tt-f2-scout', status: 'COMPLETED', businessDate: day(6), note: 'inj f2' });
    return { base: Boolean(base) };
  });

const QUERIES = ['AQ', 'aq-00', 'adi', 'Alma', 'kvartal', 'Quba', 'çiləmə', 'açıq', 'AÇIQ', 'İCRA', 'icra olunub', 'MONILIOZ', 'monilioz', 'Zaur', 'Elçin', 'Rəşad', 'yazdı', 'tamamlandı', 'gözləyir', 'Sİ-0', '2026-1', 'zzz', '   ', '  aq  '];

try {
  if (part === 'all') {
    const { page: p, log } = await openAs('sahib@shoomla.az');
    await openAgronomy(p);
    show('S path', new URL(p.url()).pathname + new URL(p.url()).search);
    show('S cards', await docNos(p));
    show('S box empty', await searchBox(p));
    await type(p, 'AQ-00');
    show('S box AQ-00', await searchBox(p));
    await type(p, 'zzz');
    show('S box zzz', await searchBox(p));
    show('Q head zzz', await head(p));
    for (const q of QUERIES) {
      await type(p, q);
      show(`Q «${q}»`, await docNos(p));
    }
    show('Q url after «  aq  »', new URL(p.url()).search);
    // E, T, X
    await type(p, 'AQ-00');
    await p.getByLabel(BOX).press('Escape');
    show('E value after Escape', await p.getByLabel(BOX).inputValue());
    await p.getByLabel(BOX).focus();
    await p.keyboard.press('Tab');
    show('T focus after Tab', await p.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.innerText}`));
    await p.keyboard.press('Tab');
    show('T focus after 2nd Tab', await p.evaluate(() => `${document.activeElement?.tagName} ${(document.activeElement?.innerText ?? '').slice(0, 30)}`));
    await p.getByRole('button', { name: 'Axtarışı təmizlə' }).dblclick();
    show('X value / focus / url', await p.evaluate((BOX) => [document.querySelector(`input[aria-label="${BOX}"]`).value, document.activeElement?.getAttribute('aria-label'), location.search], BOX));
    // O: orchard switch, view change, back
    await type(p, 'AQ-00');
    await farm(p, /Şamaxı Bağı/);
    show('O after Şamaxı switch value / url / cards', [await p.getByLabel(BOX).inputValue().catch(() => 'no box'), new URL(p.url()).search, await docNos(p)]);
    await farm(p, /Bütün bağlar/);
    show('O Bütün bağlar value / cards', [await p.getByLabel(BOX).inputValue().catch(() => 'no box'), await docNos(p)]);
    await type(p, 'Şamaxı');
    show('Q Bütün bağlar «Şamaxı»', await docNos(p));
    await type(p, 'Quba');
    show('Q Bütün bağlar «Quba»', await docNos(p));
    show('F Bütün bağlar feed', await feedLines(p));
    await nav(p, 'Sahə işləri', '/field-work');
    await openAgronomy(p);
    show('O after Sahə işləri → Aqronomluq (nav) value / url', [await p.getByLabel(BOX).inputValue(), new URL(p.url()).search]);
    await type(p, 'Quba');
    await nav(p, 'Sahə işləri', '/field-work');
    await p.goBack();
    await p.waitForLoadState('networkidle');
    await wait(p, 900);
    show('O after back value / url', [await p.getByLabel(BOX).inputValue().catch(() => 'no box'), new URL(p.url()).search]);
    await farm(p, /Quba Bağı/);
    await type(p, '');
    show('F Quba feed (seed)', await feed(p));
    show('Q feed requests', log.feed);
    show('Q other failures', log.bad);
    show('Q contract', log.contract);
    show('Q parse', log.parse);
    await p.context().close();

    // I: a fresh session; the feed rows are injected before the page reads the feed.
    const { page: q, log: ql } = await openAs('sahib@shoomla.az');
    show('I inject', await inject(q));
    await openAgronomy(q);
    show('I Quba feed', await feedLines(q));
    await farm(q, /Bütün bağlar/);
    show('I Bütün bağlar feed', await feedLines(q));
    show('I requests', ql.feed);
    await q.context().close();

    // F empty orchard, roles.
    for (const [email, farmName] of [
      ['yeni@shoomla.az', null],
      ['aqronom@shoomla.az', null],
      ['baxis@shoomla.az', null],
      ['menecer@shoomla.az', null],
      ['muhasib@shoomla.az', null],
      ['operator@shoomla.az', null],
      ['teskilat@shoomla.az', /Bütün bağlar/],
    ]) {
      const { page: r, log: rl } = await openAs(email);
      await go(r, '/agronomy');
      if (farmName) await farm(r, farmName);
      const box = await searchBox(r);
      show(`R ${email} path / box / cards`, [new URL(r.url()).pathname, box ? 'box' : 'no box', await docNos(r)]);
      if (box) {
        await type(r, 'zzz');
        show(`R ${email} «zzz»`, [await docNos(r), (await searchBox(r))?.none?.t ?? null]);
        await type(r, '');
      }
      show(`R ${email} feed`, await feedLines(r));
      show(`R ${email} requests`, rl.feed);
      show(`R ${email} failures`, rl.bad);
      await r.context().close();
    }
  }
  if (part === 'backend') {
    const { page: p, log } = await openAs('sahib@shoomla.az');
    await openAgronomy(p);
    await farm(p, /Demo Bağı/).catch((e) => show('F Demo Bağı switch failed', String(e).slice(0, 120)));
    show('B cards', await docNos(p));
    show('B box 1280', await searchBox(p));
    for (const q of ['AQ', 'açıq', 'AÇIQ', 'kvartal', 'Aqronom', 'zzz', '   ']) {
      if (!(await searchBox(p))) break;
      await type(p, q);
      show(`B Q «${q}»`, await docNos(p));
    }
    if (await searchBox(p)) await type(p, '');
    show('B feed 1280', await feed(p));
    // The same session at 390 (one login only: the API throttles it; a reload would end the session, BR-02).
    await p.setViewportSize({ width: 390, height: 900 });
    await wait(p, 900);
    show('B box 390', await searchBox(p));
    show('B feed 390', await feed(p));
    show('Q feed requests', log.feed);
    show('Q other failures', log.bad);
    show('Q contract', log.contract);
    show('Q parse', log.parse);
    await p.context().close();
  }
} finally {
  await browser.close();
}
