// S3 B11d «Tara qəbzi» form on the prototype: the cases `mat/tara-modals.mjs` does not read (empty date, fields kept on
// a kind change, type change clears «Haradan», a type without holders, the per-kind option lists, the location detail
// «Qaytar», «Bütün bağlar», styles, itki / kocur saves). Quba Bağı, Sahib. Map: Materials Tara Modals Logic.md §4.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/receipt-proto.mjs [width] [write]
import { chromium, openProto, protoNav, protoFarm } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const write = process.argv[3] === 'write';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const card = (p) => p.locator('div.agri-modal-card').last();

const modal = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    if (!c) return null;
    const r = c.getBoundingClientRect();
    const vis = (e) => e.offsetParent !== null;
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      labels: [...c.querySelectorAll('label')].filter(vis).map((l) => l.innerText.trim().replace(/\s+/g, ' ')),
      lines: c.innerText.split('\n').map((t) => t.trim()).filter((t) => /—|seçin|yazın|çatmır|eyni|Dəyər|yoxdur|bilməz/.test(t)),
      inputs: [...c.querySelectorAll('input')].filter(vis).map((i) => `${i.type}=${i.value}`),
      selects: [...c.querySelectorAll('select')].filter(vis).map((s) => s.value),
      save: (() => { const b = [...c.querySelectorAll('button')].filter((x) => x.innerText.trim() === 'Qəbzi yaz')[0]; return b ? getComputedStyle(b).backgroundColor : null; })(),
    };
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
async function field(p, label, value) {
  const tag = await p.evaluate((label) => {
    document.querySelectorAll('[data-pw]').forEach((e) => e.removeAttribute('data-pw'));
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    const l = [...c.querySelectorAll('label')].find((x) => x.innerText.trim().replace(/\s+/g, ' ').startsWith(label));
    if (!l) return null;
    let el = l.nextElementSibling;
    if (!el || !/^(INPUT|SELECT)$/.test(el.tagName)) el = l.parentElement.querySelector('input, select');
    el.setAttribute('data-pw', '1');
    return el.tagName;
  }, label);
  if (!tag) { show(`(no field «${label}»)`, null); return; }
  const el = p.locator('[data-pw="1"]');
  if (tag === 'SELECT') await el.selectOption(value);
  else { await el.fill(value); await el.dispatchEvent('change'); }
  await wait(p, 250);
}
async function pick(p, label, item) {
  const ok = await p.evaluate((label) => {
    document.querySelectorAll('[data-pw]').forEach((e) => e.removeAttribute('data-pw'));
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    const l = [...c.querySelectorAll('label')].find((x) => x.innerText.trim() === label + ' *');
    if (!l) return false;
    l.parentElement.setAttribute('data-pw', 'box');
    return true;
  }, label);
  if (!ok) return `(no picker «${label}»)`;
  const box = p.locator('[data-pw="box"]');
  await box.locator('input').first().click();
  await wait(p, 250);
  const items = await box.locator('[data-selbox] > div div').allInnerTexts();
  const hit = box.locator('[data-selbox] > div div').filter({ hasText: new RegExp(`^${item}$`) });
  if (item && (await hit.count())) await hit.first().click();
  else await p.keyboard.press('Escape');
  await wait(p, 250);
  return items;
}
const kind = (p, k) => card(p).locator('select').first().selectOption(k).then(() => wait(p));
const type = (p, label) => card(p).locator('select').nth(1).selectOption({ label }).then(() => wait(p));
const open = async (p) => { await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click(); await wait(p); };
const cancel = async (p) => { await card(p).getByRole('button', { name: /^İmtina$/ }).click(); await wait(p); };
/** Styles of the balance line, the value box, the error box, a label, an input. */
const styles = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    const find = (re) => [...c.querySelectorAll('div, span')].find((e) => e.children.length === 0 && re.test(e.innerText));
    const st = (e) => { if (!e) return null; const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize}/${s.fontWeight} ${s.color} bg ${s.backgroundColor} bd ${s.borderTopColor} pad ${s.padding} rad ${s.borderRadius} m ${s.margin}`; };
    const err = [...c.querySelectorAll('div')].find((e) => getComputedStyle(e).backgroundColor === 'rgb(254, 242, 242)');
    return {
      balance: st(find(/— (anbarda|tərəfdə|hazırda)|Balansı görmək/)),
      value: st(find(/^Dəyər:/)),
      errorBox: st(err), errorText: st(err?.querySelector('span') ?? err?.lastElementChild), errorIcon: st(err?.querySelector('svg, i')),
      label: st(c.querySelector('label')),
      input: st(c.querySelector('input[type=number]')),
      head: st(c.firstElementChild), foot: st(c.lastElementChild),
    };
  });

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);

  await open(p);
  show('A1 open', await modal(p));
  await field(p, 'Say', '99999');
  await pick(p, 'Hara', 'Fermer dostu');
  show('A2 styles over', await styles(p));
  await field(p, 'Say', '1');
  await field(p, 'Tarix', '');
  show('A3 empty date', await modal(p));
  await field(p, 'Tarix', '2026-11-11');
  // kept on a kind change: qty, date, deposit, note
  await field(p, 'Depozit', '5');
  await field(p, 'Qeyd', 'x1');
  await kind(p, 'satis');
  show('A4 gonder→satis kept', await modal(p));
  await kind(p, 'qayit');
  show('A5 →qayit (from cleared, to farm)', await modal(p));
  show('A5 qayit to options', await pick(p, 'Hara', ''));
  await pick(p, 'Haradan', 'Fermer dostu');
  await type(p, 'Taxta palet · 15 ₼');
  show('A6 qayit type change clears from', await modal(p));
  show('A6 qayit Taxta palet holders', await pick(p, 'Haradan', ''));
  await type(p, 'dwadsaw · 350 ₼');
  show('A7 qayit dwadsaw (no holders)', await modal(p));
  show('A7 styles', await styles(p));
  await kind(p, 'itki');
  await type(p, 'Plastik yeşik · 3 ₼');
  show('A8 itki from options', await pick(p, 'Haradan', ''));
  show('A8 itki state', await modal(p));
  await kind(p, 'gonder');
  show('A9 gonder from options', await pick(p, 'Haradan', ''));
  await kind(p, 'alis');
  await field(p, 'Say', '1.5');
  show('A10 alis 1.5', await modal(p));
  await kind(p, 'kocur');
  show('A12 kocur to options', await pick(p, 'Hara', ''));
  await cancel(p);
  show('A13 after İmtina open', !!(await modal(p)));

  // location detail «Qaytar» → qayit prefilled
  await p.locator('div[title="Klik — ətraflı"]').filter({ hasText: 'Fermer dostu' }).first().click();
  await wait(p);
  await card(p).getByRole('button', { name: /^Qaytar$/ }).first().click();
  await wait(p);
  show('Q1 Qaytar prefill', await modal(p));
  await cancel(p);

  if (write) {
    await wait(p, 1500);
    await open(p);
    await kind(p, 'itki');
    await field(p, 'Say', '1');
    await field(p, 'İtki səbəbi', 'sındı');
    await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 600);
    show('W1 itki saved', await toasts(p));
    show('W1 journal top', await p.evaluate(() => [...document.querySelectorAll('tr.agri-row')].slice(0, 1).map((e) => [...e.children].map((t) => t.innerText).join(' | '))));
    await wait(p, 4000);
    await open(p);
    await kind(p, 'kocur');
    await field(p, 'Say', '1');
    await pick(p, 'Hara', 'Test');
    await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 600);
    show('W2 kocur saved', await toasts(p));
    show('W2 journal top', await p.evaluate(() => [...document.querySelectorAll('tr.agri-row')].slice(0, 1).map((e) => [...e.children].map((t) => t.innerText).join(' | '))));
    await wait(p, 4000);
  }

  await protoFarm(p, 'Bütün bağlar');
  await wait(p, 500);
  await open(p);
  show('B1 all farms open', await modal(p));
  show('B1 types', await card(p).locator('select').nth(1).evaluate((s) => [...s.options].map((o) => o.text)));
  show('B1 gonder from options', await pick(p, 'Haradan', ''));
  await cancel(p);
} finally {
  await browser.close();
}
