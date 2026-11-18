// Group RS slice RS1a (Registry «İşçilər» list), app side, MSW mock (Sahib, Quba Bağı unless named), to compare with
// rs1-proto.mjs parts list, detail, switch, delete, allfarms, roles, phone. Parts: list (sub-nav, header, banner,
// columns, cells and styles, sort, search), detail (hourly driver, daily driver, leaver), switch (off with the leave
// day, on), delete (warn, free), roles (Mühasib, Menecer, Baxış), allfarms, phone (390 cards). Writes stay in the mock
// of this browser context. A «RELOAD» line voids the run (the mock resets): write the output outside the repo first.
// Usage: node scripts/parity/s3-rs/rs1a-app.mjs [width=1280] [part=all]   (app dev server on :5173)
import {
  chromium, start, show, wait, toastAfter, clearToasts, dlg, rowByName, cardByName, lines, registryTab, pickFarm,
} from '../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const browser = await chromium.launch();
const phone = width < 768;

async function openStaff(email = 'sahib@shoomla.az') {
  const p = await start(browser, '/registry/customers', width, email);
  await registryTab(p, width, 'staff');
  return p;
}
const cells = (row) => row.locator('td').evaluateAll((tds) => tds.map((td) => td.innerText.trim().replace(/\n+/g, ' / ')));
const tableRows = (p) => p.locator('main table tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.trim().replace(/\n+/g, ' / ')).join(' ¦ ')));
const cards = (p) => p.locator('main ul[aria-label] > li').evaluateAll((lis) => lis.map((li) => { const r = li.getBoundingClientRect(); return `${li.innerText.trim().replace(/\n+/g, ' | ')} [${Math.round(r.width)}x${Math.round(r.height)} op ${getComputedStyle(li).opacity}]`; }));
const dialogInfo = (p) => dlg(p).evaluate((d) => { const r = d.getBoundingClientRect(); return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean), buttons: [...d.querySelectorAll('button')].map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')}${b.disabled ? ' (disabled)' : ''}`) }; });
async function closeDialog(p) { await p.keyboard.press('Escape'); await wait(p, 400); }
async function run(name, fn) {
  if (!on(name)) return;
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 300)); }
}
async function openDetail(p, name) {
  if (phone) await cardByName(p, name).locator('button').first().click();
  else await rowByName(p, name).locator('td').first().click();
  await wait(p, 600);
}

