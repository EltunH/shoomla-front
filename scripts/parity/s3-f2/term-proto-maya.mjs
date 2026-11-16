// S3 F2g inventory draft (owner Q138 a, the Q128 term rule): which prototype Maya texts follow the terminology toggle.
// Runs the prototype twice, base terms and `terminology {l2:'Parsel', l3:'Blok'}` (this page's storage only, never the
// owner file; `userKvMature f1k3 = 2030` in memory too, so the young-kvartal attention item exists, as
// fin-m/gate-mayamanat/r2/attention.mjs). Screens: Maliyyə › Maya for Quba Bağı (head, attention list with every
// item open, a kvartal row's sort split, a sort-row click into Xərc-izahat, the explain filters and their options,
// a group record opened, the line modal of each tip, a variety without the kvartal filter, a search with no match),
// «Bütün bağlar» and Şamaxı Bağı. Dumps every visible text line with kvartal / seksiya / parsel / blok, per screen,
// only the lines not printed before on that page. Nothing is saved: modals close with Escape / «Bağla».
// Maps: wiki/prototype/Finance Maya Logic.md, Finance Maya Explain Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-f2/term-proto-maya.mjs [width] > out/term-proto-maya-<width>.txt
import { chromium, openFin, finTab } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const RX = /kvartal|seksiya|parsel|blok/i;
const browser = await chromium.launch();

const lines = (p) =>
  p.evaluate((src) => {
    const rx = new RegExp(src, 'i');
    const seen = new Set();
    const out = [];
    const take = (s) => {
      const t = s.replace(/\s+/g, ' ').trim();
      if (t && rx.test(t) && t.length < 600 && !seen.has(t)) { seen.add(t); out.push(t); }
    };
    for (const el of document.querySelectorAll('body *')) {
      if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
      for (const n of el.childNodes) if (n.nodeType === 3) take(n.textContent);
      if (el.placeholder) take(`[placeholder] ${el.placeholder}`);
      if (el.title) take(`[title] ${el.title}`);
      // Options have no offsetParent: read them through their visible select.
      if (el.tagName === 'SELECT') for (const o of el.options) take(`[option] ${o.text}`);
    }
    return out;
  }, RX.source);

/** Prints the lines of this page not printed before (per page). */
function dumper(p) {
  const printed = new Set();
  return async (name) => {
    console.log(`-- ${name}`);
    for (const l of await lines(p)) if (!printed.has(l)) { printed.add(l); console.log(l); }
  };
}

const settle = (p, ms = 500) => p.waitForTimeout(ms);

async function closeModal(p) {
  await p.keyboard.press('Escape');
  await settle(p, 300);
  const close = p.getByRole('button', { name: 'Bağla', exact: true });
  if (await close.count()) { await close.last().click().catch(() => {}); await settle(p, 300); }
}

async function openMaya(mutate, farm) {
  const p = await openFin(browser, width, { mutate, farm });
  await finTab(p, 'Maya');
  await p.getByText('Maya dəyəri — canlı, sezon üzrə').first().waitFor({ timeout: 8000 }).catch(() => console.log('Maya title not reached'));
  await settle(p, 800);
  return p;
}

/** The explain record rows (title «Ətraflı bax — …» single, «Bölgünü aç/bağla …» group). */
const recordRows = (p, title) => p.locator(`.agri-row[title^="${title}"]`);

async function attention(p, dump) {
  const head = p.getByText(/^Maya hesabında diqqət/).first();
  if (!(await head.count())) { console.log('attention list: not shown'); return; }
  await head.click();
  await settle(p, 300);
  for (let i = 0; i < 4; i++) {
    const more = p.getByText(/^Ətraflı ▸$/).first();
    if (!(await more.count())) break;
    await more.click();
    await settle(p, 300);
  }
  await dump('attention list, every item open');
}

