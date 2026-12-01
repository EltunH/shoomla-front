// Gate BG5 round 1, checker D (BW3b, BW8h6): the app «Tara qəbzi» as the Sahib on Quba Bağı. Per kind: fields, labels,
// deposit label / hint, toggles; deposit edges (empty, 0, -3, spaces, 12.5, 12,5); kind change vs the deposit person;
// a slow save (busy button, double click = one POST, body keys); the kassa row; stubbed refusals (500, 409
// STOCK_INSUFFICIENT, 422 pending deposit key, the mock's own over-open shape, 409 OVERDRAFT with / without balance, 422
// backdate); Escape / outside click.
// Usage: node scripts/parity/gates/bg5/D/D1-receipt-app.mjs [width] > <scratchpad>/D1-<width>.txt
import { box, flush, go, open, overflow, pickFarm, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const PARTY = 'Bakı Marketləri ASC';
const clean = (s) => s.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const browser = await launch();
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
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
  await wait(page, 400);
};
const pick = async (label, option) => {
  await form().getByRole('combobox', { name: label }).click();
  await wait(page, 300);
  await page.getByRole('option', { name: option, exact: true }).first().click();
  await wait(page, 800);
};
const dep = () => form().getByRole('spinbutton', { name: /^Depozit/ });
/** Labels, alerts, hint, toggles, value box and the save state of the open form. */
const state = () =>
  page.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    if (!d) return null;
    const t = (e) => e.innerText.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
    const save = [...d.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Qəbzi yaz');
    return {
      labels: [...d.querySelectorAll('label')].map(t).filter(Boolean),
      alerts: [...d.querySelectorAll('[role=alert]')].map(t),
      hints: [...d.querySelectorAll('p')].map(t).filter((x) => /Depozit|kassa/i.test(x)),
      switches: [...d.querySelectorAll('[role=switch]')].map((s) => `${s.getAttribute('aria-checked')} ${t(s.parentElement)}`),
      balance: d.querySelector('[data-testid=tara-balance]') ? t(d.querySelector('[data-testid=tara-balance]')) : null,
      value: d.querySelector('[data-testid=tara-value]') ? t(d.querySelector('[data-testid=tara-value]')) : null,
      saveDisabled: save?.disabled ?? null,
      saveBusy: save?.getAttribute('aria-busy') ?? null,
    };
  });
const posts = [];
const watchPosts = (p) =>
  p.on('request', (r) => {
    const u = new URL(r.url());
    if (r.method() === 'POST' && /^\/v1\/(tara-moves\/|tara\/receipts$)/.test(u.pathname))
      posts.push(`${u.pathname} ${r.postData() ?? ''}`);
  });
const stub = async (pattern, status, error) => {
  await page.route(pattern, (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ error: { message: 'stub', requestId: 'stub', ...error } }) })
      : route.continue(),
  );
};

