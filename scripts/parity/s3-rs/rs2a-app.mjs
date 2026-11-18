// Group RS slice RS2a (Registry «Günəmuzd kateqoriyaları» list), app side, MSW mock (Sahib, Quba Bağı unless named), to
// compare with rs2-proto.mjs parts list, detail, switch, delete, allfarms, roles, phone. Parts: list (sub-nav, header,
// banner, columns, cells and styles, search), detail, switch (off with the confirm, on, the crew picker), delete (free,
// warn, blocked), roles (Mühasib, Menecer, Baxış), allfarms, phone (390 cards). Writes stay in the mock of this browser
// context. Write the output outside the repo first.
// Usage: node scripts/parity/s3-rs/rs2a-app.mjs [width=1280] [part=all]   (app dev server on :5173)
import {
  chromium, start, show, wait, toastAfter, clearToasts, dlg, rowByName, cardByName, lines, registryTab, pickFarm,
} from '../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const browser = await chromium.launch();
const phone = width < 768;

async function openWorkers(email = 'sahib@shoomla.az') {
  const p = await start(browser, '/registry/customers', width, email);
  await registryTab(p, width, 'workers');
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
  else await rowByName(p, name).locator('td').nth(2).click();
  await wait(p, 600);
}

try {
  await run('list', async () => {
    const p = await openWorkers();
    if (!phone) show('L sub-nav', await p.locator('nav').first().evaluate((n) => [...n.querySelectorAll('p, a')].map((e) => e.innerText.trim()).filter((t) => /Tərəf|İşçi|Günəmuzd|Kataloq/i.test(t)).slice(0, 6)));
    else show('L section select', await p.locator('#registry-section').evaluate((s) => [...s.options].map((o) => o.text)));
    show('L header', await lines(p, /^(Günəmuzd kateqoriyaları|Reyestr · \d+ qeyd|Yeni kateqoriya)$/));
    show('L primary', await p.getByRole('button', { name: 'Yeni kateqoriya' }).evaluate((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}|${c.backgroundColor}|${c.color}|${c.fontSize}/${c.fontWeight}`; }));
    show('L banner', await p.locator('main div').filter({ hasText: /^Günəmuzd briqada mənbələri/ }).last().evaluate((d) => { const c = getComputedStyle(d); const r = d.getBoundingClientRect(); return { text: d.innerText.trim(), box: `${Math.round(r.width)}x${Math.round(r.height)}`, bg: c.backgroundColor, border: c.borderTopColor, pad: c.padding, mb: c.marginBottom, font: getComputedStyle(d.lastElementChild).fontSize, color: getComputedStyle(d.lastElementChild).color }; }));
    if (phone) { show('L cards', await cards(p)); return; }
    show('L heads', await p.locator('main table thead th').evaluateAll((a) => a.map((th) => { const c = getComputedStyle(th); return `${th.innerText.trim()}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.padding}`; })));
    show('L rows', await tableRows(p));
    const r = rowByName(p, 'Göylərdən');
    show('L Göylərdən cells style', await r.locator('td').evaluateAll((tds) => tds.map((td) => { const c = getComputedStyle(td); const b = td.getBoundingClientRect(); return `${td.innerText.trim().replace(/\n+/g, ' / ')}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.cursor}|${Math.round(b.width)}x${Math.round(b.height)}`; })));
    show('L Göylərdən switch', await r.getByRole('switch').evaluate((b) => { const c = getComputedStyle(b); return { title: b.title, bg: c.backgroundColor, w: b.offsetWidth, h: b.offsetHeight }; }));
    show('L off row opacity', await rowByName(p, 'Yığım fəhləsi').evaluate((tr) => getComputedStyle(tr).opacity));
    const search = p.getByRole('searchbox', { name: 'Siyahıda axtar' });
    for (const q of ['hər 5', 'kişi qiyməti', 'həftə']) {
      await search.fill(q); await wait(p, 300);
      show(`L search «${q}»`, (await tableRows(p)).map((row) => row.split(' ¦ ')[0]));
    }
    await search.fill(''); await wait(p, 300);
    await pickFarm(p, 'Şamaxı Bağı');
    show('L Şamaxı rows', await tableRows(p));
  });

  await run('detail', async () => {
    const p = await openWorkers();
    for (const name of ['Göylərdən', 'Həmyəlidən gələnlər', 'Qonaqkənddən']) {
      await openDetail(p, name);
      show(`D ${name}`, await dialogInfo(p));
      await closeDialog(p);
      show(`D ${name} open after Escape`, await dlg(p).count());
      if (await dlg(p).count()) { await dlg(p).getByRole('button', { name: /Bağla|Close/ }).first().click(); await wait(p, 300); }
    }
  });

  await run('switch', async () => {
    if (phone) return;
    const p = await openWorkers();
    await rowByName(p, 'Göylərdən').getByRole('switch').click(); await wait(p, 500);
    show('W off confirm', await dialogInfo(p));
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Deaktiv et' }).click();
    show('W off toast', await toastAfter(p));
    await wait(p, 600);
    show('W off row / opacity / title', [await cells(rowByName(p, 'Göylərdən')), await rowByName(p, 'Göylərdən').evaluate((tr) => [getComputedStyle(tr).opacity, tr.querySelector('[role=switch]')?.title])]);
    await clearToasts(p);
    await rowByName(p, 'Göylərdən').getByRole('switch').click();
    show('W on toast', await toastAfter(p));
  });

  await run('delete', async () => {
    const p = await openWorkers();
    for (const name of ['Qonaqkənddən', 'Həmyəlidən gələnlər', 'Yığım fəhləsi']) {
      await openDetail(p, name);
      await dlg(p).getByRole('button', { name: 'Sil' }).click(); await wait(p, 900);
      show(`X ${name} dialog`, await dialogInfo(p));
      if (name === 'Yığım fəhləsi') {
        await clearToasts(p);
        await dlg(p).getByRole('button', { name: 'Sil' }).click();
        show('X free toast', await toastAfter(p));
        await wait(p, 600);
        show('X rows after', phone ? await cards(p) : await tableRows(p));
      } else {
        await dlg(p).getByRole('button', { name: 'Ləğv et' }).click(); await wait(p, 400);
        if (await dlg(p).count()) await closeDialog(p);
        if (await dlg(p).count()) { await dlg(p).getByRole('button', { name: /Bağla|Close/ }).first().click(); await wait(p, 300); }
      }
    }
  });

  await run('roles', async () => {
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az']) {
      const p = await openWorkers(email);
      show(`R ${email} header`, await lines(p, /^(Yeni kateqoriya|Bu modulda rolunuz yalnız baxışdır.*)$/));
      if (!phone) show(`R ${email} heads`, await p.locator('main table thead th').evaluateAll((a) => a.map((th) => th.innerText.trim())));
      await openDetail(p, 'Göylərdən');
      show(`R ${email} detail`, await dialogInfo(p));
      await p.context().close();
    }
  });

  await run('allfarms', async () => {
    const p = await openWorkers();
    await pickFarm(p, 'Bütün bağlar');
    show('A header', await lines(p, /^(Günəmuzd kateqoriyaları|Reyestr · \d+ qeyd|Yeni kateqoriya|Bütün bağlar — yalnız baxış.*)$/));
    show('A rows', phone ? await cards(p) : await tableRows(p));
    if (!phone) show('A switches / pencils', [await p.locator('main table [role=switch]').count(), await p.locator('main table button[title="Redaktə et"]').count()]);
  });

  await run('phone', async () => {
    if (!phone) return;
    const p = await openWorkers();
    show('P cards', await cards(p));
    show('P sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth));
    await openDetail(p, 'Göylərdən');
    show('P detail', await dialogInfo(p));
  });
} finally {
  await browser.close();
}
