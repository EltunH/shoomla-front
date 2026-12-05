// AV3, app side (mock 5173, sahib@): element geometry of M-12 / M-14 (record detail of a fuel purchase), M-15 (sale
// GS-002 «qismən alınıb»), M-20 (transfer «Digər bağ» sub), M-22 (movement «Bağla»), M-23 (payment / void card padding),
// Y-11 («Sezonları idarə et»), Y-12 (Xərc-izahat filter colours). Read only: M-12 adds a fuel purchase (a fuel move and
// its expense `ev-fuel-{move}`, the pair `fuel.ts:558-575` writes) to this tab's in-page mock db.
// Usage: node scripts/parity/av/av3-app.mjs <width> [part,...|all]   parts: rec, sale, cashop, close, pad, maya
import { openApp, launch, show, wait, step, card, styleOf } from './b-lib.mjs';
import { seasonParts } from './av3-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part.split(',').includes(x);
const btn = (p, re) => p.locator('button:visible').filter({ hasText: re });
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
const spaGo = async (p, path) => {
  await p.evaluate((path) => {
    const idx = (history.state?.idx ?? 0) + 1;
    history.pushState({ usr: null, key: `av3${idx}`, idx }, '', path);
    dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
  }, path);
  await wait(p, 1500);
};
const run = (tag, path, fn) =>
  step(tag, async () => {
    const p = await openApp(browser, path, width, 900);
    await wait(p, 1200);
    try {
      await fn(p);
    } finally {
      await p.context().close();
    }
  });
const rowOf = (p, re) => p.locator('main tbody tr:visible').filter({ hasText: re }).first();
const view = (row) => row.locator('button[title="Ətraflı bax"], button[aria-label$="ətraflı bax"]').first();

/** The top dialog: its box and padding, the head strip, each head child, the first part under it. */
const head = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    if (!d) return null;
    const r = (e) => {
      const b = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      return `${e.tagName} «${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30)}» ${Math.round(b.x * 10) / 10},${Math.round(b.y * 10) / 10} ${Math.round(b.width * 10) / 10}x${Math.round(b.height * 10) / 10} pad ${s.padding} bb ${s.borderBottomWidth}`;
    };
    const h = d.firstElementChild;
    return { card: r(d), head: r(h), kids: [...h.children].map(r), next: h.nextElementSibling ? r(h.nextElementSibling) : null };
  });

