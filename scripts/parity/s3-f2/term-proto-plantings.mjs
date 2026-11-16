// S3 F2a / F2b inventory drafts (Q138 a): which prototype plantings texts follow the terminology toggle. Runs the
// prototype twice, base terms and `terminology {l2:'Parsel', l3:'Blok'}` (this page's storage only, never the owner
// file), on Quba Bağı: «Əkmələr» list (KPI, title, search, empty search), the panel of «Şaftalı · 2-ci kvartal» (6
// sections, section plantings Cresthaven / Redhaven / Elegant Lady), an expanded card, the new planting drawer from
// «+ Əkmə bu kvartala» (scope options), the loss dialog (loss + move tab, a bad target row), the delete dialog and the
// close-season dialog. Dumps visible text lines with kvartal / seksiya / parsel / blok per screen (dialogs: only lines
// that were not on the page before). Nothing is saved: every dialog / drawer is closed with Escape.
// Maps: wiki/prototype/Planting Drawer Logic.md, Plantings Loss Replant Logic.md, Season Dialogs Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-f2/term-proto-plantings.mjs [width] > out/term-proto-plantings-<width>.txt
import { chromium, openFin, finFarm } from '../fin-a/lib.mjs';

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
      if (t && rx.test(t) && t.length < 500 && !seen.has(t)) { seen.add(t); out.push(t); }
    };
    for (const el of document.querySelectorAll('body *')) {
      if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
      for (const n of el.childNodes) if (n.nodeType === 3) take(n.textContent);
      if (el.placeholder) take(`[placeholder] ${el.placeholder}`);
      if (el.title) take(`[title] ${el.title}`);
      if (el.tagName === 'SELECT') for (const o of el.options) take(`[option] ${o.text}`);
    }
    return out;
  }, RX.source);

const visible = (p, text, exact = true) => p.getByText(text, { exact }).locator('visible=true').first();

async function nav(p, label) {
  if (width < 820) {
    await p.locator('button:visible').first().click();
    await p.locator('.agri-nav', { hasText: label }).first().waitFor();
  }
  await p.locator('.agri-nav', { hasText: label }).first().click();
  await p.locator('.agri-row').first().waitFor();
}
/** Opens «Şaftalı · 2-ci kvartal» (the row that lists Cresthaven) and waits for its tabs. */
async function openPanel(p) {
  await nav(p, 'Əkmələr');
  await p.locator('.agri-row').filter({ hasText: 'Cresthaven' }).filter({ hasText: /2-ci (kvartal|parsel)/ }).first().click();
  await visible(p, 'Cərgə xəritəsi').waitFor();
}
/** Expands the first Cresthaven card of the panel (a planting on one section). */
async function openCard(p) {
  await openPanel(p);
  await p.locator('.agri-row').filter({ has: p.getByText('Cresthaven', { exact: true }) }).last().click();
  await visible(p, 'Əkim tarixi').waitFor();
}

const MODES = [
  ['base', undefined],
  ['parsel-blok', (u) => { u.terminology = { l2: 'Parsel', l3: 'Blok' }; }],
];
// One fresh page per screen (the prototype must never be resized or left with a modal open).
async function screen(tag, mutate, name, go, { diff = false } = {}) {
  const p = await openFin(browser, width, { noNav: true, mutate });
  await finFarm(p, 'Quba Bağı');
  p.setDefaultTimeout(10000);
  console.log(`== ${tag} ${name}`);
  try {
    let old = new Set();
    if (go.before) {
      await go.before(p);
      old = new Set(await lines(p));
    }
    await (go.run ?? go)(p);
    for (const l of await lines(p)) if (!diff || !old.has(l)) console.log(l);
  } catch (error) {
    console.log(`NOT REACHED: ${String(error.message).split('\n')[0]}`);
  }
  await p.keyboard.press('Escape').catch(() => {});
  await p.context().close();
}

for (const [tag, mutate] of MODES) {
  await screen(tag, mutate, 'plantings list', (p) => nav(p, 'Əkmələr'));
  await screen(tag, mutate, 'plantings list, search «zzz»', async (p) => {
    await nav(p, 'Əkmələr');
    await p.getByPlaceholder('Axtar: kvartal, sort…').fill('zzz');
    await visible(p, 'Kvartal tapılmadı.').waitFor();
  });
  await screen(tag, mutate, 'panel + expanded section card', openCard);
  await screen(tag, mutate, 'new planting drawer from the panel', {
    before: openPanel,
    run: async (p) => {
      await visible(p, '+ Əkmə bu kvartala').click();
      await visible(p, 'Yeni əkmə').waitFor();
      await visible(p, 'Canlı hesablama', false).waitFor();
    },
  }, { diff: true });
  await screen(tag, mutate, 'loss dialog (loss tab)', {
    before: openCard,
    run: async (p) => {
      await visible(p, 'İtki / köçür').click();
      await visible(p, 'Ağac itkisi / köçürmə').waitFor();
    },
  }, { diff: true });
  await screen(tag, mutate, 'loss dialog (move tab, target picked, bad row 999)', {
    before: openCard,
    run: async (p) => {
      await visible(p, 'İtki / köçür').click();
      await visible(p, 'Başqa yerə köçürmə').click();
      const target = p.locator('select:visible').filter({ has: p.locator('option', { hasText: 'seçin' }) }).first();
      await target.waitFor();
      const before = await lines(p);
      console.log('-- move tab before the pick');
      for (const l of before) console.log(l);
      await target.selectOption({ index: 1 });
      await p.getByPlaceholder('məs. 3 və ya 3-4').fill('999');
      await p.waitForFunction(() => document.body.innerText.includes('içində olmalıdır'), null, { timeout: 3000 }).catch(() => {});
      console.log('-- after pick + 999');
    },
  }, { diff: true });
  await screen(tag, mutate, 'delete dialog', {
    before: openCard,
    run: async (p) => {
      await visible(p, 'Sil').click();
      await visible(p, 'Əkməni sil?', false).waitFor();
    },
  }, { diff: true });
  await screen(tag, mutate, 'close-season dialog', {
    before: async (p) => {
      await nav(p, 'Əkmələr');
      await visible(p, 'İdarə et ›').click();
      await visible(p, 'Sezonu bağla').waitFor();
    },
    run: async (p) => {
      await visible(p, 'Sezonu bağla').click();
      await p.getByText('— sezonu bağla', { exact: false }).locator('visible=true').first().waitFor();
    },
  }, { diff: true });
}
await browser.close();
