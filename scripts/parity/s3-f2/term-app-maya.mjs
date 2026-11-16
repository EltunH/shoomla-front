// S3 F2g1 / F2g2 own live run (docs/inventory/drafts/finance-term-maya-f2g1.md, finance-term-maya-f2g2.md): the Maya
// card, kvartal table, row notes, attention list (F2g1) and the Xərc-izahat card and line dialog (F2g2) with the orchard
// term on the app (MSW mock): Quba (base «Kvartal»), Şamaxı («Parsel»), «Bütün bağlar» (sahib@, teskilat@), the empty
// «Böyük Bağ» (sezon@). The «edge» runs swap the overview / explain answers in the page (fetch wrapper, as
// scripts/parity/fin-m/gate-mayamanat/r2/attention.mjs): young items, 25 rows, and rows / lines of two orchards under
// «Bütün bağlar» (owner Q147 b), states the seed does not reach (CLAUDE.md DoD 5). Read-only: nothing is saved. No fixed
// sleeps: waits are on elements, network idle and animation end.
// Usage: node scripts/parity/s3-f2/term-app-maya.mjs <width> <f2g1|f2g2> > out/term-app-<slice>-<width>.txt
import { APP_URL, chromium } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const slice = process.argv[3] ?? 'f2g1';
const browser = await chromium.launch();
const say = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);

/**
 * Swaps the Maya answers in the page (runs in the browser): `edge` adds 25 rows (one Şamaxı row with a sort split under
 * «Bütün bağlar») and young items to the overview; `lines` adds explain records of Quba and Şamaxı lines (F2g2).
 */
function swapScript(variant) {
  const real = window.fetch.bind(window);
  const line = (farmId, parcelId, parcelName, type, varietyName, sharePercent, amount) => ({
    farmId, parcelId, parcelName, varietyId: `v-${varietyName}`, varietyName, type, sharePercent, amount,
    crew: [], materialText: type === 'MATERIAL' ? 'Gübrə 10 kq × 2 ₼' : null,
  });
  const record = (key, docNo, description, lines) => ({
    key, eventId: null, businessDate: '2026-10-20', docNo, description, partyName: null,
    assignedByName: null, paidByName: null, fullAmount: 10000,
    amount: lines.reduce((sum, item) => sum + item.amount, 0), lines,
  });
  const edits = {
    overview(data) {
      const rows = data.parcels;
      const withSorts = rows.find((row) => row.varieties.length) ?? rows[0];
      if (!withSorts) return;
      const extra = Array.from({ length: 22 }, (_, i) => ({
        ...withSorts, parcelId: `edge-${i}`, name: `Alma bağı · Kvartal ${20 + i}`,
      }));
      data.parcels = [...rows, { ...withSorts, parcelId: 'edge-f2', farmId: 'f2', name: 'Üzüm bağı · Kvartal 7' }, ...extra];
      data.attention.young = {
        cost: 30000,
        parcels: [
          { name: 'Alma bağı · Kvartal 9', cost: 10000, productiveYear: 2029, harvestGram: 5000 },
          { name: 'Üzüm bağı · Kvartal 8', cost: 20000, productiveYear: 2030, harvestGram: 0 },
        ],
      };
    },
    explain(data) {
      const f2 = (type, sort, share, amount) => line('f2', 'f2k1', 'Üzüm bağı · Kvartal 1', type, sort, share, amount);
      const f1 = (type, sort, share, amount) => line('f1', 'f1k1', 'Alma bağı · Kvartal 1', type, sort, share, amount);
      const added = [
        record('edge-f2-group', 'MS-901', 'Şamaxı gübrə', [
          f2('SHARED', 'Kişmiş', 60, 6000),
          { ...f2('SHARED', 'Tavkveri', 40, 4000), parcelId: 'f2k2', parcelName: 'Üzüm bağı · Kvartal 2' },
        ]),
        record('edge-f2-t', 'MS-902', 'Şamaxı hədəfli', [f2('TARGETED', 'Kişmiş', 100, 10000)]),
        record('edge-f2-farm', 'MS-903', 'Şamaxı ümumi', [f2('FARM', 'Kişmiş', 30, 3000)]),
        record('edge-f2-mat', 'İŞ-904', 'Şamaxı material', [f2('MATERIAL', 'Kişmiş', 50, 5000)]),
        record('edge-f2-over', 'İŞ-905', 'Şamaxı norma üstü', [f2('OVER_NORM', 'Kişmiş', 50, 5000)]),
        record('edge-f2-fuel', 'İŞ-906', 'Şamaxı yanacaq', [f2('FUEL', 'Kişmiş', 50, 5000)]),
        record('edge-f1-t', 'MS-907', 'Quba hədəfli', [f1('TARGETED', 'Fuji', 100, 10000)]),
      ];
      data.records = [...added, ...data.records];
      data.summary.recordCount += added.length;
    },
  };
  window.fetch = async (input, init) => {
    const res = await real(input, init);
    const url = typeof input === 'string' ? input : input.url;
    const edit =
      variant === 'edge' && /\/finance\/maya\/overview/.test(url)
        ? edits.overview
        : variant === 'lines' && /\/finance\/maya\/explain/.test(url)
          ? edits.explain
          : null;
    if (!edit || !res.ok) return res;
    const body = await res.clone().json();
    edit(body.data);
    return new Response(JSON.stringify(body), { status: res.status, headers: res.headers });
  };
}

