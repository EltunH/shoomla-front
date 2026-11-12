// Gate S3 B11e2a (round 1), app: the tara type form, geometry per state and the edge set (same as
// gate-type-proto.mjs), on the dev server with the MSW seed, Quba Bağı.
// Usage: node scripts/parity/s3-b11/gate-type-app.mjs <width> <geo|edge|save|all> [email]
import { chromium, openApp } from '../a3-pl/gate/h.mjs';
import { measure } from './gate-type-measure.mjs';

const width = Number(process.argv[2] ?? 1280);
const phase = process.argv[3] ?? 'geo';
const email = process.argv[4] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v, null, phase === 'geo' ? 1 : 0)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const CARD = '[role="dialog"]';
const PH = { name: 'məs. Bim (böyük yeşik)', reason: 'səbəb (məs. dövriyyədəki yeşiklər — anbardakı satış üçündür)', unitNew: 'yeni vahid adı', life: '5', init: 'bu bağda indi neçə var' };

async function field(p, key, value) {
  const d = p.locator(CARD).last();
  if (key === 'unit') { await d.locator('select').selectOption(value); await wait(p, 200); return; }
  const el = key === 'price' ? d.locator('input[placeholder="istəyə bağlı"]').first() : key === 'note' ? d.locator('input[placeholder="istəyə bağlı"]').nth(1) : d.locator(`input[placeholder="${PH[key]}"]`);
  await el.fill('');
  const isNum = await el.evaluate((e) => e.type === 'number');
  if (isNum && !/^-?\d*\.?\d*$/.test(value)) { await el.click(); await p.keyboard.type(value); } else await el.fill(value);
  await wait(p, key === 'name' ? 700 : 200);
}
const state = (p) =>
  p.evaluate((CARD) => {
    const c = [...document.querySelectorAll(CARD)].at(-1);
    if (!c) return 'closed';
    const b = [...c.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Yadda saxla');
    const lines = [...c.querySelectorAll('p')].filter((d) => /artıq var|qiymət yazın|İnventar/.test(d.innerText)).map((d) => d.innerText.slice(0, 40));
    return `${b.disabled ? 'grey' : 'green'} ${getComputedStyle(b).backgroundColor} ${lines.join(' / ')} inputs ${c.querySelectorAll('input').length}`;
  }, CARD);
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], [role="status"], li[data-type]')].map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
const typeRows = (p) => p.evaluate(() => [...document.querySelectorAll('main section li')].map((e) => e.innerText.replace(/\n+/g, ' · ')));
const openNew = async (p) => { await p.getByRole('button', { name: 'Tara növü', exact: true }).click(); await p.locator(CARD).last().locator('select').waitFor(); await wait(p, 300); };
const openEdit = async (p, name) => { await p.getByRole('button', { name: `Redaktə · ${name}` }).click(); await p.locator(CARD).last().locator('select').waitFor(); await wait(p, 300); };
const close = async (p) => { await p.locator(CARD).last().getByRole('button', { name: 'İmtina' }).click(); await wait(p, 400); };

