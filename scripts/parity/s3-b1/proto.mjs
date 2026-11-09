// S3 B1 «+ İlkin qalıq» (audit F-1) on the prototype with the owner's data: the header buttons, the modal on open,
// each validation message and when it shows, the party options per direction, a save, the list, the cancel, the
// duplicate, the party balance before / after. Map: wiki/prototype/Finance Kassa Logic.md §7.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b1/proto.mjs [width]
import { chromium, openFin, modal, toasts, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
const lines = (m) => m?.text ?? null;
const main = () => p.locator('main').first().innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean));
const after = (t, from, n) => { const i = t.findIndex((x) => x.startsWith(from)); return i >= 0 ? t.slice(i, i + n) : null; };

for (const card of ['Alacaq — kənar', 'Verəcək — kənar']) {
  await p.locator('main').getByText(card, { exact: true }).first().click().catch(() => undefined);
  await p.waitForTimeout(500);
  const btn = p.getByRole('button', { name: '+ İlkin qalıq' });
  show(`B1-1 ${card} button`, { n: await btn.count(), title: await btn.first().getAttribute('title').catch(() => null) });
  show(`B1-1 ${card} head`, after(await main(), card.split(' — ')[0], 4));
}
// Alacaq side.
await p.locator('main').getByText('Alacaq — kənar', { exact: true }).first().click().catch(() => undefined);
await p.waitForTimeout(400);
await p.getByRole('button', { name: '+ İlkin qalıq' }).first().click();
await p.waitForTimeout(400);
show('B1-2 open', await modal(p));
const sel = () => p.locator('select').filter({ has: p.locator('option', { hasText: '— seçin' }) }).last();
show('B1-3 in options', await sel().locator('option').allInnerTexts());
await p.getByRole('button', { name: 'Yaz', exact: true }).click(); await p.waitForTimeout(250);
show('B1-4 save empty', { text: lines(await modal(p)), toasts: await toasts(p) });
await p.getByRole('button', { name: 'Biz borcluyuq' }).click(); await p.waitForTimeout(200);
show('B1-5 out options', await sel().locator('option').allInnerTexts());
await sel().selectOption({ index: 1 }); await p.waitForTimeout(150);
await p.getByRole('button', { name: 'Bizə borcludur' }).click(); await p.waitForTimeout(200);
show('B1-6 switch clears party', { value: await sel().inputValue() });
await sel().selectOption({ index: 1 }); await p.waitForTimeout(150);
const party = (await sel().locator('option').allInnerTexts())[1];
for (const v of ['', '0', '-5', 'abc', '1 250,50', '1250.5', '12,345']) {
  await p.locator('input[placeholder="məs. 1 250,50"]').fill(v); await p.waitForTimeout(200);
  const m = await modal(p);
  show(`B1-7 amount «${v}»`, { err: m.text.filter((x) => /Məbləğ|Tarix|artıq|bağlı|Tərəf/.test(x)), save: m.buttons.at(-1) });
}
const date = p.locator('input[type="date"]').last();
show('B1-8 date', { value: await date.inputValue(), max: await date.getAttribute('max') });
await date.fill(''); await p.waitForTimeout(200);
show('B1-8 date empty', (await modal(p)).text.filter((x) => /Tarix/.test(x)));
await date.fill('2099-01-01'); await p.waitForTimeout(200);
show('B1-8 date future', (await modal(p)).text.filter((x) => /Tarix/.test(x)));
await date.fill('2026-03-01'); await p.waitForTimeout(200);
show('B1-8 date past', (await modal(p)).text.filter((x) => /Tarix|bağlı/.test(x)));
await p.locator('input[placeholder="məs. 2025 payız satışından qalıq"]').fill('Test qalıq');
const before = after(await main(), party, 3);
await p.getByRole('button', { name: 'Yaz', exact: true }).click(); await p.waitForTimeout(400);
show('B1-9 saved', { toasts: await toasts(p), modal: lines(await modal(p)) });
show('B1-9 list row before/after balance', { before, after: after(await main(), party, 3) });
// Duplicate.
await sel().selectOption({ label: party }).catch(() => undefined);
await p.locator('input[placeholder="məs. 1 250,50"]').fill('10'); await p.waitForTimeout(200);
show('B1-10 duplicate', (await modal(p)).text.filter((x) => /artıq/.test(x)));
// Cancel the saved one.
await p.getByRole('button', { name: 'Ləğv', exact: true }).first().click(); await p.waitForTimeout(300);
show('B1-11 cancel view', lines(await modal(p)));
await p.getByRole('button', { name: 'Ləğv et', exact: true }).click(); await p.waitForTimeout(250);
show('B1-11 cancel empty reason', { text: (await modal(p)).text.slice(-6), toasts: await toasts(p) });
await p.locator('textarea, input').filter({ hasNot: p.locator('xx') }).last().fill('Səhv');
await p.getByRole('button', { name: 'Ləğv et', exact: true }).click(); await p.waitForTimeout(300);
show('B1-11 cancelled', { toasts: await toasts(p), modal: lines(await modal(p)) });
await p.keyboard.press('Escape'); await p.waitForTimeout(200);
show('B1-12 escape', Boolean(await modal(p)));
await browser.close();
