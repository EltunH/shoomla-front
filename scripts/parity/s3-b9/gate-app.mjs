// S3 B9a gate round 1 (app side): Materiallar › Anbar «Sahədə işlək» card and group on the dev server (MSW).
// Usage: node scripts/parity/s3-b9/gate-app.mjs [width] [email] [mode]
// mode: main (default: cards, group, rows, lines, styles, toggles, categories, search), farms (Şamaxı, «Bütün bağlar»),
// ziyan (a full loss from the field of one material, then the group again), en (English UI).
// Read-only on the repo; a page load resets the mock DB, so the ziyan mode changes nothing that survives.
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const mode = process.argv[4] ?? 'main';
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);

const browser = await chromium.launch();

async function login(path = '/materials') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    window.__auth = null;
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const headers = new Headers(init?.headers ?? (typeof input === 'string' ? undefined : input.headers));
      if (headers.get('authorization')) window.__auth = headers.get('authorization');
      return original(input, init);
    };
  });
  const p = await context.newPage();
  await p.goto(`http://localhost:5173${path}`);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1500);
  return p;
}

async function pickFarm(p, name) {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.waitForTimeout(300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).first().click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1000);
}

/** State cards: text, size, cursor, pressed. */
const stateCards = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('button[aria-pressed]')]
      .filter((b) => b.offsetParent && /Sahədə işlək|Anbarda|Yararsız|In the field|In stock|Unusable/.test(b.innerText) && !/qeyd ·|records ·/.test(b.innerText))
      .map((b) => {
        const r = b.getBoundingClientRect();
        const c = getComputedStyle(b);
        const n = b.querySelector('.tnum');
        const nc = n ? getComputedStyle(n) : null;
        return `${b.innerText.replace(/\s+/g, ' ')} | ${Math.round(r.width)}x${Math.round(r.height)} ${c.cursor} pressed=${b.getAttribute('aria-pressed')} bg=${c.backgroundColor} bl=${c.borderInlineStartWidth}/${c.borderInlineStartColor} bt=${c.borderTopColor} pad=${c.padding} num=${nc?.fontSize}/${nc?.fontWeight}/${nc?.color}`;
      }),
  );
const catCards = (p) =>
  p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /(qeyd|maşın|records|machines) ·/.test(b.innerText)).map((b) => b.innerText.replace(/\s+/g, ' ')));
/** Every group: heading, head count, material rows (text) and open lines. */
const groupsOf = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('section')].filter((s) => s.offsetParent && s.querySelector('h2')).map((s) => {
      const head = s.querySelector('h2').parentElement.parentElement.innerText.replace(/\n+/g, ' · ');
      const rows = [...s.querySelectorAll('div')].filter((d) => d.querySelector(':scope > button[aria-expanded]')).map((d) => d.innerText.replace(/\n+/g, ' · '));
      const lines = [...s.querySelectorAll('div')].filter((d) => d.offsetParent && getComputedStyle(d).paddingInlineStart === '48px').map((d) => d.innerText.replace(/\n+/g, ' · '));
      return { head, rows, lines };
    }),
  );
const searchBar = (p) =>
  p.evaluate(() => {
    const i = [...document.querySelectorAll('input')].find((x) => /material/i.test(x.placeholder));
    const bar = i?.parentElement;
    return bar ? { text: bar.innerText.replace(/\n+/g, ' | '), ph: i.placeholder, buttons: [...bar.querySelectorAll('button')].map((b) => b.innerText.trim()) } : null;
  });