const browser = await launch();
try {
  if (on('rec')) await run('REC', '/', async (p) => {
    show('REC inject', await inMock(p, 'db.ts', `(m) => {
      const e = m.db.financeEvents.find((x) => x.kind === 'EXPENSE' && x.payment === 'PAID' && x.docNo);
      m.db.fuelMoves.push({ id: 'fm-av3', farmId: e.farmId, docNo: 'YN-AV3', kind: 'PURCHASE', status: 'CONFIRMED' });
      m.db.financeEvents.push({ ...e, id: 'ev-fuel-fm-av3', docNo: 'YN-AV3', categoryId: 'fc-' + e.farmId + '-fuel', note: null });
      // A hand-written Yanacaq expense (no fuel move): no «Təsvir».
      m.db.financeEvents.push({ ...e, id: 'ev-av3-plain', docNo: 'YN-AV4', categoryId: 'fc-' + e.farmId + '-fuel', note: null });
      return [e.farmId, e.docNo];
    }`));
    await spaGo(p, '/finance?tab=opex');
    for (const doc of ['YN-AV3', 'YN-AV4']) {
      const row = rowOf(p, new RegExp(doc));
      await view(row).click();
      await wait(p, 1000);
      show(`REC ${doc} head`, await head(p));
      show(`REC ${doc} lines`, (await card(p))?.text?.slice(0, 16));
      show(`REC ${doc} Təsvir`, await styleOf(p, '^Yanacaq anbarına', ['fontSize', 'fontWeight', 'color']));
      await btn(p, /^Bağla$/).last().click();
      await wait(p, 600);
    }
  });

  if (on('sale')) await run('SALE', '/finance?tab=income', async (p) => {
    const row = rowOf(p, /GS-002/);
    await view(row).click();
    await wait(p, 1000);
    const c = await card(p);
    show('SALE GS-002', { box: c?.box, lines: c?.text?.slice(0, 22), fifo: c?.text?.some((x) => /KÖHNƏDƏN YENİYƏ/.test(x)), payBox: c?.text?.includes('BU QEYDİN ÖDƏNİŞLƏRİ') });
    show('SALE head', await head(p));
  });

  if (on('cashop')) await run('CASHOP', '/finance?tab=cash', async (p) => {
    await btn(p, /Kassa əməliyyatı/).first().click();
    await wait(p, 900);
    show('CASHOP subs', await styleOf(p, 'qalıq|^—$', ['fontSize', 'fontWeight', 'color']));
    const other = p.locator('select:visible').filter({ has: p.locator('option', { hasText: /bağ seçin/ }) }).first();
    await other.selectOption({ index: 1 });
    await wait(p, 500);
    show('CASHOP subs after pick', await styleOf(p, 'qalıq', ['fontSize', 'fontWeight', 'color']));
  });

  if (on('close')) await run('CLOSE', '/finance?tab=cash', async (p) => {
    const mv = p.locator('main tbody tr:visible').filter({ hasText: /₼/ });
    const desc = mv.first().locator('button').first();
    if (await desc.count()) await desc.click();
    else await mv.first().click();
    await wait(p, 900);
    show('CLOSE movement card', { box: (await card(p))?.box });
    show('CLOSE movement Bağla', await styleOf(p, '^Bağla$', ['fontSize', 'fontWeight', 'padding', 'color']));
    show('CLOSE movement head', await head(p));
  });

  if (on('pad')) await run('PAD', '/finance?tab=opex', async (p) => {
    await btn(p, /^Ödə$/).first().click();
    await wait(p, 900);
    const c1 = await card(p);
    show('PAD pay card', { box: c1?.box, padding: c1?.padding, title: c1?.text?.[0] });
    show('PAD pay head', await head(p));
    await p.keyboard.press('Escape');
    await wait(p, 600);
    await p.locator('main button[title="Ləğv et"]:visible').first().click();
    await wait(p, 900);
    const c2 = await card(p);
    show('PAD void card', { box: c2?.box, padding: c2?.padding, title: c2?.text?.[0] });
    show('PAD void head', await head(p));
  });

  // Other `Modal` callers (form / list variants) keep their × (the new `closeButton` prop defaults on).
  if (on('callers')) await run('CALLERS', '/finance?tab=cash', async (p) => {
    await p.getByText('Alacaq — kənar', { exact: true }).first().click();
    await wait(p, 900);
    await p.locator('main button[title*="Detal"]:visible, main button[aria-label*="etal"]:visible, main [title*="klik"]:visible').first().click();
    await wait(p, 900);
    show('CALLERS party head', await head(p));
    await p.keyboard.press('Escape');
    await spaGo(p, '/finance?tab=storage-lots');
    await rowOf(p, /LT-/).click();
    await wait(p, 900);
    show('CALLERS lot head', await head(p));
  });

  if (on('maya')) await run('MAYA', '/finance?tab=cost-price', async (p) => {
    show('MAYA seasons', await styleOf(p, '^Sezonları idarə et$', ['fontSize', 'fontWeight', 'color', 'padding', 'lineHeight']));
    show('MAYA filters', await p.evaluate(() =>
      [...document.querySelectorAll('main select, main input')]
        .filter((e) => e.getBoundingClientRect().width > 0)
        .map((e) => {
          const c = getComputedStyle(e);
          const b = e.getBoundingClientRect();
          return `${e.tagName} ${e.getAttribute('aria-label') || e.placeholder || e.value} ${c.color} ${c.fontSize} ${Math.round(b.width)}x${Math.round(b.height)}`;
        })));
    show('MAYA seasons parts', await p.evaluate(seasonParts));
  });
} finally {
  await browser.close();
}
