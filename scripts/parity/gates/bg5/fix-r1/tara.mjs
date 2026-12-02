// BG5 fix round 1, own live run of the Tara and sale fixes: G-18 (type «Vahid» list), G-23 (balance / place detail /
// «harada» order), G-24 (OPENING as a «Sayım» receipt, 8 kinds, kind=COUNT), Q612 (deposit «12,5»), G-27 (deposit
// refusals by rule), G-25 (teskilat@ / bos@ journal), G-31 (sale preview 500 keeps the «Qayıtmır» line).
// Usage: node scripts/parity/gates/bg5/fix-r1/tara.mjs [width] > <file>
import { flush, open, overflow, pickFarm, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { WRAP_INIT, calls, clearCalls, err, setStubs } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const PARTY = 'Bakı Marketləri ASC';
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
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
  form().evaluate((d) => [...d.querySelectorAll('p[id]')].map((p) => p.innerText.replace(/\s+/g, ' ').trim()).filter((x) => x && !/kassaya düşür/.test(x)));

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
    show('G-18 Vahid options', (await d.getByRole('combobox', { name: 'Vahid' }).locator('option').allInnerTexts()).map(clean));
    await d.getByRole('button', { name: 'İmtina' }).click();
    await wait(page, 500);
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
    await section(/^Tara növləri/).getByRole('button', { name: /^Plastik yeşik/ }).first().click();
    const where = page.getByRole('dialog', { name: 'Plastik yeşik — harada nə qədər' });
    await where.waitFor();
    await wait(page, 900);
    show('G-23 harada Plastik yeşik', await items(where));
    show('G-23 overflow', await overflow(page));
    await where.getByRole('button', { name: 'Bağla' }).click();
    await wait(page, 500);
  });

  await step('G-24', async () => {
    const journal = section('Qəbz jurnalı');
    const kinds = journal.getByRole('combobox', { name: 'Növ — hamısı' });
    show('G-24 kind options', (await kinds.locator('option').allInnerTexts()).map(clean));
    await page.locator('main').getByRole('button', { name: 'Tara növü', exact: true }).click();
    const d = page.getByRole('dialog', { name: 'Yeni tara növü · Quba Bağı' });
    await d.waitFor();
    await d.getByRole('textbox', { name: /^Ad/ }).fill('Gate açılış yeşiyi');
    await d.getByRole('spinbutton', { name: 'Qiymət (₼/vahid)' }).fill('3');
    await d.getByRole('spinbutton', { name: 'İlkin qalıq (say)' }).fill('5');
    await wait(page, 1200);
    show('G-24 type save toast', await newToasts(() => d.getByRole('button', { name: 'Yadda saxla' }).click()));
    await wait(page, 900);
    const firstRow = async () => (await journal.getByRole('row').nth(1).allInnerTexts()).map(clean);
    show('G-24 journal first row', await firstRow());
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
    await kinds.selectOption('');
    await wait(page, 900);
  });

  await step('Q612', async () => {
    await openForm('gonder');
    await form().getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await pick(/^Hara\b/, PARTY);
    const deposit = form().getByRole('textbox', { name: /^Depozit/ });
    await deposit.fill('abc');
    await wait(page, 900);
    show('Q612 «abc»', { errors: await fieldErrors(), invalid: await deposit.getAttribute('aria-invalid'), person: await form().getByRole('combobox', { name: /^Qəbul edən/ }).count() });
    await deposit.fill('12,5');
    await wait(page, 900);
    show('Q612 «12,5» value', await deposit.inputValue());
    await pick(/^Qəbul edən/, 'Elşən Quliyev');
    await clearCalls(page);
    show('Q612 save toast', await newToasts(() => form().getByRole('button', { name: 'Qəbzi yaz' }).click()));
    show('Q612 POST', (await calls(page, 'tara-moves/ships')).map((c) => c.slice(0, 260)));
    show('Q612 journal first row', (await section('Qəbz jurnalı').getByRole('row').nth(1).allInnerTexts()).map(clean));
  });

  await step('G-27', async () => {
    for (const [tag, stub] of [
      ['422 3.7.5-tara-deposit with openDeposit', err(422, { code: 'VALIDATION', rule: '3.7.5-tara-deposit', details: { field: 'depositQepik', openDeposit: 500 } })],
      ['409 OVERDRAFT no details', err(409, { code: 'OVERDRAFT', rule: 'R-01' })],
    ]) {
      await openForm('qayit');
      await pick(/^Haradan/, PARTY);
      await form().getByRole('spinbutton', { name: /^Say/ }).fill('1');
      await wait(page, 900);
      await form().getByRole('textbox', { name: /^Depozit/ }).fill('5');
      await wait(page, 900);
      await pick(/^Ödəyən/, 'Elşən Quliyev');
      await setStubs(page, [{ method: 'POST', re: '/v1/tara-moves/returns$', ...stub }]);
      const toasts = await newToasts(() => form().getByRole('button', { name: 'Qəbzi yaz' }).click());
      show(`G-27 ${tag}`, { toasts, errors: await fieldErrors(), saveDisabled: await form().getByRole('button', { name: 'Qəbzi yaz' }).isDisabled() });
      await setStubs(page, []);
      await form().getByRole('button', { name: 'İmtina' }).click();
      await wait(page, 800);
    }
  });
  flush('sahib end', log);
  await opened.context.close();

  for (const email of ['teskilat', 'bos']) {
    await step(`G-25 ${email}`, async () => {
      const s = await open(browser, { email: `${email}@shoomla.az`, path: '/materials', width });
      page = s.page;
      await page.getByRole('button', { name: 'Tara', exact: true }).click();
      await wait(page, 2500);
      show(`G-25 ${email} tara-moves reads`, s.log.reqs.filter((r) => r.includes('/v1/tara-moves')));
      show(`G-25 ${email} /v1>=400`, s.log.bad);
      show(`G-25 ${email} journal`, clean(await section('Qəbz jurnalı').innerText()).slice(0, 200));
      await s.context.close();
    });
  }

  await step('G-31', async () => {
    const s = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width, init: WRAP_INIT });
    page = s.page;
    const drawer = () => page.getByRole('dialog', { name: 'Yeni gəlir' });
    const lines = () =>
      drawer().evaluate((d) => {
        const sw = d.querySelector('[role=switch]');
        return [...sw.parentElement.querySelectorAll('p')].map((p) => p.textContent.replace(/[  ]/g, ' ').trim()).filter((x) => !x.startsWith('«Qayıdır»'));
      });
    await page.getByRole('button', { name: 'Yeni gəlir' }).first().click();
    await drawer().waitFor();
    await wait(page, 900);
    await drawer().getByRole('switch').click();
    await wait(page, 900);
    await drawer().getByRole('button', { name: 'Qayıtmır' }).first().click();
    await setStubs(page, [{ method: 'POST', re: '/v1/finance/sales/preview$', ...err(500, { code: 'INTERNAL' }) }]);
    await drawer().getByRole('spinbutton', { name: 'Say' }).first().fill('3');
    await wait(page, 4000);
    show('G-31 preview 500, count 3, after 4 s', await lines());
    show('G-31 type select', await drawer().getByRole('combobox', { name: 'Tara növü' }).first().inputValue().catch((e) => String(e).slice(0, 60)));
    await setStubs(page, [{ method: 'POST', re: '/v1/finance/sales/preview$', ...err(404, { code: 'NOT_FOUND' }) }]);
    await drawer().getByRole('spinbutton', { name: 'Say' }).first().fill('4');
    await wait(page, 3000);
    show('G-31 preview 404, count 4', await lines());
    show('G-31 overflow', await overflow(page));
    await setStubs(page, []);
    flush('G-31', s.log);
    await s.context.close();
  });
} finally {
  await browser.close();
}
