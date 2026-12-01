// Gate BG5 r1 checker B: BW8h2 purchase drawer second pass: the beh field texts (invalid, over the amount, over the
// kassa through the preview), the past due date check, and the drawer text after 409 OVERDRAFT / HARD_CAP_RETRO.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg5/B/purchase2.mjs [width] > <scratchpad>/purchase2-<w>.txt
import { launch } from '../lock.mjs';
import { btnState, clean, err, flush, open, pickFarm, show, stub, stubHits, stubInit, wait } from './blib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
try {
  const o = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width, init: stubInit });
  page = o.page;
  const log = o.log;
  await pickFarm(page, 'Quba Bağı');
  const drawer = () => page.getByRole('dialog', { name: 'Yeni anbar elementi' });
  const pick = async (label, query, option) => {
    await drawer().getByRole('combobox', { name: label }).fill(query);
    await wait(page, 300);
    await drawer().getByRole('option', { name: option }).first().click();
  };
  const save = () => drawer().getByRole('button', { name: 'Yadda saxla' });
  const alerts = async () => (await drawer().locator('[role=alert]').allInnerTexts()).map(clean);
  const body = async () => clean(await drawer().locator('form').innerText());
  await page.getByRole('button', { name: 'Alış', exact: true }).click();
  await drawer().waitFor();
  await wait(page, 600);
  await pick(/^Material/, 'karb', 'Karbamid');
  await drawer().getByLabel(/^Miqdar/).fill('10');
  await drawer().getByLabel(/^Alış qiyməti/).fill('5');
  await drawer().getByLabel(/^Ödəniş/).selectOption('CREDIT');
  await pick(/^Tapşırıq verən/, 'elşən', 'Elşən Quliyev');
  await pick(/^Təchizatçı/, 'agro', 'AgroKimya MMC');
  await wait(page, 600);
  await step('beh', async () => {
    for (const b of ['abc', '-1', '0', '0,001', '50', '60', '20000', '5,5']) {
      const input = drawer().getByLabel(/^Beh/);
      await input.fill(b);
      await wait(page, 1200);
      show(`beh «${b}»`, { value: await input.inputValue(), invalid: await input.getAttribute('aria-invalid'), alerts: await alerts(), save: (await btnState(save())).disabled ? 'disabled' : 'enabled' });
    }
    show('preview writes', log.reqs.filter((r) => /preview/.test(r)).length);
    show('last preview body', log.writes.filter((w) => /preview/.test(w)).slice(-2));
    log.writes.length = 0;
  });
  await step('due', async () => {
    const due = drawer().getByLabel(/^Gözlənilən ödəniş/);
    await due.fill('2020-01-01');
    await due.blur();
    await wait(page, 500);
    show('due 2020-01-01', { value: await due.inputValue(), alerts: await alerts(), save: (await btnState(save())).disabled ? 'disabled' : 'enabled' });
    await due.fill('2026-12-01');
    await wait(page, 500);
    show('due yesterday', { value: await due.inputValue(), alerts: await alerts() });
    await due.fill('');
    await wait(page, 300);
  });
  await step('date future', async () => {
    const date = drawer().getByLabel(/^Tarix/);
    await date.fill('2030-01-01');
    await wait(page, 600);
    show('date 2030', { value: await date.inputValue(), alerts: await alerts(), save: (await btnState(save())).disabled ? 'disabled' : 'enabled' });
    await date.fill('2026-12-02');
  });
  await step('cash refusals', async () => {
    await drawer().getByLabel(/^Beh/).fill('');
    await drawer().getByLabel(/^Ödəniş/).selectOption('CASH');
    await pick(/^Ödəyən/, 'rauf', 'Rauf Hüseynov');
    await wait(page, 800);
    for (const [tag, rule] of [
      ['OVERDRAFT', err(409, 'OVERDRAFT', { rule: 'R-01' })],
      ['HARD_CAP_RETRO', err(409, 'HARD_CAP_RETRO', { rule: 'R-01' })],
      ['OVERDRAFT details', err(409, 'OVERDRAFT', { rule: 'R-01', details: { balance: 1000, lowest: 500 } })],
    ]) {
      await stub(page, [{ method: 'POST', re: '^/v1/purchases$', ...rule, once: true }]);
      await save().click();
      await wait(page, 1300);
      show(`${tag} form`, await body());
      show(`${tag} stub`, (await stubHits(page)).length);
      // A change that reaches the preview hides the 409 text (formError keyed by preview body).
      await drawer().getByLabel(/^Miqdar/).fill('11');
      await wait(page, 900);
      show(`${tag} after qty change has danger text`, /kassasında|kassa|tarixindən|mənfi/i.test(await body()));
      await drawer().getByLabel(/^Miqdar/).fill('10');
      await wait(page, 900);
    }
  });
  await step('credit beh OVERDRAFT', async () => {
    await drawer().getByLabel(/^Ödəniş/).selectOption('CREDIT');
    await drawer().getByLabel(/^Beh/).fill('3');
    await wait(page, 300);
    await pick(/^Ödəyən/, 'rauf', 'Rauf Hüseynov');
    await wait(page, 900);
    await stub(page, [{ method: 'POST', re: '^/v1/purchases$', ...err(409, 'OVERDRAFT', { rule: 'R-01' }), once: true }]);
    await save().click();
    await wait(page, 1300);
    show('credit beh OVERDRAFT form', await body());
    show('credit beh OVERDRAFT stub', (await stubHits(page)).length);
  });
  flush('end', log);
} finally {
  await browser.close();
}
