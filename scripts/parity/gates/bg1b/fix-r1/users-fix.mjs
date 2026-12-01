// BG1b round 1 fixes G-19 (new user starts with no orchard, Q354 b), G-20 («Son giriş», Q355 b), G-21 (lock delegation
// for a deactivated user). Usage: node scripts/parity/gates/bg1b/fix-r1/users-fix.mjs [width=1280]
import { clearToasts, dlg, launchLocked, recordWrites, show, start, toastAfter, wait, writes } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launchLocked();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const table = (p) => p.getByRole('table', { name: 'İstifadəçilər' });
const rowOf = (p, name) => table(p).locator('tbody tr').filter({ has: p.locator('td:first-child p', { hasText: new RegExp(`^${name}$`) }) }).first();

try {
  const p = await start(browser, '/registry/users', width, 'sahib@shoomla.az');
  await table(p).waitFor({ timeout: 8000 });
  await recordWrites(p);

  await step('G-20', async () => {
    show(`G-20 visible headers @${width}`, await table(p).locator('thead th').evaluateAll((ths) => ths.filter((th) => th.getClientRects().length && getComputedStyle(th).display !== 'none').map((th) => th.innerText.trim())));
    for (const name of ['Elçin Şəfa', 'Leyla Məmmədova', 'Aysel Quliyeva']) {
      show(`G-20 row ${name}`, await rowOf(p, name).locator('td').evaluateAll((tds) => tds.filter((td) => getComputedStyle(td).display !== 'none').map((td) => td.innerText.replace(/\s+/g, ' ').trim()).slice(1, 6)));
    }
    show('no side scroll of the page', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  });

  await step('G-19', async () => {
    await p.getByRole('button', { name: 'Yeni istifadəçi' }).click();
    const d = dlg(p);
    await d.waitFor();
    show('G-19 ticked on open', await d.locator('input[type=checkbox]').evaluateAll((boxes) => boxes.filter((b) => b.checked).map((b) => b.closest('label')?.innerText.trim())));
    show('G-19 role selects on open', await d.locator('select').count());
    const save = d.getByRole('button', { name: 'Əlavə et' });
    await d.getByLabel(/^Ad Soyad/).fill('Canlı Yoxlama');
    await d.getByLabel(/^E-poçt/).fill('canli.g19@shoomla.az');
    show('G-19 save disabled with name + e-mail only', await save.isDisabled());
    await d.getByRole('checkbox', { name: 'Quba Bağı' }).check();
    show('G-19 after Quba: selects / disabled', [await d.locator('select').count(), await save.isDisabled()]);
    await d.getByLabel(/^Quba Bağı — rol/).selectOption('VIEWER');
    show('G-19 after Quba role: disabled', await save.isDisabled());
    await save.click();
    show('G-19 toast', await toastAfter(p));
    await wait(p, 600);
    show('G-19 POST', (await writes(p)).filter((w) => w.path === '/v1/users').map((w) => `${w.status} ${w.body}`));
    show('G-19 new row', await rowOf(p, 'Canlı Yoxlama').locator('td').evaluateAll((tds) => tds.slice(1, 5).map((td) => td.innerText.trim())));
  });

  await step('G-21', async () => {
    await rowOf(p, 'Səbuhi Nəsirov').getByRole('button', { name: 'Kassa icazəsi — kim pul verə / qəbul edə bilər' }).click();
    const d = dlg(p);
    await d.waitFor();
    await wait(p, 400);
    await clearToasts(p);
    await d.getByRole('switch', { name: 'Dövr kilidini idarə edir' }).click();
    show('G-21 toast', await toastAfter(p));
    show('G-21 switch after', await d.getByRole('switch', { name: 'Dövr kilidini idarə edir' }).getAttribute('aria-checked'));
  });
  await p.context().close();
} finally {
  await browser.close();
}
