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
      // A search keeps the real answer, so the empty text stays reachable.
      if (/[?&]q=/.test(this.url)) return;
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
      ];
      // A Quba record only where Quba is in scope (not on the Şamaxı screen).
      if (!/[?&]farmId=f2(&|$)/.test(this.url)) added.push(record('edge-f1-t', 'MS-907', 'Quba hədəfli', [f1('TARGETED', 'Fuji', 100, 10000)]));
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
    edit.call({ url }, body.data);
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

// ---- F2g2 ----

/** The Xərc-izahat card: filters, level, empty text, the picked kvartal level, record sub lines and line dialogs. */
async function explainTexts(page, tag, { docs = [], group = null } = {}) {
  const card = explainCard(page);
  await card.getByText('ORTA MAYA').waitFor();
  const parcels = card.getByRole('combobox').first();
  say(`${tag} I-1 kvartal filter aria`, await parcels.getAttribute('aria-label'));
  say(`${tag} I-1 kvartal filter box`, await textOf(parcels.locator('option').first()).then(() => parcels.evaluate((e) => `${e.selectedOptions[0].textContent} | ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`)));
  const types = card.getByRole('combobox', { name: 'Bütün tiplər' });
  say(`${tag} I-2 type options`, await types.locator('option').allTextContents());
  const level = card.getByText('ORTA MAYA').locator('span');
  say(`${tag} I-4 level`, await textOf(level));
  const note = card.getByText(/^o cümlədən yığımı olmayan/);
  if (await note.count()) say(`${tag} I-5 note`, await textOf(note));
  if (group) {
    const row = card.getByRole('button', { name: new RegExp(group) }).first();
    say(`${tag} I-7 group sub line`, await textOf(row.locator('span.min-w-0').last()));
  } else {
    const groups = card.getByRole('button', { name: /sorta bölünüb/ });
    say(`${tag} I-7 group sub line`, (await groups.count()) ? await textOf(groups.first().locator('span.min-w-0').last()) : 'no group record');
  }
  say(`${tag} records shown`, await card.locator('button[title^="Ətraflı bax — ümumi"], button[title^="Bölgünü aç"]').evaluateAll((list) => list.map((e) => e.textContent.match(/· (\S+)/)?.[1])));
  for (const doc of docs) {
    const row = card.getByRole('button', { name: new RegExp(`${doc}(?![-\w])`) }).first();
    if (!(await row.count())) {
      say(`${tag} ${doc}`, 'not on the page');
      continue;
    }
    // A group record opens its split first; its first part opens the dialog (read before the modal hides the page).
    const isGroup = Boolean(await row.getAttribute('aria-expanded'));
    await row.click();
    if (isGroup) {
      const part = card.getByTitle('Ətraflı bax — bu hissənin bölgü qaydası').first();
      say(`${tag} ${doc} first part`, await textOf(part));
      await part.click();
    }
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    await settle(page);
    const rows = await dialog.locator('.justify-between').evaluateAll((list) =>
      list.map((e) => [...e.querySelectorAll('span')].map((c) => c.textContent.replace(/\s+/g, ' ').trim())).filter((c) => c.length === 2),
    );
    const key = rows.find(([, value]) => /bağı · Kvartal/.test(value));
    const rule = rows.find(([label]) => label === 'Bölgü qaydası');
    const box = await dialog.evaluate((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}, inside ${r.left >= 0 && r.right <= innerWidth}`; });
    say(`${tag} ${doc} dialog I-8 key`, key);
    say(`${tag} ${doc} dialog rule`, rule?.[1]);
    say(`${tag} ${doc} dialog box`, box);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
  }
  // A picked kvartal: the level names it (its own orchard, owner Q147 b): the first option and a Şamaxı one.
  const labels = await parcels.locator('option').allTextContents();
  for (const label of new Set([labels[1], labels.find((text) => text.startsWith('Üzüm bağı'))])) {
    if (!label) continue;
    await parcels.selectOption({ label });
    await page.waitForLoadState('networkidle');
    await card.getByText(/^— bu .+ üzrə$/).waitFor();
    say(`${tag} I-3 level («${label}» picked)`, await textOf(card.getByText('ORTA MAYA').locator('span')));
  }
  await parcels.selectOption('');
  await page.waitForLoadState('networkidle');
  // A variety picked, no kvartal: the no-harvest note when the backend has a figure for it.
  const variety = card.getByRole('combobox', { name: 'Bütün sortlar' });
  await variety.click();
  const options = variety.locator('xpath=..').getByRole('option');
  if (await options.count()) {
    const name = (await options.first().textContent()).trim();
    await options.first().click();
    await page.waitForLoadState('networkidle');
    const noHarvest = card.getByText(/^o cümlədən yığımı olmayan/);
    say(`${tag} I-5 note («${name}» picked)`, (await noHarvest.count()) ? await textOf(noHarvest) : 'no note (noHarvestCost 0)');
    await card.getByRole('button', { name: 'Təmizlə', exact: true }).last().click();
    await page.waitForLoadState('networkidle');
  } else await page.keyboard.press('Escape');
  const search = card.getByRole('textbox');
  await search.fill('zzzz');
  const empty = card.getByText(/^Seçimə uyğun xərc sətri yoxdur/);
  await empty.waitFor();
  say(`${tag} I-6 empty`, await textOf(empty));
  await search.fill('');
  say(`${tag} term scan (explain card)`, await termWords(card));
  say(`${tag} overflowX`, await overflow(page));
}

if (slice === 'f2g2') {
  const docs = ['MS-901', 'MS-902', 'MS-903', 'İŞ-904', 'İŞ-905', 'İŞ-906', 'MS-907'];
  let page = await open('f1');
  await explainTexts(page, 'Quba (seed)');
  const seedDoc = await explainCard(page).getByRole('button', { name: /Ətraflı bax|sorta bölünüb/ }).first().textContent();
  say('Quba (seed) first record', seedDoc?.replace(/\s+/g, ' ').slice(0, 120));
  await page.context().close();

  page = await open('f2');
  await explainTexts(page, 'Şamaxı (seed)');
  await page.context().close();

  page = await open('f2', 'sahib@shoomla.az', 'lines');
  await explainTexts(page, 'Şamaxı lines', { docs, group: 'MS-901' });
  await page.context().close();

  page = await open('all');
  await explainTexts(page, 'Bütün bağlar sahib@ (seed)');
  await page.context().close();

  page = await open('all', 'teskilat@shoomla.az');
  await explainTexts(page, 'Bütün bağlar teskilat@ (seed)');
  await page.context().close();

  page = await open('all', 'sahib@shoomla.az', 'lines');
  await explainTexts(page, 'Bütün bağlar lines', { docs, group: 'MS-901' });
  await page.context().close();
}

await browser.close();
