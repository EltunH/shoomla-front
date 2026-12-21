// Part A 1280: tab a1 .. a6, record dialog a7 .. a25. Usage: node scripts/parity/gates/lic/r1/part-a/record.mjs
import { addRule, asks, calls, cells, chromium, clearCalls, day, dialogCount, dialogInfo, meta, newPage, png, profileTab, save, signIn, toasts, wait, writes } from './lib.mjs';

const r = {};
const step = async (name, fn) => {
  try {
    r[name] = await fn();
  } catch (e) {
    r[name] = { error: String(e?.message ?? e).slice(0, 300) };
  }
};
const browser = await chromium.launch();
try {
  const { page } = await newPage(browser, 1280, 900);
  await signIn(page);
  const D = () => page.getByRole('dialog', { name: 'Ödəniş qeyd et' });
  const save1 = async () => {
    await D().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(300);
    return (await dialogInfo(page))?.alert;
  };

  await step('a1', async () => {
    await profileTab(page, 'org-1');
    const pager = await page.getByText(/^1–25 \/ \d+/).allInnerTexts();
    const rows = await page.locator('[data-testid="lic-payments"] li').count();
    const first = await page.locator('[data-testid="lic-payments"] li').first().innerText();
    const voided = await page.locator('[data-testid="lic-payments"] li .line-through').count();
    const hist = await page.getByText('Lisenziya tarixçəsi').count();
    const btns = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /^(Ödəniş qeyd et|Limiti dəyiş)$/.test(b.textContent.trim())).map((b) => ({ t: b.textContent.trim(), h: Math.round(b.getBoundingClientRect().height) })));
    await page.screenshot({ path: png('a1-1280-tab.png'), fullPage: true });
    return { meta: await meta(page), cells: await cells(page), pager, rows, first, voided, hist, btns, reads: (await calls(page)).filter((c) => c.method === 'GET').map((c) => c.url) };
  });
  await step('a6', async () => {
    await clearCalls(page);
    await page.getByRole('button', { name: /Növbəti/ }).click();
    await wait(900);
    return { pager: await page.getByText(/^26–\d+ \/ \d+/).allInnerTexts(), rows: await page.locator('[data-testid="lic-payments"] li').count(), reads: (await calls(page)).map((c) => c.url) };
  });
  await step('a3a4', async () => {
    const out = {};
    for (const org of ['org-4', 'org-3', 'org-2']) {
      await profileTab(page, org);
      out[org] = { meta: await meta(page), cells: await cells(page), empty: await page.getByText('Ödəniş qeydi yoxdur.').count(), rows: await page.locator('[data-testid="lic-payments"] li').count() };
    }
    return out;
  });
  await step('a5', async () => {
    await page.goto(page.url().replace(/customers\/.*/, 'customers/org-1'));
    await page.getByRole('tablist').waitFor();
    await addRule(page, { method: 'GET', url: '/payments\\?', status: 500, code: 'INTERNAL' });
    await page.getByRole('tab', { name: 'Lisenziya' }).click();
    await wait(4000);
    const retry = await page.getByRole('button', { name: /Yenidən/ }).count();
    const c = await cells(page);
    await page.evaluate(() => { window.__gate.rules.length = 0; });
    if (retry) await page.getByRole('button', { name: /Yenidən/ }).first().click();
    await wait(1200);
    return { retry, cells: c, afterRetryRows: await page.locator('[data-testid="lic-payments"] li').count() };
  });

  // a7 / a23: head «Lisenziya» → record dialog, prefill, Tab without typing, Escape
  await step('a7', async () => {
    await profileTab(page, 'org-1');
    const c = await cells(page);
    await page.getByRole('button', { name: 'Lisenziya', exact: true }).click();
    await D().waitFor();
    const info = await dialogInfo(page);
    await page.screenshot({ path: png('a7-1280-record.png') });
    await D().getByLabel(/Məbləğ/).focus();
    for (let i = 0; i < 6; i += 1) await page.keyboard.press('Tab');
    const alertsAfterTab = (await dialogInfo(page))?.alert;
    await page.keyboard.press('Escape');
    await wait(400);
    return { cellsBefore: c, info, today: day(), alertsAfterTab, closedNoAsk: (await dialogCount(page)) === 0 };
  });

  await step('validation', async () => {
    await page.getByRole('tab', { name: 'Lisenziya' }).click().catch(() => {});
    await page.getByRole('button', { name: 'Ödəniş qeyd et' }).click();
    await D().waitFor();
    await clearCalls(page);
    const amount = D().getByLabel(/Məbləğ/);
    const v = {};
    v.a10 = await save1();
    for (const s of ['0', '0,00', '12,345', 'abc', '-5', '1 000']) {
      await amount.fill(s);
      v[`amount ${s}`] = await save1();
    }
    await amount.fill('250,5');
    await D().getByLabel(/Köçürmə/).fill(day(1));
    v.a14 = await save1();
    await D().getByLabel(/Köçürmə/).fill('');
    v.a15 = await save1();
    await D().getByLabel(/Köçürmə/).fill(day());
    await D().getByLabel(/^Ödənilib/).fill(day(-1));
    v.a16 = await save1();
    await D().getByLabel(/^Ödənilib/).fill('');
    v.a17 = await save1();
    await D().getByLabel(/^Ödənilib/).fill(day(30));
    await D().getByLabel(/Qəbz/).fill('x'.repeat(101));
    v.a18 = await save1();
    v.requests = (await writes(page)).length;
    // a24: typed values → Escape asks, outside click asks, × asks
    await page.keyboard.press('Escape');
    await wait(300);
    v.escAsks = await asks(page);
    await page.getByRole('button', { name: 'Formaya qayıt' }).click();
    await wait(200);
    await page.mouse.click(5, 450);
    await wait(300);
    v.outsideAsks = await asks(page);
    await page.getByRole('button', { name: 'Formaya qayıt' }).click().catch(() => {});
    await wait(200);
    const close = D().getByRole('button', { name: /Bağla|close/i }).first();
    await close.click().catch((e) => (v.xErr = String(e).slice(0, 100)));
    await wait(300);
    v.xAsks = await asks(page);
    await page.getByRole('button', { name: 'Formaya qayıt' }).click().catch(() => {});
    v.stillOpen = (await dialogCount(page)) > 0;
    return v;
  });

  // a21: server 422 per field; a22: 500 then retry with the same clientUuid
  await step('a21a22', async () => {
    const v = {};
    await clearCalls(page);
    await D().getByLabel(/Qəbz/).fill('  ');
    for (const field of ['amount', 'paidOn', 'paidUntil', 'reference']) {
      await addRule(page, { method: 'POST', url: '/payments$', status: 422, code: 'VALIDATION', once: true, extra: { details: { field } } });
      v[field] = await save1();
    }
    await addRule(page, { method: 'POST', url: '/payments$', status: 500, once: true });
    v.a22 = await save1();
    v.a22Values = (await dialogInfo(page))?.inputs.map((i) => i.value);
    // retry for real with a delay: busy state, double click, Escape / outside click while busy (a19, a25)
    await addRule(page, { method: 'POST', url: '/payments$', delay: 1500, once: true });
    await D().getByRole('button', { name: 'Yadda saxla' }).dblclick();
    await wait(300);
    v.busy = (await dialogInfo(page))?.buttons;
    await page.keyboard.press('Escape');
    await wait(200);
    await page.mouse.click(5, 450);
    await wait(200);
    v.busyEscNoClose = (await dialogCount(page)) > 0;
    v.busyNoAsk = !(await asks(page));
    v.toasts = await toasts(page, 2000);
    v.closed = (await dialogCount(page)) === 0;
    v.posts = (await writes(page)).map((c) => JSON.parse(c.body));
    v.firstRow = await page.locator('[data-testid="lic-payments"] li').first().innerText().catch(() => null);
    v.cellsAfter = await cells(page);
    v.metaAfter = await meta(page);
    return v;
  });

  // a13 amounts and a20 a second identical record
  await step('a13a20', async () => {
    const v = { bodies: [] };
    for (const s of ['250.50', '0,01']) {
      await clearCalls(page);
      await page.getByRole('button', { name: 'Ödəniş qeyd et' }).click();
      await D().waitFor();
      await D().getByLabel(/Məbləğ/).fill(s);
      await D().getByLabel(/Qəbz/).fill('PT-9');
      await D().getByRole('button', { name: 'Yadda saxla' }).click();
      await wait(1500);
      v.bodies.push(...(await writes(page)).map((c) => JSON.parse(c.body)));
    }
    v.distinctUuids = new Set(v.bodies.map((b) => b.clientUuid)).size;
    return v;
  });

  // a2 / a8 / a9: org-4 voided to no standing record, prefill today + 1 month; then paidUntil 31.01.2027 → 28.02.2027
  await step('a2a8a9', async () => {
    const v = {};
    await profileTab(page, 'org-4');
    await page.locator('[data-testid="lic-payments"] li').first().getByRole('button', { name: 'Ləğv et' }).click();
    const cd = page.getByRole('alertdialog').or(page.getByRole('dialog'));
    await cd.getByLabel(/Səbəb/).fill('Səhv qeyd edilib');
    await cd.getByRole('button', { name: 'Ləğv et' }).click();
    await wait(1500);
    v.cells = await cells(page);
    v.meta = await meta(page);
    await page.getByRole('button', { name: 'Ödəniş qeyd et' }).click();
    await D().waitFor();
    v.a8 = (await dialogInfo(page)).inputs.map((i) => i.value);
    await D().getByLabel(/Məbləğ/).fill('100');
    await D().getByLabel(/^Ödənilib/).fill('2027-01-31');
    await D().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(1500);
    await page.getByRole('button', { name: 'Ödəniş qeyd et' }).click();
    await D().waitFor();
    v.a9 = (await dialogInfo(page)).inputs.map((i) => i.value);
    return v;
  });
} catch (e) {
  r.error = String(e);
} finally {
  await browser.close();
}
save('record-1280.json', r);
console.log('done', r.error ?? '');
