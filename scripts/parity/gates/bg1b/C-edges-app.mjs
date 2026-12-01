// Gate BG1b checker C: app edge set for «Sistem girişi & Rollar» (users half) that the slice script rs3a-users-app.mjs
// does not cover: the request count of double clicks (form, kassa), Escape / outside click on the form and the kassa
// modal, kassa for a deactivated and an invited user, the sign-in of a deactivated account in the UI, every role on
// the URL, the partial-scope and «Bütün bağlar» owners, the sidebar «Sistem» head, the footer next to «Yeni rol».
// Usage: node scripts/parity/gates/bg1b/C-edges-app.mjs [width=1280] [part=all]   (app dev server on :5173)
import { start, show, wait, toastAfter, clearToasts, dlg, toasts, pickFarm } from '../../s3-rc/rcx-lib.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const KASSA = 'Kassa icazəsi — kim pul verə / qəbul edə bilər';
const browser = await launchLocked();

/** Counts the app's own fetches by «METHOD path» (MSW answers them in the page). */
async function counting(p) {
  await p.evaluate(() => {
    if (window.__calls) return;
    window.__calls = [];
    const orig = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init?.method || (typeof input === 'object' && input.method) || 'GET').toUpperCase();
      window.__calls.push(`${method} ${new URL(url, location.href).pathname}`);
      return orig(input, init);
    };
  });
}
const calls = (p, re) => p.evaluate((src) => (window.__calls || []).filter((c) => new RegExp(src).test(c)), re.source);
const resetCalls = (p) => p.evaluate(() => { window.__calls = []; });
const table = (p) => p.getByRole('table', { name: 'İstifadəçilər' });
const rowOf = (p, name) => table(p).locator('tbody tr').filter({ has: p.locator('td:first-child p', { hasText: new RegExp(`^${name}$`) }) }).first();
async function openUsers(email = 'sahib@shoomla.az') {
  const p = await start(browser, '/registry/users', width, email);
  await table(p).waitFor({ timeout: 8000 }).catch(() => undefined);
  await wait(p, 300);
  await counting(p);
  return p;
}
async function run(name, fn) {
  if (!on(name)) return;
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 400)); }
}
const dialogs = (p) => p.locator('[role=dialog], [role=alertdialog]').evaluateAll((ds) => ds.filter((d) => d.getClientRects().length).map((d) => d.getAttribute('aria-label') || d.querySelector('h2,h3')?.innerText || '?'));

