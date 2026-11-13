// S3 B9a gate round 1 (prototype side): Materiallar › Anbar «Sahədə işlək» card and group with the owner's data.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b9/gate-proto.mjs [width] [mode]
// mode: main (Quba: cards, group, rows, lines, styles, toggles, categories, search), farms (Şamaxı, Test, «Bütün
// bağlar»), zero (one field row brought to 0 by a delta in this browser session only), roles (Operator, Baxış).
// Read-only: nothing is saved; changes to the owner data live only in this browser context.
import { chromium, LOGINS, openFin, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const mode = process.argv[3] ?? 'main';
const browser = await chromium.launch();

async function open(email = LOGINS.sahib, mutate) {
  const p = await openFin(browser, width, { email, noNav: true, mutate });
  if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Materiallar' }).first().click();
  await p.waitForTimeout(1000);
  return p;
}
async function setFarm(p, name) {
  await p.locator('button').filter({ has: p.locator('span', { hasText: /^(Quba Bağı|Şamaxı Bağı|Test|QA-Bağ|qa-bağ|QA-SEZON|QA-SEZON-2|Bütün bağlar)$/ }) }).first().click();
  await p.waitForTimeout(300);
  await p.locator('div.agri-row').filter({ has: p.locator('span', { hasText: new RegExp(`^${name}$`) }) }).first().click();
  await p.waitForTimeout(800);
}
/** State cards (the grid with minmax 240px). */
const stateCards = (p) =>
  p.evaluate(() => {
    const g = [...document.querySelectorAll('div')].find((d) => d.offsetParent && getComputedStyle(d).gridTemplateColumns && d.style.gridTemplateColumns?.includes('240px'));
    return g ? [...g.children].map((c) => { const r = c.getBoundingClientRect(); const s = getComputedStyle(c); return `${c.innerText.replace(/\s+/g, ' ')} | ${Math.round(r.width)}x${Math.round(r.height)} ${s.cursor} bg=${s.backgroundColor} bt=${s.borderTopColor}`; }) : null;
  });
const catCards = (p) =>
  p.evaluate(() => {
    const g = [...document.querySelectorAll('div')].find((d) => d.offsetParent && d.style.gridTemplateColumns?.includes('210px'));
    return g ? [...g.children].map((c) => c.innerText.replace(/\s+/g, ' ')) : null;
  });
/** Group cards: head text, material rows, open location rows. */
const groupsOf = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('div')].filter((d) => d.offsetParent && d.style.borderRadius === '14px' && d.style.overflow === 'hidden' && /\d+ qeyd/.test(d.firstElementChild?.innerText ?? '')).map((card) => ({
      head: card.firstElementChild.innerText.replace(/\n+/g, ' · '),
      rows: [...card.querySelectorAll('div.agri-row')].map((r) => r.innerText.replace(/\n+/g, ' · ')),
      lines: [...card.querySelectorAll('div')].filter((d) => d.style.padding === '9px 20px 9px 48px').map((d) => d.innerText.replace(/\n+/g, ' · ')),
    })),
  );
const searchBar = (p) =>
  p.evaluate(() => {
    const i = [...document.querySelectorAll('input')].find((x) => x.offsetParent && /axtar/.test(x.placeholder) && /material/.test(x.placeholder));
    return i ? { ph: i.placeholder, bar: i.parentElement.innerText.replace(/\n+/g, ' | ') } : null;
  });
