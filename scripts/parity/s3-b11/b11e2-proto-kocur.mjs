// S3 B11e2 on the prototype: the «Bağlararası köçürmə» block of the Tara tab (in / out rows, «Qaytar» and its receipt
// prefill) in Quba Bağı, Test, Şamaxı Bağı and «Bütün bağlar». Owner data has the Quba ↔ Test pairs (TA-012, TA-020 ..
// TA-028); `write` adds a Quba → Şamaxı pair in this page's localStorage, a partial loss there, and the returns.
// Map: wiki/prototype/Materials Tara Logic.md §7; receipt: Materials Tara Modals Logic.md §4.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/b11e2-proto-kocur.mjs [width] [write]
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const write = process.argv[3] === 'write';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 350) => p.waitForTimeout(ms);
const card = (p) => p.locator('div.agri-modal-card').last();

/** The inter-farm block: box, head, every direct child (heading or row) with its parts and styles. */
const block = (p, deep = false) =>
  p.evaluate((deep) => {
    const b = [...document.querySelectorAll('div')].find((d) => getComputedStyle(d).borderRadius === '14px' && d.firstElementChild && /^Bağlararası köçürmə/.test(d.firstElementChild.innerText.trim()));
    if (!b) return null;
    const sty = (e) => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return `${Math.round(q.x)},${Math.round(q.y)} ${Math.round(q.width)}x${Math.round(q.height)} ${s.fontSize}/${s.fontWeight} ${s.color} bg ${s.backgroundColor} pad ${s.padding}`; };
    const r = b.getBoundingClientRect();
    const rows = [...b.children].slice(1).map((c) => {
      const line = c.innerText.replace(/\n+/g, ' · ');
      if (!deep) return line;
      const parts = [...c.querySelectorAll('div, span, button')].filter((e) => e.children.length === 0 || e.tagName === 'BUTTON').map((e) => `${e.tagName} «${e.innerText.trim()}» ${sty(e)}${e.tagName === 'BUTTON' ? ` bd ${getComputedStyle(e).borderTopColor} rad ${getComputedStyle(e).borderRadius} min-h ${getComputedStyle(e).minHeight} ${getComputedStyle(e).cursor}` : ''}`);
      const s = getComputedStyle(c);
      return { line, box: sty(c), borderTop: `${s.borderTopWidth} ${s.borderTopColor}`, wrap: s.flexWrap, ls: s.letterSpacing, parts };
    });
    const o = { box: `${Math.round(r.width)}x${Math.round(r.height)}`, rows };
    if (deep) {
      const h = b.firstElementChild;
      const s = getComputedStyle(b);
      o.card = `bd ${s.borderTopColor} rad ${s.borderRadius} bg ${s.backgroundColor} mb ${s.marginBottom} overflow ${s.overflow}`;
      o.head = `${sty(h)} bb ${getComputedStyle(h).borderBottomColor}`;
      o.icon = (() => { const i = h.querySelector('svg'); const q = i.getBoundingClientRect(); return `${Math.round(q.width)} ${getComputedStyle(i).color}`; })();
      o.title = [...h.querySelectorAll('div div')].map(sty);
    }
    return o;
  }, deep);