try {
  await run('frame', async () => {
    const p = await openUsers();
    if (width >= 768) show('N sidebar registry group texts', await p.locator('nav').first().evaluate((n) => [...n.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent.trim()).map((e) => `${e.textContent.trim()}${getComputedStyle(e).textTransform === 'uppercase' ? ' [UP ' + getComputedStyle(e).fontSize + '/' + getComputedStyle(e).fontWeight + ' ' + getComputedStyle(e).color + ']' : ''}`).filter((t) => /Kataloq|Sistem|Tənzim|Maliyyə kat|İşçilər|Günəmuzd/i.test(t))));
    show('N «Yeni rol» on the page', await p.getByRole('button', { name: /Yeni rol/ }).count());
    show('N footer', await p.locator('main p', { hasText: /^Rollar/ }).first().innerText());
    show('N columns', await table(p).locator('thead th').allInnerTexts());
    show('N h1 / subtitle', await p.locator('main h1').first().innerText());
    // Hover on a row and on the kassa button
    await rowOf(p, 'Tural Quliyev').hover(); await wait(p, 200);
    show('N row hover bg', await rowOf(p, 'Tural Quliyev').evaluate((tr) => getComputedStyle(tr).backgroundColor));
  });

  await run('form', async () => {
    const p = await openUsers();
    await p.getByRole('button', { name: 'Yeni istifadəçi' }).click(); await wait(p, 400);
    show('F scope «Bütün bağlar» ticked on open', await dlg(p).getByRole('checkbox', { name: 'Bütün bağlar' }).isChecked());
    await p.keyboard.press('Escape'); await wait(p, 300);
    show('F after Escape open', await dialogs(p));
    await p.getByRole('button', { name: 'Yeni istifadəçi' }).click(); await wait(p, 400);
    await p.mouse.click(5, 5); await wait(p, 300);
    show('F after outside click open', await dialogs(p));
    await p.getByRole('button', { name: 'Yeni istifadəçi' }).click(); await wait(p, 400);
    const d = dlg(p);
    await d.getByLabel(/^Ad Soyad/).fill('QA Cüt Klik');
    await d.getByLabel(/^E-poçt/).fill('qa-cut@shoomla.az');
    await d.getByLabel(/^Rol/).selectOption('VIEWER');
    await resetCalls(p);
    await clearToasts(p);
    await d.getByRole('button', { name: 'Əlavə et' }).dblclick();
    show('F double click toast', await toastAfter(p));
    await wait(p, 600);
    show('F double click POSTs', await calls(p, /^POST .*\/v1\/users$/));
    show('F rows named QA Cüt Klik', await table(p).locator('tbody tr', { hasText: 'QA Cüt Klik' }).count());
    // Note: 46 characters cut at 45 + «…»; 500 max
    await p.getByRole('button', { name: 'Yeni istifadəçi' }).click(); await wait(p, 400);
    await dlg(p).getByLabel(/^Ad Soyad/).fill('QA Qeyd Uzun');
    await dlg(p).getByLabel(/^E-poçt/).fill('qa-qeyd@shoomla.az');
    await dlg(p).getByLabel(/^Rol/).selectOption('VIEWER');
    await dlg(p).getByLabel(/^Qeyd/).fill('x'.repeat(46));
    await dlg(p).getByRole('button', { name: 'Əlavə et' }).click(); await wait(p, 900);
    show('F note 46 in row', await rowOf(p, 'QA Qeyd Uzun').locator('td').first().innerText());
    // Edit: e-mail read-only, Escape
    await rowOf(p, 'Tural Quliyev').locator('td').last().locator('button').click(); await wait(p, 400);
    show('F edit e-mail readonly', await dlg(p).getByLabel(/^E-poçt/).evaluate((i) => [i.readOnly, i.value, getComputedStyle(i).backgroundColor]));
    await p.keyboard.press('Escape'); await wait(p, 300);
    show('F edit after Escape open', await dialogs(p));
  });

  await run('kassa', async () => {
    const p = await openUsers();
    // Double click a grant: one PUT
    await rowOf(p, 'Tural Quliyev').getByRole('button', { name: KASSA }).click(); await wait(p, 600);
    const k = p.getByRole('dialog', { name: 'Kassa icazəsi' });
    show('K Tural boxes', await k.locator('[role=group]').evaluateAll((gs) => gs.map((g) => g.getAttribute('aria-label'))));
    await resetCalls(p); await clearToasts(p);
    await k.getByRole('group', { name: 'Quba Bağı' }).getByRole('switch', { name: 'Pul verir' }).dblclick();
    show('K double click toasts', await toastAfter(p));
    await wait(p, 600);
    show('K double click PUTs', await calls(p, /^PUT .*cash-permission/));
    show('K switch after', await k.getByRole('group', { name: 'Quba Bağı' }).getByRole('switch', { name: 'Pul verir' }).getAttribute('aria-checked'));
    await p.keyboard.press('Escape'); await wait(p, 300);
    show('K after Escape open', await dialogs(p));
    show('K Tural summary', await rowOf(p, 'Tural Quliyev').locator('td').nth(4).innerText());
    // Deactivated user: a grant is refused
    await rowOf(p, 'Səbuhi Nəsirov').getByRole('button', { name: KASSA }).click(); await wait(p, 600);
    show('K Səbuhi modal', await p.getByRole('dialog', { name: 'Kassa icazəsi' }).evaluate((d) => d.innerText.split('\n').filter(Boolean)));
    await clearToasts(p);
    await p.getByRole('dialog', { name: 'Kassa icazəsi' }).getByRole('group', { name: 'Quba Bağı' }).getByRole('switch', { name: 'Pul verir' }).click();
    show('K Səbuhi grant toast', await toastAfter(p));
    await wait(p, 400);
    show('K Səbuhi switch after', await p.getByRole('dialog', { name: 'Kassa icazəsi' }).getByRole('group', { name: 'Quba Bağı' }).getByRole('switch', { name: 'Pul verir' }).getAttribute('aria-checked'));
    await clearToasts(p);
    await p.getByRole('dialog', { name: 'Kassa icazəsi' }).getByRole('switch', { name: 'Dövr kilidini idarə edir' }).click();
    show('K Səbuhi lock toast', await toastAfter(p));
    await wait(p, 400);
    await p.mouse.click(5, 5); await wait(p, 300);
    show('K after outside click open', await dialogs(p));
    show('K Səbuhi summary', await rowOf(p, 'Səbuhi Nəsirov').locator('td').nth(4).innerText());
    // Invited user
    await rowOf(p, 'Aysel Quliyeva').getByRole('button', { name: KASSA }).click(); await wait(p, 600);
    await clearToasts(p);
    await p.getByRole('dialog', { name: 'Kassa icazəsi' }).getByRole('group', { name: 'Quba Bağı' }).getByRole('switch', { name: 'Pul qəbul edir' }).click();
    show('K Aysel grant toast', await toastAfter(p));
    await p.getByRole('dialog', { name: 'Kassa icazəsi' }).getByRole('button', { name: 'Bağla' }).click(); await wait(p, 500);
    show('K Aysel summary', await rowOf(p, 'Aysel Quliyeva').locator('td').nth(4).innerText());
  });

  await run('signin', async () => {
    const p = await openUsers();
    await rowOf(p, 'Nigar Həsənova').getByRole('switch').click(); await wait(p, 400);
    await dlg(p).getByRole('button', { name: 'Deaktiv et' }).click(); await wait(p, 900);
    show('S Nigar switch', await rowOf(p, 'Nigar Həsənova').getByRole('switch').getAttribute('aria-checked'));
    if (width < 768) { await p.getByRole('button', { name: 'Menyunu aç' }).click(); await wait(p, 400); }
    await p.getByRole('button', { name: 'Çıxış' }).first().click(); await wait(p, 1200);
    show('S after logout url', new URL(p.url()).pathname);
    await p.getByLabel('E-poçt').fill('baxis@shoomla.az');
    await p.getByLabel('Parol').fill('demo1234');
    await clearToasts(p);
    await p.getByRole('button', { name: 'Daxil ol' }).click(); await wait(p, 1200);
    show('S url', new URL(p.url()).pathname);
    show('S alerts', await p.locator('[role=alert]').allInnerTexts());
    show('S page lines', await p.evaluate(() => document.body.innerText.split('\n').map((t) => t.trim()).filter((t) => /deaktiv|yanlış|düzgün deyil|bağlıdır|icazə/i.test(t))));
    show('S box style', await p.getByText(/deaktiv edilib/).first().evaluate((e) => { const c = getComputedStyle(e.closest('div') ?? e); return `${c.color}|${c.backgroundColor}|${c.borderTopColor}`; }).catch(() => 'no box'));
    // A wrong password for the same account: the generic text, not the deactivated one (3.1.4 q1).
    await p.getByLabel('Parol').fill('yanlis1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click(); await wait(p, 1200);
    show('S wrong password lines', await p.evaluate(() => document.body.innerText.split('\n').map((t) => t.trim()).filter((t) => /deaktiv|yanlış|düzgün deyil|bağlıdır/i.test(t))));
    show('S toasts', await toasts(p));
    show('S alive (no reload)', await p.evaluate(() => window.__calls !== undefined));
  });

  await run('roles', async () => {
    for (const email of ['aqronom@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az', 'sezonbaxis@shoomla.az', 'muhasib@shoomla.az', 'menecer@shoomla.az']) {
      const p = await start(browser, '/registry/users', width, email);
      await wait(p, 900);
      show(`R ${email}`, { url: new URL(p.url()).pathname, usersTable: await p.getByRole('table', { name: 'İstifadəçilər' }).count(), select: width < 768 ? await p.locator('#registry-section').evaluate((s) => [...s.options].map((o) => o.value)).catch(() => 'no select') : await p.locator('nav a[href="/registry/users"]').count() });
      await p.context().close();
    }
    for (const email of ['teskilat@shoomla.az', 'bos@shoomla.az', 'yeni@shoomla.az', 'sezon@shoomla.az']) {
      const p = await start(browser, '/registry/users', width, email);
      await table(p).waitFor({ timeout: 6000 }).catch(() => undefined);
      await wait(p, 400);
      const rows = await table(p).locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].slice(0, 5).map((td) => td.innerText.trim().replace(/\n+/g, ' / ')).join(' ¦ ')));
      show(`R ${email}`, { url: new URL(p.url()).pathname, rows, primary: await p.getByRole('button', { name: 'Yeni istifadəçi' }).count(), switches: await table(p).locator('[role=switch]').count() });
      if (email === 'yeni@shoomla.az' || email === 'sezon@shoomla.az') {
        await p.getByRole('button', { name: 'Yeni istifadəçi' }).click(); await wait(p, 400);
        await dlg(p).getByRole('checkbox', { name: 'Bütün bağlar' }).uncheck(); await wait(p, 200);
        show(`R ${email} form farms`, await dlg(p).getByRole('checkbox').evaluateAll((cs) => cs.map((c) => c.closest('label')?.innerText.trim())));
      }
      await p.context().close();
    }
  });

  await run('allfarms', async () => {
    const p = await openUsers();
    await pickFarm(p, 'Bütün bağlar'); await wait(p, 600);
    show('A rows role / scope', await table(p).locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].slice(0, 3).map((td) => td.innerText.trim().replace(/\n+/g, ' / ')).join(' ¦ '))));
    await rowOf(p, 'Rəşad Hüseynov').getByRole('button', { name: KASSA }).click(); await wait(p, 600);
    show('A kassa boxes (scope Quba)', await p.getByRole('dialog', { name: 'Kassa icazəsi' }).locator('[role=group]').evaluateAll((gs) => gs.map((g) => g.getAttribute('aria-label'))));
    await p.getByRole('dialog', { name: 'Kassa icazəsi' }).getByRole('button', { name: 'Bağla' }).click(); await wait(p, 300);
    await rowOf(p, 'Elşən Quliyev').getByRole('button', { name: 'qeydə bax' }).click(); await wait(p, 1200);
    show('A link url / farm', [new URL(p.url()).pathname + new URL(p.url()).search, await p.getByRole('button', { name: /Bağı|bağlar/ }).first().innerText()]);
    show('A link dialogs', await dialogs(p));
  });

  await run('staff', async () => {
    // The İşçilər kassa cell for the roles that read İşçilər and for «Bütün bağlar».
    for (const email of ['baxis@shoomla.az', 'teskilat@shoomla.az']) {
      const p = await start(browser, '/registry/staff', width, email);
      await wait(p, 900);
      show(`T ${email} kassa buttons / texts`, [await p.getByRole('button', { name: KASSA }).count(), await p.locator('main').innerText().then((t) => (t.match(/İcazə yoxdur|verir|qəbul edir/g) || []).length)]);
      await p.context().close();
    }
    const p = await start(browser, '/registry/staff', width, 'sahib@shoomla.az');
    await wait(p, 900);
    await pickFarm(p, 'Bütün bağlar'); await wait(p, 600);
    show('T sahib «Bütün bağlar» kassa buttons', await p.getByRole('button', { name: KASSA }).count());
  });
} finally {
  await browser.close();
}
