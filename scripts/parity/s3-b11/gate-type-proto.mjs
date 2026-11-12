// Gate S3 B11e2a (round 1), prototype: the tara type form, geometry per state and the edge set (name, duplicate,
// similar, unit, price, life, init, Escape / outside click, hover, double click, saves, «Bütün bağlar»).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-type-proto.mjs <width> <geo|edge|save|all>
import { chromium, openProto, protoNav, protoFarm } from '../a3-pl/gate/h.mjs';
import { measure } from './gate-type-measure.mjs';

const width = Number(process.argv[2] ?? 1280);
const phase = process.argv[3] ?? 'geo';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v, null, phase === 'geo' ? 1 : 0)}`);
const browser = await chromium.launch();
const wait = (p, ms = 250) => p.waitForTimeout(ms);
const CARD = 'div.agri-modal-card';

async function field(p, key, value) {
  const tag = await p.evaluate((key) => {
    document.querySelectorAll('[data-pw]').forEach((e) => e.removeAttribute('data-pw'));
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    let el = [...c.querySelectorAll('input')].find((i) => i.placeholder === key);
    if (!el) {
      const l = [...c.querySelectorAll('label')].find((x) => x.innerText.trim().replace(/\s+/g, ' ') === key);
      if (!l) return null;
      el = l.parentElement.querySelector('input, select');
      if (l.nextElementSibling && /^(INPUT|SELECT)$/.test(l.nextElementSibling.tagName)) el = l.nextElementSibling;
    }
    el.setAttribute('data-pw', '1');
    return el.tagName;
  }, key);
  if (!tag) return show(`(no field ${key})`, null);
  const el = p.locator('[data-pw="1"]');
  if (tag === 'SELECT') await el.selectOption(value);
  else {
    await el.fill('');
    const isNum = await el.evaluate((e) => e.type === 'number');
    if (isNum && !/^-?\d*\.?\d*$/.test(value)) { await el.click(); await p.keyboard.type(value); } else await el.fill(value);
    await el.dispatchEvent('change');
  }
  await wait(p);
}
const state = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    if (!c) return 'closed';
    const b = [...c.querySelectorAll('button')].at(-1);
    const lines = [...c.querySelectorAll('div')].filter((d) => d.children.length === 0 && /artıq var|qiymət yazın|İnventar/.test(d.innerText)).map((d) => d.innerText.slice(0, 40));
    return `${getComputedStyle(b).backgroundColor === 'rgb(22, 163, 74)' ? 'green' : 'grey'} ${lines.join(' / ')} inputs ${c.querySelectorAll('input').length}`;
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
const typeRows = (p) => p.evaluate(() => [...document.querySelectorAll('[title="Harada nə qədər — klik"]')].map((e) => e.innerText.replace(/\n+/g, ' · ')));
const openNew = async (p) => { await p.getByRole('button', { name: /^Tara növü$/ }).click(); await wait(p, 400); };
const openEdit = async (p, name) => { await p.locator('[title="Harada nə qədər — klik"]').filter({ hasText: name }).first().locator('button[title="Redaktə"]').evaluate((b) => b.click()); await wait(p, 400); };
const close = async (p) => { await p.locator(CARD).last().getByRole('button', { name: 'İmtina' }).click(); await wait(p); };

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);
  show('types', await typeRows(p));
  if (phase === 'geo' || phase === 'all') {
    await openNew(p);
    show('G new', await measure(p, CARD));
    await field(p, 'Ad *', 'Bim');
    show('G dup', await measure(p, CARD));
    await field(p, 'Ad *', 'Anker qutusu');
    show('G similar', await measure(p, CARD));
    await field(p, 'Ad *', 'Qutu B');
    await field(p, 'Vahid', '__new');
    show('G new unit', await measure(p, CARD));
    await field(p, 'Vahid', 'ədəd');
    await field(p, 'bu bağda indi neçə var', '5');
    show('G need price', await measure(p, CARD));
    await close(p);
    await openEdit(p, 'Plastik yeşik');
    show('G edit Plastik', await measure(p, CARD));
    await close(p);
  }
  if (phase === 'edge' || phase === 'all') {
    await openNew(p);
    show('E0 units', await p.locator(CARD).last().locator('select').evaluate((s) => [...s.options].map((o) => o.text)));
    // Name typed but not committed (no change event): does the button follow the keys?
    const nameEl = p.locator(CARD).last().locator('input').first();
    await nameEl.click();
    await p.keyboard.type('ab');
    await wait(p);
    show('E1 typed, no blur', await state(p));
    await p.keyboard.press('Tab');
    await wait(p);
    show('E1 after Tab', await state(p));
    for (const v of ['', ' ', 'a', ' a ', 'ab', 'Bim', 'bim', 'BİM', 'Bım', 'B-i-m', 'Bim 2', 'plastik yesik', 'Taxta palet', 'Köhnə səbət', '12', '!!', 'Bim!']) {
      await field(p, 'Ad *', v);
      show(`E2 name «${v}»`, await state(p));
    }
    for (const v of ['Anker qutusu', 'Yeni anker', 'Anker', 'ANKER', 'Ankerlər', 'Plastik qutu', 'Kiçik səbət', 'Alma səbəti', 'Topaz qabı', 'Kran', 'Yeni test yeşiyi']) {
      await field(p, 'Ad *', v);
      show(`E3 similar «${v}»`, await state(p));
    }
    await field(p, 'Ad *', 'Anker qutusu');
    for (const v of ['', 'ab', ' ab ', 'abc']) {
      await field(p, 'səbəb (məs. dövriyyədəki yeşiklər — anbardakı satış üçündür)', v);
      show(`E4 reason «${v}»`, await state(p));
    }
    await field(p, 'Ad *', 'Bim');
    show('E4b dup after reason (similar box gone)', await state(p));
    await field(p, 'Ad *', 'Anker qutusu');
    show('E4c similar back: reason kept?', await p.locator(CARD).last().locator('input').nth(1).inputValue());
    await field(p, 'Ad *', 'Qutu B');
    await field(p, 'Vahid', '__new');
    for (const v of ['', ' ', 'q']) {
      await field(p, 'yeni vahid adı', v);
      show(`E5 new unit «${v}»`, await state(p));
    }
    await field(p, 'Vahid', 'dəst');
    show('E5 dəst', await state(p));
    await field(p, 'Vahid', '__new');
    show('E5 back to new: kept', await p.locator(CARD).last().locator('input[placeholder="yeni vahid adı"]').inputValue());
    await field(p, 'Vahid', 'ədəd');
    for (const [init, price] of [['5', ''], ['5', '0'], ['5', '-2'], ['5', '0.001'], ['1.5', ''], ['5', '2'], ['-3', ''], ['0', ''], ['0.0001', ''], ['', '-2'], ['e', ''], ['1e2', '']]) {
      await field(p, 'istəyə bağlı', price);
      await field(p, 'bu bağda indi neçə var', init);
      show(`E6 init «${init}» price «${price}»`, [await state(p), await p.locator(CARD).last().locator('input[placeholder="bu bağda indi neçə var"]').inputValue()]);
    }
    await field(p, 'bu bağda indi neçə var', '');
    await field(p, 'istəyə bağlı', '');
    for (const v of ['', '0', '-1', '1.5', 'e']) {
      await field(p, '5', v);
      show(`E7 life «${v}»`, await state(p));
    }
    // hover
    const btns = p.locator(CARD).last().locator('button');
    for (const i of [0, 1]) {
      await btns.nth(i).hover();
      await wait(p, 200);
      show(`E8 hover ${i}`, await btns.nth(i).evaluate((b) => `${b.innerText} ${getComputedStyle(b).backgroundColor} ${getComputedStyle(b).borderTopColor} ${getComputedStyle(b).cursor}`));
    }
    await field(p, 'Ad *', 'a');
    await btns.nth(1).hover();
    await wait(p, 200);
    show('E8 hover disabled save', await btns.nth(1).evaluate((b) => `${getComputedStyle(b).backgroundColor} ${getComputedStyle(b).cursor} ${getComputedStyle(b).opacity}`));
    await btns.nth(1).click();
    await wait(p);
    show('E8 click disabled save', [await state(p), await toasts(p)]);
    await p.keyboard.press('Escape');
    await wait(p);
    await p.mouse.click(3, 300);
    await wait(p);
    show('E9 after Escape + outside', await state(p));
    await close(p);
    await openNew(p);
    show('E9 reopen', await p.locator(CARD).last().evaluate((c) => [...c.querySelectorAll('input')].map((i) => i.value)));
    await close(p);
    await openEdit(p, 'Plastik yeşik');
    show('E10 edit Plastik', [await state(p), await p.locator(CARD).last().evaluate((c) => [...c.querySelectorAll('input, select')].map((i) => `${i.placeholder || i.tagName}=${i.value}`))]);
    for (const v of ['plastik yeşik', 'PLASTIK YESIK', 'Bim', 'Anker qutusu']) {
      await field(p, 'Ad *', v);
      show(`E10 edit name «${v}»`, await state(p));
    }
    await close(p);
    await openEdit(p, 'dwadsaw');
    show('E11 edit dwadsaw', [await state(p), await p.locator(CARD).last().evaluate((c) => [...c.querySelectorAll('input, select')].map((i) => `${i.placeholder || i.tagName}=${i.value}`))]);
    await close(p);
  }
  if (phase === 'save' || phase === 'all') {
    const before = (await typeRows(p)).length;
    await openNew(p);
    await field(p, 'Ad *', '  Gate yeşik  ');
    await field(p, 'istəyə bağlı', '2');
    await field(p, 'bu bağda indi neçə var', '5');
    await field(p, '5', '0');
    const noteEl = p.locator(CARD).last().locator('input[placeholder="istəyə bağlı"]').nth(1);
    await noteEl.fill('  qeyd  ');
    await noteEl.dispatchEvent('change');
    await wait(p);
    await p.locator(CARD).last().getByRole('button', { name: 'Yadda saxla' }).dblclick({ force: true }).catch((e) => show('dbl err', e.message.slice(0, 80)));
    await wait(p, 500);
    show('S1 after dblclick', [await state(p), await toasts(p), (await typeRows(p)).length - before]);
    show('S1 stored', await p.evaluate(() => { const u = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}'); return { t: (u.userTaraTypes || []).filter((t) => /Gate/.test(t.name)), m: (u.userTaraMoves || []).slice(-2), a: (u.userAudit || []).slice(0, 1) }; }));
    // The second click of the double click lands under the closed form: print what it opened, then close it.
    show('S1 card after dblclick', await p.locator(CARD).last().innerText().then((t) => t.split('\n').slice(0, 3)).catch(() => null));
    await p.locator(CARD).last().getByRole('button').last().click().catch(() => {});
    await wait(p, 4500); // the toast layer takes the clicks while it shows
    await openEdit(p, 'Gate yeşik');
    show('S2 edit after its own receipt', await p.locator(CARD).last().evaluate((c) => [...c.querySelectorAll('input, select')].map((i) => `${i.placeholder || i.tagName}=${i.value}`)));
    await p.locator(CARD).last().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 400);
    show('S2 save without change', [await state(p), await toasts(p)]);
    show('S2 audit', await p.evaluate(() => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userAudit || []).slice(0, 1)));
    await protoFarm(p, 'Bütün bağlar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click().catch(() => {});
    await wait(p, 600);
    await p.getByRole('button', { name: /^Tara növü$/ }).click();
    await wait(p, 400);
    show('S3 all farms new', [await state(p), await toasts(p)]);
    await wait(p, 3500);
    await p.locator('button[title="Redaktə"]').first().click().catch((e) => show('S3 pencil err', e.message.slice(0, 60)));
    await wait(p, 400);
    show('S3 all farms pencil', [await state(p), await toasts(p)]);
  }
} finally {
  await browser.close();
}
