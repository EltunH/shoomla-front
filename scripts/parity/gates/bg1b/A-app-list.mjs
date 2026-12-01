// Gate BG1b checker A: Registry «İşçilər» list (RS1a), app side, MSW mock, Sahib on Quba Bağı unless named.
// Parts: list (sub-nav, header, banner, columns, cells, styles, sort, search, hover), detail (every person, Escape /
// outside), switch (confirm, leave day edges, double click requests, on), delete (warn, blocked, free, double click
// requests, Escape), phone (390 cards, detail, edit, no sideways scroll).
// A «RELOAD» line voids the run (mock reset): write the output outside the repo, copy it into out/ afterwards.
// Usage: node scripts/parity/gates/bg1b/A-app-list.mjs [width=1280] [part=all]
import {
  start, show, wait, toastAfter, clearToasts, dlg, rowByName, cardByName, lines, registryTab, pickFarm, toasts,
} from '../../s3-rc/rcx-lib.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part.split(',').includes(name);
const phone = width < 768;
const browser = await launchLocked();

function countWrites(p) {
  const log = [];
  p.on('request', (r) => { if (/\/v1\/employees/.test(r.url()) && r.method() !== 'GET') log.push(`${r.method()} ${r.url().replace(/^.*\/v1/, '')}`); });
  return log;
}
async function openStaff(email = 'sahib@shoomla.az') {
  const p = await start(browser, '/registry/customers', width, email);
  await registryTab(p, width, 'staff');
  return p;
}
const tableRows = (p) => p.locator('main table tbody tr').evaluateAll((trs) => trs.map((tr) => `${[...tr.querySelectorAll('td')].map((td) => td.innerText.trim().replace(/\n+/g, ' / ')).join(' ¦ ')} [op ${getComputedStyle(tr).opacity}]`));
const cards = (p) => p.locator('main ul[aria-label] > li').evaluateAll((lis) => lis.map((li) => { const r = li.getBoundingClientRect(); return `${li.innerText.trim().replace(/\n+/g, ' | ')} [${Math.round(r.width)}x${Math.round(r.height)} op ${getComputedStyle(li).opacity}]`; }));
const dialogInfo = (p) => dlg(p).evaluate((d) => { const r = d.getBoundingClientRect(); return { box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean), buttons: [...d.querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); const x = b.getBoundingClientRect(); return `${b.innerText.trim() || b.getAttribute('aria-label')}|${c.backgroundColor}|${c.color}|${c.cursor}|${Math.round(x.width)}x${Math.round(x.height)}${b.disabled ? '|disabled' : ''}`; }) }; }).catch(() => null);
const dialogCount = (p) => p.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').count();
/** Closes every open dialog (bounded): Escape, then «Ləğv et» / «Bağla». */
async function closeAll(p) {
  for (let i = 0; i < 6 && (await dialogCount(p)); i += 1) {
    if (i < 2) await p.keyboard.press('Escape');
    else await dlg(p).getByRole('button', { name: /^(Ləğv et|Bağla)$/ }).first().click({ timeout: 2000 }).catch(() => {});
    await wait(p, 300);
  }
}
async function run(name, fn) {
  if (!on(name)) return;
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 400)); }
}
async function openDetail(p, name) {
  if (phone) await cardByName(p, name).locator('button').first().click();
  else await rowByName(p, name).locator('td').nth(1).click();
  await wait(p, 600);
}

