// Gate BG1b round 1, checker D: app side of the role matrix card and the role modal (RS3b J-1 .. J-9, RE1, RE2, RE4-1 /
// RE4-2). sahib@, /registry/users, MSW mock (one page: the mock store lives in the page).
// Usage: node scripts/parity/gates/bg1b/D-app-matrix.mjs [width]
import { launchLocked } from './lock.mjs';
import { openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await launchLocked();

async function pickFarm(page, name) {
  await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await page.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await wait(page, 800);
}
const st = (k) => `(e)=>{const c=getComputedStyle(e);const r=e.getBoundingClientRect();return Math.round(r.x)+','+Math.round(r.y)+' '+Math.round(r.width)+'x'+Math.round(r.height)+' '+${JSON.stringify(k)}.map(x=>c[x]).join('|')}`;
const card = (p) => p.evaluate(() => {
  const S = (e, k = ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'padding']) => { if (!e) return null; const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ` + k.map((x) => c[x]).join('|'); };
  const h = [...document.querySelectorAll('main h2')].find((e) => e.textContent.trim() === 'Rol – icazə matrisi');
  if (!h) return null;
  const head = h.parentElement; const box = head.parentElement;
  const table = box.querySelector('table');
  const ths = table ? [...table.querySelectorAll('thead th')] : [];
  const rows = table ? [...table.querySelectorAll('tbody tr')] : [];
  return {
    box: S(box), head: S(head), title: S(h), headText: head.innerText.replace(/\n+/g, ' | '),
    legend: S(head.querySelector('p'), ['fontSize', 'color', 'whiteSpace']),
    buttons: [...head.querySelectorAll('button')].map((b) => `${b.innerText.trim()} disabled=${b.disabled} ` + S(b, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'padding', 'cursor'])),
    note: box.innerText.includes('yuxarıda bağ seçin') ? box.innerText.split('\n').find((t) => t.includes('bağ seçin')) : null,
    table: S(table, ['minWidth']), scroller: table ? `${Math.round(table.parentElement.getBoundingClientRect().width)} sw=${table.parentElement.scrollWidth} ox=${getComputedStyle(table.parentElement).overflowX}` : null,
    th: ths.map((t) => `${t.innerText.trim()}${t.querySelector('button') ? `[${t.querySelector('button').getAttribute('aria-label')}|title=${t.querySelector('button').title}]` : ''}`),
    th0: S(ths[0], ['fontSize', 'fontWeight', 'color', 'textTransform', 'padding', 'backgroundColor']),
    th1: S(ths[1], ['fontSize', 'fontWeight', 'color', 'textTransform', 'padding', 'whiteSpace', 'textAlign']),
    pencil: ths[2]?.querySelector('button') ? S(ths[2].querySelector('button'), ['color', 'padding', 'cursor']) + ' svg ' + Math.round(ths[2].querySelector('svg')?.getBoundingClientRect().width ?? 0) : null,
    headRowH: table ? Math.round(table.querySelector('thead tr').getBoundingClientRect().height) : null,
    rowH: rows.slice(0, 2).map((r) => Math.round(r.getBoundingClientRect().height)),
    rowLabel: S(rows[0]?.children[0], ['fontSize', 'fontWeight', 'color', 'padding']),
    rowBorder: rows[1] ? getComputedStyle(rows[1]).borderTopColor + ' ' + getComputedStyle(rows[1]).borderTopWidth : null,
    modules: rows.map((r) => r.children[0].innerText.trim()),
    cells: rows.map((r) => [...r.children].slice(1).map((c) => c.innerText.trim()).join('')),
    cellStyle: S(rows[0]?.children[1], ['fontSize', 'fontWeight', 'color', 'padding', 'textAlign']),
    cellColors: rows[0] ? [...rows[0].children].slice(1).map((c) => `${c.innerText}${getComputedStyle(c).color}`) : null,
    tips: rows[0] ? [...rows[0].children].slice(1).map((c) => c.title) : null,
  };
});
const cellOf = (p, col, module) => p.evaluate(({ col, module }) => {
  const table = document.querySelector('table[aria-label="Rol – icazə matrisi"]');
  if (!table) return null;
  const i = [...table.querySelectorAll('thead th')].findIndex((h) => h.innerText.trim().toLowerCase() === col.toLowerCase());
  const tr = [...table.querySelectorAll('tbody tr')].find((r) => r.children[0].innerText.trim() === module);
  const td = tr?.children[i];
  return td ? `${td.innerText.trim()} «${td.title}»` : null;
}, { col, module });
const modalDetail = (p) => p.evaluate(() => {
  const S = (e, k) => { if (!e) return null; const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ` + k.map((x) => c[x]).join('|'); };
  const d = [...document.querySelectorAll('[role="dialog"]')].find((e) => /Rol icazələri/.test(e.getAttribute('aria-label') ?? e.innerText));
  if (!d) return null;
  const groups = [...d.querySelectorAll('[role="group"]')];
  const title = d.querySelector('h2');
  const ov = d.parentElement;
  return {
    ov: `${getComputedStyle(ov).backgroundColor} z=${getComputedStyle(ov).zIndex}`, dialog: S(d, ['borderRadius', 'padding', 'maxHeight', 'overflowY']),
    title: `${title?.innerText} ` + S(title, ['fontSize', 'fontWeight', 'color']),
    desc: [...d.querySelectorAll('p')].slice(0, 2).map((e) => `${e.innerText} ` + S(e, ['fontSize', 'color', 'lineHeight'])),
    rows: groups.map((g) => `${g.getAttribute('aria-label')}=${[...g.querySelectorAll('button')].find((b) => b.getAttribute('aria-pressed') === 'true')?.innerText.trim()}(${g.querySelectorAll('button').length}) h${Math.round(g.parentElement.getBoundingClientRect().height)}`),
    seg: S(groups[0], ['borderTopColor', 'borderRadius']),
    segBtns: groups[0] ? [...groups[0].querySelectorAll('button')].map((b) => `${b.innerText} ` + S(b, ['backgroundColor', 'color', 'fontSize', 'fontWeight', 'padding', 'cursor'])) : null,
    label: S(groups[0]?.previousElementSibling, ['fontSize', 'fontWeight', 'color']),
    switches: [...d.querySelectorAll('[role="switch"]')].map((s) => `${s.getAttribute('aria-label')}=${s.getAttribute('aria-checked')}${s.disabled ? ' locked' : ''}`),
    footer: [...d.querySelectorAll('button')].filter((b) => /Rolu sil/.test(b.innerText)).map((b) => S(b, ['fontSize', 'fontWeight', 'color', 'borderTopColor', 'borderRadius', 'padding'])),
    usedNote: [...d.querySelectorAll('p')].map((e) => e.innerText).find((t) => /istifadəçi var/.test(t)) ?? null,
    active: `${document.activeElement?.tagName} ${document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.innerText?.slice(0, 20)}`,
    scroll: `${Math.round(d.scrollHeight)}/${Math.round(d.clientHeight)}`,
  };
});

