// S3 B1 gate: the effect of «+ İlkin qalıq» on the app's balances (I-20) — Alacaq / Verəcək rows and totals, the
// summary cards and the party detail, before, after a save and after its cancel. Also the request-button rule
// (I-21) on «Yaz» and «Ləğv et» with a slowed request (fetch gate, gate-lib.mjs), a failed request, and Escape /
// outside click while it runs. Usage: node scripts/parity/s3-b1/gate-app-balances.mjs [width] [inParty] [outParty]
import { chromium, openApp, dialogText, show, btnState, appToasts, gate, gatePosts } from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const inParty = process.argv[3] ?? 'Araz Market ASC';
const outParty = process.argv[4] ?? 'Quba Bələdiyyəsi';
const browser = await chromium.launch();
const p = await openApp(browser, width);
const lines = () => p.locator('main').innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean));
const cards = async () => {
  const t = await lines();
  const pick = (k) => { const i = t.findIndex((x) => x === k); return i >= 0 ? t.slice(i, i + 2).join(' ') : null; };
  return ['Bu gün', 'Alacaq — kənar', 'Verəcək — kənar'].map(pick);
};
const rowOf = async (name) => {
  const t = await lines();
  const i = t.findIndex((x) => x.startsWith(name));
  return i >= 0 ? t.slice(i, i + 4) : null;
};
const openSection = async (label) => {
  await p.getByRole('button', { name: new RegExp(`^${label}`) }).first().click();
  await p.waitForTimeout(600);
};
const openDialog = async () => {
  await p.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).first().click();
  await p.waitForTimeout(600);
};
const d = () => p.getByRole('dialog').last();
const inFlight = async () => ({
  x: await btnState(d().locator('button[aria-label="Bağla"]').first()),
  close: await btnState(d().getByRole('button', { name: 'Bağla', exact: true }).last()),
  toggle: await btnState(d().getByRole('button', { name: 'Biz borcluyuq' })).catch(() => null),
  inputs: await d().locator('input, select').evaluateAll((els) => els.map((e) => e.disabled)),
});

show('cards before', await cards());
await openSection('Alacaq — kənar');
show(`row ${inParty} before`, await rowOf(inParty));
await openDialog();
await d().getByRole('combobox').selectOption({ label: inParty });
await d().getByPlaceholder('məs. 1 250,50').fill('1 000');
await d().locator('input[type="date"]').fill('2026-08-01');
await d().getByPlaceholder('məs. 2025 payız satışından qalıq').fill('gate in');
await gate(p, 3000);
await d().getByRole('button', { name: 'Yaz', exact: true }).dblclick();
await p.waitForTimeout(400);
show('I-21 Yaz in flight', await btnState(d().getByRole('button', { name: /Yaz/ }).last()));
show('I-21 others in flight', await inFlight());
await p.keyboard.press('Escape');
await p.mouse.click(5, 5);
await d().locator('button[aria-label="Bağla"]').first().click({ force: true, timeout: 1000 }).catch(() => undefined);
await p.waitForTimeout(200);
show('I-21 still open after Escape / outside click / ×', await d().isVisible());
await p.waitForTimeout(3200);
show('I-15 toast', await appToasts(p));
show('I-21 POST count after double click', await gatePosts(p));
await gate(p, 0);
show('I-15 after save', await dialogText(p));
show('I-15 form after save', {
  party: await d().getByRole('combobox').inputValue(),
  amount: await d().getByPlaceholder('məs. 1 250,50').inputValue(),
  date: await d().locator('input[type="date"]').inputValue(),
  note: await d().getByPlaceholder('məs. 2025 payız satışından qalıq').inputValue(),
  inPressed: await d().getByRole('button', { name: 'Bizə borcludur' }).getAttribute('aria-pressed'),
});
await d().getByRole('combobox').selectOption({ label: inParty });
await d().getByPlaceholder('məs. 1 250,50').fill('1 000');
await p.waitForTimeout(200);
show('I-13 duplicate', (await dialogText(p)).filter((x) => /artıq var/.test(x)));
await d().getByRole('button', { name: 'Bağla', exact: true }).last().click();
await p.waitForTimeout(900);
show('cards after IN', await cards());
show(`row ${inParty} after IN`, await rowOf(inParty));
await p.getByRole('button', { name: new RegExp(inParty) }).filter({ visible: true }).first().click().catch(() => undefined);
await p.waitForTimeout(800);
show('I-20 detail after IN', await dialogText(p));
await p.getByRole('dialog').last().getByRole('button', { name: 'Bağla', exact: true }).last().click().catch(() => undefined);
await p.waitForTimeout(400);

