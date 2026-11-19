// Group RS slice RS3b (Registry «Sistem girişi & Rollar», the role matrix), app side, MSW mock (Sahib, Quba Bağı unless
// named), to compare with rs3-proto.mjs parts users (U3, U6), roles (R1, R1b, R5b), scroll. Parts: matrix (head, legend,
// «Yeni rol», column heads with the pencils, rows, marks, tooltips and styles, a cell click, the disabled controls),
// allfarms (the same matrix), phone (390: the table scrolls inside the card, the page does not).
// Usage: node scripts/parity/s3-rs/rs3b-roles-app.mjs [width=1280] [part=all]   (app dev server on :5173)
import { chromium, start, show, wait, dlg, pickFarm } from '../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const browser = await chromium.launch();
const MATRIX = 'Rol – icazə matrisi';

async function openMatrix() {
  const p = await start(browser, '/registry/users', width);
  await p.getByRole('table', { name: MATRIX }).waitFor({ timeout: 8000 }).catch(() => undefined);
  await wait(p, 400);
  return p;
}
const table = (p) => p.getByRole('table', { name: MATRIX });
const card = (p) => table(p).locator('xpath=ancestor::section[1]');
async function run(name, fn) {
  if (!on(name)) return;
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 300)); }
}
const style = (loc) => loc.evaluate((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${e.innerText.trim().replace(/\n+/g, ' / ')}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.backgroundColor}|${c.padding}|${c.borderRadius}|${c.borderTopColor}|${Math.round(r.width)}x${Math.round(r.height)}`; });
const rowsOf = (p) => table(p).locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [tr.querySelector('th').innerText.trim(), ...[...tr.querySelectorAll('td')].map((td) => `${td.innerText.trim()} «${td.title}» ${getComputedStyle(td).color}`)]));

try {
  await run('matrix', async () => {
    const p = await openMatrix();
    show('M card', await style(card(p)));
    show('M head row', await style(card(p).locator('div').first()));
    show('M title', await style(card(p).locator('h2')));
    show('M legend', await card(p).locator('p').first().evaluate((e) => ({ text: e.innerText, size: getComputedStyle(e).fontSize, color: getComputedStyle(e).color, marks: [...e.querySelectorAll('span')].map((s) => `${s.innerText}|${getComputedStyle(s).color}|${getComputedStyle(s).fontWeight}`) })));
    const add = card(p).getByRole('button', { name: 'Yeni rol' });
    show('M Yeni rol', await style(add));
    show('M Yeni rol disabled / title', await add.evaluate((b) => [b.disabled, b.parentElement.title, b.getBoundingClientRect().right]));
    await add.click({ force: true }); await wait(p, 300);
    show('M Yeni rol click: dialogs', await dlg(p).count());
    show('M heads', await table(p).locator('thead th').evaluateAll((a) => a.map((th) => { const c = getComputedStyle(th); const b = th.querySelector('button'); return `${th.childNodes[0].textContent.trim()}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.padding}|${c.textAlign}|${c.textTransform}|${Math.round(th.getBoundingClientRect().height)}${b ? `|pencil «${b.getAttribute('aria-label')}» disabled=${b.disabled} title=${b.parentElement.title} ${getComputedStyle(b).color}` : ''}`; })));
    show('M rows', await rowsOf(p));
    show('M module th style', await style(table(p).locator('tbody tr').first().locator('th')));
    show('M cell style', await style(table(p).locator('tbody tr').first().locator('td').first()));
    show('M table / scroller / page', await table(p).evaluate((t) => [Math.round(t.getBoundingClientRect().width), t.parentElement.clientWidth, t.parentElement.scrollWidth, document.documentElement.scrollWidth, window.innerWidth]));
    const before = await rowsOf(p);
    await table(p).locator('tbody tr').nth(8).locator('td').nth(2).click(); await wait(p, 300);
    show('M cell click: unchanged, dialogs', [JSON.stringify(before) === JSON.stringify(await rowsOf(p)), await dlg(p).count()]);
    show('M users card to matrix gap', await p.evaluate((name) => { const t = [...document.querySelectorAll('main table')]; const a = t[0].closest('section').getBoundingClientRect(); const b = t.find((x) => x.getAttribute('aria-label') === name).closest('section').getBoundingClientRect(); return Math.round(b.top - a.bottom); }, MATRIX));
  });

  await run('allfarms', async () => {
    const p = await openMatrix();
    await pickFarm(p, 'Bütün bağlar'); await wait(p, 600);
    show('A url', new URL(p.url()).pathname);
    show('A rows', (await rowsOf(p)).map((r) => r.map((c) => c.split(' «')[0]).join(' ')));
  });
} finally {
  await browser.close();
}