/** A fresh context with the farm selection preset (zustand persist key), logged in, on the Maya tab. */
async function open(selection, user = 'sahib@shoomla.az', swap = '') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((selection) => {
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection }, version: 1 }));
  }, selection);
  if (swap) await context.addInitScript(swapScript, swap);
  const page = await context.newPage();
  await page.goto(`${APP_URL}/finance?tab=cost-price`);
  await page.getByLabel('E-poçt').fill(user);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.getByRole('heading', { name: 'Maya dəyəri — canlı, sezon üzrə' }).waitFor();
  await page.waitForLoadState('networkidle');
  return page;
}
const settle = (page) =>
  page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished))).catch(() => {});
const mayaCard = (page) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: 'Maya dəyəri — canlı, sezon üzrə' }) });
const explainCard = (page) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: 'Xərc-izahat — qeyd-qeyd' }) });

/** Text (placeholder / text), box and (for text, not inputs) the number of rendered lines. */
const textOf = (locator) =>
  locator.evaluate((e) => {
    const r = e.getBoundingClientRect();
    const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    const tops = new Set();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) if (rect.width) tops.add(Math.round(rect.top));
    }
    const text = (e.placeholder || e.textContent).replace(/\s+/g, ' ').trim().slice(0, 400);
    return `${text} | ${Math.round(r.width)}x${Math.round(r.height)}${e.placeholder ? '' : ` | lines ${tops.size}`}`;
  });
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
/** Every visible line of a card that names a base or Şamaxı term, server names included, for the scan lines. */
const termWords = (root) =>
  root.evaluate((e) =>
    [...new Set(e.innerText.split('\n').filter((line) => /kvartal|parsel|lotu/i.test(line)))].slice(0, 40),
  );

// ---- F2g1 ----

async function cardTexts(page, tag, { rows = [] } = {}) {
  const card = mayaCard(page);
  const empty = card.getByText(/^Hələ sezon daxilində/);
  if (await empty.count()) {
    say(`${tag} I-1 empty`, await textOf(empty));
    say(`${tag} overflowX`, await overflow(page));
    return;
  }
  const hint = card.getByText(/· sətrə bas, sort-sort açılışı gör$/);
  say(`${tag} I-2/I-3 bar`, await textOf(hint.locator('xpath=..')));
  say(`${tag} I-4 head`, await textOf(card.getByRole('button', { name: /▲$/ }).first()));
  say(`${tag} I-5 Maya head title`, await card.getByRole('button', { name: /^Maya/ }).last().getAttribute('title'));
  const more = card.getByRole('button', { name: /^Daha \d+ .+ göstər/ });
  if (await more.count()) {
    say(`${tag} I-7 more`, await textOf(more));
    // The Üzüm rows sort last: show every row before opening them.
    while (await more.count()) await more.click();
  }
  for (const name of rows) {
    const button = card.getByRole('button', { name, exact: true });
    await button.click();
    await settle(page);
    const box = button.locator('xpath=../..');
    const note = box.getByText(/^Sort sətrinə basanda|^Xərc yığılır/);
    say(`${tag} row «${name}» I-6/I-17 note`, (await note.count()) ? await textOf(note) : 'none');
    await button.click();
  }
  const head = card.getByRole('button', { name: /diqqət tələb edən \d+ məqam/ });
  if (await head.count()) {
    await head.click();
    const items = card.getByRole('button', { name: /Ətraflı ▸$/ });
    const count = await items.count();
    for (let index = 0; index < count; index += 1) {
      // The name changes on open («Bağla ▴»): pin the element, not the locator.
      const item = await card.getByRole('button', { name: /Ətraflı ▸$/ }).first().elementHandle();
      say(`${tag} attention item title`, await textOf(await item.$('span')));
      await item.click();
      const detail = await item.waitForSelector('xpath=following-sibling::div[1]');
      say(`${tag} attention item detail`, await textOf(detail));
    }
  } else say(`${tag} attention`, 'none');
  say(`${tag} term scan (Maya card)`, await termWords(card));
  say(`${tag} overflowX`, await overflow(page));
}

if (slice === 'f2g1') {
  let page = await open('f1');
  const first = await mayaCard(page).locator('button[aria-expanded][aria-label*="bağı · Kvartal"]').first().getAttribute('aria-label');
  await cardTexts(page, 'Quba', { rows: [first] });
  await page.context().close();

  page = await open('f2');
  await cardTexts(page, 'Şamaxı', { rows: ['Üzüm bağı · Kvartal 1'] });
  await page.context().close();

  page = await open('all');
  await cardTexts(page, 'Bütün bağlar sahib@', { rows: ['Alma bağı · Kvartal 1', 'Üzüm bağı · Kvartal 1'] });
  await page.context().close();

  page = await open('all', 'teskilat@shoomla.az');
  await cardTexts(page, 'Bütün bağlar teskilat@', {});
  await page.context().close();

  page = await open('all', 'sahib@shoomla.az', 'edge');
  await cardTexts(page, 'Bütün bağlar edge', { rows: ['Üzüm bağı · Kvartal 7', 'Üzüm bağı · Kvartal 1'] });
  await page.context().close();

  page = await open('f2', 'sahib@shoomla.az', 'edge');
  await cardTexts(page, 'Şamaxı edge', { rows: ['Üzüm bağı · Kvartal 7'] });
  await page.context().close();

  page = await open('f5', 'sezon@shoomla.az');
  await cardTexts(page, 'Böyük Bağ (sezon@)');
  await page.context().close();
}

await browser.close();
