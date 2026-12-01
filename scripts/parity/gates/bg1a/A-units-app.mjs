// Gate BG1a round 1, checker A: «Reyestr › Vahidlər» in the app as the Sahib at one width. List rows and cells, the
// write controls per row, search counts, the detail of a system / user row, the «Yeni vahid» gate and duplicate edge
// set (incl. az labels of system rows: «Kiloqram», «kq», «dəst»), the edit rename, the switch confirm, delete flow.
// Usage: node scripts/parity/gates/bg1a/A-units-app.mjs [width=1280]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const browser = await chromium.launch();

const rows = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0;
    const trs = [...document.querySelectorAll('main table tbody tr')].filter(vis);
    if (trs.length)
      return trs.map((tr) =>
        [...tr.querySelectorAll('td')]
          .map((td) => (td.querySelector('[role=switch]') ? `[sw ${td.querySelector('[role=switch]').getAttribute('aria-checked')}]` : td.querySelector('button') && !td.innerText.trim() ? '[pencil]' : td.innerText.trim()))
          .join(' | ') + ` op=${getComputedStyle(tr).opacity}`,
      );
    return [...document.querySelectorAll('main ul > li')].filter(vis).map((li) => `${li.innerText.replace(/\n+/g, ' | ')} sw=${li.querySelectorAll('[role=switch]').length} op=${getComputedStyle(li).opacity} h=${Math.round(li.getBoundingClientRect().height)}`);
  });
const dlgText = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].filter((e) => e.getClientRects().length).at(-1);
    if (!d) return null;
    const r = d.getBoundingClientRect();
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.x)},${Math.round(r.y)}`, text: d.innerText.replace(/\s+/g, ' ').slice(0, 400), buttons: [...d.querySelectorAll('button')].map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')}${b.disabled ? '(dis)' : ''}`) };
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], [role=status]')].map((t) => t.innerText.trim()).filter(Boolean));
const dlg = (p) => p.locator('[role=dialog],[role=alertdialog]').last();
// Table: the name button; phone: the card's first button (named by name + short).
const openRow = async (p, name) => {
  const b = p.getByRole('button', { name, exact: true }).locator('visible=true');
  if (await b.count()) return b.first().click();
  return p.locator('main ul > li', { has: p.getByText(name, { exact: true }) }).first().getByRole('button').first().click();
};

