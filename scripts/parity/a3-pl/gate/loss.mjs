import { chromium, openProto, openApp, flat, st, protoNav, PLIST, PPANEL } from './h.mjs';
const W = Number(process.argv[2] || 1280);
const SIDE = process.argv[3] || 'both';
const browser = await chromium.launch();

async function state(m, saveSel) {
  return m.evaluate((root, saveSel) => {
    const own = (e) => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    const pick = (rgb) => [...root.querySelectorAll('*')].filter(e => own(e) && getComputedStyle(e).color === rgb && !(e.parentElement && getComputedStyle(e.parentElement).color === rgb && own(e.parentElement))).map(e => e.innerText.trim()).filter(t => t && !/^(\*|Tarix|Hara|Yeni yerdə)/.test(t));
    const b = saveSel === 'LAST' ? [...root.querySelectorAll('button')].pop() : root.querySelector(saveSel);
    const c = getComputedStyle(b);
    return { red: pick('rgb(220, 38, 38)'), blue: pick('rgb(3, 105, 161)'), save: [b.innerText.trim(), c.backgroundColor, c.cursor, b.disabled] };
  }, saveSel);
}

async function run(page, m, saveSel, tag) {
  const log = (k, v) => console.log(tag, k, JSON.stringify(v));
  const qty = m.getByPlaceholder('məs. 12');
  const row = m.getByPlaceholder('məs. 7 və ya 60-68');
  const setQty = async (v) => { try { await qty.fill(v); } catch (e) { await qty.fill(''); await qty.pressSequentially(v); } await page.waitForTimeout(250); };
  log('card', await st(m, ['paddingLeft', 'paddingTop', 'borderTopWidth', 'maxWidth']));
  log('text', flat(await m.innerText()));
  log('qtyType', await qty.getAttribute('type'));
  log('empty', await state(m, saveSel));
  const save = saveSel === 'LAST' ? m.locator('button').last() : m.locator(saveSel).last();
  await save.hover({ force: true }); await page.waitForTimeout(200);
  log('emptyHover', await state(m, saveSel));
  const sels = await m.locator('select').evaluateAll(els => els.map(e => [e.value, [...e.options].map(o => o.text)]));
  log('selects', sels);
  for (const v of ['0', '-3', '1.5', '1,5', 'abc', '99999', '3']) { await setQty(v); log('qty ' + v, [await qty.inputValue(), await state(m, saveSel)]); }
  for (const v of ['61', '60-62', '60 - 62', '60–62', '62-60', '5', '0', '61-80']) { await row.fill(v); await page.waitForTimeout(500); log('row ' + v, await state(m, saveSel)); }
  await row.fill('61'); await page.waitForTimeout(400); await setQty('99'); log('row61 qty99', await state(m, saveSel));
  await row.fill(''); await setQty('3');
  // reason custom
  const reasonSel = m.locator('select').first();
  await reasonSel.selectOption({ label: '+ Başqa səbəb…' }); await page.waitForTimeout(300);
  log('custom empty', await state(m, saveSel));
  const cust = m.getByPlaceholder(/Səbəbi yazın/);
  for (const v of ['   ', 'Su', 'Su basması']) { await cust.fill(v); await page.waitForTimeout(250); log('custom ' + JSON.stringify(v), await state(m, saveSel)); }
  await reasonSel.selectOption({ index: 0 }); await page.waitForTimeout(250);
  // date
  const date = m.locator('input[type=date]');
  log('dateVal', [await date.inputValue(), await date.getAttribute('max')]);
  await date.fill(''); await page.waitForTimeout(250); log('date empty', await state(m, saveSel));
  await date.fill('2027-01-15'); await page.waitForTimeout(250); log('date future', [await date.inputValue(), await state(m, saveSel)]);
  await date.fill('2026-11-01'); await page.waitForTimeout(250); log('date past', await state(m, saveSel));
  // move mode
  await m.getByText('Başqa yerə köçürmə', { exact: true }).click(); await page.waitForTimeout(300);
  log('move text', flat(await m.innerText()));
  log('move', await state(m, saveSel));
  const mvSel = m.locator('select').first();
  log('move opts', await mvSel.evaluate(e => [...e.options].map(o => o.text)));
  await mvSel.selectOption({ index: 1 }); await page.waitForTimeout(300);
  log('move picked', await state(m, saveSel));
  const mvRow = m.getByPlaceholder('məs. 3 və ya 3-4');
  for (const v of ['0', '999', '4-3', 'abc', '3', '3-4']) { await mvRow.fill(v); await page.waitForTimeout(250); log('mvrow ' + v, await state(m, saveSel)); }
  await m.getByText('İtki (ziyan)', { exact: true }).click(); await page.waitForTimeout(300);
  log('back to loss text', flat(await m.innerText()));
}

async function proto() {
  const p = await openProto(browser, W);
  await protoNav(p, W);
  await p.locator(PLIST).locator('.agri-row', { hasText: '1-ci kvartal' }).first().click();
  await p.waitForTimeout(600);
  const panel = p.locator(PPANEL);
  await panel.locator('.agri-row').first().click(); await p.waitForTimeout(400); // Fuji
  await panel.getByText('İtki / köçür').first().click(); await p.waitForTimeout(500);
  const m = p.locator('.agri-modal-card', { hasText: 'Ağac itkisi' });
  await run(p, m, 'LAST', 'P');
  // escape / outside click
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  console.log('P after Escape open', await m.count());
  await p.mouse.click(5, 5); await p.waitForTimeout(300);
  console.log('P after outside open', await m.count());
}
async function app() {
  const a = await openApp(browser, '/plantings?parcel=f1k1', W);
  await a.waitForTimeout(800);
  const panel = a.locator('section[aria-label="Alma · 1-ci kvartal"]');
  await panel.locator('li > button').nth(1).click(); await a.waitForTimeout(300); // Fuji
  await panel.getByRole('button', { name: 'İtki / köçür' }).click(); await a.waitForTimeout(600);
  const m = a.getByRole('dialog');
  await run(a, m, 'button[type=submit]', 'A');
  await a.keyboard.press('Escape'); await a.waitForTimeout(300);
  console.log('A after Escape open', await a.getByRole('dialog').count());
  await panel.getByRole('button', { name: 'İtki / köçür' }).click(); await a.waitForTimeout(500);
  await a.mouse.click(5, 5); await a.waitForTimeout(300);
  console.log('A after outside open', await a.getByRole('dialog').count());
}
if (SIDE !== 'app') { try { await proto(); } catch (e) { console.log('PROTO ERR', e.message.slice(0, 400)); } }
if (SIDE !== 'proto') { try { await app(); } catch (e) { console.log('APP ERR', e.message.slice(0, 400)); } }
await browser.close();