try {
  await run('list', async () => {
    const p = await openStaff();
    if (!phone) show('L sub-nav', await p.locator('nav').first().evaluate((n) => [...n.querySelectorAll('p, a')].map((e) => e.innerText.trim()).filter((t) => t && /Tərəf|İşçi|Kataloq|Müştəri|Torpaq|Təchiz|Məhsul/i.test(t)).slice(0, 8)));
    else show('L section select', await p.locator('#registry-section').evaluate((s) => [...s.options].map((o) => o.text)));
    show('L header', await lines(p, /^(İşçilər|Reyestr · \d+ qeyd|Yeni işçi)$/));
    show('L primary', await p.getByRole('button', { name: 'Yeni işçi' }).evaluate((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}|${c.backgroundColor}|${c.color}|${c.fontSize}/${c.fontWeight}`; }));
    show('L banner', await p.locator('main div').filter({ hasText: /^Adlı heyət/ }).last().evaluate((d) => { const c = getComputedStyle(d); return { text: d.innerText.trim(), bg: c.backgroundColor, border: c.borderTopColor, pad: c.padding, mb: c.marginBottom, font: getComputedStyle(d.lastElementChild).fontSize, color: getComputedStyle(d.lastElementChild).color }; }));
    if (phone) { show('L cards', await cards(p)); return; }
    show('L heads', await p.locator('main table thead th').evaluateAll((a) => a.map((th) => { const c = getComputedStyle(th); return `${th.innerText.trim()}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.padding}`; })));
    show('L rows', await tableRows(p));
    const r = rowByName(p, 'Elnur Məmmədov');
    show('L Elnur cells style', await r.locator('td').evaluateAll((tds) => tds.map((td) => { const c = getComputedStyle(td); const b = td.getBoundingClientRect(); return `${td.innerText.trim().replace(/\n+/g, ' / ')}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.cursor}|${c.padding}|${Math.round(b.width)}x${Math.round(b.height)}`; })));
    show('L Elnur switch', await r.getByRole('switch').evaluate((b) => { const c = getComputedStyle(b); return { title: b.title, bg: c.backgroundColor, w: b.offsetWidth, h: b.offsetHeight, radius: c.borderRadius }; }));
    show('L Elnur kassa', await r.locator('td').nth(5).locator('span').first().evaluate((s) => { const c = getComputedStyle(s); return `${s.innerText}|${c.fontSize}/${c.fontWeight}|${c.color}`; }));
    show('L Elnur pencil', await r.locator('td').nth(6).locator('button').evaluate((b) => { const c = getComputedStyle(b); const x = b.getBoundingClientRect(); return `${b.title}|${Math.round(x.width)}x${Math.round(x.height)}|${c.borderTopColor}|${c.borderRadius}`; }));
    await p.locator('main table th', { hasText: /^Ödəniş$/i }).first().click(); await wait(p, 300);
    show('L sort Ödəniş asc', (await tableRows(p)).map((row) => row.split(' ¦ ').slice(0, 3).join(' ¦ ')));
    await p.locator('main table th', { hasText: /^Ödəniş/i }).first().click(); await wait(p, 200);
    await p.locator('main table th', { hasText: /^Ödəniş/i }).first().click(); await wait(p, 200);
    const search = p.getByRole('searchbox', { name: 'Siyahıda axtar' });
    await search.fill('sürücü'); await wait(p, 300);
    show('L search «sürücü»', (await tableRows(p)).map((row) => row.split(' ¦ ')[0]));
    await search.fill(''); await wait(p, 300);
    await pickFarm(p, 'Şamaxı Bağı');
    show('L Şamaxı rows', await tableRows(p));
    show('L Nərmin status style', await rowByName(p, 'Nərmin Testova').locator('td').nth(4).locator('span').last().evaluate((s) => { const c = getComputedStyle(s); return `${s.innerText}|${c.color}|${c.fontWeight}|${c.whiteSpace}`; }));
    show('L Nərmin row opacity', await rowByName(p, 'Nərmin Testova').evaluate((tr) => getComputedStyle(tr).opacity));
    await search.fill('çıxıb'); await wait(p, 300);
    show('L search «çıxıb»', (await tableRows(p)).map((row) => row.split(' ¦ ')[0]));
  });

  await run('detail', async () => {
    const p = await openStaff();
    for (const name of ['Elşən Quliyev', 'Elnur Məmmədov', 'Kamran Əliyev']) {
      await openDetail(p, name);
      show(`D ${name}`, await dialogInfo(p));
      await closeDialog(p);
    }
    await pickFarm(p, 'Şamaxı Bağı');
    await openDetail(p, 'Nərmin Testova');
    show('D Nərmin Testova', await dialogInfo(p));
    await closeDialog(p);
  });

  await run('switch', async () => {
    if (phone) return;
    const p = await openStaff();
    await rowByName(p, 'Rauf Hüseynov').getByRole('switch').click(); await wait(p, 500);
    show('W off confirm', await dialogInfo(p));
    await dlg(p).locator('input[type=date]').fill('2099-01-01');
    await dlg(p).getByRole('button', { name: 'Deaktiv et' }).click(); await wait(p, 800);
    show('W future day', await dialogInfo(p));
    await dlg(p).locator('input[type=date]').fill('');
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Deaktiv et' }).click();
    show('W off toast', await toastAfter(p));
    await wait(p, 600);
    show('W off row', await cells(rowByName(p, 'Rauf Hüseynov')));
    show('W off row opacity / title', await rowByName(p, 'Rauf Hüseynov').evaluate((tr) => [getComputedStyle(tr).opacity, tr.querySelector('[role=switch]')?.title]));
    await clearToasts(p);
    await rowByName(p, 'Rauf Hüseynov').getByRole('switch').click();
    show('W on toast', await toastAfter(p));
    await wait(p, 600);
    show('W on row', await cells(rowByName(p, 'Rauf Hüseynov')));
  });

  await run('delete', async () => {
    const p = await openStaff();
    await openDetail(p, 'Elnur Məmmədov');
    await dlg(p).getByRole('button', { name: 'Sil' }).click(); await wait(p, 800);
    show('X warn dialog', await dialogInfo(p));
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Sil' }).click();
    show('X warn toast', await toastAfter(p));
    await wait(p, 600);
    show('X rows after', phone ? await cards(p) : await tableRows(p));
  });

  await run('roles', async () => {
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az']) {
      const p = await openStaff(email);
      show(`R ${email} header`, await lines(p, /^(Yeni işçi|Bu modulda rolunuz yalnız baxışdır.*)$/));
      if (!phone) show(`R ${email} heads`, await p.locator('main table thead th').evaluateAll((a) => a.map((th) => th.innerText.trim())));
      await openDetail(p, 'Elşən Quliyev');
      show(`R ${email} detail`, await dialogInfo(p));
      await p.context().close();
    }
  });

  await run('allfarms', async () => {
    const p = await openStaff();
    await pickFarm(p, 'Bütün bağlar');
    show('A header', await lines(p, /^(İşçilər|Reyestr · \d+ qeyd|Yeni işçi|Bütün bağlar — yalnız baxış.*)$/));
    show('A rows', phone ? await cards(p) : await tableRows(p));
    if (!phone) show('A switches / pencils', [await p.locator('main table [role=switch]').count(), await p.locator('main table button[title="Redaktə et"]').count()]);
  });

  await run('phone', async () => {
    if (!phone) return;
    const p = await openStaff();
    show('P cards', await cards(p));
    show('P sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth));
    await openDetail(p, 'Elnur Məmmədov');
    show('P detail', await dialogInfo(p));
  });
} finally {
  await browser.close();
}
