// Z-20 (owner Z-20 b, Q452): the period-lock delegate and the Sahib's notice on the prototype with the owner's data.
// Map: wiki/prototype/Finance Period Lock Logic.md (P:3428-3432, P:7886-7887, P:14657, P:16105-16146, P:4433-4437).
// Draft: docs/inventory/drafts/z20-lock-delegate-notice.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-z20/z20-proto.mjs [width]
// Prototype served at http://127.0.0.1:8090 (repo CLAUDE.md). Every change lives in the test's own browser context.
import { chromium, openFin, finFarm, modal, toasts, show, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const DELEGATE = 'Test Testov'; // test@agroshefa.az, Mühasib (fin-a/tabs-lock.mjs LD)
const grant = (u) => {
  u.userRegOff = { ...(u.userRegOff || {}), [`lockmgr|${DELEGATE}`]: 1 };
  u.cfgLockByFarm = { ...(u.cfgLockByFarm || {}), f1: '2026-09-30' };
};
const chipOf = (p) => p.locator('div[title^="Dövr kilidi"]');
const dateOf = (p) => p.locator('input[type="date"]').last();
const save = (p) => p.getByRole('button', { name: 'Saxla' });
/** Lines of the page body that match (the alert list, the notice). */
const lines = (p, re) =>
  p.evaluate((src) => document.body.innerText.split('\n').map((t) => t.trim()).filter((t) => new RegExp(src).test(t)), re.source);
/** Geometry of the lock card and its overflow at this width. */
const geo = (p) =>
  p.evaluate(() => {
    const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().width >= innerWidth - 2).at(-1);
    const card = ov && [...ov.children].find((c) => c.innerText.trim());
    if (!card) return null;
    const r = card.getBoundingClientRect();
    const wide = [...card.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length;
    return { card: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, docScrollW: document.documentElement.scrollWidth, innerWidth, overRight: wide };
  });
const userData = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('agriUserData.v1') || '{}'));

