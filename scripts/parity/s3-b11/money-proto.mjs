// S3 B11d2 «Tara qəbzi» money toggles on the prototype: the alış money block (Sərmayə), the satış maya toggle (Məsrəf
// drawer) and the qaldı income toggle (Gəlir drawer, pending receipt). Quba Bağı, Sahib, owner data. One page per width.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/money-proto.mjs [width] [write]
import { chromium, openProto, protoNav, protoFarm } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const write = process.argv[3] === 'write';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const card = (p) => p.locator('div.agri-modal-card').last();

const state = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    if (!c) return null;
    const vis = (e) => e.offsetParent !== null;
    const save = [...c.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Qəbzi yaz');
    const err = [...c.querySelectorAll('div')].find((e) => getComputedStyle(e).backgroundColor === 'rgb(254, 242, 242)' && getComputedStyle(e).borderRadius === '9px');
    return {
      h: Math.round(c.getBoundingClientRect().height),
      labels: [...c.querySelectorAll('label')].filter(vis).map((l) => l.innerText.trim().replace(/\s+/g, ' ')),
      inputs: [...c.querySelectorAll('input')].filter(vis).map((i) => `${i.type}=${i.value}${i.placeholder ? ` ph «${i.placeholder}»` : ''}`),
      error: err ? err.innerText.trim() : null,
      save: save ? getComputedStyle(save).backgroundColor : null,
    };
  });
// Every visible text node of the card under the deposit field: hints, toggle texts, segment buttons.
const texts = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    return [...c.querySelectorAll('button, div, span')]
      .filter((e) => e.offsetParent !== null && e.children.length === 0 && e.innerText.trim())
      .map((e) => e.innerText.trim().replace(/\s+/g, ' '));
  });
const toggleInfo = (p, re) =>
  p.evaluate((src) => {
    const re = new RegExp(src);
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    const b = [...c.querySelectorAll('button')].find((x) => re.test(x.innerText));
    if (!b) return null;
    const box = (e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} bg ${s.backgroundColor} bd ${s.borderTopColor} rad ${s.borderRadius} pad ${s.padding} ${s.fontSize}/${s.fontWeight} c ${s.color} lh ${s.lineHeight}`; };
    const sw = b.firstElementChild;
    return { text: b.innerText.trim(), button: box(b), switch: sw ? box(sw) : null, knob: sw?.firstElementChild ? `${box(sw.firstElementChild)} left ${getComputedStyle(sw.firstElementChild).left}` : null, label: b.lastElementChild ? box(b.lastElementChild) : null };
  }, re.source);
const segInfo = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    return [...c.querySelectorAll('button')].filter((b) => /^(Nağd|Nisyə)/.test(b.innerText.trim())).map((b) => { const s = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(r.width)}x${Math.round(r.height)} bg ${s.backgroundColor} c ${s.color} bd ${s.borderTopColor} ${s.fontSize}/${s.fontWeight} rad ${s.borderRadius} pad ${s.padding}`; });
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
async function mark(p, label, root = 'card') {
  return p.evaluate(([label, root]) => {
    document.querySelectorAll('[data-pw]').forEach((e) => e.removeAttribute('data-pw'));
    document.querySelectorAll('[data-pwbox]').forEach((e) => e.removeAttribute('data-pwbox'));
    const c = root === 'card' ? [...document.querySelectorAll('div.agri-modal-card')].at(-1) : document.querySelector('.agri-drawer-body');
    const l = [...c.querySelectorAll('label')].find((x) => { const t = x.innerText.trim().replace(/\s+/g, ' '); return t === label || t.startsWith(label + ' '); });
    if (!l) return null;
    let el = l.nextElementSibling;
    if (!el || !/^(INPUT|SELECT)$/.test(el.tagName)) el = l.parentElement.querySelector('input, select');
    el.setAttribute('data-pw', '1');
    l.parentElement.setAttribute('data-pwbox', '1');
    return el.tagName;
  }, [label, root]);
}
async function field(p, label, value) {
  const tag = await mark(p, label);
  if (!tag) return show(`(no field «${label}»)`, null);
  const el = p.locator('[data-pw="1"]');
  if (tag === 'SELECT') await el.selectOption(value);
  else { await el.fill(value); await el.dispatchEvent('change'); }
  await wait(p, 250);
}
async function pick(p, label, item, root = 'card') {
  if (!(await mark(p, label, root))) return `(no picker «${label}»)`;
  const input = p.locator('[data-pw="1"]');
  await input.click();
  await wait(p, 250);
  const box = p.locator('[data-pwbox="1"] [data-selbox]');
  const items = await box.locator(':scope > div div').allInnerTexts();
  const hit = box.locator(':scope > div div').filter({ hasText: new RegExp(`^${item}$`) });
  if (item && (await hit.count())) await hit.first().click();
  else { await p.keyboard.press('Escape'); await (root === 'card' ? card(p).locator('div').first() : p.locator('.agri-drawer-head')).click({ position: { x: 5, y: 5 } }); }
  await wait(p, 250);
  return items;
}
const kind = (p, k) => card(p).locator('select').first().selectOption(k).then(() => wait(p));
const open = async (p) => { await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click(); await wait(p); };
const cancel = async (p) => { await card(p).getByRole('button', { name: /^İmtina$/ }).click(); await wait(p); };
const saveBtn = async (p) => { await card(p).getByRole('button', { name: /^Qəbzi yaz$/ }).click(); await wait(p, 600); };
const drawer = (p) =>
  p.evaluate(() => {
    const body = document.querySelector('.agri-drawer-body');
    if (!body) return null;
    const head = document.querySelector('.agri-drawer-head');
    const vis = (e) => e.offsetParent !== null;
    const fields = [...body.querySelectorAll('label')].filter(vis).map((l) => {
      const box = l.parentElement;
      const el = l.nextElementSibling && /^(INPUT|SELECT|TEXTAREA)$/.test(l.nextElementSibling.tagName) ? l.nextElementSibling : box.querySelector('input, select, textarea');
      const v = !el ? '' : el.tagName === 'SELECT' ? el.options[el.selectedIndex]?.text : el.value;
      return `${l.innerText.trim().replace(/\s+/g, ' ')} = ${v}`;
    });
    const on = [...body.querySelectorAll('button')].filter((b) => vis(b) && /rgb\(22, 163, 74\)|rgb\(240, 253, 244\)|rgb\(220, 252, 231\)/.test(getComputedStyle(b).backgroundColor + getComputedStyle(b).borderTopColor)).map((b) => b.innerText.trim()).filter(Boolean);
    return { head: head?.innerText.replace(/\n+/g, ' | '), fields, pressed: on };
  });
