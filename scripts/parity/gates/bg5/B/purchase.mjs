// Gate BG5 r1 checker B: BW8h2 purchase drawer H2-1 .. H2-12 on the app (Sahib, Quba Bağı): bodies of every pay
// method, edge inputs, double click with a slow answer (one POST, busy button), the lost answer (same clientUuid), the
// preview 404, 409 OVERDRAFT / HARD_CAP_RETRO, 422 3.10.5-fk, 403 R-53, 423 R-52, 500; Escape / outside click.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg5/B/purchase.mjs [width] > <scratchpad>/purchase-<w>.txt
import { launch } from '../lock.mjs';
import { btnState, clean, dialog, err, flush, keysOf, open, overflow, pickFarm, show, stub, stubHits, stubInit, takeWrites, toastAfter, toasts, wait } from './blib.mjs';

const width = Number(process.argv[2] ?? 1280);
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
try {
  const o = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width, init: stubInit });
  page = o.page;
  const log = o.log;
  await pickFarm(page, 'Quba Bağı');
  flush('open', log);
  const drawer = () => page.getByRole('dialog', { name: 'Yeni anbar elementi' });
  const pick = async (label, query, option) => {
    await drawer().getByRole('combobox', { name: label }).fill(query);
    await wait(page, 300);
    await drawer().getByRole('option', { name: option }).first().click();
  };
  const save = () => drawer().getByRole('button', { name: 'Yadda saxla' });
  const openDrawer = async () => {
    if (await drawer().count()) return;
    await page.getByRole('button', { name: 'Alış', exact: true }).click();
    await drawer().waitFor();
    await wait(page, 700);
  };
  const fill = async ({ qty, price, kind = 'EXPENSE', pay = 'CASH', persons = true, supplier, beh, due }) => {
    await openDrawer();
    await pick(/^Material/, 'karb', 'Karbamid');
    await drawer().getByLabel(/^Miqdar/).fill(qty);
    await drawer().getByLabel(/^Alış qiyməti/).fill(price ?? '');
    await drawer().getByLabel(/^Tip/).selectOption(kind);
    await drawer().getByLabel(/^Ödəniş/).selectOption(pay);
    await wait(page, 200);
    if (pay !== 'RETRO' && persons && price) await pick(/^Tapşırıq verən/, 'elşən', 'Elşən Quliyev');
    if (supplier) await pick(/^Təchizatçı/, 'agro', 'AgroKimya MMC');
    if (due) await drawer().getByLabel(/^Gözlənilən ödəniş/).fill(due);
    if (beh) await drawer().getByLabel(/^Beh/).fill(beh);
    if (pay !== 'RETRO' && persons && price && (pay !== 'CREDIT' || beh)) await pick(/^Ödəyən/, 'rauf', 'Rauf Hüseynov');
    await wait(page, 900);
  };
  const state = async (tag) => {
    const d = drawer();
    show(`${tag} save`, await btnState(save()));
    show(`${tag} cost/kassa`, clean(await d.getByText('Xərc (miqdar × qiymət)').locator('xpath=..').innerText()) + ' | ' + clean(await d.getByText(/kassası · qalıq/).innerText()));
    show(`${tag} errors`, (await d.locator('[role=alert], .text-danger, [id$="-error"]').allInnerTexts()).map(clean).filter(Boolean));
  };
  const submitAndLog = async (tag) => {
    await save().click();
    await wait(page, 1500);
    show(`${tag} drawer open`, (await drawer().count()) > 0);
    show(`${tag} toasts`, await toasts(page));
    const w = takeWrites(log, /\/v1\/purchases( |$)/);
    show(`${tag} POST /v1/purchases`, w.map((x) => `${keysOf(x)} :: ${x.slice(x.indexOf('{'))}`));
    show(`${tag} stub hits`, await stubHits(page));
    flush(tag, log);
  };

  await step('open', async () => {
    await openDrawer();
    show('drawer box', await drawer().evaluate((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }));
    show('drawer text', clean(await drawer().innerText()));
    show('pay options', await drawer().getByLabel(/^Ödəniş/).evaluate((s) => [...s.options].map((o) => `${o.value}=${o.text}`)));
    show('kind options', await drawer().getByLabel(/^Tip/).evaluate((s) => [...s.options].map((o) => `${o.value}=${o.text}`)));
    await state('open');
  });
  await step('edges', async () => {
    await pick(/^Material/, 'karb', 'Karbamid');
    for (const q of ['', '0', '-3', 'abc', '2,5', '2.5', '   ', '0,0004']) {
      await drawer().getByLabel(/^Miqdar/).fill(q);
      await drawer().getByLabel(/^Ödəniş/).selectOption('RETRO');
      await wait(page, 500);
      show(`qty «${q}» RETRO save`, (await btnState(save())).disabled ? 'disabled' : 'enabled');
    }
    await drawer().getByLabel(/^Miqdar/).fill('10');
    await drawer().getByLabel(/^Ödəniş/).selectOption('CASH');
    for (const p of ['', '0', '-2', 'abc', '1,5', '1.5', '  ']) {
      await drawer().getByLabel(/^Alış qiyməti/).fill(p);
      await wait(page, 500);
      const labels = (await drawer().locator('label').allInnerTexts()).map(clean).filter((l) => /Tapşırıq|Ödəyən|Beh|Gözlənilən/.test(l));
      show(`price «${p}» CASH`, { save: (await btnState(save())).disabled ? 'disabled' : 'enabled', persons: labels, cost: clean(await drawer().getByText('Xərc (miqdar × qiymət)').locator('xpath=..').innerText()) });
    }
    await drawer().getByLabel(/^Ödəniş/).selectOption('CREDIT');
    await drawer().getByLabel(/^Alış qiyməti/).fill('5');
    await wait(page, 500);
    show('credit labels', (await drawer().locator('label').allInnerTexts()).map(clean));
    await state('credit no supplier');
    for (const b of ['abc', '-1', '0', '50', '100', '5']) {
      await drawer().getByLabel(/^Beh/).fill(b);
      await wait(page, 900);
      show(`beh «${b}»`, { labels: (await drawer().locator('label').allInnerTexts()).map(clean).filter((l) => /Ödəyən/.test(l)), errors: (await drawer().locator('.text-danger').allInnerTexts()).map(clean) });
    }
    await drawer().getByLabel(/^Gözlənilən ödəniş/).fill('2020-01-01');
    await wait(page, 300);
    show('due past', (await drawer().locator('.text-danger').allInnerTexts()).map(clean));
    show('due min attr', await drawer().getByLabel(/^Gözlənilən ödəniş/).getAttribute('min'));
    show('date max attr', await drawer().getByLabel(/^Tarix/).getAttribute('max'));
    await drawer().getByLabel(/^Tarix/).fill('');
    await wait(page, 300);
    show('date empty save', (await btnState(save())).disabled ? 'disabled' : 'enabled');
    show('overflow', await overflow(page));
    // Escape / outside click
    await page.keyboard.press('Escape');
    await wait(page, 500);
    show('after Escape open', (await drawer().count()) > 0);
    if (!(await drawer().count())) await openDrawer();
    await page.mouse.click(5, 450);
    await wait(page, 500);
    show('after outside click open', (await drawer().count()) > 0);
    if (await drawer().count()) await drawer().getByRole('button', { name: 'Ləğv et' }).click();
    await wait(page, 400);
    await openDrawer();
    show('reopen keeps material/pay', { material: await drawer().getByRole('combobox', { name: /^Material/ }).inputValue(), pay: await drawer().getByLabel(/^Ödəniş/).inputValue(), qty: await drawer().getByLabel(/^Miqdar/).inputValue() });
    await drawer().getByRole('button', { name: 'Ləğv et' }).click();
    await wait(page, 400);
    flush('edges', log);
  });

  await step('H2-1 cash, slow answer, double click', async () => {
    await fill({ qty: '50', price: '1,2', pay: 'CASH' });
    await state('H2-1 ready');
    await stub(page, [{ method: 'POST', re: '^/v1/purchases$', mode: 'pass', delay: 1800, once: true }]);
    await save().dblclick();
    await wait(page, 300);
    show('H2-1 in flight save', await btnState(save()));
    show('H2-1 in flight cancel', await btnState(drawer().getByRole('button', { name: 'Ləğv et' })));
    await page.keyboard.press('Escape');
    await wait(page, 200);
    show('H2-1 Escape while in flight keeps drawer', (await drawer().count()) > 0);
    await wait(page, 2200);
    show('H2-1 toasts', await toasts(page));
    show('H2-1 drawer open', (await drawer().count()) > 0);
    const w = takeWrites(log, /\/v1\/purchases( |$)/);
    show('H2-1 POST count', w.length);
    show('H2-1 bodies', w.map((x) => `${keysOf(x)} :: ${x.slice(x.indexOf('{'))}`));
    show('H2-1 stub hits', await stubHits(page));
    flush('H2-1', log);
  });
  await step('H2-2 bank', async () => {
    await fill({ qty: '3', price: '2', pay: 'BANK_TRANSFER' });
    await submitAndLog('H2-2 bank');
  });
  await step('H2-2 credit + due', async () => {
    await fill({ qty: '4', price: '2', pay: 'CREDIT', supplier: true, due: '2027-01-15' });
    await state('H2-2 credit ready');
    await submitAndLog('H2-2 credit');
  });
  await step('H2-3 retro without price', async () => {
    await fill({ qty: '5', pay: 'RETRO' });
    await state('H2-3 ready');
    await submitAndLog('H2-3 retro');
  });
  await step('H2-5 credit beh', async () => {
    await fill({ qty: '10', price: '1,2', pay: 'CREDIT', supplier: true, beh: '2' });
    await submitAndLog('H2-5 credit beh');
  });
  await step('H2-4 lost answer then resend', async () => {
    await fill({ qty: '7', price: '1', pay: 'CASH' });
    await stub(page, [{ method: 'POST', re: '^/v1/purchases$', mode: 'afterWrite', ...err(500, 'INTERNAL'), once: true }]);
    await save().click();
    await wait(page, 1500);
    show('H2-4 after 500 toasts', await toastAfter(page));
    show('H2-4 drawer open', (await drawer().count()) > 0);
    await save().click();
    await wait(page, 1500);
    show('H2-4 resend toasts', await toasts(page));
    const w = takeWrites(log, /\/v1\/purchases( |$)/);
    show('H2-4 clientUuids', w.map((x) => /"clientUuid":"([^"]+)"/.exec(x)?.[1]));
    show('H2-4 stub hits', await stubHits(page));
    flush('H2-4', log);
  });
  await step('H2-8 preview 404', async () => {
    await stub(page, [{ method: 'POST', re: '^/v1/purchases/preview$', ...err(404, 'NOT_FOUND') }]);
    await fill({ qty: '2', price: '1', pay: 'CASH' });
    await wait(page, 800);
    await state('H2-8 preview 404');
    await stub(page, []);
    await drawer().getByRole('button', { name: 'Ləğv et' }).click();
    await wait(page, 400);
  });
  const refusal = async (tag, rule, fillArgs) => {
    await fill(fillArgs ?? { qty: '2', price: '1', pay: 'CASH' });
    await stub(page, [{ method: 'POST', re: '^/v1/purchases$', ...rule, once: true }]);
    await save().click();
    await wait(page, 1200);
    show(`${tag} drawer open`, (await drawer().count()) > 0);
    show(`${tag} callouts / field errors`, (await drawer().locator('[role=alert], .text-danger').allInnerTexts()).map(clean).filter(Boolean));
    show(`${tag} toasts`, await toasts(page));
    show(`${tag} save after`, await btnState(save()).catch(() => null));
    show(`${tag} stub hits`, (await stubHits(page)).map((h) => h.slice(0, 60)));
    await stub(page, []);
    if (await drawer().count()) await drawer().getByRole('button', { name: 'Ləğv et' }).click();
    await wait(page, 600);
    flush(tag, log);
  };
  await step('H2-9 OVERDRAFT', () => refusal('H2-9 OVERDRAFT', err(409, 'OVERDRAFT', { rule: 'R-01' })));
  await step('H2-9 OVERDRAFT credit beh', () => refusal('H2-9 OVERDRAFT beh', err(409, 'OVERDRAFT', { rule: 'R-01' }), { qty: '2', price: '1', pay: 'CREDIT', supplier: true, beh: '1' }));
  await step('H2-9 HARD_CAP_RETRO', () => refusal('H2-9 HARD_CAP_RETRO', err(409, 'HARD_CAP_RETRO', { rule: 'R-01' })));
  await step('H2-10 3.10.5-fk', () => refusal('H2-10 fk', err(422, 'VALIDATION', { rule: '3.10.5-fk', details: { field: 'materialId' } })));
  await step('H2-11 R-53', () => refusal('H2-11 R-53', err(403, 'FORBIDDEN_SCOPE', { rule: 'R-53', details: { field: 'paidById' } })));
  await step('H2-12 LOCKED', () => refusal('H2-12 LOCKED', err(423, 'LOCKED', { rule: 'R-52', details: { farmId: 'f1', lockDate: '2026-11-30', field: 'businessDate', date: '2026-11-20' } })));
  await step('500', () => refusal('500', err(500, 'INTERNAL')));
  await step('422 R-28 due past', () => refusal('422 R-28', err(422, 'VALIDATION', { rule: 'R-28', details: { field: 'dueDate' } }), { qty: '2', price: '1', pay: 'CREDIT', supplier: true, due: '2027-01-15' }));
  show('final overflow', await overflow(page));
  show('final dialogs', await dialog(page).count());
} finally {
  await browser.close();
}