try {
  const p = await openApp(browser, '/materials', width, 900, email);
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 1000);
  show('types', await typeRows(p));
  if (phase === 'geo' || phase === 'all') {
    await openNew(p);
    show('G new', await measure(p, CARD));
    await field(p, 'name', 'Bim');
    show('G dup', await measure(p, CARD));
    await field(p, 'name', 'Anker qutusu');
    show('G similar', await measure(p, CARD));
    await field(p, 'name', 'Qutu B');
    await field(p, 'unit', '__new');
    show('G new unit', await measure(p, CARD));
    await field(p, 'unit', 'ədəd');
    await field(p, 'init', '5');
    show('G need price', await measure(p, CARD));
    await close(p);
    await openEdit(p, 'Plastik yeşik');
    show('G edit Plastik', await measure(p, CARD));
    await close(p);
  }
  if (phase === 'edge' || phase === 'all') {
    await openNew(p);
    show('E0 units', await p.locator(CARD).last().locator('select').evaluate((s) => [...s.options].map((o) => o.text)));
    show('E0 focus', await p.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.placeholder ?? document.activeElement?.innerText}`));
    for (const v of ['', ' ', 'a', ' a ', 'ab', 'Bim', 'bim', 'BİM', 'Bım', 'B-i-m', 'Bim 2', 'plastik yesik', 'Taxta palet', 'Köhnə səbət', '12', '!!', 'Bim!']) {
      await field(p, 'name', v);
      show(`E2 name «${v}»`, await state(p));
    }
    for (const v of ['Anker qutusu', 'Yeni anker', 'Anker', 'ANKER', 'Ankerlər', 'Plastik qutu', 'Kiçik səbət', 'Alma səbəti', 'Topaz qabı', 'Kran', 'Yeni test yeşiyi']) {
      await field(p, 'name', v);
      show(`E3 similar «${v}»`, await state(p));
    }
    await field(p, 'name', 'Anker qutusu');
    for (const v of ['', 'ab', ' ab ', 'abc']) {
      await field(p, 'reason', v);
      show(`E4 reason «${v}»`, await state(p));
    }
    await field(p, 'name', 'Bim');
    show('E4b dup after reason (similar box gone)', await state(p));
    await field(p, 'name', 'Anker qutusu');
    show('E4c similar back: reason kept?', await p.locator(CARD).last().locator(`input[placeholder="${PH.reason}"]`).inputValue());
    await field(p, 'name', 'Qutu B');
    await field(p, 'unit', '__new');
    for (const v of ['', ' ', 'q']) {
      await field(p, 'unitNew', v);
      show(`E5 new unit «${v}»`, await state(p));
    }
    await field(p, 'unit', 'dəst');
    show('E5 dəst', await state(p));
    await field(p, 'unit', '__new');
    show('E5 back to new: kept', await p.locator(CARD).last().locator(`input[placeholder="${PH.unitNew}"]`).inputValue());
    await field(p, 'unit', 'ədəd');
    for (const [init, price] of [['5', ''], ['5', '0'], ['5', '-2'], ['5', '0.001'], ['1.5', ''], ['5', '2'], ['-3', ''], ['0', ''], ['0.0001', ''], ['', '-2'], ['e', ''], ['1e2', '']]) {
      await field(p, 'price', price);
      await field(p, 'init', init);
      show(`E6 init «${init}» price «${price}»`, [await state(p), await p.locator(CARD).last().locator(`input[placeholder="${PH.init}"]`).inputValue()]);
    }
    await field(p, 'init', '');
    await field(p, 'price', '');
    for (const v of ['', '0', '-1', '1.5', 'e']) {
      await field(p, 'life', v);
      show(`E7 life «${v}»`, await state(p));
    }
    const btn = (n) => p.locator(CARD).last().getByRole('button', { name: n });
    for (const n of ['İmtina', 'Yadda saxla']) {
      await btn(n).hover();
      await wait(p, 250);
      show(`E8 hover ${n}`, await btn(n).evaluate((b) => `${getComputedStyle(b).backgroundColor} ${getComputedStyle(b).borderTopColor} ${getComputedStyle(b).cursor}`));
    }
    await field(p, 'name', 'a');
    await btn('Yadda saxla').hover({ force: true });
    await wait(p, 250);
    show('E8 hover disabled save', await btn('Yadda saxla').evaluate((b) => `${getComputedStyle(b).backgroundColor} ${getComputedStyle(b).cursor} ${getComputedStyle(b).opacity}`));
    await btn('Yadda saxla').click({ force: true });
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
      await field(p, 'name', v);
      show(`E10 edit name «${v}»`, await state(p));
    }
    await close(p);
    await openEdit(p, 'Köhnə səbət');
    show('E11 edit Köhnə səbət', [await state(p), await p.locator(CARD).last().evaluate((c) => [...c.querySelectorAll('input, select')].map((i) => `${i.placeholder || i.tagName}=${i.value}`))]);
    await close(p);
  }
  if (phase === 'save' || phase === 'all') {
    const before = (await typeRows(p)).length;
    const posts = [];
    p.on('request', (r) => { if (/\/tara\/types/.test(r.url()) && r.method() !== 'GET' && !/preview/.test(r.url())) posts.push(`${r.method()} ${r.postData()}`); });
    await openNew(p);
    await field(p, 'name', '  Gate yeşik  ');
    await field(p, 'price', '2');
    await field(p, 'init', '5');
    await field(p, 'life', '0');
    await field(p, 'note', '  qeyd  ');
    await wait(p, 400);
    await p.locator(CARD).last().getByRole('button', { name: 'Yadda saxla' }).dblclick();
    await wait(p, 1200);
    show('S1 after dblclick', [await state(p), await toasts(p), (await typeRows(p)).length - before, posts]);
    show('S1 rows', (await typeRows(p)).filter((r) => /Gate/.test(r)));
    await openEdit(p, 'Gate yeşik');
    show('S2 edit after its own receipt', await p.locator(CARD).last().evaluate((c) => [...c.querySelectorAll('input, select')].map((i) => `${i.placeholder || i.tagName}=${i.value}`)));
    await p.locator(CARD).last().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 1000);
    show('S2 save without change', [await state(p), await toasts(p), posts.at(-1)]);
    // new unit, case of a listed one, and a fresh one
    await openNew(p);
    await field(p, 'name', 'Gate cüt');
    await field(p, 'unit', '__new');
    await field(p, 'unitNew', 'CÜT');
    await p.locator(CARD).last().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 1000);
    show('S3 unit CÜT', [(await typeRows(p)).filter((r) => /Gate cüt/.test(r)), posts.at(-1)]);
    await openNew(p);
    show('S3 units after', await p.locator(CARD).last().locator('select').evaluate((s) => [...s.options].map((o) => o.text)));
    await close(p);
    // farm switch to «Bütün bağlar»
    await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
    await wait(p, 400);
    await p.getByText('Bütün bağlar', { exact: true }).last().click();
    await wait(p, 1200);
    await p.getByRole('button', { name: 'Tara növü', exact: true }).click();
    await wait(p, 400);
    show('S4 all farms new', [await p.locator(CARD).count(), await toasts(p)]);
    await p.getByRole('button', { name: /^Redaktə · / }).first().click().catch((e) => show('S4 pencil err', e.message.slice(0, 60)));
    await wait(p, 400);
    show('S4 all farms pencil', [await p.locator(CARD).count(), await toasts(p)]);
  }
} finally {
  await browser.close();
}
