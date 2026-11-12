// Gate S3 B11e2b (round 2), prototype with the owner data: the «Qaytar» of an off holder type after a kind change away
// and back (P:11620 keeps every other field, P:11446 `_ttOfF` keeps the off type), and after a «Haradan» farm change.
// Modes: `kind <away kind>` (Test turns its «Plastik yeşik» off, «Qaytar», kind → away → kocur, «Hara» Quba Bağı,
// save), `from` (the same, «Haradan» → Quba Bağı then back to Test), `empty` (G-2 at any width: Quba → Şamaxı yeşik 3,
// then Şamaxı itki 3; the header button is clicked by event, the 390 header covers it).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate2-kocur-proto.mjs <kind alis|kind gonder|from|empty> [width]
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const mode = process.argv[2] ?? 'kind';
const away = mode === 'kind' ? (process.argv[3] ?? 'alis') : null;
const width = Number(process.argv[mode === 'kind' ? 4 : 3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 350) => p.waitForTimeout(ms);
const card = (p) => p.locator('div.agri-modal-card').last();
// A constant of this script, evaluated inside the test page only (no outside input).
const findBlock = `[...document.querySelectorAll('div')].find((d) => getComputedStyle(d).borderRadius === '14px' && d.firstElementChild && /^Bağlararası köçürmə/.test(d.firstElementChild.innerText.trim()))`;
const block = (p) => p.evaluate((src) => { const b = eval(src); if (!b) return null; return [...b.children].map((c) => c.innerText.replace(/\n+/g, ' · ')); }, findBlock);
const modal = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    if (!c) return null;
    const vis = (e) => e.offsetParent !== null;
    return {
      inputs: [...c.querySelectorAll('input')].filter(vis).map((i) => `${i.type} «${i.value}»`),
      selects: [...c.querySelectorAll('select')].filter(vis).map((s) => `${s.value}=${s.selectedIndex < 0 ? '(none shown)' : s.options[s.selectedIndex].text} idx ${s.selectedIndex}`),
      lines: c.innerText.split('\n').filter((t) => /anbarda|çatmır|seçin|yazın|eyni|AŞIR|Dəyər/.test(t)),
    };
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
const journalTop = (p) => p.evaluate(() => [...document.querySelectorAll('tr.agri-row')].slice(0, 1).map((e) => [...e.children].map((t) => t.innerText).join(' / ')));
async function protoFarm(p, name) {
  if (width < 960) { await p.locator('button:visible').first().click(); await p.waitForTimeout(400); }
  await p.locator('button').filter({ has: p.locator('span', { hasText: /^(Quba Bağı|Şamaxı Bağı|Test|Bütün bağlar)$/ }) }).first().click();
  await p.waitForTimeout(300);
  await p.locator('div.agri-row').filter({ has: p.locator('span', { hasText: new RegExp(`^${name}$`) }) }).first().dispatchEvent('click');
  await p.waitForTimeout(700);
  if (width < 960) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
}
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
const kindSel = (p) => card(p).locator('select').first();

const order = (p) =>
  p.evaluate(() => {
    const intro = [...document.querySelectorAll('div')].find((e) => e.children.length === 0 && e.innerText.startsWith('Hərəkət yalnız qəbzlə'));
    if (!intro) return null;
    const out = [];
    for (const e of intro.parentElement.querySelectorAll(':scope > *, :scope > sc-if > *')) {
      if (!(e.offsetParent !== null) || e.tagName === 'SC-IF') continue;
      const r = e.getBoundingClientRect();
      out.push([Math.round(r.y), `${e.tagName} «${e.innerText.split(/\n/)[0].slice(0, 40)}»`]);
    }
    return out.sort((a, b) => a[0] - b[0]).map((x) => x.join(' '));
  });
async function receipt(p, kind, qty, place) {
  await p.getByRole('button', { name: /Yeni tara qəbzi/ }).dispatchEvent('click');
  await wait(p);
  await kindSel(p).selectOption(kind);
  await wait(p);
  const tsel = card(p).locator('select').nth(1);
  await tsel.selectOption(await tsel.evaluate((s) => [...s.options].find((o) => o.text.startsWith('Plastik yeşik')).value));
  await wait(p);
  const el = card(p).locator('input[placeholder="ədəd"]');
  await el.fill(qty);
  await el.dispatchEvent('change');
  await wait(p);
  if (kind === 'kocur') await pick(p, 'Hara', place);
  if (kind === 'itki') {
    await pick(p, 'Haradan', place);
    const n = card(p).locator('input[placeholder^="məs. Quba"]');
    await n.fill('gate test');
    await n.dispatchEvent('change');
    await wait(p);
  }
  await card(p).getByRole('button', { name: 'Qəbzi yaz' }).dispatchEvent('click');
  await wait(p, 700);
}

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);
  if (mode === 'empty') {
    await protoFarm(p, 'Quba Bağı');
    await receipt(p, 'kocur', '3', 'Şamaxı Bağı');
    await protoFarm(p, 'Şamaxı Bağı');
    show('E1 order Şamaxı (holds 3)', await order(p));
    await receipt(p, 'itki', '3', 'Şamaxı Bağı');
    show('E2 toasts', await toasts(p));
    show('E2 order Şamaxı (lost all)', await order(p));
    process.exit(0);
  }
  await protoFarm(p, 'Test');
  show('P0 off toggle', await p.evaluate(() => {
    const row = [...document.querySelectorAll('[title="Harada nə qədər — klik"]')].find((r) => r.innerText.startsWith('Plastik yeşik'));
    const b = [...row.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Aktiv');
    b?.click();
    return !!b;
  }));
  await wait(p, 600);
  await p.evaluate((src) => {
    const b = eval(src);
    [...b.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Qaytar')?.setAttribute('data-pwq', '1');
  }, findBlock);
  await p.locator('[data-pwq="1"]').click();
  await wait(p, 500);
  show('P1 Qaytar form', await modal(p));
  if (mode === 'kind') {
    await kindSel(p).selectOption(away);
    await wait(p);
    show(`P2 kind ${away}`, await modal(p));
    await kindSel(p).selectOption('kocur');
    await wait(p);
    show('P3 kind back to kocur', await modal(p));
    await pick(p, 'Hara', 'Quba Bağı');
  } else {
    await pick(p, 'Haradan', 'Quba Bağı');
    show('P2 Haradan Quba Bağı', await modal(p));
    await pick(p, 'Haradan', 'Test');
    show('P3 Haradan back to Test', await modal(p));
  }
  show('P4 before save', await modal(p));
  await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 700);
  show('P5 toasts', await toasts(p));
  show('P5 modal open', !!(await modal(p)));
  show('P5 journal', await journalTop(p));
  show('P5 block Test', await block(p));
} finally {
  await browser.close();
}
