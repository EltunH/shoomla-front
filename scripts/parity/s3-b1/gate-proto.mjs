// S3 B1 gate (round 1), prototype side with the owner's data: roles and «Bütün bağlar» (I-3), hover of the header
// button, the amount / date edge set incl. the lock date (I-9, I-10, I-12), outside click, «Ləğv et» colours (I-18),
// a double click on «Yaz» / «Ləğv et», close and reopen, the list order with two rows, and the balance effect of an
// IN and an OUT opening on the Alacaq / Verəcək rows, totals and party detail (I-20).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b1/gate-proto.mjs [width] [part: roles|edges|balances|all]
import { chromium, openFin, finFarm, modal, toasts, show, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();
const main = (p) => p.locator('main').first().innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean));
const card = async (p, label) => {
  await p.locator('main').getByText(label, { exact: true }).first().click().catch(() => undefined);
  await p.waitForTimeout(500);
};
const cards = async (p) => {
  const t = await main(p);
  return ['Bu gün', 'Alacaq — kənar', 'Verəcək — kənar'].map((k) => { const i = t.indexOf(k); return i >= 0 ? t.slice(i, i + 2).join(' ') : null; });
};
const rowOf = async (p, name) => { const t = await main(p); const i = t.findIndex((x) => x.startsWith(name)); return i >= 0 ? t.slice(i, i + 5) : null; };
const sel = (p) => p.locator('select').filter({ has: p.locator('option', { hasText: '— seçin' }) }).last();
const amt = (p) => p.locator('input[placeholder="məs. 1 250,50"]');
const btnCss = (loc) => loc.first().evaluate((b) => { const c = getComputedStyle(b); return { bg: c.backgroundColor, color: c.color, cursor: c.cursor, filter: c.filter }; });

if (part === 'roles' || part === 'all') {
  for (const [who, email] of Object.entries(LOGINS)) {
    const p = await openFin(browser, width, { email, tab: 'Kassa' });
    const hasFin = await p.getByText('Alacaq — kənar', { exact: true }).count();
    await card(p, 'Alacaq — kənar');
    const n = await p.getByRole('button', { name: '+ İlkin qalıq' }).count();
    const farmBtn = await p.locator('header button, button').filter({ hasText: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|QA-|Test|qa-bağ/ }).first().innerText().catch(() => null);
    show(`I-3 role ${who}`, { kassa: hasFin > 0, button: n, farm: farmBtn });
    await p.context().close();
  }
  const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Bütün bağlar' });
  await card(p, 'Alacaq — kənar');
  show('I-3 sahib Bütün bağlar', { button: await p.getByRole('button', { name: '+ İlkin qalıq' }).count() });
  await p.context().close();
}