const modal = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    if (!c) return null;
    const r = c.getBoundingClientRect();
    const vis = (e) => e.offsetParent !== null;
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean).filter((t) => t.length < 200),
      inputs: [...c.querySelectorAll('input')].filter(vis).map((i) => `${i.type} «${i.value}» ph «${i.placeholder}»`),
      selects: [...c.querySelectorAll('select')].filter(vis).map((s) => `${s.value}=${s.options[s.selectedIndex]?.text}`),
      save: (() => { const b = [...c.querySelectorAll('button')].filter(vis).at(-1); const s = getComputedStyle(b); return `${b.innerText.trim()} ${s.backgroundColor} ${s.cursor}`; })(),
    };
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
const journalTop = (p, n = 2) => p.evaluate((n) => [...document.querySelectorAll('tr.agri-row')].slice(0, n).map((e) => [...e.children].map((t) => t.innerText).join(' | ')), n);
const types = (p) => p.evaluate(() => [...document.querySelectorAll('[title="Harada nə qədər — klik"]')].map((e) => e.innerText.replace(/\n+/g, ' · ')));
/** Farm switcher (as scripts/parity/mat/tara-tab.mjs): open it, click the option whose label is exactly `name`. */
async function protoFarm(p, name) {
  if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(400); }
  await p.locator('button').filter({ has: p.locator('span', { hasText: /^(Quba Bağı|Şamaxı Bağı|Test|QA-Bağ|qa-bağ|QA-SEZON|QA-SEZON-2|Bütün bağlar)$/ }) }).first().click();
  await p.waitForTimeout(300);
  await p.locator('div.agri-row').filter({ has: p.locator("span", { hasText: new RegExp(`^${name}$`) }) }).first().dispatchEvent("click");
  await p.waitForTimeout(700);
  if (width < 960) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
}
async function say(p, v) {
  const el = card(p).locator('input[placeholder="ədəd"]');
  await el.fill(v);
  await el.dispatchEvent('change');
  await wait(p, 300);
}
/** Pick an option of a searchable select (mkSel) inside the top modal by its label. */
async function pick(p, label, item) {
  await p.evaluate((label) => {
    document.querySelectorAll('[data-pw]').forEach((e) => e.removeAttribute('data-pw'));
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    const l = [...c.querySelectorAll('label')].find((x) => x.innerText.trim() === label + ' *');
    l?.parentElement.setAttribute('data-pw', 'box');
  }, label);
  const box = p.locator('[data-pw="box"]');
  await box.locator('input').first().click();
  await wait(p, 250);
  await box.locator('[data-selbox] > div div').filter({ hasText: new RegExp(`^${item}$`) }).first().click();
  await wait(p, 250);
}
async function kocur(p, typeName, qty, to) {
  await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
  await wait(p);
  await card(p).locator('select').first().selectOption('kocur');
  await wait(p);
  const tsel = card(p).locator('select').nth(1);
  await tsel.selectOption(await tsel.evaluate((s, n) => [...s.options].find((o) => o.text.split(' · ')[0] === n).value, typeName));
  await wait(p);
  await say(p, qty);
  await pick(p, 'Hara', to);
  show(`  kocur ${typeName} ${qty} → ${to}`, (await modal(p)).text.filter((t) => /anbarda|Dəyər|seçin|eyni|çatmır/.test(t)).concat((await modal(p)).save));
  await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 600);
}
async function itki(p, typeName, qty) {
  await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
  await wait(p);
  await card(p).locator('select').first().selectOption('itki');
  await wait(p);
  const tsel = card(p).locator('select').nth(1);
  await tsel.selectOption(await tsel.evaluate((s, n) => [...s.options].find((o) => o.text.split(' · ')[0] === n).value, typeName));
  await wait(p);
  await say(p, qty);
  await pick(p, 'Haradan', 'Şamaxı Bağı');
  const note = card(p).locator('input[placeholder^="məs. Quba"]');
  await note.fill('sındı test');
  await note.dispatchEvent('change');
  await wait(p);
  await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 600);
}
/** «Qaytar» inside the inter-farm block (the location modal has its own «Qaytar»). */
const qaytar = (p, nth = 0) => ({
  click: async () => {
    await p.evaluate((nth) => {
      document.querySelectorAll('[data-pwq]').forEach((e) => e.removeAttribute('data-pwq'));
      const b = [...document.querySelectorAll('div')].find((d) => getComputedStyle(d).borderRadius === '14px' && d.firstElementChild && /^Bağlararası köçürmə/.test(d.firstElementChild.innerText.trim()));
      [...b.querySelectorAll('button')].filter((x) => x.innerText.trim() === 'Qaytar')[nth].setAttribute('data-pwq', '1');
    }, nth);
    await p.locator('[data-pwq="1"]').click();
  },
});

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);

  // Q. Quba Bağı with the owner data
  show('Q1 block Quba', await block(p, true));
  const qBtns = await p.locator('button', { hasText: /^Qaytar$/ }).count();
  show('Q1 Qaytar buttons on the page (block + none elsewhere)', qBtns);
  await qaytar(p).click();
  await wait(p);
  show('Q2 Qaytar receipt', await modal(p));
  await say(p, '60');
  show('Q3 qty 60 (> net 55)', (await modal(p)).text.filter((t) => /anbarda|Dəyər|çatmır/.test(t)).concat((await modal(p)).save));
  await say(p, '600');
  show('Q3 qty 600 (> balance 535)', (await modal(p)).text.filter((t) => /anbarda|Dəyər|çatmır/.test(t)).concat((await modal(p)).save));
  await card(p).getByRole('button', { name: 'İmtina' }).click();
  await wait(p);

  // T. Test farm, Bütün bağlar
  await protoFarm(p, 'Test');
  show('T1 block Test', await block(p));
  await protoFarm(p, 'Bütün bağlar');
  show('A1 block Bütün bağlar', await block(p, true));
  await protoFarm(p, 'Şamaxı Bağı');
  show('S0 block Şamaxı (no pair)', await block(p));

  if (write) {
    await protoFarm(p, 'Quba Bağı');
    await kocur(p, 'Plastik yeşik', '3', 'Şamaxı Bağı');
    show('W1 toasts', await toasts(p));
    await wait(p, 1700);
    await kocur(p, 'Bim', '1.5', 'Şamaxı Bağı');
    show('W2 toasts', await toasts(p));
    show('W2 journal', await journalTop(p));
    show('W2 block Quba', await block(p));
    await protoFarm(p, 'Şamaxı Bağı');
    show('W3 block Şamaxı', await block(p, true));
    show('W3 types Şamaxı (auto types)', await types(p));
    await wait(p, 1700);
    // 390: after a farm switch the mobile menu backdrop covers the header button; the rest runs at 1280 only.
    if (width < 960) { show('390 stop', 'the loss and returns are measured at 1280'); await browser.close(); process.exit(0); }
    // a partial loss in Şamaxı: physical 3 → 1, net stays 3
    await itki(p, 'Plastik yeşik', '2');
    show('W4 itki toasts', await toasts(p));
    show('W4 block Şamaxı', await block(p));
    await qaytar(p).click();
    await wait(p);
    show('W5 Qaytar Plastik yeşik (qR = min(net 3, balance 1))', await modal(p));
    await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 600);
    show('W5 toasts', await toasts(p));
    show('W5 journal', await journalTop(p, 1));
    show('W5 block Şamaxı', await block(p));
    await wait(p, 1700);
    // Bim 1.5: return it in full, after a type change test
    const n = await p.locator('button', { hasText: /^Qaytar$/ }).count();
    show('W6 Qaytar count', n);
    await qaytar(p).click();
    await wait(p);
    show('W6 Qaytar Bim', await modal(p));
    await card(p).getByRole('button', { name: 'Qəbzi yaz' }).dblclick();
    await wait(p, 600);
    show('W6 toasts (double click)', await toasts(p));
    show('W6 journal', await journalTop(p, 3));
    show('W6 block Şamaxı', await block(p));
    const left = await modal(p);
    show('W6 modal still open after the double click', left && left.text.slice(0, 3));
    if (left) await card(p).getByRole('button').filter({ hasText: /^(İmtina|Bağla|Aydındır)$/ }).first().click().catch(() => {});
    await wait(p, 400);
    await protoFarm(p, 'Quba Bağı');
    show('W7 block Quba', await block(p));
    await protoFarm(p, 'Bütün bağlar');
    show('W8 block Bütün bağlar', await block(p));
    // X. «Qaytar», then the type changed away and back: the prefill loses typeIdTo / ret (P:11774 clears them)
    await protoFarm(p, 'Quba Bağı');
    await qaytar(p).click();
    await wait(p);
    const tsel = card(p).locator('select').nth(1);
    const bim = await tsel.inputValue();
    await tsel.selectOption(await tsel.evaluate((s) => [...s.options].find((o) => o.text.startsWith('Plastik yeşik')).value));
    await wait(p);
    await tsel.selectOption(bim);
    await wait(p);
    await say(p, '5');
    show('X1 after type change and back', (await modal(p)).inputs.concat((await modal(p)).save));
    await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 600);
    show('X1 toasts', await toasts(p));
    show('X1 journal', await journalTop(p, 1));
    show('X1 block Quba', await block(p));
  }
} finally {
  await browser.close();
}
