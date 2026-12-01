// Gate BG5 round 1, checker D: the prototype (owner data, Sahib, Quba Bağı) «Tara qəbzi» per kind (labels, deposit,
// toggles, errors), deposit typed «12,5» / «-3», the count card, the receipt detail of a deposit receipt, and the
// Maliyyə › Yeni gəlir sale tara block («Qayıtmır» 3, help text, boxes). Never resizes a page.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg5/D/D0-proto.mjs [width] > <scratchpad>/D0-<width>.txt
import { openProto, protoNav, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const modal = (p) =>
  p.evaluate(() => {
    const ov = [...document.querySelectorAll('div')]
      .filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.44)')
      .sort((a, b) => Number(getComputedStyle(b).zIndex) - Number(getComputedStyle(a).zIndex))[0];
    if (!ov) return null;
    const card = ov.firstElementChild;
    const r = card.getBoundingClientRect();
    const vis = (e) => e.offsetParent !== null;
    return {
      box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
      labels: [...card.querySelectorAll('label')].filter(vis).map((l) => l.innerText.replace(/\s+/g, ' ').trim()),
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...card.querySelectorAll('input')].filter(vis).map((i) => `${i.type}=${i.value}|${i.placeholder}`),
      save: [...card.querySelectorAll('button')].filter(vis).map((b) => `${b.innerText.trim()} ${getComputedStyle(b).backgroundColor}`).at(-1),
    };
  });
const card = (p) => p.locator('div.agri-modal-card').last();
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
  if (!tag) return show(`(no field «${label}»)`, null);
  const el = p.locator('[data-pw="1"]');
  if (tag === 'SELECT') await el.selectOption(value);
  else { await el.fill(value); await el.dispatchEvent('change'); }
  await wait(p, 300);
}
async function typeInto(p, label, text) {
  await field(p, label, '');
  await p.locator('[data-pw="1"]').focus();
  await p.keyboard.type(text);
  await p.locator('[data-pw="1"]').dispatchEvent('change');
  await wait(p, 300);
  return p.locator('[data-pw="1"]').inputValue();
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
  const b = p.locator('[data-pw="box"]');
  await b.locator('input').first().click();
  await wait(p, 250);
  const items = await b.locator('[data-selbox] > div div').allInnerTexts();
  const hit = b.locator('[data-selbox] > div div').filter({ hasText: new RegExp(`^${item}$`) });
  if (await hit.count()) await hit.first().click();
  else await p.keyboard.press('Escape');
  await wait(p, 300);
  return items.slice(0, 12);
}
const brief = async (p) => { const m = await modal(p); return m && { box: m.box, labels: m.labels, errors: m.text.filter((t) => /seçin|yazın|çatmır|eyni|depozit|Depozit|Dəyər|anbarda|tərəfdə|hazırda|Pul qeydi|SATILIB|MAYASINA|Balansı/.test(t)), save: m.save }; };

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 800);
  await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
  await wait(p, 500);
  show('P1 open', await modal(p));
  const kindSel = () => card(p).locator('select').first();
  show('P1 kinds', await kindSel().locator('option').allInnerTexts());
  for (const k of ['gonder', 'qayit', 'satis', 'alis', 'qaldi', 'itki', 'kocur']) {
    await kindSel().selectOption(k);
    await wait(p, 300);
    await field(p, 'Say', '1');
    if (k === 'qayit' || k === 'qaldi') show(`P1 ${k} from options`, await pick(p, 'Haradan', 'Fermer dostu'));
    show(`P1 ${k}`, await brief(p));
  }
  await kindSel().selectOption('gonder');
  await wait(p, 300);
  await pick(p, 'Hara', 'Fermer dostu');
  for (const t of ['12,5', '12.5', '-3', 'abc']) show(`P2 gonder deposit typed «${t}» value`, await typeInto(p, 'Depozit alındı', t));
  await field(p, 'Depozit alındı', '20');
  await kindSel().selectOption('satis');
  await wait(p, 300);
  show('P3 gonder deposit 20 → satis: deposit input', (await modal(p)).inputs);
  await kindSel().selectOption('qayit');
  await wait(p, 300);
  await pick(p, 'Haradan', 'Fermer dostu');
  show('P3 → qayit (Fermer dostu): deposit kept?', { inputs: (await modal(p)).inputs, b: await brief(p) });
  await p.getByRole('button', { name: 'İmtina' }).last().click();
  await wait(p, 400);

  await p.getByRole('button', { name: /^Sayım$/ }).click();
  await wait(p, 500);
  show('P4 count open', await modal(p));
  await p.getByRole('button', { name: 'İmtina' }).last().click();
  await wait(p, 400);

  await p.locator('tr.agri-row').filter({ hasText: 'TA-007' }).first().click();
  await wait(p, 400);
  show('P5 TA-007 detail', await modal(p));
  await p.getByRole('button', { name: 'Bağla' }).last().click();
  await wait(p, 400);

  await protoNav(p, width, 'Maliyyə');
  await wait(p, 600);
  await p.locator('button', { hasText: /Yeni gəlir/ }).first().click();
  await wait(p, 800);
  const taraBtn = p.locator('button', { hasText: 'Yüklə qayıdan tara getdi' }).first();
  await taraBtn.scrollIntoViewIfNeeded();
  await taraBtn.click();
  await wait(p, 500);
  const block = () =>
    taraBtn.evaluate((b) => {
      const blk = b.parentElement;
      const r = (e) => { const x = e.getBoundingClientRect(); return `${Math.round(x.x)},${Math.round(x.y)} ${Math.round(x.width)}x${Math.round(x.height)}`; };
      return {
        box: r(blk),
        text: blk.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
        notes: [...blk.querySelectorAll('div')].filter((d) => !d.children.length && /Dəyəri|Kataloqda|Anbarda|Qayıdır»/.test(d.innerText)).map((d) => `${d.innerText} | ${r(d)} ${getComputedStyle(d).fontSize}`),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
  show('P6 tara on', await block());
  await p.locator('button', { hasText: /^Qayıtmır$/ }).first().click();
  await wait(p, 300);
  show('P6 Qayıtmır no count', (await block()).notes);
  const q = p.locator('input[placeholder="say"]').first();
  await q.fill('3');
  await q.dispatchEvent('change');
  await wait(p, 400);
  show('P6 Qayıtmır 3', await block());
  await q.fill('0');
  await q.dispatchEvent('change');
  await wait(p, 300);
  show('P6 Qayıtmır 0', (await block()).notes);
  show('P6 type options', await p.locator('input[placeholder="say"]').first().evaluate((i) => [...i.parentElement.querySelector('select').options].map((o) => o.text)));
} finally {
  await browser.close();
}