const view = (p) => p.evaluate(() => [...document.querySelectorAll('.agri-nav')].find((n) => getComputedStyle(n).backgroundColor !== 'rgba(0, 0, 0, 0)')?.innerText.trim() ?? null);
const closeDrawer = async (p) => {
  const x = p.locator('.agri-drawer-head button').last();
  await x.click();
  await wait(p, 500);
};

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);

  // A. alış money block
  await open(p);
  await kind(p, 'alis');
  show('A1 alis qty empty', await state(p));
  show('A1 toggle', await toggleInfo(p, /SƏRMAYƏ/));
  show('A1 texts', await texts(p));
  show('A1 seg', await segInfo(p));
  await field(p, 'Say', '2');
  show('A2 qty 2', await state(p));
  show('A2 texts', (await texts(p)).filter((x) => /avto|kataloq|Nağd|Nisyə|SƏRMAYƏ/.test(x)));
  show('A3 supplier list', await pick(p, 'Təchizatçı', ''));
  show('A3 assigned list', await pick(p, 'Tapşırıq verən', ''));
  show('A3 payer list', await pick(p, 'Ödəyən', ''));
  await field(p, 'Cəm məbləğ', '0');
  show('A4 amount 0', await state(p));
  await field(p, 'Cəm məbləğ', '');
  show('A4 amount empty', await state(p));
  await field(p, 'Cəm məbləğ', '-5');
  show('A4 amount -5', await state(p));
  await field(p, 'Cəm məbləğ', '7.5');
  show('A4 amount 7.5', await state(p));
  await card(p).getByRole('button', { name: /^Nisyə/ }).click();
  await wait(p);
  show('A5 nisye', await state(p));
  show('A5 seg', await segInfo(p));
  await card(p).getByRole('button', { name: /^Nağd/ }).click();
  await wait(p);
  const assigned = await pick(p, 'Tapşırıq verən', 'Elçin Şəfa');
  show('A6 assigned picked', await state(p));
  show('A6 assigned items', assigned);
  await card(p).getByRole('button', { name: /SƏRMAYƏ/ }).click();
  await wait(p);
  show('A7 toggle off', await state(p));
  show('A7 toggle off info', await toggleInfo(p, /SƏRMAYƏ/));
  await card(p).getByRole('button', { name: /SƏRMAYƏ/ }).click();
  await wait(p);
  show('A8 toggle on again', await state(p));
  // a type without a price
  const types = await card(p).locator('select').nth(1).evaluate((s) => [...s.options].map((o) => o.text));
  show('A9 types', types);
  const noPrice = types.find((x) => !x.includes('₼'));
  if (noPrice) {
    await card(p).locator('select').nth(1).selectOption({ label: noPrice });
    await wait(p);
    show('A9 no price hint', (await texts(p)).filter((x) => /avto|kataloq/.test(x)));
    show('A9 no price state', await state(p));
  }
  if (write) {
    await card(p).locator('select').nth(1).selectOption({ index: 0 });
    await wait(p);
    await field(p, 'Cəm məbləğ', '');
    await pick(p, 'Tapşırıq verən', 'Elçin Şəfa');
    await pick(p, 'Ödəyən', 'Elçin Şəfa');
    show('A10 before save', await state(p));
    await saveBtn(p);
    show('A10 saved toasts', await toasts(p));
    show('A10 card after', await state(p));
  } else await cancel(p);

  // B. satış maya toggle
  await open(p);
  await kind(p, 'satis');
  show('B1 satis no qty texts', (await texts(p)).filter((x) => /MAYA/.test(x)));
  await field(p, 'Say', '1');
  await pick(p, 'Hara', 'Fermer dostu');
  show('B2 satis toggle', await toggleInfo(p, /MAYASINA/));
  show('B2 state', await state(p));
  await card(p).getByRole('button', { name: /MAYASINA/ }).click();
  await wait(p);
  show('B3 toggle off', await toggleInfo(p, /MAYASINA/));
  await card(p).getByRole('button', { name: /MAYASINA/ }).click();
  await wait(p);
  if (write) {
    await saveBtn(p);
    show('B4 saved toasts', await toasts(p));
    show('B4 view', await view(p));
    show('B4 drawer', await drawer(p));
    await closeDrawer(p);
    show('B4 after close toasts', await toasts(p));
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await wait(p, 700);
  } else await cancel(p);

  // C. qaldı income toggle
  await open(p);
  await kind(p, 'qaldi');
  show('C1 qaldi from list', await pick(p, 'Haradan', 'Fermer dostu'));
  await field(p, 'Say', '1');
  show('C2 toggle', await toggleInfo(p, /SATILIB/));
  show('C2 state', await state(p));
  if (write) {
    await saveBtn(p);
    show('C3 saved toasts', await toasts(p));
    show('C3 view', await view(p));
    show('C3 drawer', await drawer(p));
    await closeDrawer(p);
    await wait(p, 400);
    show('C4 closed toasts', await toasts(p));
    // again and save the Gəlir
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await wait(p, 700);
    await open(p);
    await kind(p, 'qaldi');
    await pick(p, 'Haradan', 'Fermer dostu');
    await field(p, 'Say', '1');
    await saveBtn(p);
    show('C5 drawer again', await drawer(p));
    const dmark = async (label) => (await mark(p, label, 'drawer')) && p.locator('[data-pw="1"]');
    const date = await dmark('Tarix');
    if (date) { await date.fill(new Date().toISOString().slice(0, 10)); await date.dispatchEvent('change'); }
    const cat = await dmark('Kateqoriya');
    if (cat) show('C5 categories', await cat.evaluate((s) => (s.tagName === 'SELECT' ? [...s.options].map((o) => o.text) : s.value)));
    if (cat && (await cat.evaluate((s) => s.tagName)) === 'SELECT') await cat.selectOption({ index: 1 });
    else show('C5 category picker', await pick(p, 'Kateqoriya', '', 'drawer'));
    await wait(p, 300);
    const recv = await pick(p, 'Qəbul edən', 'Elçin Şəfa', 'drawer');
    show('C5 received list', recv);
    show('C5 drawer filled', await drawer(p));
    await p.locator('.agri-drawer-body + div button').last().click();
    await wait(p, 900);
    show('C6 saved toasts', await toasts(p));
    show('C6 drawer after', await drawer(p));
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await wait(p, 700);
    show('C6 journal top', await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => /^TA-03\d/.test(e.innerText.trim()) && e.children.length === 0).map((e) => e.parentElement.innerText.replace(/\n+/g, ' · ')).slice(0, 6)));
  } else {
    // the toggle off saves the receipt alone
    await card(p).getByRole('button', { name: /SATILIB/ }).click();
    await wait(p);
    show('C7 toggle off', await toggleInfo(p, /SATILIB/));
    await cancel(p);
  }

  // D. Q91: qayıt from a party into another farm
  await open(p);
  await kind(p, 'qayit');
  show('D1 qayit from list', await pick(p, 'Haradan', 'Fermer dostu'));
  show('D1 hara list', await pick(p, 'Hara', 'Şamaxı Bağı'));
  show('D2 qayit Şamaxı', await state(p));
  await cancel(p);
} finally {
  await browser.close();
}
