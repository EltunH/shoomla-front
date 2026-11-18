// Group RS slice RS3a step 2 (Registry «Sistem girişi & Rollar», users half), app side, MSW mock (Sahib, Quba Bağı unless
// named), to compare with rs3-proto.mjs parts users, userform, switch, link, kassa, readonly, allfarms, scroll. Parts:
// users (nav, header, banner, card, heads, cells and styles, footer), form (create gate, e-mail and name errors, a
// valid create, edit and its actions), switch (off with the confirm, on), kassa (Sahib row, a «Bütün bağlar» user with
// the lock box), link («qeydə bax»), roles (Mühasib: no item, URL redirect), allfarms, phone (390: the table scrolls in
// the card, the page does not). Writes stay in the mock of this browser context.
// Usage: node scripts/parity/s3-rs/rs3a-users-app.mjs [width=1280] [part=all]   (app dev server on :5173)
import {
  chromium, start, show, wait, toastAfter, clearToasts, dlg, lines, pickFarm,
} from '../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const browser = await chromium.launch();
const phone = width < 768;
const KASSA = 'Kassa icazəsi — kim pul verə / qəbul edə bilər';

async function openUsers(email = 'sahib@shoomla.az') {
  const p = await start(browser, '/registry/users', width, email);
  await p.getByRole('table', { name: 'İstifadəçilər' }).waitFor({ timeout: 8000 }).catch(() => undefined);
  await wait(p, 400);
  return p;
}
const table = (p) => p.getByRole('table', { name: 'İstifadəçilər' });
const rowOf = (p, name) => table(p).locator('tbody tr').filter({ has: p.locator('td:first-child p', { hasText: new RegExp(`^${name}$`) }) }).first();
const rowsText = (p) => table(p).locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.trim().replace(/\n+/g, ' / ')).join(' ¦ ')));
const dialogInfo = (p) => dlg(p).evaluate((d) => { const r = d.getBoundingClientRect(); return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean), fields: [...d.querySelectorAll('input, select, textarea')].map((f) => `${f.tagName.toLowerCase()}${f.type ? `:${f.type}` : ''}=${f.tagName === 'SELECT' ? [...f.options].map((o) => o.text).join('/') : (f.type === 'checkbox' ? f.checked : f.value)}${f.readOnly ? ' (readonly)' : ''}${f.maxLength > 0 ? ` max ${f.maxLength}` : ''}`), buttons: [...d.querySelectorAll('button')].map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')}${b.disabled ? ' (disabled)' : ''}`) }; });
async function run(name, fn) {
  if (!on(name)) return;
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 300)); }
}
const style = (loc) => loc.evaluate((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${e.innerText.trim().replace(/\n+/g, ' / ')}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.backgroundColor}|${c.padding}|${c.borderRadius}|${Math.round(r.width)}x${Math.round(r.height)}`; });

try {
  await run('users', async () => {
    const p = await openUsers();
    if (!phone) show('U nav', await p.locator('nav').first().evaluate((n) => [...n.querySelectorAll('p, a')].map((e) => e.innerText.trim()).filter((t) => /Tərəf|İşçi|Kataloq|Sistem|Maliyyə kat/i.test(t))));
    else show('U section select', await p.locator('#registry-section').evaluate((s) => [...s.options].map((o) => o.text).slice(-3)));
    show('U header', await lines(p, /^(Sistem girişi & Rollar|Reyestr · Sistem|Yeni istifadəçi)$/));
    show('U search boxes in main', await p.locator('main [role=searchbox], main input[type=search]').count());
    show('U banner', await p.locator('main').getByText(/^Proqrama girənlər/).first().evaluate((s) => { const d = s.closest('div'); const c = getComputedStyle(d); return { text: d.innerText.trim(), bg: c.backgroundColor, border: c.borderTopColor, font: getComputedStyle(s).fontSize }; }));
    show('U card head', await style(p.locator('main h2', { hasText: 'İstifadəçilər' })));
    show('U heads', await table(p).locator('thead th').evaluateAll((a) => a.map((th) => { const c = getComputedStyle(th); return `${th.innerText.trim()}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.padding}`; })));
    show('U rows', await rowsText(p));
    show('U table / card width', await table(p).evaluate((t) => [t.getBoundingClientRect().width, t.parentElement.clientWidth, t.parentElement.scrollWidth, document.documentElement.scrollWidth, window.innerWidth]));
    show('U row height', await rowOf(p, 'Tural Quliyev').evaluate((tr) => Math.round(tr.getBoundingClientRect().height)));
    show('U avatar', await style(rowOf(p, 'Elçin Şəfa').locator('td').first().locator('span').first()));
    show('U note', await style(rowOf(p, 'Elşən Quliyev').locator('td').first().locator('span').last()));
    show('U role pill', await style(rowOf(p, 'Elçin Şəfa').locator('td').nth(1).locator('span')));
    show('U own badge', await style(rowOf(p, 'Elçin Şəfa').locator('td').nth(3).locator('span').first()));
    show('U switch Tural', await rowOf(p, 'Tural Quliyev').getByRole('switch').evaluate((b) => { const c = getComputedStyle(b); return `${b.title}|${c.backgroundColor}|${b.offsetWidth}x${b.offsetHeight}`; }));
    show('U switch Səbuhi', await rowOf(p, 'Səbuhi Nəsirov').getByRole('switch').evaluate((b) => { const c = getComputedStyle(b); return `${b.title}|${c.backgroundColor}|${b.getAttribute('aria-checked')}`; }));
    show('U Səbuhi row opacity', await rowOf(p, 'Səbuhi Nəsirov').evaluate((tr) => getComputedStyle(tr).opacity));
    show('U kassa owner', await style(rowOf(p, 'Elçin Şəfa').getByRole('button', { name: KASSA })));
    show('U kassa none', await style(rowOf(p, 'Səbuhi Nəsirov').getByRole('button', { name: KASSA })));
    show('U link', await style(rowOf(p, 'Elşən Quliyev').getByRole('button', { name: 'qeydə bax' })));
    show('U dash', await style(rowOf(p, 'Tural Quliyev').locator('td').nth(5).locator('span')));
    show('U pencil', await rowOf(p, 'Tural Quliyev').locator('td').last().locator('button').evaluate((b) => { const r = b.getBoundingClientRect(); return `${b.title}|${b.getAttribute('aria-label')}|${Math.round(r.width)}x${Math.round(r.height)}`; }));
    show('U own pencil count', await rowOf(p, 'Elçin Şəfa').locator('td').last().locator('button').count());
    show('U footer', await style(p.locator('main p', { hasText: /^Rollar sabitdir/ })));
  });

  await run('form', async () => {
    const p = await openUsers();
    await p.getByRole('button', { name: 'Yeni istifadəçi' }).click(); await wait(p, 500);
    show('F create', await dialogInfo(p));
    show('F focus', await p.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.id || document.activeElement?.tagName));
    const d = dlg(p);
    const save = d.getByRole('button', { name: 'Əlavə et' });
    await d.getByLabel(/^Ad Soyad/).fill(' Q '); await d.getByLabel(/^E-poçt/).fill('qa');
    show('F gate «Q» / qa / no role', await save.isDisabled());
    await d.getByLabel(/^Ad Soyad/).fill('QA'); show('F gate «QA» / qa / no role', await save.isDisabled());
    await d.getByLabel(/^Rol/).selectOption('VIEWER'); show('F gate «QA» / qa / Baxış', await save.isDisabled());
    for (const email of ['qamap', '@x.az', 'a@', 'ab@c']) {
      await d.getByLabel(/^E-poçt/).fill(email); await save.click(); await wait(p, 300);
      show(`F e-mail «${email}»`, await lines(p, /E-poçt düzgün deyil|Bu e-poçtla/, 'dialog'));
    }
    for (const email of [' SAHIB@shoomla.az ', 'yeni@shoomla.az']) {
      await d.getByLabel(/^E-poçt/).fill(email); await save.click(); await wait(p, 600);
      show(`F e-mail «${email}»`, await lines(p, /E-poçt düzgün deyil|Bu e-poçtla/, 'dialog'));
    }
    await d.getByLabel(/^E-poçt/).fill('qamap@shoomla.az');
    for (const name of ['zaur eliyev', 'ELÇİN ŞƏFA']) {
      await d.getByLabel(/^Ad Soyad/).fill(name); await save.click(); await wait(p, 600);
      show(`F name «${name}»`, await lines(p, /Bu adda istifadəçi/, 'dialog'));
    }
    await d.getByLabel(/^Ad Soyad/).fill('QA Map İstifadəçi');
    await d.getByRole('checkbox', { name: 'Bütün bağlar' }).uncheck();
    show('F scope off → save disabled', await save.isDisabled());
    await d.getByRole('checkbox', { name: 'Şamaxı Bağı' }).check();
    await clearToasts(p);
    await save.dblclick();
    show('F create toast', await toastAfter(p));
    await wait(p, 800);
    show('F row', await rowOf(p, 'QA Map İstifadəçi').evaluate((tr) => tr.innerText.replace(/\n+/g, ' / ')));
    show('F row count', await table(p).locator('tbody tr').count());
    await rowOf(p, 'Elşən Quliyev').locator('td').last().locator('button').click(); await wait(p, 500);
    show('F edit locked', await dialogInfo(p));
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Kilidi aç' }).click();
    show('F unlock toast', await toastAfter(p));
    await wait(p, 500);
    show('F edit after unlock', (await dialogInfo(p)).buttons);
    await dlg(p).getByRole('button', { name: 'Ləğv et' }).click(); await wait(p, 300);
    await rowOf(p, 'Aysel Quliyeva').locator('td').last().locator('button').click(); await wait(p, 500);
    show('F edit invited buttons', (await dialogInfo(p)).buttons);
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Dəvəti yenidən göndər' }).click();
    show('F resend toast', await toastAfter(p));
    await dlg(p).getByRole('button', { name: 'Ləğv et' }).click(); await wait(p, 300);
    await rowOf(p, 'Tural Quliyev').locator('td').last().locator('button').click(); await wait(p, 500);
    await dlg(p).getByLabel(/^Ad Soyad/).fill('Zaur Əliyev');
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 600);
    show('F edit rename clash', await lines(p, /Bu adda istifadəçi/, 'dialog'));
    await dlg(p).getByLabel(/^Ad Soyad/).fill('Tural Quliyev');
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click();
    show('F edit save toast', await toastAfter(p));
  });

  await run('switch', async () => {
    const p = await openUsers();
    await rowOf(p, 'Tural Quliyev').getByRole('switch').click(); await wait(p, 500);
    show('S off confirm', await dialogInfo(p));
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Deaktiv et' }).click();
    show('S off toast', await toastAfter(p));
    await wait(p, 600);
    show('S off row', await rowOf(p, 'Tural Quliyev').evaluate((tr) => [tr.innerText.replace(/\n+/g, ' / '), tr.querySelector('[role=switch]')?.title, getComputedStyle(tr).opacity]));
    await clearToasts(p);
    await rowOf(p, 'Tural Quliyev').getByRole('switch').dblclick();
    await wait(p, 1200);
    show('S on (double click) toasts', await p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').filter(Boolean)));
    show('S on row', await rowOf(p, 'Tural Quliyev').getByRole('switch').getAttribute('aria-checked'));
  });

  await run('kassa', async () => {
    const p = await openUsers();
    await clearToasts(p);
    await rowOf(p, 'Elçin Şəfa').getByRole('button', { name: KASSA }).click();
    show('K Sahib row toast', await toastAfter(p));
    show('K Sahib row dialogs', await p.locator('[role=dialog]').count());
    await rowOf(p, 'Leyla Məmmədova').getByRole('button', { name: KASSA }).click(); await wait(p, 500);
    const k = p.getByRole('dialog', { name: 'Kassa icazəsi' });
    show('K Leyla modal', await k.evaluate((d) => { const r = d.getBoundingClientRect(); return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean), switches: [...d.querySelectorAll('[role=switch]')].map((s) => `${s.closest('[role=group]')?.getAttribute('aria-label') ?? '-'}:${s.getAttribute('aria-label')}=${s.getAttribute('aria-checked')}`) }; }));
    show('K lock box style', await k.locator('div', { hasText: /^Dövr kilidini idarə edir/ }).last().evaluate((d) => { const c = getComputedStyle(d); return `${c.backgroundColor}|${c.borderTopColor}|${c.borderRadius}`; }));
    await clearToasts(p);
    await k.getByRole('group', { name: 'Şamaxı Bağı' }).getByRole('switch', { name: 'Pul verir' }).click();
    show('K grant Şamaxı OUT', await toastAfter(p));
    await clearToasts(p);
    await k.getByRole('switch', { name: 'Dövr kilidini idarə edir' }).click();
    show('K lock grant', await toastAfter(p));
    await wait(p, 600);
    await k.getByRole('switch', { name: 'Dövr kilidini idarə edir' }).click(); await wait(p, 400);
    show('K lock revoke confirm', await dlg(p).evaluate((d) => d.innerText.split('\n').filter(Boolean)));
    await dlg(p).getByRole('button', { name: 'Ləğv et' }).click(); await wait(p, 300);
    await k.getByRole('button', { name: 'Bağla' }).click(); await wait(p, 500);
    show('K Leyla summary after', await rowOf(p, 'Leyla Məmmədova').locator('td').nth(4).innerText());
  });

  await run('link', async () => {
    const p = await openUsers();
    await rowOf(p, 'Elşən Quliyev').getByRole('button', { name: 'qeydə bax' }).click(); await wait(p, 1200);
    show('L url', new URL(p.url()).pathname + new URL(p.url()).search);
    show('L heading', await lines(p, /^İşçilər$/));
    show('L detail', await dialogInfo(p));
  });

  await run('roles', async () => {
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az']) {
      const p = await start(browser, '/registry/users', width, email);
      await wait(p, 1200);
      show(`R ${email} url`, new URL(p.url()).pathname);
      show(`R ${email} nav item`, phone ? await p.locator('#registry-section').evaluate((s) => [...s.options].map((o) => o.value).includes('users')) : await p.getByRole('link', { name: 'Sistem girişi & Rollar' }).count());
      await p.context().close();
    }
  });

  await run('allfarms', async () => {
    const p = await openUsers();
    await pickFarm(p, 'Bütün bağlar'); await wait(p, 600);
    show('A rows', (await rowsText(p)).length);
    show('A primary / switches', [await p.getByRole('button', { name: 'Yeni istifadəçi' }).count(), await table(p).locator('[role=switch]').count()]);
    show('A banners', await lines(p, /^Bütün bağlar — yalnız baxış/));
  });

  await run('phone', async () => {
    if (!phone) return;
    const p = await openUsers();
    show('P table scroll', await table(p).evaluate((t) => ({ client: t.parentElement.clientWidth, scroll: t.parentElement.scrollWidth, overflow: getComputedStyle(t.parentElement).overflowX, page: [document.documentElement.scrollWidth, window.innerWidth] })));
    await rowOf(p, 'Leyla Məmmədova').getByRole('button', { name: KASSA }).scrollIntoViewIfNeeded();
    await rowOf(p, 'Leyla Məmmədova').getByRole('button', { name: KASSA }).click(); await wait(p, 500);
    show('P kassa modal box', await p.getByRole('dialog', { name: 'Kassa icazəsi' }).evaluate((d) => { const r = d.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`; }));
    await p.getByRole('dialog', { name: 'Kassa icazəsi' }).getByRole('button', { name: 'Bağla' }).click(); await wait(p, 300);
    await rowOf(p, 'Tural Quliyev').getByRole('switch').scrollIntoViewIfNeeded();
    await rowOf(p, 'Tural Quliyev').getByRole('switch').click(); await wait(p, 400);
    show('P switch confirm', (await dialogInfo(p)).box);
    await dlg(p).getByRole('button', { name: 'Ləğv et' }).click(); await wait(p, 300);
    await rowOf(p, 'Tural Quliyev').locator('td').last().locator('button').scrollIntoViewIfNeeded();
    await rowOf(p, 'Tural Quliyev').locator('td').last().locator('button').click(); await wait(p, 500);
    show('P edit form', (await dialogInfo(p)).box);
  });
} finally {
  await browser.close();
}