try {
  const p = await openApp(browser, '/registry/units', width);
  const bad = [];
  p.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}${new URL(r.url()).search}`));
  const errs = [];
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 160)));
  await wait(p, 1200);
  show('head', await p.evaluate(() => [document.querySelector('main h1')?.innerText, document.querySelector('main h1')?.nextElementSibling?.innerText]));
  show('th', await p.evaluate(() => [...document.querySelectorAll('main th')].filter((e) => e.getClientRects().length).map((t) => t.innerText.trim())));
  show('rows', await rows(p));
  show('hScroll', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));

  // Search counts.
  const search = p.locator('main input[type=search]');
  for (const q of ['kilo', 'KILO', 'Kq', 'çəki', 'ÇƏKİ', 'İstifadəçi', 'tst', ' ', ' test ', 'zzzz', 'dəst', 'Set']) {
    await search.fill(q); await wait(p, 350);
    show(`search «${q}»`, { n: (await rows(p)).length, sub: await p.evaluate(() => document.querySelector('main h1')?.nextElementSibling?.innerText), empty: await p.evaluate(() => document.querySelector('main')?.innerText.match(/Axtarışa uyğun[^\n]*|Bu siyahıda[^\n]*/)?.[0] ?? null), clear: await p.getByRole('button', { name: 'Təmizlə' }).count() });
  }
  await search.fill(''); await wait(p);

  // Details: a system row («Kiloqram», «dəst») and a user row («test»).
  for (const name of ['Kiloqram', 'dəst', 'test']) {
    await openRow(p, name); await wait(p, 900);
    show(`detail ${name}`, await dlgText(p));
    await p.keyboard.press('Escape'); await wait(p);
    show(`detail ${name} after Escape open`, (await dlgText(p)) !== null);
  }

  // Create: gate rows and duplicates.
  const openNew = async () => { await p.getByRole('button', { name: 'Yeni vahid' }).click(); await wait(p, 500); };
  const nameIn = () => dlg(p).locator('input').nth(0);
  const shortIn = () => dlg(p).locator('input').nth(1);
  const saveBtn = () => dlg(p).getByRole('button', { name: 'Əlavə et' });
  await openNew();
  show('new dialog', await dlgText(p));
  for (const [n, s] of [['', ''], ['L', 'l'], [' L ', 'l'], ['Li', 'l'], ['Litr', ' '], ['Litr', '0'], ['12', '1']]) {
    await nameIn().fill(n); await shortIn().fill(s); await wait(p, 250);
    show(`gate «${n}»/«${s}» save enabled`, await saveBtn().isEnabled());
  }
  await nameIn().fill('x'.repeat(130));
  show('name len after 130', (await nameIn().inputValue()).length);
  // Duplicates and similar names; each attempt: type, wait for the note, save, read the error / toast / rows.
  const attempt = async (n, s) => {
    if (!(await dlgText(p))) await openNew();
    await nameIn().fill(n); await shortIn().fill(s); await wait(p, 900);
    const before = await dlgText(p);
    if (await saveBtn().isEnabled()) { await saveBtn().click(); await wait(p, 900); }
    const after = await dlgText(p);
    show(`create «${n}»/«${s}»`, { noteBefore: before?.text.match(/Oxşar ad var[^»]*»[^.]*/)?.[0] ?? null, open: after !== null, err: after?.text.match(/«[^»]*» adlı[^.]*\.?[^.]*/)?.[0] ?? null, toasts: await toasts(p), n: (await rows(p)).length });
    if (after) { await p.keyboard.press('Escape'); await wait(p); }
  };
  await p.keyboard.press('Escape'); await wait(p);
  for (const [n, s] of [['Kiloqram', 'kq2'], ['kq', 'kq'], ['Kilogram', 'kg'], ['KILOGRAM', 'k'], ['dəst', 'd'], ['DƏST', 'd'], ['dest', 'd'], ['test', 't'], ['TEST', 't'], [' test ', 't'], ['Bağlama', 'b'], ['bağlama', 'b'], ['Kilo gram', 'kg']]) await attempt(n, s);
  await attempt(' Qab ', ' q ');
  show('rows after creates', await rows(p));
  // Double click on «Əlavə et».
  await openNew(); await nameIn().fill('Çəllək'); await shortIn().fill('çl'); await wait(p, 300);
  await saveBtn().dblclick(); await wait(p, 1200);
  show('dblclick create rows with Çəllək', (await rows(p)).filter((r) => r.startsWith('Çəllək')).length);

  // Edit from the pencil: rename «test» → «TEST» (case), → «Kiloqram» (az label), → «QA-Qutu», unchanged save.
  const pencil = async (name) => {
    const tr = p.locator('main table tbody tr', { has: p.getByRole('button', { name, exact: true }) });
    if (await tr.count()) await tr.getByRole('button', { name: 'Redaktə et' }).click();
    else await p.locator('main ul > li', { has: p.getByText(name, { exact: true }) }).first().getByRole('button', { name: /Redaktə/ }).click();
    await wait(p, 600);
  };
  for (const target of ['test', 'TEST', 'Kiloqram', 'kq', 'QA-Qutu', 'dəst']) {
    await pencil('QA-S Ağac');
    await nameIn().fill(target); await wait(p, 900);
    const note = (await dlgText(p))?.text.match(/Oxşar ad var[^»]*»[^.]*/)?.[0] ?? null;
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 900);
    const after = await dlgText(p);
    show(`rename test → «${target}»`, { note, open: after !== null, err: after?.text.match(/«[^»]*» adlı[^.]*\.?[^.]*/)?.[0] ?? null, toasts: await toasts(p) });
    if (after) { await p.keyboard.press('Escape'); await wait(p); }
  }
  await pencil('QA-S Ağac');
  show('edit dialog', await dlgText(p));
  await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 900);
  show('unchanged save toasts', await toasts(p));

  // Switch: QA-Qutu off (confirm), double click.
  const sw = (name) => p.locator('main table tbody tr, main ul > li', { has: p.getByText(name, { exact: true }) }).locator('[role=switch]').locator('visible=true').first();
  if (await sw('QA-Qutu').count()) {
    await sw('QA-Qutu').click(); await wait(p, 500);
    show('switch off confirm', await dlgText(p));
    await p.keyboard.press('Escape'); await wait(p, 300);
    show('after Escape switch', await sw('QA-Qutu').getAttribute('aria-checked'));
    await sw('QA-Qutu').click(); await wait(p, 500);
    const confirm = dlg(p).getByRole('button', { name: /Deaktiv|Söndür|Təsdiq|Bəli/ }).last();
    show('confirm buttons', (await dlgText(p))?.buttons);
    await confirm.click(); await wait(p, 900);
    show('switch off result', { checked: await sw('QA-Qutu').getAttribute('aria-checked'), toasts: await toasts(p), row: (await rows(p)).find((r) => r.startsWith('QA-Qutu')) });
    await sw('QA-Qutu').dblclick(); await wait(p, 1200);
    show('switch dblclick from off', { checked: await sw('QA-Qutu').getAttribute('aria-checked'), dialog: (await dlgText(p))?.text?.slice(0, 80) ?? null, toasts: await toasts(p) });
    if (await dlgText(p)) { await p.keyboard.press('Escape'); await wait(p); }
  } else show('switch', 'no QA-Qutu switch visible');

  // Delete flow from the detail of «QA-S Yeşik» (free) and «cüt».
  for (const name of ['QA-S Yeşik', 'cüt']) {
    await openRow(p, name); await wait(p, 900);
    await dlg(p).getByRole('button', { name: 'Sil', exact: true }).click(); await wait(p, 900);
    show(`delete dialog ${name}`, await dlgText(p));
    await p.keyboard.press('Escape'); await wait(p, 300);
    show(`delete dialog ${name} after Escape`, (await dlgText(p))?.text.slice(0, 40) ?? null);
    const del = dlg(p).getByRole('button', { name: 'Sil', exact: true }).last();
    if (await del.count()) { await del.dblclick(); await wait(p, 1200); }
    show(`deleted ${name}`, { toasts: await toasts(p), left: (await rows(p)).filter((r) => r.startsWith(name)).length, dialogs: await p.locator('[role=dialog],[role=alertdialog]').count() });
  }
  show('final rows', await rows(p));
  show('/v1 >= 400', bad);
  show('console errors', errs);
} finally {
  await browser.close();
}