async function openField(p) {
  const card = p.locator('div[style*="border-radius: 14px"][style*="overflow: hidden"]').filter({ hasText: 'Sahəyə qoyulub, istifadədədir' }).first();
  const rows = card.locator('div.agri-row');
  const n = await rows.count();
  for (let i = 0; i < n; i++) { await rows.nth(i).click(); await p.waitForTimeout(60); }
  await p.waitForTimeout(300);
}
const fieldStyles = (p) =>
  p.evaluate(() => {
    const card = [...document.querySelectorAll('div')].find((d) => d.offsetParent && d.style.borderRadius === '14px' && /^Sahədə işlək/.test(d.innerText));
    if (!card) return null;
    const st = (e) => { if (!e) return null; const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} pad=${c.padding} fs=${c.fontSize}/${c.fontWeight} col=${c.color} bg=${c.backgroundColor} bt=${c.borderTopWidth} ${c.borderTopColor}`; };
    const head = card.firstElementChild;
    const row = card.querySelector('div.agri-row');
    const line = [...card.querySelectorAll('div')].find((d) => d.style.padding === '9px 20px 9px 48px');
    return {
      card: st(card), head: st(head), headCount: st(head.lastElementChild), row: st(row),
      rowKids: row ? [...row.children].map((k) => `${(k.textContent || '').trim()}: ${st(k)}`) : null,
      line: st(line), lineKids: line ? [...line.children].map((k) => `${(k.textContent || '').trim()}: ${st(k)}`) : null,
      scroll: [document.documentElement.scrollWidth, document.documentElement.clientWidth],
    };
  });
async function search(p, v) {
  const q = p.locator('input[placeholder*="material"]').first();
  await q.fill(v); await q.dispatchEvent('change'); await p.waitForTimeout(400);
}

try {
  if (mode === 'main') {
    const p = await open();
    show('A0 state cards', await stateCards(p));
    show('A1 category cards', await catCards(p));
    show('A2 search bar', await searchBar(p));
    await openField(p);
    const gs = await groupsOf(p);
    show('A3 field group', gs[0]);
    show('A3b other heads', gs.slice(1).map((g) => g.head));
    show('A4 field styles', await fieldStyles(p));
    // Card toggle twice.
    const card = () => p.locator('div[style*="240px"] > div').filter({ hasText: 'Sahədə işlək' }).first();
    await card().click(); await p.waitForTimeout(400);
    show('B1 card on', { cards: await stateCards(p), groups: (await groupsOf(p)).map((g) => g.head) });
    await card().click(); await p.waitForTimeout(400);
    show('B2 card off', (await groupsOf(p)).map((g) => g.head));
    for (const c of ['İnventar', 'Gübrə-dərman', 'Ting']) {
      await p.locator('div[style*="210px"] > div').filter({ hasText: c }).first().click(); await p.waitForTimeout(400);
      show(`C ${c}`, { cards: (await stateCards(p))?.map((x) => x.split(' | ')[0]), groups: (await groupsOf(p)).map((g) => `${g.head} [${g.rows.length} rows]`) });
      await p.locator('div[style*="210px"] > div').filter({ hasText: c }).first().click(); await p.waitForTimeout(300);
    }
    await card().click(); await p.waitForTimeout(300);
    await p.locator('div[style*="210px"] > div').filter({ hasText: 'Ting' }).first().click(); await p.waitForTimeout(400);
    show('C2 field on then Ting', { cards: (await stateCards(p))?.map((x) => x.split(' | ')[0]), groups: (await groupsOf(p)).map((g) => g.head) });
    await p.locator('div[style*="210px"] > div').filter({ hasText: 'Ting' }).first().click(); await p.waitForTimeout(300);
    for (const v of ['   ', 'zzz', 'ağac', 'AĞAC', 'kvartal', '1-ci kvartal', 'cərgə', '7 ₼', '0,80', '0.8', 'tros', 'golden', 'Şaftalı']) {
      await search(p, v);
      const g2 = await groupsOf(p);
      show(`Q «${v}»`, { bar: (await searchBar(p))?.bar, groups: g2.map((g) => `${g.head} [${g.rows.map((r) => r.split(' · ').slice(0, 3).join(' ')).join(', ')}]`) });
    }
    await search(p, '1-ci kvartal');
    await openField(p);
    show('Q2 «1-ci kvartal» field opened', (await groupsOf(p))[0]);
  }
  if (mode === 'farms') {
    const p = await open();
    for (const f of ['Şamaxı Bağı', 'Test', 'Bütün bağlar']) {
      await setFarm(p, f).catch((e) => show(`farm ${f} ERR`, e.message.slice(0, 100)));
      await openField(p);
      show(`F ${f} cards`, await stateCards(p));
      show(`F ${f} cats`, await catCards(p));
      const gs = await groupsOf(p);
      show(`F ${f} field`, gs.find((g) => g.head.startsWith('Sahədə')));
      show(`F ${f} heads`, gs.map((g) => g.head));
    }
  }
  if (mode === 'zero') {
    // «Anker» of «Nar · 1-ci kvartal» (2 ədəd) fully taken by a delta, as a Ziyan from the field writes it (P:13863).
    const p = await open(LOGINS.sahib, (u) => { u.matDeltas = { ...(u.matDeltas || {}), 'um1790852415449-0': -2 }; });
    await openField(p);
    show('Z1 cards', await stateCards(p));
    const g = (await groupsOf(p))[0];
    show('Z2 field head', g.head);
    show('Z2 Anker', [g.rows.find((r) => r.startsWith('Anker')), g.lines.filter((l) => l.startsWith('Nar'))]);
  }
  if (mode === 'roles') {
    for (const [who, email] of [['operator', 'qa-operator@qa.az'], ['baxis', 'qa-baxis@qa.az'], ['operatorKamran', LOGINS.operator]]) {
      const p = await open(email).catch(() => null);
      if (!p) { show(`R ${who}`, 'no page'); continue; }
      const navs = await p.locator('.agri-nav').allInnerTexts();
      show(`R ${who} nav`, navs.some((n) => n.includes('Materiallar')));
      if (navs.some((n) => n.includes('Materiallar'))) {
        await openField(p);
        show(`R ${who} cards`, await stateCards(p));
        show(`R ${who} search`, await searchBar(p));
        const g = (await groupsOf(p))[0];
        show(`R ${who} field`, g ? { head: g.head, rows: g.rows.slice(0, 4), lines: g.lines.slice(0, 6) } : null);
        await search(p, '7');
        show(`R ${who} search «7»`, (await groupsOf(p)).map((x) => x.head));
      }
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
