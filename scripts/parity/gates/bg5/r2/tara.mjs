// Gate BG5 round 2, Tara side: re-check of G-18 (type «Vahid» list, an edited type keeps its unit), G-23 (balance /
// place detail / «harada» order, also «Bütün bağlar»), G-24 (OPENING as a «Sayım» receipt, 8 kinds, kind=COUNT),
// Q612 (deposit text input edges and body) and G-27 (deposit refusals by rule, every shape BR-50 names now).
// Usage: node scripts/parity/gates/bg5/r2/tara.mjs [width] > <file outside the repo>
import { flush, open, overflow, pickFarm, show, wait, box } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { WRAP_INIT, calls, clearCalls, err, setStubs } from '../fix-r1/wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const t0 = Date.now();
const PARTY = 'Bakı Marketləri ASC';
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const browser = await launch();
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await setStubs(page, []).catch(() => {});
    for (const name of ['İmtina', 'Bağla']) {
      const b = page.getByRole('dialog').getByRole('button', { name, exact: true });
      if (await b.count()) await b.first().click({ timeout: 2000 }).catch(() => {});
    }
    await wait(page, 600);
  }
};
const section = (title) => page.locator('section', { has: page.getByRole('heading', { name: title }) });
const items = async (loc) => (await loc.getByRole('listitem').allInnerTexts()).map(clean);
const toastTexts = () =>
  page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((li) => li.innerText.replace(/\s+/g, ' ').trim()));
const newToasts = async (fn) => {
  const before = new Set(await toastTexts());
  await fn();
  await wait(page, 1500);
  return (await toastTexts()).filter((text) => !before.has(text));
};
const form = () => page.getByRole('dialog', { name: 'Tara qəbzi' });
const openForm = async (kind) => {
  await page.getByRole('button', { name: 'Yeni tara qəbzi' }).first().click();
  await form().getByRole('combobox', { name: 'Qəbz növü' }).waitFor();
  await wait(page, 900);
  await form().getByRole('combobox', { name: 'Qəbz növü' }).selectOption(kind);
  await wait(page, 900);
};
const pick = async (label, option) => {
  await form().getByRole('combobox', { name: label }).click();
  await wait(page, 300);
  await page.getByRole('option', { name: option, exact: true }).first().click();
  await wait(page, 900);
};
const fieldErrors = () =>
  form().evaluate((d) =>
    [...d.querySelectorAll('p[id]')].map((p) => p.innerText.replace(/\s+/g, ' ').trim()).filter((x) => x && !/kassaya düşür|kassadan çıxır/.test(x)),
  );
const saveBtn = () => form().getByRole('button', { name: 'Qəbzi yaz' });
const typeDialog = () => page.getByRole('dialog', { name: /tara növü|Tara növü/ });