// Verəcək side: an OUT opening.
await openSection('Verəcək — kənar');
show(`row ${outParty} before`, await rowOf(outParty));
await openDialog();
show('I-4 Verəcək opens on «Biz borcluyuq»', await d().getByRole('button', { name: 'Biz borcluyuq' }).getAttribute('aria-pressed'));
await d().getByRole('combobox').selectOption({ label: outParty });
await d().getByPlaceholder('məs. 1 250,50').fill('500');
await d().getByRole('button', { name: 'Yaz', exact: true }).click();
await p.waitForTimeout(1200);
await d().getByRole('button', { name: 'Bağla', exact: true }).last().click();
await p.waitForTimeout(900);
show('cards after OUT', await cards());
show(`row ${outParty} after OUT`, await rowOf(outParty));
await p.getByRole('button', { name: new RegExp(outParty) }).filter({ visible: true }).first().click().catch(() => undefined);
await p.waitForTimeout(800);
show('I-20 «Ödə» after OUT', await dialogText(p));
await p.getByRole('dialog').last().getByRole('button', { name: 'İmtina', exact: true }).last().click().catch(() => undefined);
await p.waitForTimeout(400);
await p.keyboard.press('Escape');
await p.waitForTimeout(300);

// Failed request: the next POST answers 500.
await openDialog();
const before = await gatePosts(p);
await gate(p, 0, 500);
await d().getByRole('combobox').selectOption({ index: 1 });
await d().getByPlaceholder('məs. 1 250,50').fill('5');
await d().getByRole('button', { name: 'Yaz', exact: true }).click();
await p.waitForTimeout(900);
show('failed request', {
  posts: (await gatePosts(p)) - before,
  toast: await appToasts(p),
  yaz: await btnState(d().getByRole('button', { name: /Yaz/ }).last()),
  party: await d().getByRole('combobox').inputValue(),
  amount: await d().getByPlaceholder('məs. 1 250,50').inputValue(),
  list: (await dialogText(p)).slice((await dialogText(p)).indexOf('BU BAĞIN İLKİN QALIQLARI')),
});

// Cancel the OUT row: reason edge set, then a slowed double click.
await gate(p, 3000, 0);
await d().getByRole('button', { name: 'Ləğv', exact: true }).first().click();
await p.waitForTimeout(300);
show('I-18 cancel view', await dialogText(p));
for (const v of ['', 'ab', '  ab  ', 'abc']) {
  await d().getByLabel(/Səbəb/).fill(v);
  await p.waitForTimeout(100);
  show(`I-18 reason «${v}»`, await btnState(d().getByRole('button', { name: 'Ləğv et', exact: true })));
}
await d().getByRole('button', { name: 'Ləğv et', exact: true }).hover();
show('I-18 «Ləğv et» hover', await btnState(d().getByRole('button', { name: 'Ləğv et', exact: true })));
const beforeCx = await gatePosts(p);
await d().getByRole('button', { name: 'Ləğv et', exact: true }).dblclick();
await p.waitForTimeout(400);
show('I-21 Ləğv et in flight', {
  btn: await btnState(d().getByRole('button', { name: /Ləğv et/ })),
  back: await btnState(d().getByRole('button', { name: 'Geri' })),
  ...(await inFlight()),
});
await p.keyboard.press('Escape');
await p.mouse.click(5, 5);
await p.waitForTimeout(3200);
show('I-21 cancel POST count', (await gatePosts(p)) - beforeCx);
show('I-19 toast', await appToasts(p));
show('I-19 after cancel', await dialogText(p));
await gate(p, 0, 0);
await d().getByRole('button', { name: 'Bağla', exact: true }).last().click();
await p.waitForTimeout(900);
show('cards after cancel', await cards());
show(`row ${outParty} after cancel`, await rowOf(outParty));
await browser.close();