try {
  console.log(`== width ${width} ==`);
  const opened = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width });
  page = opened.page;
  const log = opened.log;
  watchPosts(page);
  await pickFarm(page, 'Quba Bağı');
  await page.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(page, 1500);

  await step('R1 kinds', async () => {
    await openForm();
    show('R1 dialog box', await box(form()));
    show('R1 kind options', await form().getByRole('combobox', { name: 'Qəbz növü' }).locator('option').allInnerTexts());
    show('R1 subtitle', clean(await form().innerText()).slice(0, 120));
    for (const kind of ['gonder', 'qayit', 'satis', 'alis', 'qaldi', 'itki', 'kocur']) {
      await form().getByRole('combobox', { name: 'Qəbz növü' }).selectOption(kind);
      await wait(page, 900);
      await form().getByRole('spinbutton', { name: /^Say/ }).fill('1');
      await wait(page, 1100);
      if (kind === 'qayit' || kind === 'qaldi') await pick(/^Haradan/, PARTY).catch((e) => show(`${kind} pick`, String(e).slice(0, 80)));
      show(`R1 ${kind}`, await state());
    }
    await cancel();
    flush('R1', log);
  });

  await step('R2 deposit edges (gonder 1 → Bakı)', async () => {
    await openForm('gonder');
    await form().getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await pick(/^Hara\b/, PARTY);
    for (const v of ['', '0', '-3', '12.5', '0.004', '99999999']) {
      await dep().fill(v);
      await wait(page, 900);
      const s = await state();
      show(`R2 deposit «${v}»`, { value: await dep().inputValue(), person: s.labels.filter((l) => /Qəbul|Ödəyən/.test(l)), alerts: s.alerts, saveDisabled: s.saveDisabled });
    }
    for (const typed of ['   ', '12,5', 'abc']) {
      await dep().fill('');
      await dep().focus();
      await page.keyboard.type(typed);
      await wait(page, 900);
      const s = await state();
      show(`R2 typed «${typed}»`, { value: await dep().inputValue(), person: s.labels.filter((l) => /Qəbul|Ödəyən/.test(l)), alerts: s.alerts, saveDisabled: s.saveDisabled });
    }
    await cancel();
  });

  await step('R3 kind change vs person, slow save, double click', async () => {
    await openForm('gonder');
    await form().getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await pick(/^Hara\b/, PARTY);
    await dep().fill('12.5');
    await wait(page, 900);
    await pick(/^Qəbul edən/, 'Elşən Quliyev');
    show('R3 person picked', await form().getByRole('combobox', { name: /^Qəbul edən/ }).inputValue());
    await form().getByRole('combobox', { name: 'Qəbz növü' }).selectOption('satis');
    await wait(page, 1000);
    show('R3 after kind → satis', { deposit: await dep().inputValue(), person: await form().getByRole('combobox', { name: /^Qəbul edən/ }).inputValue(), hara: await form().getByRole('combobox', { name: /^Hara\b/ }).inputValue(), state: await state() });
    await form().getByRole('combobox', { name: 'Qəbz növü' }).selectOption('gonder');
    await wait(page, 1000);
    await pick(/^Hara\b/, PARTY);
    await pick(/^Qəbul edən/, 'Elşən Quliyev');
    await page.route('**/v1/tara-moves/ships', async (route) => {
      await new Promise((r) => setTimeout(r, 1500));
      await route.continue();
    });
    posts.length = 0;
    await saveBtn().dblclick();
    await wait(page, 300);
    show('R3 in flight', { save: await state().then((s) => s && [s.saveDisabled, s.saveBusy]), cancelDisabled: await form().getByRole('button', { name: 'İmtina' }).isDisabled().catch(() => null) });
    await saveBtn().click({ force: true, timeout: 500 }).catch(() => {});
    await wait(page, 2500);
    show('R3 POSTs', posts);
    show('R3 toasts', await toastsNow());
    show('R3 form open', await form().count());
    await page.unroute('**/v1/tara-moves/ships');
    flush('R3', log);
  });

  await step('R4 kassa row', async () => {
    await go(page, '/finance?tab=cash');
    const search = page.getByRole('textbox', { name: 'Kassa hərəkətlərində axtar' });
    await search.fill('Tara depoziti');
    await wait(page, 1200);
    show('R4 kassa rows', (await page.locator('tbody tr').filter({ hasText: 'Tara depoziti' }).allInnerTexts()).map(clean));
    show('R4 overflow', await overflow(page));
    await go(page, '/materials');
    await page.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(page, 1500);
  });

  const refusal = async (tag, kind, fill, pattern, status, error, after) => {
    await step(tag, async () => {
      await stub(pattern, status, error);
      await openForm(kind);
      await fill();
      posts.length = 0;
      await saveBtn().click();
      await wait(page, 1500);
      show(`${tag}`, { posts: posts.length, toasts: await toastsNow(), formOpen: await form().count(), state: await state(), deposit: await dep().inputValue().catch(() => null) });
      if (after) await after();
      await page.unroute(pattern);
      await cancel();
      await wait(page, 2500);
    });
  };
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
  await refusal('R5 500', 'gonder', shipFill, '**/v1/tara-moves/ships', 500, { code: 'INTERNAL' });
  await refusal('R5 409 STOCK', 'gonder', shipFill, '**/v1/tara-moves/ships', 409, { code: 'STOCK_INSUFFICIENT', rule: '3.7.5-tara-stock', details: { typeId: 'x', requestedMilli: 2000, availableMilli: 1000 } }, async () => {
    await form().getByRole('spinbutton', { name: /^Say/ }).fill('3');
    await wait(page, 1200);
    show('R5 409 STOCK after qty 3', await state());
  });
  await refusal('R5 422 pending deposit key', 'gonder', shipFill, '**/v1/tara-moves/ships', 422, { code: 'VALIDATION', details: [{ field: 'depositQepik', constraints: { whitelistValidation: 'property depositQepik should not exist' } }] });
  await refusal('R5 422 backdate', 'gonder', shipFill, '**/v1/tara-moves/ships', 422, { code: 'VALIDATION', rule: '3.7.5-tara-backdate', details: { field: 'businessDate' } });
  await refusal('R6 mock over-open shape on /returns', 'qayit', returnFill, '**/v1/tara-moves/returns', 422, { code: 'VALIDATION', details: { field: 'depositQepik' } });
  await refusal('R6 409 OVERDRAFT with balance', 'qayit', returnFill, '**/v1/tara-moves/returns', 409, { code: 'OVERDRAFT', rule: 'R-01', details: { balance: 300, farmId: 'f1' } }, async () => {
    await dep().fill('3');
    await wait(page, 1200);
    show('R6 OVERDRAFT after deposit 3', await state());
  });
  await refusal('R6 409 OVERDRAFT without details', 'qayit', returnFill, '**/v1/tara-moves/returns', 409, { code: 'OVERDRAFT', rule: 'R-01' });

  await step('R7 Escape / outside click', async () => {
    await openForm('gonder');
    await page.keyboard.press('Escape');
    await wait(page, 400);
    show('R7 after Escape open', await form().count());
    await page.mouse.click(5, 450);
    await wait(page, 400);
    show('R7 after outside click open', await form().count());
    show('R7 overflow', await overflow(page));
    await cancel();
  });
  flush('end', log);
} finally {
  await browser.close();
}