async function openAll(p, heading) {
  const sec = p.locator('section').filter({ has: p.getByRole('heading', { name: heading, exact: true }) });
  if (!(await sec.count())) return;
  const n = await sec.getByRole('button', { expanded: false }).count();
  for (let i = 0; i < n; i++) await sec.getByRole('button', { expanded: false }).first().click();
  await p.waitForTimeout(300);
}
/** Styles of the field group: card, head, first material row and first line, and their columns. */
const fieldStyles = (p) =>
  p.evaluate(() => {
    const s = [...document.querySelectorAll('section')].find((x) => x.querySelector('h2')?.innerText === 'Sahədə işlək');
    if (!s) return null;
    const st = (e) => { if (!e) return null; const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} pad=${c.padding} fs=${c.fontSize}/${c.fontWeight} col=${c.color} bg=${c.backgroundColor} bt=${c.borderTopWidth} ${c.borderTopColor} ta=${c.textAlign}`; };
    const head = s.querySelector('h2').parentElement.parentElement;
    const row = [...s.querySelectorAll('div')].find((d) => d.querySelector(':scope > button[aria-expanded]'));
    const line = [...s.querySelectorAll('div')].find((d) => getComputedStyle(d).paddingInlineStart === '48px');
    return {
      card: st(s), head: st(head), headCount: st(head.lastElementChild), tile: st(head.firstElementChild),
      row: st(row), rowKids: row ? [...row.children].filter((k) => k.tagName !== 'BUTTON').map((k) => `${(k.textContent || '').trim()}: ${st(k)}`) : null,
      line: st(line), lineKids: line ? [...line.children].map((k) => `${(k.textContent || '').trim()}: ${st(k)}`) : null,
      scroll: [document.documentElement.scrollWidth, document.documentElement.clientWidth],
    };
  });

try {
  const p = await login(mode === 'ziyan' ? '/finance' : '/materials');
  await p.getByRole('heading', { name: /Sahədə işlək|In the field/ }).first().waitFor({ timeout: 15000 }).catch(() => {});
  if (mode === 'main') {
    show('A0 state cards', await stateCards(p));
    show('A1 category cards', await catCards(p));
    show('A2 search bar', await searchBar(p));
    await openAll(p, 'Sahədə işlək');
    show('A3 groups', await groupsOf(p));
    show('A4 field styles', await fieldStyles(p));
    // Card toggle twice.
    const card = p.getByRole('button', { name: /^Sahədə işlək/ });
    await card.click(); await p.waitForTimeout(300);
    show('B1 card on', { cards: await stateCards(p), groups: (await groupsOf(p)).map((g) => g.head) });
    await card.click(); await p.waitForTimeout(300);
    show('B2 card off', { groups: (await groupsOf(p)).map((g) => g.head) });
    // Another state card on, then the field card (switch).
    await p.getByRole('button', { name: /^Anbarda/ }).click(); await p.waitForTimeout(200);
    await card.click(); await p.waitForTimeout(300);
    show('B3 Anbarda then field', { pressed: await stateCards(p), groups: (await groupsOf(p)).map((g) => g.head) });
    await card.click(); await p.waitForTimeout(200);
    // Categories.
    for (const c of ['İnventar', 'Gübrə-dərman', 'Ting']) {
      const b = p.getByRole('button', { name: new RegExp(`^${c}`) });
      await b.click(); await p.waitForTimeout(300);
      show(`C ${c}`, { cards: (await stateCards(p)).map((x) => x.split(' | ')[0]), groups: (await groupsOf(p)).map((g) => `${g.head} [${g.rows.length} rows]`) });
      await b.click(); await p.waitForTimeout(200);
    }
    // Field card on, then a category: the filter resets.
    await card.click(); await p.waitForTimeout(200);
    await p.getByRole('button', { name: /^Ting/ }).click(); await p.waitForTimeout(300);
    show('C2 field on then Ting', { cards: (await stateCards(p)).map((x) => x.split(' | ')[0]), groups: (await groupsOf(p)).map((g) => g.head) });
    await p.getByRole('button', { name: /^Ting/ }).click(); await p.waitForTimeout(300);
    // Search.
    const q = p.getByPlaceholder(/material/i).first();
    for (const v of ['', '   ', 'zzz', 'ağac', 'AĞAC', 'kvartal', '1-ci kvartal', 'cərgə', '2 ₼', '2 ₼/metr', '0,8', 'tros', 'golden', 'Şaftalı']) {
      await q.fill(v); await p.waitForTimeout(250);
      const gs = await groupsOf(p);
      show(`Q «${v}»`, { bar: (await searchBar(p))?.buttons, groups: gs.map((g) => `${g.head} [${g.rows.map((r) => r.split(' · ')[0]).join(', ')}]`), empty: await p.evaluate(() => document.body.innerText.includes('tapılmadı')) });
    }
    await q.fill('');
    // Search 'golden' then open its row: are all lines and the full total kept?
    await q.fill('1-ci kvartal'); await p.waitForTimeout(250);
    await openAll(p, 'Sahədə işlək');
    show('Q2 «1-ci kvartal» opened', (await groupsOf(p)).find((g) => g.head.startsWith('Sahədə')));
  }
  if (mode === 'farms') {
    for (const f of ['Şamaxı Bağı', 'Bütün bağlar']) {
      await pickFarm(p, f);
      await openAll(p, 'Sahədə işlək');
      show(`F ${f} cards`, await stateCards(p));
      show(`F ${f} cats`, await catCards(p));
      show(`F ${f} field`, (await groupsOf(p)).find((g) => /Sahədə/.test(g.head)));
      show(`F ${f} other heads`, (await groupsOf(p)).map((g) => g.head));
    }
  }
  if (mode === 'ziyan') {
    // A full loss of «Anker» (120 ədəd) from the field of f1k1, as Maliyyə › Ziyan writes it (AN-87, S3 B3).
    const res = await p.evaluate(async () => {
      const today = new Date().toISOString().slice(0, 10);
      const r = await fetch('http://localhost:3000/v1/finance/write-offs', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: window.__auth },
        body: JSON.stringify({ farmId: 'f1', businessDate: today, category: 'MATERIAL', parcelId: 'f1k1', fieldMaterial: 'Anker', quantityMilli: 120000, description: 'gate test', clientUuid: crypto.randomUUID() }),
      });
      return `${r.status} ${await r.text()}`;
    });
    show('Z0 write', res.slice(0, 200));
    // First visit of Anbar after the write, inside the SPA (no reload: a page load resets the mock DB).
    await p.getByRole('link', { name: /Materiallar/ }).first().click(); await p.waitForTimeout(1500);
    await openAll(p, 'Sahədə işlək');
    show('Z1 cards', await stateCards(p));
    show('Z2 field', (await groupsOf(p)).find((g) => /Sahədə/.test(g.head)));
  }
  if (mode === 'en') {
    await p.evaluate(() => { localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'en' }, version: 1 })); });
    await p.reload(); await p.waitForTimeout(800);
    if (await p.getByLabel(/E-poçt|Email/).count()) {
      await p.getByLabel(/E-poçt|Email/).first().fill(email);
      await p.getByLabel(/Parol|Password/).first().fill('demo1234');
      await p.getByRole('button', { name: /Daxil ol|Sign in|Log in/ }).click();
      await p.waitForLoadState('networkidle'); await p.waitForTimeout(1500);
    }
    const h = await p.locator('section h2').allInnerTexts();
    show('E0 headings', h);
    const first = h[0];
    if (first) await openAll(p, first);
    show('E1 groups', (await groupsOf(p)).slice(0, 1));
    show('E2 cards', await stateCards(p));
  }
} finally {
  await browser.close();
}
