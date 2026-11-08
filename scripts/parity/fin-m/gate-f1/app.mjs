// Gate F1 app side (MSW): Kassa › «Alacaq — kənar» › Aaf Meyvə MMC party detail › GS-002 › nisyə detail (styles,
// lines) › Escape / outside / «Bağla» › «Ödəniş al» (head, intro, amount, over-max, min date) › save (request body,
// party detail after) › double clicks.
// Usage: node scripts/parity/fin-m/gate-f1/app.mjs [width] [email]
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';
import { card, layers, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
const wait = (p, ms = 600) => p.waitForTimeout(ms);
const PARTY = /Aaf Meyvə MMC/;

async function toParty(p) {
  await p.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
  await wait(p);
  await p.getByRole('button', { name: PARTY }).first().click();
  await wait(p, 900);
}
const item = (p) => p.locator('[role="dialog"] button[title="Sətrə klik — satışın tam detalı"]').first();

try {
  const p = await openApp(browser, width, email, '/finance?tab=cash');
  const posts = [];
  p.on('request', (r) => {
    if (r.method() === 'POST' && /\/payments(\/wages)?$/.test(r.url())) posts.push(r.postData());
  });
  await wait(p, 1200);
  await toParty(p);
  show('A1 party detail', await card(p));
  await item(p).hover();
  await wait(p, 200);
  show('A1 item hover bg', await item(p).evaluate((e) => getComputedStyle(e).backgroundColor));
  await item(p).click();
  await wait(p, 900);
  show('A2 layers after item click', await layers(p));
  show('A2 nisyə detail', await card(p));
  await p.keyboard.press('Escape');
  await wait(p, 400);
  show('A3 layers after Escape', await layers(p));
  if ((await layers(p)).length) {
    await item(p).click();
    await wait(p, 900);
  }
  await p.mouse.click(5, 5);
  await wait(p, 400);
  show('A3 layers after outside click', await layers(p));
  if (!(await layers(p)).length) await toParty(p);
  await item(p).click();
  await wait(p, 900);
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
  await wait(p, 400);
  show('A4 layers after Bağla', await layers(p));

  if (!(await layers(p)).length) await toParty(p);
  await item(p).click();
  await wait(p, 900);
  const payBtn = p.getByRole('button', { name: 'Ödəniş al', exact: true }).last();
  show('A5 Ödəniş al count', await payBtn.count());
  if (await payBtn.count()) {
    await payBtn.click();
    await wait(p, 1500);
    show('A5 layers after Ödəniş al', await layers(p));
    show('A5 payment', await card(p));
    const amt = p.getByLabel(/^Məbləğ/);
    await amt.fill('1600');
    await wait(p, 1200);
    show('A6 amount 1600', await card(p).then((c) => ({ over: c?.over ?? c?.text.find((t) => /Artıq|artıq/.test(t)) })));
    await amt.fill('1000');
    await wait(p, 1200);
    show('A6 amount 1000', await card(p).then((c) => ({ over: c?.over ?? null, min: c?.dateMin })));
    // persons: «Qəbul edən»
    const rec = p.getByLabel(/^Qəbul edən/);
    await rec.click();
    await wait(p, 300);
    await p.getByRole('option').first().click();
    await wait(p, 900);
    await p.getByRole('button', { name: 'Ödənişi qeyd et' }).click();
    await wait(p, 1500);
    show('A7 POST bodies', posts);
    show('A7 layers after save', await layers(p));
    show('A7 party detail after save', await card(p).then((c) => c && { amount: c.amount, items: c.items.map((i) => i.text), lines: c.lines.map((l) => `${l.k}=${l.v}`) }));
    if (await item(p).count()) {
      await item(p).click();
      await wait(p, 900);
      show('A7 nisyə after save', await card(p).then((c) => c && { amount: c.amount, lines: c.lines.map((l) => `${l.k}=${l.v}`), rcpts: c.rcpts, buttons: c.buttons }));
    }
  }
} finally {
  await browser.close();
}
