// Gate BG5 round 1, checker D: the «Tara qəbzi» and «Tara sayımı» save paths with stubbed answers (fetch wrapper,
// stub.mjs) as the Sahib on Quba Bağı: a slow save (busy, double click = one POST, toast), 500, 409 STOCK_INSUFFICIENT,
// 422 pending deposit key, the mock's own over-open shape, 409 OVERDRAFT with / without balance, 422 backdate; the
// receipt preview 404 fallback; the count: slow double click, count-same, R-12, 500; Escape / outside click.
// Usage: node scripts/parity/gates/bg5/D/D2-refusals-app.mjs [width] > <scratchpad>/D2-<width>.txt
import { flush, open, overflow, pickFarm, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { STUB_INIT, calls, clearCalls, err, setStubs } from './stub.mjs';

const width = Number(process.argv[2] ?? 1280);
const PARTY = 'Bakı Marketləri ASC';
const browser = await launch();
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await setStubs(page, []).catch(() => {});
    for (const name of ['İmtina']) {
      const b = page.getByRole('dialog').getByRole('button', { name });
      if (await b.count()) await b.first().click({ timeout: 2000 }).catch(() => {});
    }
    await wait(page, 600);
  }
};
const toastsNow = () =>
  page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
const form = () => page.getByRole('dialog', { name: 'Tara qəbzi' });
const saveBtn = () => form().getByRole('button', { name: 'Qəbzi yaz' });
const openForm = async (kind) => {
  await page.getByRole('button', { name: 'Yeni tara qəbzi' }).first().click();
  await form().getByRole('combobox', { name: 'Qəbz növü' }).waitFor();
  await wait(page, 900);
  if (kind) await form().getByRole('combobox', { name: 'Qəbz növü' }).selectOption(kind);
  await wait(page, 900);
};
const cancel = async () => {
  if (await form().count()) await form().getByRole('button', { name: 'İmtina' }).click();
  await wait(page, 500);
};
const pick = async (label, option) => {
  await form().getByRole('combobox', { name: label }).click();
  await wait(page, 300);
  await page.getByRole('option', { name: option, exact: true }).first().click();
  await wait(page, 900);
};
const dep = () => form().getByRole('spinbutton', { name: /^Depozit/ });
const state = () =>
  page.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    if (!d) return null;
    const t = (e) => e.innerText.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
    const save = [...d.querySelectorAll('button')].find((b) => /^(Qəbzi yaz|Yadda saxla)$/.test(b.innerText.trim()));
    return {
      labels: [...d.querySelectorAll('label')].map(t).filter(Boolean),
      alerts: [...d.querySelectorAll('[role=alert]')].map(t),
      fieldErrors: [...d.querySelectorAll('p[id]')].map(t).filter((x) => x && !/kassaya düşür/.test(x)),
      balance: d.querySelector('[data-testid=tara-balance]') ? t(d.querySelector('[data-testid=tara-balance]')) : null,
      value: d.querySelector('[data-testid=tara-value]') ? t(d.querySelector('[data-testid=tara-value]')) : null,
      saveDisabled: save?.disabled ?? null,
      saveBusy: save?.getAttribute('aria-busy') ?? null,
      spinner: !!save?.querySelector('svg.animate-spin, [class*=animate-spin]'),
    };
  });
const shipFill = async () => {
  await form().getByRole('spinbutton', { name: /^Say/ }).fill('2');
  await pick(/^Hara\b/, PARTY);
  await dep().fill('5');
  await wait(page, 900);
  await pick(/^Qəbul edən/, 'Elşən Quliyev');
};
const returnFill = async () => {
  await pick(/^Haradan/, PARTY);
  await form().getByRole('spinbutton', { name: /^Say/ }).fill('1');
  await wait(page, 900);
  await dep().fill('5');
  await wait(page, 900);
  await pick(/^Ödəyən/, 'Elşən Quliyev');
};
const SHIPS = '/v1/tara-moves/ships$';
const RETURNS = '/v1/tara-moves/returns$';