async function quba(tag, mutate) {
  console.log(`== ${tag} Quba Bağı`);
  const p = await openMaya(mutate, 'Quba Bağı');
  const dump = dumper(p);
  await dump('overview (head, kvartal table, explain card unfiltered)');
  await attention(p, dump);

  // A kvartal row of the table (the row with the ▼ caret): its sort split.
  const row = p.locator('.agri-row').filter({ hasText: /▼/ }).filter({ hasText: / bağı · / }).first();
  if (await row.count()) {
    await row.click();
    await settle(p);
    await dump('kvartal row open (sort split, notes)');
    const sortRow = p.locator('[title^="Xərc-izahat — bu maya"]').first();
    if (await sortRow.count()) {
      await sortRow.click();
      await settle(p, 1200);
      await dump('sort row clicked: explain on kvartal + sort');
      // Same sort, kvartal filter back to all: the «no harvest kvartals» note may show.
      const kvSelect = p.locator('select').filter({ has: p.locator('option', { hasText: /^Bütün / }) }).first();
      if (await kvSelect.count()) {
        await kvSelect.selectOption({ index: 0 });
        await settle(p, 1000);
        await dump('explain: sort kept, kvartal filter «all»');
        console.log('strip probe:', JSON.stringify(await p.getByText(/^ORTA MAYA/).first().evaluate((e) => e.parentElement.innerText.replace(/\s+/g, ' ')).catch(() => null)));
      }
      const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
      if (await clear.count()) { await clear.first().click(); await settle(p, 1000); }
    } else console.log('sort row: not found');
  } else console.log('kvartal row: not found');

  // A group record opened (its parts name the kvartal).
  const group = recordRows(p, 'Bölgünü aç').first();
  if (await group.count()) {
    await group.click();
    await settle(p);
    await dump('explain: first group record open');
  } else console.log('group record: not found');

  // The line modal of each tip (rule text and the «Kvartal» key).
  for (const tip of ['hədəfli', 'ortaq — çəki payı', 'ümumi bağ — çəki payı', 'material sərfi', 'məcburi artıq sərf', 'yanacaq sərfi']) {
    const one = recordRows(p, 'Ətraflı bax').filter({ hasText: tip }).first();
    if (!(await one.count())) { console.log(`-- line modal «${tip}»: no single record in the first page`); continue; }
    await one.click();
    await settle(p, 600);
    await dump(`line modal «${tip}»`);
    await closeModal(p);
  }

  // Each tip filter: the line modal of its first record (a group opens and its first part is clicked).
  const tipSelect = p.locator('select').filter({ has: p.locator('option', { hasText: 'Bütün tiplər' }) }).first();
  for (const label of ['Ortaq (kvartal)', 'Ümumi bağ', 'Material sərfi']) {
    if (!(await tipSelect.count())) break;
    await tipSelect.selectOption({ label });
    await settle(p, 1000);
    const first = p.locator('.agri-row[title^="Ətraflı bax"], .agri-row[title^="Bölgünü aç"]').first();
    if (!(await first.count())) { console.log(`-- tip «${label}»: no record`); continue; }
    const isGroup = ((await first.getAttribute('title')) ?? '').startsWith('Bölgünü');
    await first.click();
    await settle(p, 500);
    if (isGroup) {
      const part = p.locator('[title^="Ətraflı bax — bu hissə"]').first();
      if (!(await part.count())) { console.log(`-- tip «${label}»: group without parts`); continue; }
      await part.click();
      await settle(p, 500);
    }
    await dump(`tip «${label}»: line modal${isGroup ? ' (group part)' : ''}`);
    console.log('modal probe:', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /Bölgü qaydası/.test(e.innerText)).map((e) => e.innerText.replace(/\s+/g, ' ')).at(-1) ?? null)));
    await closeModal(p);
  }
  if (await tipSelect.count()) { await tipSelect.selectOption({ index: 0 }); await settle(p, 800); }

  // A search with no match: the empty text.
  const search = p.locator('input[placeholder="axtar: tərəf, sənəd №, təsvir"]');
  if (await search.count()) {
    await search.fill('zzzz-yoxdur');
    await settle(p, 1000);
    await dump('explain: search with no match');
  }
  await p.context().close();
}

async function other(tag, mutate, farm) {
  console.log(`== ${tag} ${farm}`);
  const p = await openMaya(mutate, farm);
  const dump = dumper(p);
  await dump('overview');
  await attention(p, dump);
  await p.context().close();
}

const young = (u) => { u.userKvMature = { ...(u.userKvMature || {}), f1k3: '2030' }; };
const MODES = [
  ['base', young],
  ['parsel-blok', (u) => { young(u); u.terminology = { l2: 'Parsel', l3: 'Blok' }; }],
];
console.log(`width ${width}`);
for (const [tag, mutate] of MODES) {
  await quba(tag, mutate);
  await other(tag, mutate, 'Bütün bağlar');
  await other(tag, mutate, 'Şamaxı Bağı');
}
await browser.close();
