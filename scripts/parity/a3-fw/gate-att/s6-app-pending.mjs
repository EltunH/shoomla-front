// Gate FW-08 S6 (app only): the seeded days outside the window (2026-10-25 confirmed, 2026-10-26 PENDING) for the
// Sahib; an Operator writes yesterday (pending toast, pending banner, banner while editing), then the Sahib in the same
// page session (MSW db kept) sees «Təsdiqlə», approves, and the banner after it.
// Usage: node scripts/parity/a3-fw/gate-att/s6-app-pending.mjs [width]
import { card, chromium, clearToasts, iso, openDialog, openTab, saveBtn, setDate, show, toasts, typeNote } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();

async function login(p, email) {
  if (width < 820) {
    await p.getByRole('button', { name: /menyu|Menyu|menu/i }).first().click().catch(() => {});
    await p.waitForTimeout(300);
  }
  await p.getByRole('button', { name: /^Çıxış$/ }).first().click();
  await p.waitForTimeout(800);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(600);
  await p.evaluate(() => history.pushState({}, '', '/field-work'));
  await p.evaluate(() => window.dispatchEvent(new PopStateEvent('popstate')));
  await p.waitForTimeout(900);
  await p.getByRole('button', { name: /Davamiyyət tabeli/ }).first().click();
  await p.waitForTimeout(600);
}

try {
  const p = await openTab(browser, 'app', width);
  show('A0 badge', await p.evaluate(() => [...document.querySelectorAll('span')].map((s) => s.innerText.trim()).filter((t) => /təsdiq gözləyir/.test(t))));
  await openDialog(p);
  await setDate(p, '2026-10-26');
  show('A1 seeded pending outside window', await card(p));
  await setDate(p, '2026-10-25');
  show('A2 seeded confirmed outside window', await card(p));
  await p.getByRole('button', { name: /^Ləğv et$/ }).last().click();
  await p.waitForTimeout(300);

  await login(p, 'operator@shoomla.az');
  await openDialog(p);
  await setDate(p, iso(-1));
  await p.getByRole('button', { name: /^Hamısını seç$/ }).click();
  await clearToasts(p);
  await saveBtn(p).click();
  await p.waitForTimeout(900);
  show('A3 operator saves yesterday', { toasts: await toasts(p), open: Boolean(await card(p)) });
  await openDialog(p);
  show('A4 reopen date (kept?)', (await card(p))?.date);
  await setDate(p, iso(-1));
  show('A5 operator sees pending', await card(p));
  await typeNote(p, 'x');
  show('A6 operator pending + note', await card(p));
  await p.getByRole('button', { name: /^Ləğv et$/ }).last().click();
  await p.waitForTimeout(300);

  await login(p, 'sahib@shoomla.az');
  await openDialog(p);
  await setDate(p, iso(-1));
  show('A7 sahib sees pending', await card(p));
  await clearToasts(p);
  await p.getByRole('button', { name: /^Təsdiqlə$/ }).click();
  await p.waitForTimeout(900);
  show('A8 approved', { toasts: await toasts(p), card: await card(p) });
} catch (e) {
  console.error(e);
} finally {
  await browser.close();
}
