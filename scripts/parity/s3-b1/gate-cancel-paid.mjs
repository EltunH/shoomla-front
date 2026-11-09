// S3 B1 gate: cancel an IN opening that a payment already covered in part (I-18 warning «… həmin ödəniş tərəfin
// avansı kimi qalır»): opening 1 000 dated 01.08.2026, «Ödəniş al» 400, then cancel the opening. Reads the party's
// Alacaq / Verəcək rows and the card totals after each step on both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b1/gate-cancel-paid.mjs [width]
import { openFin, modal, show } from '../fin-a/lib.mjs';
import { chromium, openApp, dialogText } from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const linesOf = (pg) => pg.locator('main').first().innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean));
const cards = async (pg) => { const t = await linesOf(pg); return ['Alacaq — kənar', 'Verəcək — kənar'].map((k) => { const i = t.indexOf(k); return i >= 0 ? t.slice(i, i + 2).join(' ') : null; }); };
const rowOf = async (pg, name) => { const t = await linesOf(pg); const i = t.findIndex((x) => x.startsWith(name)); return i >= 0 ? t.slice(i, i + 4) : null; };

// Prototype.
{
  const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
  const party = 'Fermer dostu';
  await p.locator('main').getByText('Alacaq — kənar', { exact: true }).first().click(); await p.waitForTimeout(500);
  await p.getByRole('button', { name: '+ İlkin qalıq' }).first().click(); await p.waitForTimeout(400);
  await p.locator('select').last().selectOption({ label: party });
  await p.locator('input[placeholder="məs. 1 250,50"]').fill('1 000');
  await p.locator('input[type="date"]').last().fill('2026-08-01');
  await p.getByRole('button', { name: 'Yaz', exact: true }).click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await p.waitForTimeout(500);
  await p.locator('main .agri-row', { hasText: party }).first().getByRole('button', { name: 'Ödəniş al' }).click(); await p.waitForTimeout(500);
  const m = await modal(p);
  show('proto pay modal', { inputs: m.inputs, buttons: m.buttons.map((b) => b.split(' rgb')[0]) });
  const amount = p.locator('input:visible').filter({ hasNot: p.locator('xx') });
  await amount.first().fill('400');
  for (const s of await p.locator('select:visible').all()) {
    const opts = await s.locator('option').allInnerTexts();
    if ((await s.inputValue()) === '' && opts.length > 1) await s.selectOption({ index: 1 });
  }
  await p.waitForTimeout(200);
  const save = p.getByRole('button', { name: /Ödənişi qeyd et|Yaz|Qeyd et|Ödəniş al$/ }).last();
  await save.click(); await p.waitForTimeout(600);
  show('proto after pay', { modal: (await modal(p))?.text.slice(0, 3) ?? null, cards: await cards(p), row: await rowOf(p, party) });
  await p.locator('main').getByText('Alacaq — kənar', { exact: true }).first().click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: '+ İlkin qalıq' }).first().click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Ləğv', exact: true }).first().click(); await p.waitForTimeout(300);
  await p.locator('input').last().fill('gate reason');
  await p.getByRole('button', { name: 'Ləğv et', exact: true }).click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await p.waitForTimeout(500);
  show('proto after cancel: Alacaq', { cards: await cards(p), row: await rowOf(p, party) });
  await p.locator('main').getByText('Verəcək — kənar', { exact: true }).first().click(); await p.waitForTimeout(500);
  show('proto after cancel: Verəcək', { row: await rowOf(p, party) });
}

// App.
{
  const a = await openApp(browser, width);
  const party = 'Araz Market ASC';
  await a.getByRole('button', { name: /^Alacaq — kənar/ }).first().click(); await a.waitForTimeout(500);
  await a.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).first().click(); await a.waitForTimeout(500);
  let d = a.getByRole('dialog').last();
  await d.getByRole('combobox').selectOption({ label: party });
  await d.getByPlaceholder('məs. 1 250,50').fill('1 000');
  await d.locator('input[type="date"]').fill('2026-08-01');
  await d.getByRole('button', { name: 'Yaz', exact: true }).click(); await a.waitForTimeout(900);
  await d.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await a.waitForTimeout(800);
  const row = a.locator('main li, main div').filter({ hasText: new RegExp(`^${party}`) }).last();
  await row.getByRole('button', { name: /Ödəniş al/ }).first().click(); await a.waitForTimeout(900);
  d = a.getByRole('dialog').last();
  show('app pay modal', { inputs: await d.locator('input, select').evaluateAll((els) => els.map((e) => `${e.tagName}:${e.type}:${e.getAttribute('aria-label') ?? e.id}`)), text: (await dialogText(a)).slice(-4) });
  // Full amount, like the prototype run above (its amount field kept 1 000).
  const who = d.getByRole('combobox', { name: /Qəbul edən/ });
  await who.click(); await a.waitForTimeout(500);
  await a.getByRole('option').first().click(); await a.waitForTimeout(300);
  await d.getByRole('button', { name: /Ödənişi qeyd et/ }).click(); await a.waitForTimeout(1200);
  show('app after pay', { dialog: (await dialogText(a))?.slice(0, 3) ?? null, cards: await cards(a), row: await rowOf(a, party) });
  await a.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).first().click(); await a.waitForTimeout(600);
  d = a.getByRole('dialog').last();
  await d.getByRole('button', { name: 'Ləğv', exact: true }).first().click(); await a.waitForTimeout(300);
  await d.getByLabel(/Səbəb/).fill('gate reason');
  await d.getByRole('button', { name: 'Ləğv et', exact: true }).click(); await a.waitForTimeout(1000);
  await d.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await a.waitForTimeout(900);
  show('app after cancel: Alacaq', { cards: await cards(a), row: await rowOf(a, party) });
  await a.getByRole('button', { name: /^Verəcək — kənar/ }).first().click(); await a.waitForTimeout(600);
  show('app after cancel: Verəcək', { row: await rowOf(a, party) });
}
await browser.close();