if (part === 'edges' || part === 'all') {
  const lockTo = '2026-06-30';
  const p = await openFin(browser, width, {
    tab: 'Kassa',
    farm: 'Quba Bağı',
    mutate: (u) => { u.cfgLockByFarm = { f1: lockTo }; },
  });
  await card(p, 'Alacaq — kənar');
  const head = p.getByRole('button', { name: '+ İlkin qalıq' }).first();
  show('hover before', await btnCss(head));
  await head.hover(); await p.waitForTimeout(250);
  show('hover on', await btnCss(head));
  await head.click(); await p.waitForTimeout(400);
  await p.mouse.click(5, 5); await p.waitForTimeout(250);
  show('I-6 outside click keeps', Boolean(await modal(p)));
  await sel(p).selectOption({ index: 1 });
  for (const v of ['', '0', '-5', 'abc', '1 250,50', '1250.5', '12,345', '1,250.50', '1.250,50', '12abc', '+5', '0,001', '0,005', ' 7 ', '1.234.567', '5.', '.5', '1e3', '0,00', '1 000 000']) {
    await amt(p).fill(v); await p.waitForTimeout(150);
    const m = await modal(p);
    show(`I-9 amount «${v}»`, { err: m.text.filter((x) => /0-dan|Tarix gələcək|Tarixi yazın|artıq var|bağlı dövr/.test(x)), yaz: m.buttons.find((b) => b.startsWith('Yaz')) });
  }
  await amt(p).fill('100');
  const date = p.locator('input[type="date"]').last();
  for (const v of ['', '2099-01-01', lockTo, '2026-07-01', '2026-11-10']) {
    await date.fill(v); await p.waitForTimeout(150);
    show(`I-10 date «${v}»`, (await modal(p)).text.filter((x) => /0-dan|Tarix gələcək|Tarixi yazın|artıq var|bağlı dövr/.test(x)));
  }
  // Double click on «Yaz»: rows saved.
  await sel(p).selectOption({ index: 1 });
  await amt(p).fill('11');
  await p.getByRole('button', { name: 'Yaz', exact: true }).dblclick(); await p.waitForTimeout(400);
  const t1 = (await modal(p)).text;
  show('double click Yaz: list', t1.slice(t1.indexOf('BU BAĞIN İLKİN QALIQLARI')));
  // Second row, other party, to read the order (newest first).
  await sel(p).selectOption({ index: 2 });
  await amt(p).fill('22');
  await p.getByRole('button', { name: 'Yaz', exact: true }).click(); await p.waitForTimeout(400);
  const t2 = (await modal(p)).text;
  show('I-16 two rows', t2.slice(t2.indexOf('BU BAĞIN İLKİN QALIQLARI')));
  // «Ləğv et» colours.
  await p.getByRole('button', { name: 'Ləğv', exact: true }).first().click(); await p.waitForTimeout(300);
  const cx = p.getByRole('button', { name: 'Ləğv et', exact: true });
  show('I-18 Ləğv et empty', await btnCss(cx));
  await p.locator('input').last().fill('  ab  '); await p.waitForTimeout(150);
  show('I-18 Ləğv et «  ab  »', await btnCss(cx));
  await p.locator('input').last().fill('abc'); await p.waitForTimeout(150);
  show('I-18 Ləğv et «abc»', await btnCss(cx));
  await cx.hover(); await p.waitForTimeout(200);
  show('I-18 Ləğv et hover', await btnCss(cx));
  await cx.dblclick(); await p.waitForTimeout(400);
  show('I-19 after double click', { toasts: await toasts(p), list: (await modal(p)).text.slice(-9) });
  // Close, reopen from Verəcək: fresh form, list kept.
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await p.waitForTimeout(300);
  await card(p, 'Verəcək — kənar');
  await p.getByRole('button', { name: '+ İlkin qalıq' }).first().click(); await p.waitForTimeout(400);
  const m = await modal(p);
  show('reopen from Verəcək', { inputs: m.inputs, buttons: m.buttons.slice(0, 3), list: m.text.slice(m.text.indexOf('BU BAĞIN İLKİN QALIQLARI')) });
  await p.context().close();
}

if (part === 'balances' || part === 'all') {
  const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
  const inParty = 'Fermer dostu';
  const outParty = 'Test';
  show('cards before', await cards(p));
  await card(p, 'Alacaq — kənar');
  show(`row ${inParty} before`, await rowOf(p, inParty));
  await p.getByRole('button', { name: '+ İlkin qalıq' }).first().click(); await p.waitForTimeout(400);
  await sel(p).selectOption({ label: inParty });
  await amt(p).fill('1 000');
  await p.locator('input[type="date"]').last().fill('2026-08-01');
  await p.getByRole('button', { name: 'Yaz', exact: true }).click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await p.waitForTimeout(500);
  show('cards after IN', await cards(p));
  show(`row ${inParty} after IN`, await rowOf(p, inParty));
  await p.locator('main .agri-row', { hasText: inParty }).first().click(); await p.waitForTimeout(400);
  show('I-20 detail after IN', (await modal(p))?.text);
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await p.waitForTimeout(300);
  await card(p, 'Verəcək — kənar');
  show(`row ${outParty} before`, await rowOf(p, outParty));
  await p.getByRole('button', { name: '+ İlkin qalıq' }).first().click(); await p.waitForTimeout(400);
  await sel(p).selectOption({ label: outParty });
  await amt(p).fill('500');
  await p.getByRole('button', { name: 'Yaz', exact: true }).click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await p.waitForTimeout(500);
  show('cards after OUT', await cards(p));
  show(`row ${outParty} after OUT`, await rowOf(p, outParty));
  // Cancel the OUT one.
  await p.getByRole('button', { name: '+ İlkin qalıq' }).first().click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Ləğv', exact: true }).first().click(); await p.waitForTimeout(300);
  await p.locator('input').last().fill('gate reason');
  await p.getByRole('button', { name: 'Ləğv et', exact: true }).click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await p.waitForTimeout(500);
  show('cards after cancel OUT', await cards(p));
  show(`row ${outParty} after cancel`, await rowOf(p, outParty));
  await p.context().close();
}
await browser.close();
