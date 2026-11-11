// Gate S3 B11d1 (round 2) on the prototype: a «qayıt» from a party with «Hara» moved to another farm (the case the Q89 a
// fix changes): what the form shows and what the save writes. Quba Bağı, Sahib, owner data.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-receipt-r2-proto-xfarm.mjs [width] [write]
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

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
    const sel = [...c.querySelectorAll('select')][1];
    const save = [...c.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Qəbzi yaz');
    const err = [...c.querySelectorAll('div')].find((e) => getComputedStyle(e).backgroundColor === 'rgb(254, 242, 242)' && getComputedStyle(e).borderRadius === '9px');
    const bal = [...c.querySelectorAll('div.tnum')].find((e) => /— (anbarda|tərəfdə|hazırda)|Balansı görmək/.test(e.innerText));
    return {
      h: Math.round(c.getBoundingClientRect().height),
      labels: [...c.querySelectorAll('label')].filter((e) => e.offsetParent).map((l) => l.innerText.trim().replace(/\s+/g, ' ')),
      inputs: [...c.querySelectorAll('input')].filter((e) => e.offsetParent).map((i) => `${i.type}=${i.value}`),
      typeShown: sel ? sel.options[sel.selectedIndex]?.text : null,
      balance: bal ? bal.innerText : null,
      error: err ? err.innerText.trim() : null,
      save: save ? getComputedStyle(save).backgroundColor : null,
    };
  });
async function mark(p, label) {
  return p.evaluate((label) => {
    document.querySelectorAll('[data-pw]').forEach((e) => e.removeAttribute('data-pw'));
    document.querySelectorAll('[data-pwbox]').forEach((e) => e.removeAttribute('data-pwbox'));
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    const l = [...c.querySelectorAll('label')].find((x) => { const t = x.innerText.trim().replace(/\s+/g, ' '); return t === label || t.startsWith(label + ' '); });
    if (!l) return null;
    let el = l.nextElementSibling;
    if (!el || !/^(INPUT|SELECT)$/.test(el.tagName)) el = l.parentElement.querySelector('input, select');
    el.setAttribute('data-pw', '1');
    l.parentElement.setAttribute('data-pwbox', '1');
    return el.tagName;
  }, label);
}
async function pick(p, label, item) {
  if (!(await mark(p, label))) return `(no picker «${label}»)`;
  await p.locator('[data-pw="1"]').click();
  await wait(p, 250);
  const box = p.locator('[data-pwbox="1"] [data-selbox]');
  const items = await box.locator(':scope > div div').allInnerTexts();
  const hit = box.locator(':scope > div div').filter({ hasText: new RegExp(`^${item}$`) });
  if (item && (await hit.count())) await hit.first().click();
  else await card(p).locator('div').first().click({ position: { x: 5, y: 5 } });
  await wait(p, 250);
  return items;
}

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);
  await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
  await wait(p);
  await card(p).locator('select').first().selectOption('qayit');
  await wait(p);
  await mark(p, 'Say');
  await p.locator('[data-pw="1"]').fill('1');
  await p.locator('[data-pw="1"]').dispatchEvent('change');
  await wait(p);
  const holders = await pick(p, 'Haradan', '');
  show('X qayit holders (Plastik yeşik)', holders);
  await pick(p, 'Haradan', holders[0]);
  show('X qayit from party, Hara Quba', await state(p));
  await pick(p, 'Hara', 'Şamaxı Bağı');
  show('X qayit from party, Hara Şamaxı', await state(p));
  if (write) {
    const before = await p.evaluate(() => (window.TC?.moves ?? window.taraMoves ?? []).length);
    await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 600);
    show('X save', { open: !!(await state(p)), before });
    // the journal's top row
    show('X journal top', await p.evaluate(() => [...document.querySelectorAll('tr, [role=row]')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /^TA-/.test(t)).slice(0, 2)));
  }
} finally {
  await browser.close();
}
