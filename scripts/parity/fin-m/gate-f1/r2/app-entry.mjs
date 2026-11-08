// Gate F1 round 2 (app): open one PaymentDialog entry point and read its head after each step, with the last
// `POST /payments/preview` body (is `recordId` sent?) and its answer.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-f1/r2/app-entry.mjs \
//   <tab> <section regex|-> <row text|-> <button aria regex> [width] [email] [steps...]
// steps: fill:<amount>  pick:<docNo> (Seç / Çıxar in that pick row)  persons (first option of each person field)  save
//   toasts  esc  cancel
//   seed:offset (GS-098 200 ₼ sale to Yara: party owes 400 < MS-004 600)  seed:capex (SR-001 owed to Yara)
// Example: ... app-entry.mjs opex - MA-002 "^Ödə — " 1280 sahib@shoomla.az fill:300 pick:MA-002 pick:MA-001
import { chromium, openApp } from '../../../a3-sz/gate-s1/lib.mjs';
import { card, layers, show } from '../lib.mjs';

const [tab = 'cash', section = '-', rowText = '-', btn = '^Ödə — ', w = '1280', email = 'sahib@shoomla.az', ...steps] =
  process.argv.slice(2);
const width = Number(w);
const browser = await chromium.launch();
const wait = (p, ms = 1300) => p.waitForTimeout(ms);
const previews = [];
const brief = async (p) => {
  const c = await card(p);
  const last = previews.at(-1);
  return (
    c && {
      title: c.title?.split(' | ')[0],
      intro: c.intro?.split(' | ')[0],
      amount: c.amountInput,
      min: c.dateMin,
      over: c.text.find((t) => /Əminsinizsə davam edin\.$/.test(t)) ?? null,
      picks: c.text.filter((t) => /^(SEÇİLİB|Seç|Çıxar)$|^(MS|MA|Sİ|SR|MW|GS|ƏH)-\d+$/.test(t)).join(' '),
      save: c.buttons.find((b) => /^Ödənişi qeyd et/.test(b))?.match(/disabled$/) ? 'disabled' : 'enabled',
      preview: last && { body: last.body, answer: last.answer },
    }
  );
};

try {
  const seeds = steps.filter((s) => s.startsWith('seed:')).map((s) => s.slice(5));
  // Seeds go in before the target tab loads anything (react-query keeps fresh data for STALE_MS), then SPA navigation.
  const p = await openApp(browser, width, email, seeds.length ? '/finance?tab=write-offs' : `/finance?tab=${tab}`);
  p.on('response', async (r) => {
    if (r.request().method() === 'POST' && /\/payments\/preview$/.test(r.url())) {
      const body = JSON.parse(r.request().postData() ?? '{}');
      delete body.farmId;
      previews.push({ body, answer: await r.json().catch(() => null) });
    }
  });
  await wait(p, 1500);
  if (seeds.length) {
    show('seed', await p.evaluate(async (seeds) => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
      const { db } = await import(url);
      const out = [];
      if (seeds.includes('offset')) {
        // a 200 ₼ nisyə sale to the supplier Yara Azerbaijan (pty-s-02): the party owes 400, MS-004 remains 600
        const gs = db.financeEvents.find((e) => e.docNo === 'GS-002');
        db.financeEvents = [...db.financeEvents, { ...gs, id: 'ev-gs-098', docNo: 'GS-098', partyId: 'pty-s-02', amount: 20_000, dueDate: null }];
        out.push('GS-098');
      }
      if (seeds.includes('capex')) {
        // SR-001 (Quba Bağı, 3 500 ₼) owed to Yara Azerbaijan: a Sərmayə row with «Ödə»
        const sr = db.financeEvents.find((e) => e.docNo === 'SR-001');
        Object.assign(sr, { payment: 'OWED', partyId: 'pty-s-02' });
        out.push(JSON.stringify({ id: sr.id, payment: sr.payment, partyId: sr.partyId }));
      }
      return out;
    }, seeds));
    await p.evaluate((t) => {
      history.pushState({}, '', `/finance?tab=${t}`);
      dispatchEvent(new PopStateEvent('popstate'));
    }, tab);
    await wait(p, 1800);
  }
  if (section !== '-') {
    await p.getByRole('button', { name: new RegExp(section) }).first().click();
    await wait(p, 900);
  }
  // `@dialog:<text>`: the row of an open list dialog (the strip's «hamısına bax» list)
  const scope =
    rowText === '-'
      ? p.locator('main')
      : rowText.startsWith('@dialog:')
        ? p.locator('[role="dialog"] div.border-b', { hasText: rowText.slice(8) }).first()
        : p.locator('main tr, main li, main [class*="border-t"]', { hasText: rowText }).last();
  const button = scope.getByRole('button', { name: new RegExp(btn) }).first();
  show('entry', `${tab} › ${section} › ${rowText} › ${await button.innerText()} (${await button.getAttribute('aria-label')})`);
  await button.click();
  await wait(p, 1800);
  show('layers', await layers(p));
  show('E0 open', await brief(p));
  for (const [i, step] of steps.entries()) {
    if (step.startsWith('seed:')) continue;
    if (step.startsWith('fill:')) await p.getByLabel(/^Məbləğ/).fill(step.slice(5));
    if (step.startsWith('pick:')) {
      await p.locator('[role="dialog"] li', { hasText: step.slice(5) }).getByRole('button', { name: /^(Seç|Çıxar)$/ }).click();
    }
    if (step === 'persons') {
      // every person picker of the form: its first option
      for (const label of [/^Ödənişi tapşıran/, /^Ödəyən/, /^Qəbul edən/]) {
        const input = p.locator('[role="dialog"]').last().getByLabel(label);
        if (await input.count()) {
          await input.click();
          await p.getByRole('option').first().click();
          await p.waitForTimeout(300);
        }
      }
    }
    if (step === 'save') {
      p.once('request', (r) => r.method() === 'POST' && show('POST', `${r.url().replace(/^.*\/v1/, '')} ${r.postData()}`));
      await p.getByRole('button', { name: 'Ödənişi qeyd et' }).click();
    }
    if (step === 'toasts') show('toasts', await p.locator('[data-sonner-toast], [role="status"]').allInnerTexts());
    if (step === 'esc') await p.keyboard.press('Escape');
    if (step === 'cancel') await p.getByRole('button', { name: 'İmtina', exact: true }).click();
    await wait(p, 1500);
    show(`E${i + 1} ${step}`, (await layers(p)).length ? await brief(p) : { layers: [] });
  }
} finally {
  await browser.close();
}