try {
  await run('list', async () => {
    const p = await openStaff();
    if (!phone) show('L sub-nav', await p.evaluate(() => [...document.querySelectorAll('aside nav a, aside nav p, aside nav h2, aside nav h3, aside nav div, aside nav span')].filter((e) => e.children.length === 0 && e.innerText.trim()).map((e) => e.innerText.trim()).filter((t, i, a) => a.indexOf(t) === i).slice(0, 40)));
    else show('L section select', await p.locator('#registry-section').evaluate((s) => [...s.options].map((o) => o.text)));
    show('L url', p.url());
    show('L header', await lines(p, /^(İşçilər|Reyestr · \d+ qeyd|Yeni işçi|İmport|İxrac)$/));
    show('L primary', await p.getByRole('button', { name: 'Yeni işçi' }).evaluate((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}|${c.backgroundColor}|${c.color}|${c.fontSize}/${c.fontWeight}`; }));
    show('L banner', await p.locator('main div').filter({ hasText: /^Adlı heyət/ }).last().evaluate((d) => { const c = getComputedStyle(d); return { text: d.innerText.trim(), bold: [...d.querySelectorAll('b, strong')].map((b) => b.innerText), bg: c.backgroundColor, border: c.borderTopColor, pad: c.padding, mb: c.marginBottom, font: getComputedStyle(d.lastElementChild ?? d).fontSize, color: getComputedStyle(d.lastElementChild ?? d).color }; }));
    show('L search box', await p.locator('main').getByRole('searchbox').first().evaluate((i) => { const r = i.getBoundingClientRect(); return `${i.placeholder}|${Math.round(r.width)}x${Math.round(r.height)}`; }));
    if (phone) { show('L cards', await cards(p)); show('L sideways', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)); return; }
    show('L heads', await p.locator('main table thead th').evaluateAll((a) => a.map((th) => { const c = getComputedStyle(th); const r = th.getBoundingClientRect(); return `${th.innerText.trim()}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.padding}|${c.cursor}|h${Math.round(r.height)}`; })));
    show('L rows', await tableRows(p));
    const r = rowByName(p, 'Rauf Hüseynov');
    show('L Rauf cells', await r.locator('td').evaluateAll((tds) => tds.map((td) => { const c = getComputedStyle(td); const b = td.getBoundingClientRect(); return `${td.innerText.trim().replace(/\n+/g, ' / ')}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.cursor}|${c.padding}|${Math.round(b.width)}x${Math.round(b.height)}`; })));
    show('L Rauf switch', await r.getByRole('switch').evaluate((b) => { const c = getComputedStyle(b); const k = b.querySelector('span'); return { title: b.title, aria: b.getAttribute('aria-label'), bg: c.backgroundColor, w: b.offsetWidth, h: b.offsetHeight, radius: c.borderRadius, knob: k ? `${k.offsetWidth}x${k.offsetHeight} ${getComputedStyle(k).boxShadow}` : null }; }));
    show('L Rauf kassa', await r.locator('td').nth(5).locator('button, span').first().evaluate((s) => { const c = getComputedStyle(s); const x = s.getBoundingClientRect(); return `${s.tagName}|${s.innerText}|${s.title}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.textDecorationLine}|${c.padding}|${c.minHeight}|${c.cursor}|${Math.round(x.width)}x${Math.round(x.height)}`; }));
    show('L Elnur kassa (none)', await rowByName(p, 'Elnur Məmmədov').locator('td').nth(5).locator('button, span').first().evaluate((s) => { const c = getComputedStyle(s); return `${s.tagName}|${s.innerText}|${c.color}`; }));
    show('L Rauf pencil', await r.locator('td').nth(6).locator('button').evaluate((b) => { const c = getComputedStyle(b); const x = b.getBoundingClientRect(); return `${b.title}|${Math.round(x.width)}x${Math.round(x.height)}|${c.borderTopColor}|${c.borderRadius}|${c.backgroundColor}`; }));
    await r.locator('td').first().hover(); await wait(p, 200);
    show('L Rauf row hover bg', await r.evaluate((tr) => [getComputedStyle(tr).backgroundColor, getComputedStyle(tr.querySelector('td')).backgroundColor]));
    for (const dir of ['asc', 'desc']) {
      await p.locator('main table th', { hasText: /^Ödəniş( [↑↓▲▼])?$/i }).first().click(); await wait(p, 300);
      show(`L head after click ${dir}`, await p.locator('main table th').nth(2).innerText());
      show(`L sort Ödəniş ${dir}`, (await tableRows(p)).map((row) => row.split(' ¦ ').slice(0, 3).join(' ¦ ')));
    }
    await p.locator('main table th').nth(2).click(); await wait(p, 200);
    show('L head after third click', await p.locator('main table th').nth(2).innerText());
    const search = p.locator('main').getByRole('searchbox').first();
    for (const q of ['sürücü', 'çıxıb', 'zzz', '  ', 'QUBA']) {
      await search.fill(q); await wait(p, 300);
      show(`L search «${q}»`, [(await tableRows(p)).map((row) => row.split(' ¦ ')[0]), await lines(p, /tapılmadı|qeyd yoxdur|Heç nə/i)]);
    }
    await search.fill('sürücü');
    await pickFarm(p, 'Şamaxı Bağı');
    show('L Şamaxı with query «sürücü» kept', [await search.inputValue(), (await tableRows(p)).map((row) => row.split(' ¦ ')[0])]);
    await search.fill(''); await wait(p, 300);
    show('L Şamaxı rows', await tableRows(p));
    show('L Nərmin status cell', await rowByName(p, 'Nərmin Testova').locator('td').nth(4).evaluate((td) => [...td.querySelectorAll('*')].filter((e) => e.children.length === 0 || e.getAttribute('role') === 'switch').map((e) => { const c = getComputedStyle(e); return `${e.tagName}|${e.getAttribute('role') ?? ''}|${e.innerText ?? ''}|${c.color}|${c.fontWeight}|${c.whiteSpace}|${e.title ?? ''}`; })));
    await pickFarm(p, 'Test Bağı').catch(() => show('L Test Bağı', 'not in switcher'));
    show('L empty orchard', [await lines(p, /^(Reyestr · \d+ qeyd)$/), await tableRows(p), await lines(p, /yoxdur|boşdur|Hələ/i)]);
  });

  await run('detail', async () => {
    const p = await openStaff();
    for (const name of ['Elşən Quliyev', 'Elnur Məmmədov', 'Kamran Əliyev']) {
      await openDetail(p, name);
      show(`D ${name}`, await dialogInfo(p));
      await p.keyboard.press('Escape'); await wait(p, 400);
      show(`D ${name} after Escape dialogs`, await dialogCount(p));
    }
    await openDetail(p, 'Rauf Hüseynov');
    await p.mouse.click(5, 450); await wait(p, 400);
    show('D outside click dialogs', await dialogCount(p));
    if (await dialogCount(p)) { await p.keyboard.press('Escape'); await wait(p, 300); }
    await openDetail(p, 'Rauf Hüseynov');
    await dlg(p).getByRole('button', { name: 'Redaktə et' }).click(); await wait(p, 600);
    show('D → edit', await dialogInfo(p));
    await p.keyboard.press('Escape'); await wait(p, 400);
    await pickFarm(p, 'Şamaxı Bağı');
    for (const name of ['Nərmin Testova', 'Tural Həsənov']) {
      await openDetail(p, name);
      show(`D ${name}`, await dialogInfo(p));
      await p.keyboard.press('Escape'); await wait(p, 400);
    }
  });

  await run('switch', async () => {
    if (phone) return;
    const p = await openStaff();
    const writes = countWrites(p);
    const sw = () => rowByName(p, 'Rauf Hüseynov').getByRole('switch');
    await sw().dblclick(); await wait(p, 600);
    show('W dblclick off → dialogs / writes', [await dialogCount(p), [...writes]]);
    show('W confirm', await dialogInfo(p));
    show('W date field', await dlg(p).locator('input[type=date]').evaluate((i) => `${i.value}|max=${i.max}|min=${i.min}`));
    await p.keyboard.press('Escape'); await wait(p, 400);
    show('W Escape → dialogs / switch', [await dialogCount(p), await sw().getAttribute('aria-checked')]);
    await sw().click(); await wait(p, 500);
    await dlg(p).locator('input[type=date]').fill('2099-01-01');
    await dlg(p).getByRole('button', { name: 'Deaktiv et' }).click(); await wait(p, 800);
    show('W future day', [await dialogInfo(p), [...writes]]);
    await dlg(p).locator('input[type=date]').fill('2020-01-01');
    await dlg(p).getByRole('button', { name: 'Deaktiv et' }).click(); await wait(p, 800);
    show('W before hire day 2020-01-01', [(await dialogInfo(p))?.text ?? 'closed', [...writes]]);
    if (await dialogCount(p)) {
      await dlg(p).locator('input[type=date]').fill('');
      await clearToasts(p);
      writes.length = 0;
      await dlg(p).getByRole('button', { name: 'Deaktiv et' }).dblclick();
      show('W off toast', await toastAfter(p));
      await wait(p, 700);
      show('W off writes on dblclick', [...writes]);
    }
    show('W off row', (await tableRows(p)).filter((r) => r.startsWith('Rauf')));
    show('W off title', await sw().getAttribute('title'));
    await clearToasts(p);
    writes.length = 0;
    await sw().dblclick(); await wait(p, 900);
    show('W on dblclick toast / writes / dialogs', [await toasts(p), [...writes], await dialogCount(p)]);
    show('W on row', (await tableRows(p)).filter((r) => r.startsWith('Rauf')));
  });

  await run('delete', async () => {
    const p = await openStaff();
    const writes = countWrites(p);
    for (const name of ['Elşən Quliyev', 'Rauf Hüseynov', 'Kamran Əliyev']) {
      await openDetail(p, name);
      const del = dlg(p).getByRole('button', { name: 'Sil', exact: true });
      if (!(await del.count())) { show(`X ${name}`, 'no Sil'); await p.keyboard.press('Escape'); continue; }
      await del.click(); await wait(p, 900);
      show(`X ${name} impact`, await dialogInfo(p));
      await p.keyboard.press('Escape'); await wait(p, 400);
      show(`X ${name} after Escape dialogs`, [await dialogCount(p), (await dialogInfo(p))?.text?.[0]]);
      await p.mouse.click(5, 450); await wait(p, 400);
      show(`X ${name} after outside click`, [await dialogCount(p), (await dialogInfo(p))?.text?.[0]]);
      await closeAll(p);
    }
    await pickFarm(p, 'Şamaxı Bağı');
    for (const name of ['Vasif Məmmədov', 'Nərmin Testova']) {
      await openDetail(p, name);
      show(`X ${name} detail balance`, (await dialogInfo(p))?.text.slice(-6));
      await dlg(p).getByRole('button', { name: 'Sil', exact: true }).click(); await wait(p, 900);
      show(`X ${name} impact`, await dialogInfo(p));
      await closeAll(p);
    }
    // A free new person: create, then delete with a double click.
    await pickFarm(p, 'Quba Bağı');
    await p.getByRole('button', { name: 'Yeni işçi' }).click(); await wait(p, 500);
    await dlg(p).getByLabel(/^Ad\b/).fill('QA-G'); await dlg(p).getByLabel(/^Soyad/).fill('Silinən');
    await dlg(p).getByLabel(/^Aylıq maaş/).fill('500'); await dlg(p).getByLabel(/^Ödəniş günləri/).fill('5');
    await dlg(p).getByRole('button', { name: 'Əlavə et' }).click(); await wait(p, 900);
    await openDetail(p, 'QA-G Silinən');
    show('X new detail', (await dialogInfo(p))?.text);
    await dlg(p).getByRole('button', { name: 'Sil', exact: true }).click(); await wait(p, 900);
    show('X new impact', await dialogInfo(p));
    writes.length = 0;
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Sil', exact: true }).dblclick();
    show('X new toast', await toastAfter(p));
    await wait(p, 700);
    show('X new writes', [...writes]);
    show('X rows after', (await tableRows(p)).map((r) => r.split(' ¦ ')[0]));
  });

  await run('phone', async () => {
    if (!phone) return;
    const p = await openStaff();
    show('P cards', await cards(p));
    show('P card 1 inner', await p.locator('main ul[aria-label] > li').first().evaluate((li) => [...li.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.innerText?.trim()).map((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${e.tagName}|${e.innerText.trim()}|${c.fontSize}/${c.fontWeight}|${c.color}|${Math.round(r.width)}x${Math.round(r.height)}`; })));
    show('P card buttons', await p.locator('main ul[aria-label] > li').first().locator('button, [role=switch]').evaluateAll((a) => a.map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim() || b.getAttribute('aria-label')}|${b.getAttribute('role') ?? b.tagName}|${Math.round(r.width)}x${Math.round(r.height)}`; })));
    show('P primary', await p.getByRole('button', { name: 'Yeni işçi' }).evaluate((b) => { const r = b.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }));
    show('P sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth));
    await openDetail(p, 'Elnur Məmmədov');
    show('P detail', await dialogInfo(p));
    await p.keyboard.press('Escape'); await wait(p, 400);
    await cardByName(p, 'Elnur Məmmədov').getByRole('button', { name: 'Redaktə', exact: true }).click(); await wait(p, 600);
    show('P edit', await dialogInfo(p));
    show('P edit inputs', await dlg(p).locator('input:visible, select:visible').evaluateAll((a) => a.map((i) => Math.round(i.getBoundingClientRect().width))));
    show('P edit scroll', await dlg(p).evaluate((d) => [d.scrollHeight, d.clientHeight, getComputedStyle(d).overflowY]));
    await p.keyboard.press('Escape'); await wait(p, 400);
    await pickFarm(p, 'Şamaxı Bağı');
    show('P Şamaxı cards', await cards(p));
    await pickFarm(p, 'Bütün bağlar');
    show('P all-farms cards', await cards(p));
  });
} finally {
  await browser.close();
}