try {
  console.log(`== width ${width} ==`);
  const opened = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width, init: STUB_INIT });
  page = opened.page;
  const log = opened.log;
  await pickFarm(page, 'Quba Bağı');
  await page.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(page, 1500);

  await step('S1 slow save + double click', async () => {
    await openForm('gonder');
    await shipFill();
    await setStubs(page, [{ method: 'POST', re: SHIPS, delay: 1800 }]);
    await clearCalls(page);
    await saveBtn().dblclick();
    await wait(page, 300);
    show('S1 in flight', { state: await state(), cancelDisabled: await form().getByRole('button', { name: 'İmtina' }).isDisabled() });
    await wait(page, 2400);
    show('S1 POSTs', await calls(page, 'tara-moves'));
    show('S1 toasts', await toastsNow());
    show('S1 form open', await form().count());
    await setStubs(page, []);
  });

  const refusal = async (tag, kind, fill, stub, after) => {
    await step(tag, async () => {
      await openForm(kind);
      await fill();
      await setStubs(page, [stub]);
      await clearCalls(page);
      await saveBtn().click();
      await wait(page, 1300);
      show(tag, { posts: (await calls(page, 'tara-moves')).length, toasts: await toastsNow(), formOpen: await form().count(), state: await state(), deposit: await dep().inputValue().catch(() => null) });
      await setStubs(page, []);
      if (after) await after();
      await cancel();
      await wait(page, 2000);
    });
  };
  await refusal('S2 500', 'gonder', shipFill, { method: 'POST', re: SHIPS, ...err(500, { code: 'INTERNAL' }) });
  await refusal('S3 409 STOCK', 'gonder', shipFill, { method: 'POST', re: SHIPS, ...err(409, { code: 'STOCK_INSUFFICIENT', rule: '3.7.5-tara-stock', details: { typeId: 'tt-f1-box', requestedMilli: 2000, availableMilli: 1000 } }) }, async () => {
    await form().getByRole('spinbutton', { name: /^Say/ }).fill('3');
    await wait(page, 1300);
    show('S3 after qty 3', await state());
  });
  await refusal('S4 422 pending key depositQepik (whitelist)', 'gonder', shipFill, { method: 'POST', re: SHIPS, ...err(422, { code: 'VALIDATION', details: [{ field: 'depositQepik', constraints: { whitelistValidation: 'property depositQepik should not exist' } }] }) });
  await refusal('S5 422 backdate', 'gonder', shipFill, { method: 'POST', re: SHIPS, ...err(422, { code: 'VALIDATION', rule: '3.7.5-tara-backdate', details: { field: 'businessDate' } }) }, async () => {
    await form().getByLabel(/^Tarix/).fill('2026-12-01');
    await wait(page, 1300);
    show('S5 after date change', await state());
  });
  await refusal('S6 mock over-open shape (handlers/tara.ts:1289)', 'qayit', returnFill, { method: 'POST', re: RETURNS, ...err(422, { code: 'VALIDATION', details: { field: 'depositQepik' } }) });
  await refusal('S7 409 OVERDRAFT with balance', 'qayit', returnFill, { method: 'POST', re: RETURNS, ...err(409, { code: 'OVERDRAFT', rule: 'R-01', details: { balance: 300, farmId: 'f1' } }) }, async () => {
    await dep().fill('3');
    await wait(page, 1300);
    show('S7 after deposit 3', await state());
  });
  await refusal('S8 409 OVERDRAFT without details', 'qayit', returnFill, { method: 'POST', re: RETURNS, ...err(409, { code: 'OVERDRAFT', rule: 'R-01' }) });
  await refusal('S9 403 R-53 receiver', 'gonder', shipFill, { method: 'POST', re: SHIPS, ...err(403, { code: 'FORBIDDEN_SCOPE', rule: 'R-53', details: { field: 'depositPersonId', employeeId: 'emp-f1-1', direction: 'IN' } }) });

  await step('S10 receipt preview 404 fallback (qayit, gonder)', async () => {
    await setStubs(page, [{ method: 'POST', re: '/v1/tara/receipts/preview$', ...err(404, { code: 'NOT_FOUND' }) }]);
    await openForm('qayit');
    await wait(page, 1500);
    await pick(/^Haradan/, PARTY).catch((e) => show('S10 pick', String(e).slice(0, 80)));
    await form().getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await wait(page, 1200);
    show('S10 qayit fallback', await state());
    await form().getByRole('combobox', { name: 'Qəbz növü' }).selectOption('gonder');
    await wait(page, 1200);
    await form().getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await pick(/^Hara\b/, PARTY).catch((e) => show('S10 pick', String(e).slice(0, 80)));
    show('S10 gonder fallback', await state());
    await setStubs(page, []);
    await cancel();
  });

  const countForm = () => page.getByRole('dialog', { name: 'Tara sayımı' });
  const countState = () =>
    countForm().evaluate((d) => {
      const t = (e) => e.innerText.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
      const save = [...d.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Yadda saxla');
      return {
        system: t(d.querySelector('[data-testid=tara-count-system]')),
        diff: t(d.querySelector('[data-testid=tara-count-diff]')),
        labels: [...d.querySelectorAll('label')].map(t),
        errors: [...d.querySelectorAll('p[id]')].map(t).filter(Boolean),
        saveDisabled: save?.disabled ?? null,
        saveBusy: save?.getAttribute('aria-busy') ?? null,
      };
    });
  const openCount = async () => {
    await page.getByRole('button', { name: 'Sayım' }).click();
    await countForm().getByTestId('tara-count-system').waitFor();
    await wait(page, 1000);
  };
  const total = () => countForm().getByRole('spinbutton', { name: /^İndi neçə var/ });
  await step('C1 count edges and stale preview', async () => {
    await openCount();
    show('C1 open', await countState());
    const sys = Number((await countState()).system.split(' ')[0]);
    for (const v of ['', '0', '-1', String(sys), String(sys + 2), '1.5']) {
      await total().fill(v);
      await wait(page, 60);
      const early = await countState();
      await wait(page, 1300);
      show(`C1 total «${v}»`, { early: [early.diff, early.saveDisabled], settled: await countState() });
    }
    await total().fill(String(sys));
    await wait(page, 1300);
    await countForm().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 900);
    show('C1 no-diff save', { toasts: await toastsNow(), open: await countForm().count() });
  });
  await step('C2 count slow double click', async () => {
    await openCount();
    const sys = Number((await countState()).system.split(' ')[0]);
    await total().fill(String(sys + 1));
    await wait(page, 1300);
    await countForm().getByRole('textbox', { name: /^Fərqin səbəbi/ }).fill('sayıldı');
    await setStubs(page, [{ method: 'POST', re: '/v1/tara-moves/counts$', delay: 1800 }]);
    await clearCalls(page);
    await countForm().getByRole('button', { name: 'Yadda saxla' }).dblclick();
    await wait(page, 300);
    show('C2 in flight', await countState());
    await wait(page, 2300);
    show('C2 POSTs', await calls(page, 'counts'));
    show('C2 toasts', await toastsNow());
    await setStubs(page, []);
  });
  await step('C3 count refusals', async () => {
    for (const [tag, stub] of [
      ['count-same', err(422, { code: 'VALIDATION', rule: '3.7.5-tara-count-same', details: { field: 'countedMilli' } })],
      ['R-12', err(422, { code: 'VALIDATION', rule: 'R-12', details: { field: 'reason' } })],
      ['500', err(500, { code: 'INTERNAL' })],
    ]) {
      await openCount();
      const sys = Number((await countState()).system.split(' ')[0]);
      await total().fill(String(sys + 1));
      await wait(page, 1300);
      await countForm().getByRole('textbox', { name: /^Fərqin səbəbi/ }).fill('sayıldı');
      await setStubs(page, [{ method: 'POST', re: '/v1/tara-moves/counts$', ...stub }]);
      await countForm().getByRole('button', { name: 'Yadda saxla' }).click();
      await wait(page, 1200);
      show(`C3 ${tag}`, { toasts: await toastsNow(), open: await countForm().count(), state: (await countForm().count()) ? await countState() : null });
      await setStubs(page, []);
      if (await countForm().count()) await countForm().getByRole('button', { name: 'İmtina' }).click();
      await wait(page, 2000);
    }
  });
  await step('E1 Escape / outside click', async () => {
    await openForm('gonder');
    await page.keyboard.press('Escape');
    await wait(page, 400);
    show('E1 receipt after Escape open', await form().count());
    await page.mouse.click(5, 450);
    await wait(page, 400);
    show('E1 receipt after outside click open', await form().count());
    show('E1 overflow', await overflow(page));
    await cancel();
  });
  flush('end', log);
} finally {
  await browser.close();
}