const page = await openApp(browser, '/registry/users', width);
const reqs = [];
const bad = [];
page.on('request', (r) => { if (r.url().includes('/v1/roles') || r.url().includes('/v1/custom-roles')) reqs.push(`${r.method()} ${new URL(r.url()).pathname}${new URL(r.url()).search} ${r.postData() ?? ''}`); });
page.on('response', (r) => { if (r.url().includes('/v1/') && r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); });
page.on('console', (m) => m.type() === 'error' && bad.push(`console: ${m.text().slice(0, 160)}`));
try {
  await pickFarm(page, 'Quba Bağı');
  await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor({ timeout: 10000 });
  show('A1 card Quba', await card(page));
  show('A1 page overflow', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
  // A cell click does nothing
  const n0 = reqs.length;
  await page.locator('table[aria-label="Rol – icazə matrisi"] tbody tr').first().locator('td').nth(1).click();
  await wait(page, 300);
  show('A1 cell click: dialog / requests', [await page.getByRole('dialog').count(), reqs.length - n0]);

  // A2 Operator modal
  await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }).click();
  await wait(page, 600);
  show('A2 modal Operator', await modalDetail(page));
  await page.keyboard.press('Escape'); await wait(page, 300);
  show('A2 after Escape open', !!(await modalDetail(page)));
  await page.mouse.click(3, 3); await wait(page, 300);
  show('A2 after outside open', !!(await modalDetail(page)));
  const dlg = page.getByRole('dialog', { name: 'Rol icazələri — Operator' });
  // hover a non-current segment button
  await dlg.getByRole('button', { name: 'İdarə paneli: Tam' }).hover(); await wait(page, 200);
  show('A2 hover Tam', await dlg.getByRole('button', { name: 'İdarə paneli: Tam' }).evaluate((b) => `${getComputedStyle(b).backgroundColor} ${getComputedStyle(b).color} ${getComputedStyle(b).cursor}`));

  // A3 picks
  let n = reqs.length;
  await dlg.getByRole('button', { name: 'Sahə işləri: Tam' }).click(); await wait(page, 500);
  show('A3 same level (Sahə işləri Tam) requests', reqs.slice(n));
  n = reqs.length;
  const busy = await dlg.getByRole('button', { name: 'Texnika: Tam' }).evaluate(async (b) => {
    b.click();
    await new Promise((r) => setTimeout(r, 40));
    const g = b.closest('[role="dialog"]');
    return { disabled: [...g.querySelectorAll('[role="group"] button')].filter((x) => x.disabled).length, total: g.querySelectorAll('[role="group"] button').length, busy: b.getAttribute('aria-busy'), spinner: !!b.querySelector('svg') };
  });
  show('A3 Texnika Tam busy at +40ms', busy);
  await wait(page, 1200);
  show('A3 Texnika Tam requests', reqs.slice(n));
  show('A3 toast', await page.locator('[data-toast]').allInnerTexts().catch(() => []));
  show('A3 modal Texnika', (await modalDetail(page))?.rows.find((r) => r.startsWith('Texnika')));
  n = reqs.length;
  await dlg.getByRole('button', { name: 'Texnika: Baxır' }).dblclick(); await wait(page, 1500);
  show('A3 dblclick Texnika Baxır requests', reqs.slice(n).filter((r) => r.startsWith('PUT')));
  n = reqs.length;
  // click on another row while busy
  await dlg.getByRole('button', { name: 'Aqronomluq: Baxır' }).evaluate(async (b) => { b.click(); await new Promise((r) => setTimeout(r, 10)); b.closest('[role="dialog"]').querySelector('[aria-label="Audit jurnalı: Baxır"]').click(); });
  await wait(page, 1500);
  show('A3 two rows in one tick: PUTs', reqs.slice(n).filter((r) => r.startsWith('PUT')));
  show('A3 levels after', (await modalDetail(page))?.rows);
  // Keyboard: focus and Space on a segment
  await dlg.getByRole('button', { name: 'Aqronomluq: Görmür' }).focus();
  n = reqs.length;
  await page.keyboard.press('Space'); await wait(page, 1200);
  show('A3 Space on Aqronomluq Görmür PUTs', reqs.slice(n).filter((r) => r.startsWith('PUT')).length);
  await dlg.getByRole('button', { name: 'Audit jurnalı: Görmür' }).click(); await wait(page, 1200);

  // A4 toggles
  show('A4 switches Operator', (await modalDetail(page))?.switches);
  const sw = dlg.getByRole('switch', { name: 'Sahə işləri: Günlük haqqı dəyişə bilər' });
  if (await sw.count()) {
    n = reqs.length;
    await sw.dblclick(); await wait(page, 1500);
    show('A4 dblclick day-rate switch PUTs', reqs.slice(n).filter((r) => r.startsWith('PUT')));
    show('A4 switch now', await sw.getAttribute('aria-checked'));
  }
  // lower Sahə işləri to Baxır: write toggles of the module locked
  n = reqs.length;
  await dlg.getByRole('button', { name: 'Sahə işləri: Baxır' }).click(); await wait(page, 1500);
  show('A4 Sahə işləri Baxır PUTs', reqs.slice(n).filter((r) => r.startsWith('PUT')));
  show('A4 switches after Baxır', (await modalDetail(page))?.switches.filter((s) => s.startsWith('Sahə')));
  await dlg.getByRole('button', { name: 'Sahə işləri: Tam' }).click(); await wait(page, 1500);
  show('A4 switches after Tam', (await modalDetail(page))?.switches.filter((s) => s.startsWith('Sahə')));
  show('A4 toggle row box', await dlg.getByRole('switch').first().evaluate((s) => { const l = s.closest('label'); const c = getComputedStyle(l); const r = l.getBoundingClientRect(); const sr = s.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} ${c.padding} ${c.borderTopColor} ${c.borderRadius} ${c.fontSize}/${c.fontWeight} switch ${Math.round(sr.width)}x${Math.round(sr.height)} ${getComputedStyle(s).backgroundColor}`; }));
  show('A4 modal scroll / overflow-x', await page.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"]')].at(-1); return `${d.scrollWidth}/${d.clientWidth}`; }));
  // close with ×
  await dlg.getByRole('button', { name: 'Bağla', exact: true }).click(); await wait(page, 400);
  show('A5 after × open', !!(await modalDetail(page)));
  show('A5 cell Operator · Texnika Quba', await cellOf(page, 'Operator', 'Texnika'));
  show('A5 focus after close', await page.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.getAttribute('aria-label')}`));
  // Şamaxı independent
  await pickFarm(page, 'Şamaxı Bağı');
  await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor({ timeout: 8000 });
  show('A6 cell Operator · Texnika Şamaxı', await cellOf(page, 'Operator', 'Texnika'));
  show('A6 head Şamaxı', (await card(page))?.headText);
  // Bütün bağlar
  await pickFarm(page, 'Bütün bağlar');
  show('A7 card Bütün bağlar', await card(page));
  await pickFarm(page, 'Quba Bağı');
  show('A8 bad', bad);
  show('A8 role requests total', reqs.length);
} finally {
  await browser.close();
}
