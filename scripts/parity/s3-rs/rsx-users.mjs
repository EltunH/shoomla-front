// Group RS pre-gate reader check, items RS3a users and RS3b role matrix. Parts:
// - `nav`: sahib@ reads «Rol – icazə matrisi» (✓ / ◐ / · per module and role); then each demo role logs in on its own
//   page and its sidebar modules are read (a module the matrix marks «·» must be missing, ✓ / ◐ present).
// - `flow` (one page, the MSW data survives the in-app sign-out): sahib@ moves Zaur Əliyev (aqronom@) to Baxış on Şamaxı
//   Bağı only, switches Tural Quliyev (menecer@) off, gives Leyla Məmmədova (muhasib@) the period lock, invites
//   «QA Dəvət» (qa.devet@shoomla.az); then signs out and signs in as each: aqronom@ (nav, role label, orchard switch),
//   menecer@ (refused), qa.devet@ (refused), muhasib@ (Maliyyə › «Dövr kilidi» dialog).
// Usage: node scripts/parity/s3-rs/rsx-users.mjs [width=1280] [part=nav|flow] > <outside the repo>
import { chromium, clearToasts, closeAll, dlg, financeTab, show, start, textOf, toastAfter, toasts, wait } from './rsx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'nav';
const phone = width < 768;
const browser = await chromium.launch();
const table = (p) => p.getByRole('table', { name: 'İstifadəçilər' });
const rowOf = (p, name) => table(p).locator('tbody tr').filter({ has: p.locator('td:first-child p', { hasText: new RegExp(`^${name}$`) }) }).first();

/** Sidebar module labels (phone: the menu opened first, then closed). */
async function navModules(p) {
  if (phone) { await p.getByRole('button', { name: 'Menyunu aç' }).click(); await wait(p, 400); }
  const out = await p.locator('nav a[href]:visible').evaluateAll((as) => as.map((a) => `${a.getAttribute('href')}=${a.innerText.trim()}`));
  if (phone) { await p.keyboard.press('Escape'); await wait(p, 300); }
  return out;
}
async function signOut(p) {
  if (phone) { await p.getByRole('button', { name: 'Menyunu aç' }).click(); await wait(p, 400); }
  await p.getByRole('button', { name: 'Çıxış' }).first().click(); await wait(p, 1200);
}
async function signIn(p, email) {
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await clearToasts(p);
  await p.getByRole('button', { name: 'Daxil ol' }).click(); await wait(p, 1500);
  const url = p.url().replace(/^.*5173/, '');
  return { url, toast: await toasts(p), page: url.startsWith('/login') ? (await textOf(p.locator('body'))).slice(0, 12) : null };
}

try {
  if (part === 'nav') {
    const s = await start(browser, '/registry/users', width);
    const matrix = s.getByRole('table', { name: 'Rol – icazə matrisi' });
    await matrix.waitFor();
    show('M matrix', await matrix.evaluate((t) => [...t.querySelectorAll('tr')].map((tr) => [...tr.children].map((c) => c.innerText.trim()).join(' | '))));
    await s.context().close();
    for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az']) {
      const p = await start(browser, '/', width, email);
      show(`N ${email}`, await navModules(p));
      await p.context().close();
    }
  }

  if (part === 'flow') {
    const p = await start(browser, '/registry/users', width);
    // Zaur Əliyev → Baxış, Şamaxı Bağı only.
    await rowOf(p, 'Zaur Əliyev').locator('td').last().locator('button').click(); await wait(p, 500);
    await dlg(p).getByLabel(/^Rol/).selectOption('VIEWER');
    const all = dlg(p).getByRole('checkbox', { name: 'Bütün bağlar' });
    if (await all.isChecked()) await all.uncheck();
    for (const farm of ['Quba Bağı', 'Şamaxı Bağı']) {
      const box = dlg(p).getByRole('checkbox', { name: farm });
      if ((await box.isChecked()) !== (farm === 'Şamaxı Bağı')) await box.click();
    }
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click();
    show('U1 Zaur edit', await toastAfter(p)); await closeAll(p); await clearToasts(p);
    // Tural Quliyev off.
    await rowOf(p, 'Tural Quliyev').getByRole('switch').click(); await wait(p, 500);
    const confirm = p.getByRole('button', { name: 'Deaktiv et' });
    if (await confirm.count()) await confirm.click();
    show('U2 Tural off', { toast: await toastAfter(p), switch: await rowOf(p, 'Tural Quliyev').getByRole('switch').getAttribute('aria-checked') }); await clearToasts(p);
    // Leyla: the period lock.
    await rowOf(p, 'Leyla Məmmədova').getByRole('button', { name: 'Kassa icazəsi — kim pul verə / qəbul edə bilər' }).click(); await wait(p, 500);
    await p.getByRole('dialog', { name: 'Kassa icazəsi' }).getByRole('switch', { name: 'Dövr kilidini idarə edir' }).click();
    show('U3 Leyla lock', await toastAfter(p)); await clearToasts(p); await closeAll(p);
    // Invite.
    await p.locator('main').getByRole('button', { name: 'Yeni istifadəçi' }).click(); await wait(p, 500);
    await dlg(p).getByLabel(/^Ad Soyad/).fill('QA Dəvət');
    await dlg(p).getByLabel(/^E-poçt/).fill('qa.devet@shoomla.az');
    await dlg(p).getByLabel(/^Rol/).selectOption('VIEWER');
    await dlg(p).getByRole('button', { name: /Əlavə et|Dəvət/ }).last().click();
    show('U4 invite', await toastAfter(p)); await clearToasts(p); await closeAll(p);
    show('U5 rows', await table(p).locator('tbody tr').evaluateAll((trs) => trs.map((tr) => tr.innerText.replace(/\s*\n+\s*/g, ' / ').slice(0, 120))));
    for (const email of ['aqronom@shoomla.az', 'menecer@shoomla.az', 'qa.devet@shoomla.az', 'muhasib@shoomla.az']) {
      if (!p.url().includes('/login')) await signOut(p);
      show(`L ${email}`, await signIn(p, email));
      if (email === 'aqronom@shoomla.az') {
        show('L aqronom nav', await navModules(p));
        show('L aqronom header', (await textOf(p.locator('header').first())).slice(0, 8));
      }
      if (email === 'muhasib@shoomla.az') {
        await financeTab(p, width, 'Kassa');
        const lock = p.getByRole('button', { name: /Dövr kilidi/ }).first();
        show('L muhasib lock button', (await lock.count()) ? await lock.innerText() : '(none)');
        if (await lock.count()) { await lock.click(); await wait(p, 800); show('L muhasib lock dialog', (await textOf(dlg(p))).slice(0, 12)); await closeAll(p); }
      }
      if (!p.url().includes('/login')) continue;
    }
    show('alive', await p.evaluate(() => window.__alive === 1));
  }
} finally {
  await browser.close();
}
