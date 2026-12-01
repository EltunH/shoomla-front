// Gate BG5 r1 checker B: BW8h2 / BW8h3 dialogs at a phone width (default 390) on the app (Sahib, Quba Bağı): boxes,
// page overflow, dialog inner overflow, button boxes, a cash purchase body, a stocktake, a transfer, the import preview.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg5/B/w390.mjs [width] > <scratchpad>/w390-<w>.txt
import { launch } from '../lock.mjs';
import { box, clean, flush, open, overflow, pickFarm, show, takeWrites, toasts, wait } from './blib.mjs';

const width = Number(process.argv[2] ?? 390);
const browser = await launch();
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const inner = (loc) => loc.evaluate((d) => [...d.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible' && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)).map((e) => `${e.tagName}.${String(e.className).slice(0, 40)} ${e.scrollWidth}/${e.clientWidth}`).slice(0, 5));
const wide = (loc) => loc.evaluate((d) => { const W = document.documentElement.clientWidth; return [...d.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).map((e) => `${e.tagName} ${Math.round(e.getBoundingClientRect().left)}..${Math.round(e.getBoundingClientRect().right)} ${clean(e.innerText ?? '').slice(0, 30)}`).slice(0, 6); });
try {
  const o = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width });
  page = o.page;
  const log = o.log;
  await pickFarm(page, 'Quba Bağı');
  flush('open', log);
  const dlg = () => page.getByRole('dialog').last();
  const report = async (tag) => {
    show(`${tag} box`, await box(dlg()));
    show(`${tag} page overflow`, await overflow(page));
    show(`${tag} inner overflow`, await inner(dlg()));
    show(`${tag} outside viewport`, await wide(dlg()));
    show(`${tag} footer buttons`, await dlg().getByRole('button').evaluateAll((a) => a.filter((b) => b.getClientRects().length && /Yadda saxla|Ləğv et|İmtina|Bağla|Transfer et|Qiymətləri|Yaz —/.test(b.innerText)).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; })));
  };
  const pick = async (label, q, opt) => { await dlg().getByRole('combobox', { name: label }).fill(q); await wait(page, 300); await dlg().getByRole('option', { name: opt }).first().click(); };
  await step('header', async () => {
    show('header buttons', await page.locator('main button').evaluateAll((a) => a.filter((b) => b.getClientRects().length && /^(Alış|İmport|İxrac|Toplu qiymət ver)$/.test(b.innerText.trim())).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(r.width)}x${Math.round(r.height)}`; })));
  });
  await step('purchase', async () => {
    await page.getByRole('button', { name: 'Alış', exact: true }).click();
    await dlg().waitFor();
    await wait(page, 600);
    await pick(/^Material/, 'karb', 'Karbamid');
    await dlg().getByLabel(/^Miqdar/).fill('3');
    await dlg().getByLabel(/^Alış qiyməti/).fill('2,5');
    await dlg().getByLabel(/^Ödəniş/).selectOption('CREDIT');
    await pick(/^Tapşırıq verən/, 'elşən', 'Elşən Quliyev');
    await pick(/^Təchizatçı/, 'agro', 'AgroKimya MMC');
    await dlg().getByLabel(/^Beh/).fill('1');
    await pick(/^Ödəyən/, 'rauf', 'Rauf Hüseynov');
    await wait(page, 900);
    await report('purchase credit+beh');
    await dlg().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 1500);
    show('purchase toasts', await toasts(page));
    show('purchase body', takeWrites(log, /\/v1\/purchases( |$)/).map((x) => x.slice(x.indexOf('{'))));
    flush('purchase', log);
  });
  await step('bulk', async () => {
    await page.getByRole('button', { name: 'Toplu qiymət ver' }).click();
    await dlg().waitFor();
    await wait(page, 1000);
    show('bulk rows', (await dlg().getByRole('listitem').allInnerTexts()).map(clean));
    await report('bulk');
    await dlg().getByRole('button', { name: 'Bağla' }).click();
    await wait(page, 400);
  });
  const section = () => page.locator('section', { has: page.getByRole('heading', { name: 'Anbarda' }) });
  const rowAction = async (name, action) => {
    await section().getByRole('button', { name }).first().locator('xpath=..').getByRole('button', { name: action }).click();
    await dlg().waitFor();
    await wait(page, 700);
  };
  await step('stocktake', async () => {
    await rowAction(/^Topaz 100 EC/, 'Sayım');
    await dlg().getByLabel(/^Fiziki sayım/).fill('7');
    await wait(page, 600);
    await dlg().getByLabel(/^Fərqin səbəbi/).fill('dağılıb');
    await wait(page, 600);
    await report('stocktake');
    await dlg().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 1500);
    show('stocktake toasts', await toasts(page));
    show('stocktake body', takeWrites(log, /stocktakes( |$)/).map((x) => x.slice(x.indexOf('{'))));
  });
  await step('transfer', async () => {
    await rowAction(/^Topaz 100 EC/, 'Transfer');
    await dlg().getByLabel(/^Miqdar/).fill('2');
    await pick(/^İstəyən/, 'vasif', 'Vasif Məmmədov');
    await pick(/^Təhvil verən/, 'elşən', 'Elşən Quliyev');
    await wait(page, 1300);
    await report('transfer');
    await dlg().getByRole('button', { name: 'Transfer et' }).click();
    await wait(page, 1500);
    show('transfer toasts', await toasts(page));
  });
  await step('import', async () => {
    await page.getByRole('button', { name: 'İmport', exact: true }).click();
    await dlg().waitFor();
    await dlg().getByRole('textbox', { name: 'Cədvəl mətni' }).fill('Material;Miqdar;Qiymət (₼/vahid);Qeyd\nAnker;2;1;uzun qeyd mətni burada yazılıb\nYoxdur;5;;\nAnker;abc;;');
    await wait(page, 2200);
    show('import rows', (await dlg().getByRole('list', { name: 'Önizləmə' }).getByRole('listitem').allInnerTexts().catch(() => [])).map(clean));
    await report('import');
    await dlg().getByRole('button', { name: 'Bağla' }).click();
  });
  flush('end', log);
  // The Menecer (materials writer): a cash purchase with the payer list filtered by «Pul verir».
  const m = await open(browser, { email: 'menecer@shoomla.az', path: '/materials', width });
  page = m.page;
  await step('menecer purchase', async () => {
    await pickFarm(page, 'Quba Bağı');
    await page.getByRole('button', { name: 'Alış', exact: true }).click();
    await dlg().waitFor();
    await wait(page, 500);
    await pick(/^Material/, 'karb', 'Karbamid');
    await dlg().getByLabel(/^Miqdar/).fill('1');
    await dlg().getByLabel(/^Alış qiyməti/).fill('1');
    await wait(page, 300);
    await dlg().getByRole('combobox', { name: /^Ödəyən/ }).click();
    await wait(page, 300);
    show('menecer payer options', (await dlg().getByRole('listbox').getByRole('option').allInnerTexts()).map(clean));
    await pick(/^Tapşırıq verən/, 'elşən', 'Elşən Quliyev');
    await pick(/^Ödəyən/, 'rauf', 'Rauf Hüseynov');
    await wait(page, 800);
    await dlg().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 1500);
    show('menecer toasts', await toasts(page));
    show('menecer body', takeWrites(m.log, /\/v1\/purchases( |$)/).map((x) => x.slice(x.indexOf('{'))));
    show('menecer overflow', await overflow(page));
    flush('menecer', m.log);
  });
} finally {
  await browser.close();
}
