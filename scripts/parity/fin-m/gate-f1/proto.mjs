// Gate F1 prototype side: QA-SEZON Kassa › «Alacaq — kənar» › customer party detail › open sale GS-034 › nisyə detail
// (styles, lines, receipts) › Escape / outside / «Bağla» › «Ödəniş al» (payment head, intro, amount, over-max, min date)
// › double clicks; then a Məsrəf row «Ödə» head + pick toggle. Owner data (SHOOMLA_OWNER_DATA).
// Usage: node scripts/parity/fin-m/gate-f1/proto.mjs [width] [email]
import { chromium, openFin, toasts } from '../../fin-a/lib.mjs';
import { card, layers, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3];
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);

async function toParty(p) {
  await p.locator('main').getByText('Alacaq — kənar', { exact: true }).first().click();
  await wait(p);
  const rows = p.locator('main .agri-row[title^="Sətrə klik — tərəfin"]');
  show('rows', await rows.allInnerTexts().then((a) => a.map((x) => x.replace(/\s+/g, ' '))));
  // the customer row (not the supplier advance)
  const n = await rows.count();
  for (let i = 0; i < n; i += 1) {
    await rows.nth(i).click();
    await wait(p);
    const c = await card(p);
    if (c?.text.some((t) => t.startsWith('Alacaq — bizə borclu'))) return c;
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
    await wait(p, 300);
  }
  return null;
}
const item = (p) => p.locator('.agri-row[title="Sətrə klik — satışın tam detalı"]').first();

try {
  const p = await openFin(browser, width, { tab: 'Kassa', farm: 'QA-SEZON', ...(email ? { email } : {}) });
  show('P1 party detail', await toParty(p));
  await item(p).hover();
  show('P1 item hover bg', await item(p).evaluate((e) => getComputedStyle(e).backgroundColor));
  await item(p).click();
  await wait(p);
  show('P2 layers after item click', await layers(p));
  show('P2 nisyə detail', await card(p));
  await p.keyboard.press('Escape');
  await wait(p, 300);
  show('P3 layers after Escape', await layers(p));
  await p.mouse.click(5, 5);
  await wait(p, 300);
  show('P3 layers after outside click', await layers(p));
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
  await wait(p, 300);
  show('P4 layers after Bağla', await layers(p));

  // «Ödəniş al» from the nisyə detail
  const pd = await toParty(p);
  if (pd) {
    await item(p).click();
    await wait(p);
    const payBtn = p.getByRole('button', { name: 'Ödəniş al', exact: true }).last();
    show('P5 Ödəniş al count', await payBtn.count());
    await payBtn.click();
    await wait(p);
    show('P5 toasts', await toasts(p));
    show('P5 layers after Ödəniş al', await layers(p));
    show('P5 payment', await card(p));
    const amt = p.locator('input[type="number"]').first();
    if (await amt.count()) {
      await amt.fill('6000');
      await amt.blur();
      await wait(p, 300);
      show('P6 amount 6000', await card(p).then((c) => ({ over: c?.over, intro: c?.intro?.split(' | ')[0] })));
      await amt.fill('4000');
      await amt.blur();
      await wait(p, 300);
      show('P6 amount 4000', await card(p).then((c) => ({ over: c?.over })));
    }
    await p.getByRole('button', { name: 'İmtina', exact: true }).click();
    await wait(p, 300);
    show('P7 layers after İmtina', await layers(p));
  }
  // double click on the row and on «Ödəniş al»
  if (await toParty(p)) {
    await item(p).dblclick();
    await wait(p);
    show('P8 layers after row dblclick', await layers(p));
    await p.getByRole('button', { name: 'Ödəniş al', exact: true }).last().dblclick();
    await wait(p);
    show('P8 layers after Ödəniş al dblclick', await layers(p));
    show('P8 toasts', await toasts(p));
    await p.getByRole('button', { name: 'İmtina', exact: true }).click().catch(() => {});
    await wait(p, 300);
  }
} finally {
  await browser.close();
}
