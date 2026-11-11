// Gate S3 B11d2, prototype counterpart of gate-money-app-misc.mjs (Quba Bağı, Sahib, owner data):
//  M1 alış picks (supplier, assigned, payer, amount 7.5) then «Hara» → Şamaxı Bağı: what stays; the lists there.
//  M5 Q91 qayıt from «Fermer dostu» into Şamaxı Bağı: Şamaxı store before / after (alış balance line), party balance.
//  K1 the maya flag: satış toggle off → kind qaldı: the income toggle state.
//  E1 Escape / outside click on the Gəlir drawer opened by a qaldı receipt.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-money-proto-misc.mjs [width]
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 350) => p.waitForTimeout(ms);
const card = (p) => p.locator('div.agri-modal-card').last();
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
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
async function field(p, label, value) {
  if (!(await mark(p, label))) return;
  const el = p.locator('[data-pw="1"]');
  await el.fill(value);
  await el.dispatchEvent('change');
  await wait(p, 250);
}
async function pick(p, label, item) {
  if (!(await mark(p, label))) return `(no picker «${label}»)`;
  await p.locator('[data-pw="1"]').click();
  await wait(p, 250);
  const box = p.locator('[data-pwbox="1"] [data-selbox]');
  const items = await box.locator(':scope > div div').allInnerTexts();
  const hit = box.locator(':scope > div div').filter({ hasText: new RegExp(`^${item}$`) });
  if (item && (await hit.count())) await hit.first().click();
  else { await p.keyboard.press('Escape'); await card(p).locator('div').first().click({ position: { x: 5, y: 5 } }); }
  await wait(p, 250);
  return items;
}
const values = (p) => p.evaluate(() => {
  const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
  return [...c.querySelectorAll('label')].filter((l) => l.offsetParent).map((l) => { const el = l.parentElement.querySelector('input, select'); return `${l.innerText.trim().replace(/\s+/g, ' ').slice(0, 24)}=${el ? (el.tagName === 'SELECT' ? el.options[el.selectedIndex]?.text : el.value) : ''}`; });
});
const balance = (p) => p.evaluate(() => {
  const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
  return [...c.querySelectorAll('div')].find((d) => /hazırda:|tərəfdə:|anbarda:|Balansı görmək/.test(d.innerText) && d.children.length === 0)?.innerText ?? null;
});
const open = async (p, kind) => { await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click(); await wait(p); await card(p).locator('select').first().selectOption(kind); await wait(p); };
const cancel = async (p) => { await card(p).getByRole('button', { name: /^İmtina$/ }).click(); await wait(p); };
const toTara = async (p) => { await protoNav(p, width, 'Materiallar & Anbar'); await p.getByRole('button', { name: /^Tara$/ }).first().click(); await wait(p, 700); };

try {
  const p = await openProto(browser, width);
  await toTara(p);

  // M1
  await open(p, 'alis');
  await field(p, 'Say', '2');
  await pick(p, 'Təchizatçı', 'Box Pak MMC');
  await pick(p, 'Tapşırıq verən', 'Elçin Şəfa');
  await pick(p, 'Ödəyən', 'Elçin Şəfa');
  await field(p, 'Cəm məbləğ (₼)', '7.5');
  show('M1 Quba picks', await values(p));
  await pick(p, 'Hara', 'Şamaxı Bağı');
  show('M1 after Hara Şamaxı', await values(p));
  show('M1 Şamaxı supplier list', (await pick(p, 'Təchizatçı', '')).length);
  show('M1 Şamaxı assigned list', (await pick(p, 'Tapşırıq verən', '')).length);
  show('M1 Şamaxı payer list', await pick(p, 'Ödəyən', ''));
  show('M5 Şamaxı store before', await balance(p));
  await cancel(p);

  // M5
  await open(p, 'qayit');
  show('M5 holders', await pick(p, 'Haradan', 'Fermer dostu'));
  show('M5 party balance before', await balance(p));
  await pick(p, 'Hara', 'Şamaxı Bağı');
  await field(p, 'Say', '1');
  show('M5 form', { values: await values(p), balance: await balance(p) });
  await card(p).getByRole('button', { name: /^Qəbzi yaz$/ }).click();
  await wait(p, 700);
  show('M5 toasts', await toasts(p));
  await open(p, 'alis');
  await pick(p, 'Hara', 'Şamaxı Bağı');
  show('M5 Şamaxı store after', { balance: await balance(p), type: (await values(p)).find((v) => v.startsWith('Tara növü')) });
  await cancel(p);
  await open(p, 'qayit');
  await pick(p, 'Haradan', 'Fermer dostu');
  show('M5 party balance after', await balance(p));
  await cancel(p);

  // K1
  await open(p, 'satis');
  await field(p, 'Say', '1');
  await pick(p, 'Hara', 'Fermer dostu');
  await card(p).getByRole('button', { name: /MAYASINA/ }).click();
  await wait(p);
  await card(p).locator('select').first().selectOption('qaldi');
  await wait(p);
  await pick(p, 'Haradan', 'Fermer dostu');
  await field(p, 'Say', '1');
  show('K1 qaldi knob after satış off', await card(p).getByRole('button', { name: /SATILIB/ }).evaluate((b) => getComputedStyle(b.firstElementChild).backgroundColor));
  await card(p).getByRole('button', { name: /SATILIB/ }).click();
  await wait(p);

  // E1: Escape and outside click on the Gəlir drawer
  await card(p).getByRole('button', { name: /^Qəbzi yaz$/ }).click();
  await wait(p, 700);
  show('E1 drawer open', await p.locator('.agri-drawer-body').count());
  await p.keyboard.press('Escape');
  await wait(p, 500);
  show('E1 after Escape', { drawer: await p.locator('.agri-drawer-body').count(), toasts: await toasts(p) });
  if (await p.locator('.agri-drawer-body').count()) {
    await p.mouse.click(10, 450);
    await wait(p, 600);
    show('E1 after outside click', { drawer: await p.locator('.agri-drawer-body').count(), toasts: await toasts(p) });
  }
} finally {
  await browser.close();
}
