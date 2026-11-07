// M3 Tara modals on the prototype: «harada nə qədər» (ttw), location detail (tld), receipt detail (taraDet), delete
// type (td), type form (tt), count (tc), receipt (tm) with every kind and its edge inputs. Quba Bağı, Sahib.
// Map: wiki/prototype/Materials Tara Modals Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/mat/tara-modals.mjs proto [width] [write]
// `write` also saves one receipt, one count and one type; the writes go to this page's localStorage only.
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[3] ?? 1280);
const write = process.argv[4] === 'write';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 300) => p.waitForTimeout(ms);

/** The top modal (fixed overlay rgba(15,23,42,.44)): card box, text lines, inputs, selects, buttons. */
const modal = (p) =>
  p.evaluate(() => {
    const ovs = [...document.querySelectorAll('div')].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.44)');
    const ov = ovs.sort((a, b) => Number(getComputedStyle(b).zIndex) - Number(getComputedStyle(a).zIndex))[0];
    if (!ov) return null;
    const card = ov.firstElementChild;
    const r = card.getBoundingClientRect();
    const vis = (e) => e.offsetParent !== null;
    return {
      z: getComputedStyle(ov).zIndex,
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...card.querySelectorAll('input')].filter(vis).map((i) => `${i.type}=${i.value}|${i.placeholder}`),
      selects: [...card.querySelectorAll('select')].filter(vis).map((s) => `${s.value}: ${[...s.options].map((o) => o.text).join(' / ')}`),
      buttons: [...card.querySelectorAll('button')].filter(vis).map((b) => { const c = getComputedStyle(b); return `${b.innerText.trim() || b.title} ${c.backgroundColor} ${c.color} ${c.cursor}`; }),
    };
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
const card = (p) => p.locator('div.agri-modal-card').last();
/** Fill an input or select inside the top modal by its label text, then fire change (the prototype reads onChange). */
async function field(p, label, value) {
  const tag = await p.evaluate((label) => {
    document.querySelectorAll('[data-pw]').forEach((e) => e.removeAttribute('data-pw'));
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    const l = [...c.querySelectorAll('label')].find((x) => x.innerText.trim().replace(/\s+/g, ' ') === label);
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
/** Pick an option of a searchable select (mkSel) inside the top modal by its label (prefix match). */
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
  if (await hit.count()) await hit.first().click();
  else await p.keyboard.press('Escape');
  await wait(p, 250);
  return items;
}
async function closeTop(p, name) {
  await card(p).getByRole('button', { name: new RegExp(`^${name}$`) }).click();
  await wait(p);
}
async function escOutside(p, tag) {
  await p.keyboard.press('Escape');
  await wait(p);
  show(`${tag} after Escape open`, !!(await modal(p)));
  await p.mouse.click(4, Math.round(900 / 2));
  await wait(p);
  show(`${tag} after outside click open`, !!(await modal(p)));
}

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);

  // 1. «harada nə qədər»
  await p.locator('[title="Harada nə qədər — klik"]').filter({ hasText: 'Plastik yeşik' }).first().click();
  await wait(p);
  show('W1 ttw Plastik yeşik', await modal(p));
  await escOutside(p, 'W1');
  await closeTop(p, 'Bağla');
  await p.locator('[title="Harada nə qədər — klik"]').filter({ hasText: 'dwadsaw' }).first().click();
  await wait(p);
  show('W2 ttw dwadsaw (zero)', await modal(p));
  await closeTop(p, 'Bağla');

  // 2. location detail
  for (const loc of ['Fermer dostu', 'Quba Bağı']) {
    await p.locator('div[title="Klik — ətraflı"]').filter({ hasText: loc }).first().click();
    await wait(p);
    show(`L1 tld ${loc}`, await modal(p));
    if (loc === 'Fermer dostu') await escOutside(p, 'L1');
    await closeTop(p, 'Bağla');
  }

  // 3. receipt detail
  for (const id of ['TA-011', 'TA-013', 'TA-007', 'TA-022', 'TA-001']) {
    await p.locator('tr.agri-row').filter({ hasText: id }).first().click();
    await wait(p);
    show(`D ${id}`, await modal(p));
    await closeTop(p, 'Bağla');
  }

  // 4. delete type: with receipts (toast) and without (modal)
  await p.locator('[title="Harada nə qədər — klik"]').filter({ hasText: 'Plastik yeşik' }).first().locator('button[title="Sil (yalnız qəbzsiz növ)"]').click();
  await wait(p);
  show('X1 delete with receipts: toasts', await toasts(p));
  show('X1 modal', await modal(p));
  await p.locator('[title="Harada nə qədər — klik"]').filter({ hasText: 'dwadsaw' }).first().locator('button[title="Sil (yalnız qəbzsiz növ)"]').click();
  await wait(p);
  show('X2 delete dwadsaw', await modal(p));
  await escOutside(p, 'X2');
  await closeTop(p, 'İmtina');

  // 5. type form
  await p.getByRole('button', { name: /^Tara növü$/ }).click();
  await wait(p);
  show('N1 new type', await modal(p));
  for (const v of ['a', 'Bim', 'bim', 'Anker qutusu', 'Yeni test yeşiyi']) {
    await field(p, 'Ad *', v);
    const m = await modal(p);
    show(`N2 name «${v}»`, { warn: m.text.filter((t) => /artıq var\.|kimi artıq var/.test(t)), save: m.buttons.at(-1), inputs: m.inputs.length });
  }
  const why = card(p).locator('input[placeholder^="səbəb (məs."]');
  for (const v of ['ab', 'abc']) {
    if (await why.count()) { await why.fill(v); await why.dispatchEvent('change'); await wait(p); }
    show(`N2b similar reason «${v}»`, (await modal(p)).buttons.at(-1));
  }
  await field(p, 'İlkin qalıq (say)', '5');
  show('N3 init 5 no price', (await modal(p)).text.filter((t) => /İlkin qalıq üçün/.test(t)).concat((await modal(p)).buttons.at(-1)));
  await field(p, 'Qiymət (₼/vahid)', '2');
  show('N4 price 2', (await modal(p)).buttons.at(-1));
  await field(p, 'İlkin qalıq (say)', '-3');
  show('N4b init -3', (await modal(p)).buttons.at(-1));
  await field(p, 'İlkin qalıq (say)', '5');
  await field(p, 'Ömür (il)', '0');
  show('N4c life 0', (await modal(p)).buttons.at(-1));
  await field(p, 'Vahid', '__new');
  show('N5 unit new', await modal(p));
  await field(p, 'Vahid', 'ədəd');
  await escOutside(p, 'N');
  if (write) {
    await card(p).getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 500);
    show('N6 saved toasts', await toasts(p));
    show('N6 modal open', !!(await modal(p)));
  } else await closeTop(p, 'İmtina');
  // edit an existing type with receipts (no init field) and one without
  await p.locator('[title="Harada nə qədər — klik"]').filter({ hasText: 'Plastik yeşik' }).first().locator('button[title="Redaktə"]').click();
  await wait(p);
  show('N7 edit Plastik yeşik', await modal(p));
  await closeTop(p, 'İmtina');
  await p.locator('[title="Harada nə qədər — klik"]').filter({ hasText: 'dwadsaw' }).first().locator('button[title="Redaktə"]').click();
  await wait(p);
  show('N8 edit dwadsaw', await modal(p));
  await closeTop(p, 'İmtina');

  // 6. count
  await p.getByRole('button', { name: /^Sayım$/ }).click();
  await wait(p);
  show('C1 count open', await modal(p));
  await field(p, 'Tara növü', (await card(p).locator('select').nth(1).evaluate((s) => [...s.options].find((o) => o.text === 'Bim').value)));
  const diffBox = async () => { const d = card(p).locator('div').filter({ hasText: /^(Faktı yazın|Fərq)/ }).last(); return (await d.count()) ? d.evaluate((x) => `${x.innerText} | ${getComputedStyle(x).backgroundColor} ${getComputedStyle(x).color}`) : null; };
  show('C2 Bim system', (await modal(p)).text.filter((t) => /ədəd/.test(t)));
  for (const v of ['', '535', '530', '540', '-1', '1.5', '535.004']) {
    await field(p, 'İndi neçə var? *', v);
    const m = await modal(p);
    show(`C3 total «${v}»`, { diff: await diffBox(), reason: m.inputs.some((i) => i.includes('məs. sınıb')), save: m.buttons.at(-1) });
  }
  await field(p, 'İndi neçə var? *', '530');
  for (const v of ['ab', 'abc']) {
    await field(p, 'Fərqin səbəbi *', v);
    show(`C4 reason «${v}»`, (await modal(p)).buttons.at(-1));
  }
  show('C5 loc options', (await modal(p)).selects[0]);
  await escOutside(p, 'C');
  await field(p, 'İndi neçə var? *', '535');
  await card(p).getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(p, 400);
  show('C6 no-diff save: toasts', await toasts(p));
  show('C6 modal open', !!(await modal(p)));
  if (write) {
    await wait(p, 1700);
    await p.getByRole('button', { name: /^Sayım$/ }).click();
    await wait(p);
    await field(p, 'Tara növü', (await card(p).locator('select').nth(1).evaluate((s) => [...s.options].find((o) => o.text === 'Bim').value)));
    await field(p, 'İndi neçə var? *', '533');
    await field(p, 'Fərqin səbəbi *', 'sınıb test');
    await card(p).getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 500);
    show('C7 count save: toasts', await toasts(p));
    show('C7 journal top', await p.evaluate(() => [...document.querySelectorAll('tr.agri-row')].slice(0, 2).map((e) => [...e.children].map((t) => t.innerText).join(' | '))));
  }

  // 7. receipt
  await wait(p, 1700);
  await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
  await wait(p);
  show('R1 receipt open (gonder)', await modal(p));
  await escOutside(p, 'R');
  for (const v of ['0', '-3', '1.5', '99999']) {
    await field(p, 'Say *', v);
    const m = await modal(p);
    show(`R2 gonder qty «${v}»`, m.text.filter((t) => /Quba Bağı —|seçin|yazın|çatmır|eyni|Dəyər/.test(t)).concat(m.buttons.at(-1)));
  }
  show('R3 to options', await pick(p, 'Hara', 'Fermer dostu'));
  show('R3 after to=Fermer dostu', (await modal(p)).text.filter((t) => /Quba Bağı —|çatmır|Depozit|Dəyər/.test(t)).concat((await modal(p)).buttons.at(-1)));
  await field(p, 'Say *', '1');
  show('R3b qty 1', (await modal(p)).buttons.at(-1));
  if (write) {
    await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 500);
    show('R4 gonder saved: toasts', await toasts(p));
    show('R4 journal top', await p.evaluate(() => [...document.querySelectorAll('tr.agri-row')].slice(0, 1).map((e) => [...e.children].map((t) => t.innerText).join(' | '))));
    await wait(p, 1700);
    await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
    await wait(p);
  }
  const kindSel = () => card(p).locator('select').first();
  for (const k of ['qayit', 'satis', 'alis', 'qaldi', 'itki', 'kocur']) {
    await kindSel().selectOption(k);
    await wait(p);
    show(`K ${k} empty`, await modal(p));
    await field(p, 'Say *', '2');
    if (k === 'qayit' || k === 'qaldi') { show(`K ${k} from options`, await pick(p, 'Haradan', 'Fermer dostu')); }
    if (k === 'satis') await pick(p, 'Hara', 'Fermer dostu');
    if (k === 'kocur') { await pick(p, 'Hara', 'Quba Bağı'); show('K kocur same place', (await modal(p)).text.filter((t) => /eyni|seçin/.test(t))); await pick(p, 'Hara', 'Test'); }
    show(`K ${k} qty 2`, await modal(p));
    if (k === 'qayit') {
      for (const d of ['50', '40']) { await field(p, 'Depozit qaytarıldı (₼) — bu tərəfdə açıq: 40 ₼', d); show(`K qayit dep ${d}`, (await modal(p)).text.filter((t) => /depozit|Depozit/.test(t)).concat((await modal(p)).buttons.at(-1))); }
    }
    if (k === 'alis') {
      await card(p).locator('button', { hasText: 'Pul qeydi yazılsın' }).click();
      await wait(p);
      show('K alis toggle off', await modal(p));
      await card(p).locator('button', { hasText: 'Pul qeydi yazılsın' }).click();
      await wait(p);
      await card(p).getByRole('button', { name: /^Nisyə/ }).click();
      await wait(p);
      show('K alis nisyə', await modal(p));
    }
    if (k === 'itki') {
      for (const n of ['ab', 'sındı']) { await field(p, 'İtki səbəbi *', n); show(`K itki note «${n}»`, (await modal(p)).text.filter((t) => /İtki səbəbini|seçin/.test(t)).concat((await modal(p)).buttons.at(-1))); }
    }
  }
  if (write) {
    // satis: writes the receipt, then opens the Məsrəf drawer prefilled (P:11691); qaldi: opens the Gəlir drawer and writes nothing yet (P:11670).
    await kindSel().selectOption('satis');
    await wait(p);
    await field(p, 'Say *', '1');
    await pick(p, 'Hara', 'Fermer dostu');
    await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 700);
    show('S1 satis saved: toasts', await toasts(p));
    show('S1 drawer', await p.evaluate(() => [...document.querySelectorAll('input, select')].filter((e) => e.offsetParent && e.value && /Export tarası|Qablaşdırma/.test(e.value)).map((e) => e.value)));
    await p.keyboard.press('Escape');
    await wait(p, 1700);
  } else await closeTop(p, 'İmtina');
} finally {
  await browser.close();
}