try {
  // D1-D6: the delegate's modal on Quba Bağı (lock 30.09.2026).
  const d = await openFin(browser, width, { email: LOGINS.muhasib, mutate: grant });
  await finFarm(d, 'Quba Bağı');
  show('D0 chip', await chipOf(d).innerText());
  await chipOf(d).evaluate((e) => e.click());
  await d.waitForTimeout(400);
  const m0 = await modal(d);
  show('D1 delegate modal text', m0?.text);
  show('D1 delegate buttons', m0?.buttons);
  show('D1 geometry', await geo(d));
  await dateOf(d).fill('');
  await d.waitForTimeout(200);
  show('D2 emptied date (clear by hand)', { text: (await modal(d)).text.filter((t) => /əvvəldir|Səbəb|həvalə/.test(t)), save: (await modal(d)).buttons.at(-1) });
  await dateOf(d).fill('2026-08-31');
  await d.waitForTimeout(200);
  const m2 = await modal(d);
  show('D3 earlier date', { text: m2.text.filter((t) => /əvvəldir|Səbəb/.test(t)), inputs: m2.inputs, save: m2.buttons.at(-1) });
  await save(d).click();
  await d.waitForTimeout(300);
  show('D3 earlier save click toasts', await toasts(d));
  await dateOf(d).fill('2026-09-30');
  await d.waitForTimeout(200);
  show('D4 same date save style', (await modal(d)).buttons.at(-1));
  await save(d).click();
  await d.waitForTimeout(300);
  show('D4 same date save: open / toasts', { open: Boolean(await modal(d)), t: await toasts(d) });
  await chipOf(d).evaluate((e) => e.click());
  await d.waitForTimeout(300);
  await dateOf(d).fill('2099-01-01');
  await d.waitForTimeout(200);
  show('D5 future 2099-01-01 save style', (await modal(d)).buttons.at(-1));
  await dateOf(d).fill('2026-10-31');
  await d.waitForTimeout(200);
  show('D6 forward 31.10 inputs (no reason field)', (await modal(d)).inputs);
  await save(d).dblclick();
  await d.waitForTimeout(500);
  show('D6 forward double click: open / toasts / chip', { open: Boolean(await modal(d)), t: await toasts(d), chip: await chipOf(d).innerText() });
  const after = await userData(d);
  show('D6 audit head', (after.userAudit || []).slice(0, 2));
  show('D6 cfgLockByFarm', after.cfgLockByFarm);
  // D7: the delegate under «Bütün bağlar» (the prototype sets every farm there, P:16107).
  const allOk = await finFarm(d, 'Bütün bağlar').then(() => true, async () => {
    show('D7 switcher options (no «Bütün bağlar» for this login)', await lines(d, /Bağı|QA-|Test|qa-bağ|Bütün/));
    await d.keyboard.press('Escape');
    return false;
  });
  if (allOk) {
    await chipOf(d).evaluate((e) => e.click());
    await d.waitForTimeout(400);
    const m7 = await modal(d);
    show('D7 all farms modal', { text: m7.text.filter((t) => /Hazırkı|həvalə|Yalnız|Bütün bağlara/.test(t)), buttons: m7.buttons });
    await dateOf(d).fill('2026-10-31');
    await d.waitForTimeout(200);
    show('D7 all farms 31.10 (Quba already 31.10, others none)', { text: (await modal(d)).text.filter((t) => /əvvəldir|açıq işlər/.test(t)), save: (await modal(d)).buttons.at(-1) });
  }
  await d.context().close();

  // N1-N6: the Sahib sees the delegate's change (the delegate's real audit row from D6).
  const fromDelegate = (u) => {
    u.userAudit = [...(after.userAudit || [])];
    u.cfgLockByFarm = after.cfgLockByFarm;
    u.userRegOff = after.userRegOff;
  };
  const s = await openFin(browser, width, { mutate: fromDelegate });
  await finFarm(s, 'Quba Bağı');
  await chipOf(s).evaluate((e) => e.click());
  await s.waitForTimeout(400);
  const n1 = await modal(s);
  show('N1 Sahib modal notice lines', n1.text.filter((t) => /dəyişdi|Gördüm/.test(t)));
  show('N1 Sahib buttons', n1.buttons);
  show('N1 geometry', await geo(s));
  const gBtn = s.getByRole('button', { name: 'Gördüm' });
  if (await gBtn.count()) {
    const b = await gBtn.boundingBox();
    show('N1 Gördüm box', b && `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`);
  }
  // N2: the Sahib's own later move does not hide the notice (P:7887 skips rows of the Sahib).
  await dateOf(s).fill('2026-10-30');
  await s.waitForTimeout(200);
  await s.locator('input[placeholder="məs. sentyabr satışı gec gəldi"]').fill('sahib testi');
  await save(s).click();
  await s.waitForTimeout(400);
  show('N2 Sahib pull back 30.10 toasts', await toasts(s));
  await chipOf(s).evaluate((e) => e.click());
  await s.waitForTimeout(400);
  show('N2 notice after the Sahib’s own move', (await modal(s)).text.filter((t) => /dəyişdi/.test(t)));
  await s.getByRole('button', { name: 'Bağla' }).last().click();
  await s.waitForTimeout(300);
  // N3: the alert (P:14657) in Xəbərdarlıqlar.
  if (width < 820) { await s.locator('button:visible').first().click(); await s.waitForTimeout(500); }
  const alertNav = s.locator('.agri-nav', { hasText: /Xəbərdarlıq/ });
  if (await alertNav.count()) {
    await alertNav.first().click();
    await s.waitForTimeout(900);
    show('N3 alert lines', await lines(s, /dövr kilidini dəyişdi|kilid çipində/));
  } else show('N3 alert nav', 'none');
  // N4: «Gördüm» then a reload.
  await s.locator('.agri-nav', { hasText: 'Maliyyə' }).click().catch(async () => {
    await s.locator('button:visible').first().click(); await s.waitForTimeout(400);
    await s.locator('.agri-nav', { hasText: 'Maliyyə' }).click();
  });
  await s.waitForTimeout(700);
  await chipOf(s).evaluate((e) => e.click());
  await s.waitForTimeout(400);
  await s.getByRole('button', { name: 'Gördüm' }).dblclick();
  await s.waitForTimeout(400);
  show('N4 Gördüm double click toasts / notice', { t: await toasts(s), notice: ((await modal(s))?.text || []).filter((t) => /dəyişdi/.test(t)), open: Boolean(await modal(s)) });
  show('N4 audit head', ((await userData(s)).userAudit || []).slice(0, 2).map((e) => `${e.rol} · ${e.action} · ${e.diff}`));
  await s.reload();
  await s.waitForTimeout(1500);
  const relogin = s.getByRole('button', { name: 'Daxil ol' });
  if (await relogin.count()) { await s.locator('input').first().fill(LOGINS.sahib); await relogin.click(); await s.waitForTimeout(1500); }
  if (width < 820) { await s.locator('button:visible').first().click(); await s.waitForTimeout(500); }
  await s.locator('.agri-nav', { hasText: 'Maliyyə' }).click();
  await s.waitForTimeout(700);
  await chipOf(s).evaluate((e) => e.click());
  await s.waitForTimeout(400);
  show('N5 after reload notice', ((await modal(s))?.text || []).filter((t) => /dəyişdi|Gördüm/.test(t)));
  await s.context().close();

  // N6: a Mühasib without the grant; N7 the delegate never sees the notice.
  const plain = await openFin(browser, width, { email: LOGINS.muhasib, mutate: (u) => { u.cfgLockByFarm = { ...(u.cfgLockByFarm || {}), f1: '2026-09-30' }; } });
  await finFarm(plain, 'Quba Bağı');
  await chipOf(plain).evaluate((e) => e.click());
  await plain.waitForTimeout(400);
  const n6 = await modal(plain);
  show('N6 non-delegate', { text: n6.text.filter((t) => /yalnız baxış|həvalə/.test(t)), save: n6.buttons.at(-1) });
  await plain.context().close();
  const dn = await openFin(browser, width, { email: LOGINS.muhasib, mutate: fromDelegate });
  await finFarm(dn, 'Quba Bağı');
  await chipOf(dn).evaluate((e) => e.click());
  await dn.waitForTimeout(400);
  show('N7 delegate sees notice?', (await modal(dn)).text.filter((t) => /dəyişdi|Gördüm/.test(t)));
  await dn.context().close();

  // K1: the Sahib's switch in «Kassa icazəsi» (P:4433-4437), desktop only (the cell is a table cell).
  if (width >= 820) {
    const k = await openFin(browser, width, { noNav: true });
    await k.locator('.agri-nav', { hasText: 'Reyestr' }).click();
    await k.waitForTimeout(700);
    await k.getByText('Sistem girişi & Rollar', { exact: true }).first().click();
    await k.waitForTimeout(700);
    const cell = k.locator('button[title="Kassa icazəsi — kim pul verə / qəbul edə bilər"]');
    await cell.filter({ hasNotText: 'Sahib — hər yerdə' }).first().click();
    await k.waitForTimeout(400);
    const km = await modal(k);
    show('K1 kassa modal lock lines', km?.text.filter((t) => /kilid|irəli/.test(t)));
    await k.getByRole('button', { name: /Dövr kilidini idarə edir/ }).click();
    await k.waitForTimeout(400);
    show('K1 switch on toasts', await toasts(k));
    await k.getByRole('button', { name: /Dövr kilidini idarə edir/ }).click();
    await k.waitForTimeout(400);
    show('K1 switch off toasts (no confirm in the prototype)', await toasts(k));
    await k.context().close();
  }
} finally {
  await browser.close();
}