try {
  console.log(`== width ${width} ==`);
  const opened = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width, init: WRAP_INIT });
  page = opened.page;
  const log = opened.log;
  await pickFarm(page, 'Quba Bağı');
  await page.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(page, 1800);

  await step('G-18', async () => {
    await page.locator('main').getByRole('button', { name: 'Tara növü', exact: true }).click();
    const d = page.getByRole('dialog', { name: 'Yeni tara növü · Quba Bağı' });
    await d.waitFor();
    await wait(page, 800);
    const unit = d.getByRole('combobox', { name: 'Vahid' });
    show('G-18 Vahid options', (await unit.locator('option').allInnerTexts()).map(clean));
    show('G-18 Vahid default', await unit.evaluate((s) => s.options[s.selectedIndex]?.text));
    show('G-18 Vahid box', await box(unit));
    await d.getByRole('button', { name: 'İmtina' }).click();
    await wait(page, 500);
    // The PIECE unit switched off in the registry: a new type no longer offers it, an edited «əd» type keeps it.
    await setStubs(page, [{ method: 'GET', re: '/v1/units\\?', patch: '(json.data ?? json).forEach((u) => { if (u.systemKey === "PIECE") u.active = false; }); return json;' }]);
    await pickFarm(page, 'Şamaxı Bağı');
    await pickFarm(page, 'Quba Bağı');
    await wait(page, 1200);
    await page.locator('main').getByRole('button', { name: 'Tara növü', exact: true }).click();
    await d.waitFor();
    await wait(page, 800);
    show('G-18 PIECE off: new type options', (await d.getByRole('combobox', { name: 'Vahid' }).locator('option').allInnerTexts()).map(clean));
    await d.getByRole('button', { name: 'İmtina' }).click();
    await wait(page, 500);
    const typeRow = section(/^Tara növləri/).getByRole('button', { name: /^Plastik yeşik/ }).first().locator('xpath=ancestor::li[1]');
    await typeRow.getByRole('button', { name: /Redaktə|redaktə/ }).first().click();
    await wait(page, 900);
    const e = page.getByRole('dialog').last();
    show('G-18 PIECE off: edit Plastik yeşik title', clean(await e.getByRole('heading').first().innerText()));
    show('G-18 PIECE off: edit options', (await e.getByRole('combobox', { name: 'Vahid' }).locator('option').allInnerTexts()).map(clean));
    show('G-18 PIECE off: edit selected', await e.getByRole('combobox', { name: 'Vahid' }).evaluate((s) => s.options[s.selectedIndex]?.text));
    await e.getByRole('button', { name: 'İmtina' }).click();
    await setStubs(page, []);
    await pickFarm(page, 'Şamaxı Bağı');
    await pickFarm(page, 'Quba Bağı');
    await wait(page, 900);
  });

  await step('G-23', async () => {
    const balance = section('Balans — kimdə nə var');
    show('G-23 balance places', await items(balance));
    await balance.getByRole('button', { name: /^Quba Bağı/ }).first().click();
    const detail = page.getByRole('dialog', { name: /Quba Bağı/ });
    await detail.waitFor();
    show('G-23 Quba detail items', await items(detail));
    await detail.getByRole('button', { name: 'Bağla' }).click();
    await wait(page, 500);
    await balance.getByRole('button', { name: /^Bakı Marketləri/ }).first().click();
    const pd = page.getByRole('dialog', { name: /Bakı Marketləri/ });
    await pd.waitFor();
    show('G-23 Bakı detail items', await items(pd));
    await pd.getByRole('button', { name: 'Bağla' }).click();
    await wait(page, 500);
    for (const type of ['Plastik yeşik', 'Bim']) {
      await section(/^Tara növləri/).getByRole('button', { name: new RegExp(`^${type}`) }).first().click();
      const where = page.getByRole('dialog', { name: `${type} — harada nə qədər` });
      await where.waitFor();
      await wait(page, 900);
      show(`G-23 harada ${type}`, await items(where));
      await where.getByRole('button', { name: 'Bağla' }).click();
      await wait(page, 500);
    }
    // Type filter of the balance block keeps the order rule.
    const filter = balance.getByRole('combobox').first();
    if (await filter.count()) {
      const options = await filter.locator('option').allInnerTexts();
      const plastik = options.find((o) => o.startsWith('Plastik'));
      if (plastik) {
        await filter.selectOption({ label: plastik });
        await wait(page, 900);
        show('G-23 balance filtered Plastik yeşik', await items(balance));
        await filter.selectOption({ index: 0 });
        await wait(page, 700);
      }
    }
    show('G-23 overflow', await overflow(page));
    await pickFarm(page, 'Bütün bağlar');
    await wait(page, 1500);
    show('G-23 «Bütün bağlar» places', await items(section('Balans — kimdə nə var')));
    await pickFarm(page, 'Quba Bağı');
    await wait(page, 1200);
  });

  await step('G-24', async () => {
    const journal = section('Qəbz jurnalı');
    const kinds = journal.getByRole('combobox', { name: 'Növ — hamısı' });
    show('G-24 kind options', (await kinds.locator('option').allInnerTexts()).map(clean));
    const counter = async () => clean(await journal.innerText()).match(/\d+ \/ \d+ qəbz/)?.[0];
    show('G-24 counter before', await counter());
    await page.locator('main').getByRole('button', { name: 'Tara növü', exact: true }).click();
    const d = page.getByRole('dialog', { name: 'Yeni tara növü · Quba Bağı' });
    await d.waitFor();
    await d.getByRole('textbox', { name: /^Ad/ }).fill('R2 açılış yeşiyi');
    await d.getByRole('spinbutton', { name: 'Qiymət (₼/vahid)' }).fill('2');
    await d.getByRole('spinbutton', { name: 'İlkin qalıq (say)' }).fill('5');
    await wait(page, 1200);
    show('G-24 type save toast', await newToasts(() => d.getByRole('button', { name: 'Yadda saxla' }).click()));
    await wait(page, 900);
    show('G-24 counter after', await counter());
    const firstRow = async () => (await journal.getByRole('row').nth(1).allInnerTexts()).map(clean);
    show('G-24 journal first row', await firstRow());
    show('G-24 first row chip class', await journal.getByRole('row').nth(1).getByText('Sayım', { exact: true }).first().getAttribute('class').catch(() => null));
    const reads = log.reqs.length;
    await kinds.selectOption('sayim');
    await wait(page, 1500);
    show('G-24 «Sayım» filter reads', log.reqs.slice(reads).filter((r) => r.includes('/v1/tara-moves')));
    show('G-24 «Sayım» rows', (await journal.getByRole('row').allInnerTexts()).slice(1, 6).map(clean));
    await journal.getByRole('row').nth(1).click();
    const receipt = page.getByRole('dialog', { name: /^Tara qəbzi — / });
    await receipt.waitFor();
    await wait(page, 900);
    show('G-24 opening receipt detail', await items(receipt));
    await receipt.getByRole('button', { name: 'Bağla' }).click();
    // Each other kind still filters its own rows (the wire map changed).
    for (const k of ['alis', 'gonder', 'itki']) {
      const r0 = log.reqs.length;
      await kinds.selectOption(k);
      await wait(page, 1200);
      show(`G-24 kind ${k}`, { read: log.reqs.slice(r0).filter((r) => r.includes('/v1/tara-moves?')).pop(), chips: [...new Set((await journal.getByRole('row').allInnerTexts()).slice(1).map((r) => clean(r).split(' ')[2]))] });
    }
    await kinds.selectOption('');
    await wait(page, 900);
  });

  await step('Q612', async () => {
    await openForm('gonder');
    await form().getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await pick(/^Hara\b/, PARTY);
    const deposit = form().getByRole('textbox', { name: /^Depozit/ });
    show('Q612 input', { type: await deposit.getAttribute('type'), inputmode: await deposit.getAttribute('inputmode'), box: await box(deposit) });
    for (const v of ['abc', '-3', '0', '   ', '0,004', '1 000', '12.5', '12,5']) {
      await deposit.fill(v);
      await wait(page, 900);
      show(`Q612 «${v}»`, {
        errors: await fieldErrors(),
        invalid: await deposit.getAttribute('aria-invalid'),
        person: await form().getByRole('combobox', { name: /^Qəbul edən/ }).count(),
        saveDisabled: await saveBtn().isDisabled(),
      });
    }
    await pick(/^Qəbul edən/, 'Elşən Quliyev');
    await clearCalls(page);
    show('Q612 save toast', await newToasts(() => saveBtn().click()));
    show('Q612 POST', (await calls(page, 'tara-moves/ships')).map((c) => c.slice(0, 300)));
    show('Q612 journal first row', (await section('Qəbz jurnalı').getByRole('row').nth(1).allInnerTexts()).map(clean));
  });

  await step('G-27', async () => {
    for (const [tag, stub] of [
      ['422 rule + openDeposit 500', err(422, { code: 'VALIDATION', rule: '3.7.5-tara-deposit', details: { field: 'depositQepik', openDeposit: 500 } })],
      ['422 rule, no figure', err(422, { code: 'VALIDATION', rule: '3.7.5-tara-deposit', details: { field: 'depositQepik' } })],
      ['422 rule + openDeposit 0', err(422, { code: 'VALIDATION', rule: '3.7.5-tara-deposit', details: { field: 'depositQepik', openDeposit: 0 } })],
      ['409 OVERDRAFT balance 300', err(409, { code: 'OVERDRAFT', rule: 'R-01', details: { balance: 300 } })],
      ['409 OVERDRAFT no details', err(409, { code: 'OVERDRAFT' })],
      ['422 rule R-01 no details', err(422, { code: 'VALIDATION', rule: 'R-01' })],
      ['422 whitelist (no rule)', err(422, { code: 'VALIDATION', details: { field: 'depositQepik' } })],
      ['500', err(500, { code: 'INTERNAL' })],
    ]) {
      await openForm('qayit');
      await pick(/^Haradan/, PARTY);
      await form().getByRole('spinbutton', { name: /^Say/ }).fill('1');
      await wait(page, 900);
      await form().getByRole('textbox', { name: /^Depozit/ }).fill('5');
      await wait(page, 900);
      await pick(/^Ödəyən/, 'Elşən Quliyev');
      await setStubs(page, [{ method: 'POST', re: '/v1/tara-moves/returns$', once: true, ...stub }]);
      const toasts = await newToasts(() => saveBtn().click());
      const after = { toasts, errors: await fieldErrors(), saveDisabled: await saveBtn().isDisabled(), open: await form().count() };
      if (tag === '422 rule + openDeposit 500' && (await form().count())) {
        await form().getByRole('textbox', { name: /^Depozit/ }).fill('4');
        await wait(page, 1000);
        after.afterFigureChange = { errors: await fieldErrors(), saveDisabled: await saveBtn().isDisabled() };
      }
      show(`G-27 ${tag}`, after);
      await setStubs(page, []);
      if (await form().count()) await form().getByRole('button', { name: 'İmtina' }).click();
      await wait(page, 800);
    }
    // The mock's own refusal (BR-50 shape) on a return over the open deposit; the form's own check is passed by a
    // preview without the open figure.
    await setStubs(page, [{ method: 'POST', re: '/v1/tara/receipts/preview', patch: 'json.depositOver = false; return json;' }]);
    await openForm('qayit');
    await pick(/^Haradan/, PARTY);
    await form().getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await wait(page, 900);
    await form().getByRole('textbox', { name: /^Depozit/ }).fill('95');
    await wait(page, 900);
    const own = await fieldErrors();
    if (await form().getByRole('combobox', { name: /^Ödəyən/ }).count()) await pick(/^Ödəyən/, 'Elşən Quliyev');
    const disabled = await saveBtn().isDisabled();
    const toasts = disabled ? [] : await newToasts(() => saveBtn().click());
    show('G-27 mock over-open 95 ₼', { formCheck: own, saveDisabledBefore: disabled, toasts, errors: await fieldErrors() });
    await setStubs(page, []);
    if (await form().count()) await form().getByRole('button', { name: 'İmtina' }).click();
    show('G-27 overflow', await overflow(page));
  });
  flush('sahib end', log);
} finally {
  await browser.close();
  console.log(`(run ${Math.round((Date.now() - t0) / 1000)} s)`);
}
