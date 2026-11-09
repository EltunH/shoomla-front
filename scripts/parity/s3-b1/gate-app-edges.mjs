// S3 B1 gate (round 1), app side, the same reads as gate-proto.mjs: roles and «Bütün bağlar» (I-3), hover of the
// header button, the amount / date edge set incl. a lock date set through the app's «Dövr kilidi» (I-9, I-10, I-12),
// outside click, «Ləğv et» colours (I-18), a double click on «Yaz» / «Ləğv et», close and reopen, the list order.
// Usage: node scripts/parity/s3-b1/gate-app-edges.mjs [width] [part: roles|edges|all]
import { chromium, openApp, dialogText, show, appToasts } from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();
const btnCss = (loc) =>
  loc.first().evaluate((b) => { const c = getComputedStyle(b); return { bg: c.backgroundColor, color: c.color, cursor: c.cursor, filter: c.filter, disabled: b.disabled }; });
const ERR = /0-dan|Tarix gələcək|Tarixi yazın|artıq var|bağlı dövr/;

if (part === 'roles' || part === 'all') {
  for (const who of ['sahib', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis', 'yeni']) {
    const p = await openApp(browser, width, `${who}@shoomla.az`);
    const alacaq = p.getByRole('button', { name: /^Alacaq — kənar/ }).first();
    const has = await alacaq.count();
    if (has) { await alacaq.click(); await p.waitForTimeout(500); }
    const n = await p.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).count();
    show(`I-3 role ${who}`, { url: p.url().replace('http://localhost:5173', ''), kassa: has > 0, button: n });
    if (who === 'yeni' && n) {
      await p.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).first().click();
      await p.waitForTimeout(500);
      show('yeni (empty orchard) dialog', await dialogText(p));
    }
    await p.context().close();
  }
  // «Bütün bağlar» for Sahib.
  const p = await openApp(browser, width);
  const switcher = p.getByRole('button', { name: /Quba Bağı/ }).first();
  await switcher.click(); await p.waitForTimeout(400);
  await p.getByRole('option', { name: /Bütün bağlar/ }).or(p.getByRole('menuitemradio', { name: /Bütün bağlar/ })).or(p.getByText('Bütün bağlar', { exact: true })).first().click();
  await p.waitForTimeout(900);
  const alacaq = p.getByRole('button', { name: /^Alacaq — kənar/ }).first();
  if (await alacaq.count()) { await alacaq.click(); await p.waitForTimeout(500); }
  show('I-3 sahib Bütün bağlar', { button: await p.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).count(), header: (await p.locator('header').first().innerText()).split('\n').slice(0, 4) });
  await p.context().close();
}

if (part === 'edges' || part === 'all') {
  const lockTo = '2026-06-30';
  const p = await openApp(browser, width);
  // Lock Quba Bağı to 30.06.2026 through the app (Sahib).
  await p.getByRole('button', { name: /Dövr kilidi|Kilid/ }).first().click(); await p.waitForTimeout(500);
  await p.locator('input[aria-label="Kilid tarixi"]').fill(lockTo);
  await p.getByRole('button', { name: 'Saxla', exact: true }).click(); await p.waitForTimeout(900);
  show('lock set', await appToasts(p));
  await p.getByRole('button', { name: /^Alacaq — kənar/ }).first().click(); await p.waitForTimeout(500);
  const head = p.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).first();
  show('hover before', await btnCss(head));
  await head.hover(); await p.waitForTimeout(250);
  show('hover on', await btnCss(head));
  await head.click(); await p.waitForTimeout(500);
  const d = () => p.getByRole('dialog').last();
  await p.mouse.click(5, 5); await p.waitForTimeout(250);
  show('I-6 outside click keeps', await d().isVisible());
  await d().getByRole('combobox').selectOption({ index: 1 });
  const amt = d().getByPlaceholder('məs. 1 250,50');
  for (const v of ['', '0', '-5', 'abc', '1 250,50', '1250.5', '12,345', '1,250.50', '1.250,50', '12abc', '+5', '0,001', '0,005', ' 7 ', '1.234.567', '5.', '.5', '1e3', '0,00', '1 000 000']) {
    await amt.fill(v); await p.waitForTimeout(120);
    const yaz = await btnCss(d().getByRole('button', { name: 'Yaz', exact: true }));
    show(`I-9 amount «${v}»`, { err: (await dialogText(p)).filter((x) => ERR.test(x)), yaz: `${yaz.bg} ${yaz.cursor}${yaz.disabled ? ' disabled' : ''}` });
  }
  await amt.fill('100');
  const date = d().locator('input[type="date"]');
  for (const v of ['', '2099-01-01', lockTo, '2026-07-01', '2026-11-10']) {
    await date.fill(v); await p.waitForTimeout(150);
    show(`I-10 date «${v}»`, (await dialogText(p)).filter((x) => ERR.test(x)));
  }
  await d().getByRole('combobox').selectOption({ index: 1 });
  await amt.fill('11');
  await d().getByRole('button', { name: 'Yaz', exact: true }).dblclick(); await p.waitForTimeout(900);
  let t = await dialogText(p);
  show('double click Yaz: list', t.slice(t.indexOf('BU BAĞIN İLKİN QALIQLARI')));
  await d().getByRole('combobox').selectOption({ index: 2 });
  await amt.fill('22');
  await d().getByRole('button', { name: 'Yaz', exact: true }).click(); await p.waitForTimeout(900);
  t = await dialogText(p);
  show('I-16 two rows', t.slice(t.indexOf('BU BAĞIN İLKİN QALIQLARI')));
  await d().getByRole('button', { name: 'Ləğv', exact: true }).first().click(); await p.waitForTimeout(300);
  const cx = d().getByRole('button', { name: 'Ləğv et', exact: true });
  show('I-18 Ləğv et empty', await btnCss(cx));
  await d().getByLabel(/Səbəb/).fill('  ab  '); await p.waitForTimeout(150);
  show('I-18 Ləğv et «  ab  »', await btnCss(cx));
  await d().getByLabel(/Səbəb/).fill('abc'); await p.waitForTimeout(400);
  show('I-18 Ləğv et «abc»', await btnCss(cx));
  await cx.hover(); await p.waitForTimeout(300);
  show('I-18 Ləğv et hover', await btnCss(cx));
  await cx.dblclick(); await p.waitForTimeout(900);
  show('I-19 after double click', { toasts: await appToasts(p), list: (await dialogText(p)).slice(-9) });
  await d().getByRole('button', { name: 'Bağla', exact: true }).last().click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: /^Verəcək — kənar/ }).first().click(); await p.waitForTimeout(500);
  await p.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).first().click(); await p.waitForTimeout(500);
  t = await dialogText(p);
  show('reopen from Verəcək', {
    inputs: await d().locator('input, select').evaluateAll((els) => els.map((e) => `${e.tagName === 'SELECT' ? 'select' : e.type}=${e.value}`)),
    out: await d().getByRole('button', { name: 'Biz borcluyuq' }).getAttribute('aria-pressed'),
    list: t.slice(t.indexOf('BU BAĞIN İLKİN QALIQLARI')),
  });
  // Focus + Tab through the form without typing: the error line stays the first rule only.
  await d().getByRole('combobox').focus();
  for (let i = 0; i < 4; i += 1) await p.keyboard.press('Tab');
  show('Tab without typing', (await dialogText(p)).filter((x) => ERR.test(x) || x === 'Tərəfi seçin'));
  await p.context().close();
}
await browser.close();
