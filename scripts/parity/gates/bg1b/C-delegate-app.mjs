// Gate BG1b checker C: the effect of «Dövr kilidini idarə edir» (inventory RS3a I-22) live: the Sahib grants Leyla
// (muhasib@) the delegation in the users tab, signs out in the same page (the MSW state stays), Leyla signs in and opens
// Maliyyə › «Dövr kilidi». Then the same for a person without the grant (baxis@) for contrast.
// Usage: node scripts/parity/gates/bg1b/C-delegate-app.mjs [width=1280]   (app dev server on :5173)
import { start, show, wait, toastAfter, clearToasts, dlg } from '../../s3-rc/rcx-lib.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const KASSA = 'Kassa icazəsi — kim pul verə / qəbul edə bilər';
const browser = await launchLocked();
const signOutIn = async (p, email) => {
  if (width < 768) { await p.getByRole('button', { name: 'Menyunu aç' }).click(); await wait(p, 400); }
  await p.getByRole('button', { name: 'Çıxış' }).first().click(); await wait(p, 1200);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click(); await wait(p, 1500);
};
const openLock = async (p) => {
  if (width < 768) { await p.getByRole('button', { name: 'Menyunu aç' }).click(); await wait(p, 400); }
  await p.locator('nav a[href="/finance"]:visible').first().click(); await wait(p, 1500);
  const btns = await p.locator('main button').evaluateAll((bs) => bs.map((b) => b.innerText.trim() || b.getAttribute('aria-label')).filter((t) => t && /kilid/i.test(t)));
  show('lock buttons', btns);
  await p.locator('main button').filter({ hasText: /kilid/i }).first().click(); await wait(p, 900);
  return dlg(p).evaluate((d) => ({ text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean), inputs: [...d.querySelectorAll('input')].map((i) => `${i.type}=${i.value}|disabled=${i.disabled}|readonly=${i.readOnly}`), buttons: [...d.querySelectorAll('button')].map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')}${b.disabled ? ' (disabled)' : ''}`) }));
};

try {
  const p = await start(browser, '/registry/users', width, 'sahib@shoomla.az');
  const row = p.getByRole('table', { name: 'İstifadəçilər' }).locator('tbody tr').filter({ hasText: 'Leyla Məmmədova' }).first();
  await row.getByRole('button', { name: KASSA }).click(); await wait(p, 600);
  await clearToasts(p);
  await p.getByRole('dialog', { name: 'Kassa icazəsi' }).getByRole('switch', { name: 'Dövr kilidini idarə edir' }).click();
  show('grant toast', await toastAfter(p));
  await p.getByRole('dialog', { name: 'Kassa icazəsi' }).getByRole('button', { name: 'Bağla' }).click(); await wait(p, 500);
  await signOutIn(p, 'muhasib@shoomla.az');
  show('muhasib url', new URL(p.url()).pathname);
  show('muhasib lock dialog', await openLock(p));
  await p.keyboard.press('Escape'); await wait(p, 300);
  await signOutIn(p, 'baxis@shoomla.az');
  show('baxis lock dialog', await openLock(p));
} catch (e) {
  show('ERROR', String(e).slice(0, 400));
} finally {
  await browser.close();
}
