// Gate BG3 round 1, checker A: kvartal detail cells, field materials and the timeline on the app today
// (docs/inventory/drafts/land-detail-cells.md and its split b15a..d). Measures from scripts/parity/s3-b15/cells-app-b15*.mjs.
// Parts: cells (f1k1 f1k2 f1k3 f2k1 f2k4, season link), mats (f1k1 list, return dialog edge set, one return, loss
// dialog edge set), tl (timeline head, chips, paging, filter kept on the next kvartal, empty filter), roles, all
// («Bütün bağlar» f1k1). Writes stay in the mock in the page.
// Usage: node scripts/parity/gates/bg3/A/A-cells-app.mjs [width]
import { openApp } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const settle = (p, ms = 1500) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const go = async (p, path) => {
  await p.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForLoadState('networkidle');
  await settle(p, 1800);
};
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-toaster] > *')].map((e) => e.innerText.replace(/\n/g, ' ').trim()));
const cells = (p) => p.evaluate(() => {
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const dl = document.querySelector('main dl');
  if (!dl) return null;
  const c = getComputedStyle(dl);
  const out = { grid: `${box(dl)} cols ${c.gridTemplateColumns} gap ${c.rowGap}/${c.columnGap}`, cells: [] };
  for (const cell of dl.children) {
    const dt = cell.querySelector('dt'), dd = cell.querySelector('dd');
    const a = dt && getComputedStyle(dt), b = dd && getComputedStyle(dd);
    out.cells.push(`${dt?.innerText} = ${dd?.innerText.replace(/\n/g, ' | ')} [dt ${a?.fontSize}/${a?.fontWeight} ${a?.color} | dd ${b?.fontSize}/${b?.fontWeight} ${b?.color} mt ${b?.marginTop} | ${box(cell)}]`);
  }
  const link = dl.querySelector('a');
  if (link) {
    const spans = [...link.querySelectorAll('span')].map((s) => `${s.innerText} ${getComputedStyle(s).fontSize}/${getComputedStyle(s).fontWeight} ${getComputedStyle(s).color} ${box(s)}`);
    out.seasonLink = `${box(link)} title «${link.title}» href ${link.getAttribute('href')} cursor ${getComputedStyle(link).cursor} | ${spans.join(' | ')}`;
  }
  const warn = [...dl.querySelectorAll('dd span')].find((s) => s.innerText.startsWith('Müqavilədəki'));
  if (warn) { const w = getComputedStyle(warn); out.warning = `${box(warn)} ${w.fontSize}/${w.fontWeight} ${w.color} bg ${w.backgroundColor} border ${w.borderTopColor} r ${w.borderRadius} pad ${w.padding} mt ${w.marginTop} line ${w.lineHeight}`; }
  out.scroll = `${document.documentElement.scrollWidth} / ${innerWidth}`;
  return out;
});
const mats = (p) => p.evaluate(() => {
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; };
  const block = document.querySelector('[data-field-materials]');
  if (!block) return null;
  const head = block.querySelector('button'), caret = head.querySelector('svg:last-child'), hint = block.querySelector('p');
  const h = getComputedStyle(head);
  return {
    head: `«${head.innerText}» ${box(head)} expanded ${head.getAttribute('aria-expanded')} ${getComputedStyle(head.querySelector('span')).fontSize}/${getComputedStyle(head.querySelector('span')).fontWeight} ${getComputedStyle(head.querySelector('span')).color} bg ${h.backgroundColor} caret ${getComputedStyle(caret).rotate}`,
    hint: hint?.innerText ?? null,
    rows: [...block.querySelectorAll('li')].map((li) => `${box(li)} | ${li.innerText.replace(/\n/g, ' | ')} | ${[...li.querySelectorAll('button')].map((x) => { const c = getComputedStyle(x); return `${x.innerText} ${box(x)} ${c.backgroundColor} ${c.color} ${c.borderTopColor}`; }).join(' ; ')}`),
  };
});
const dialog = (p) => p.evaluate(() => {
  const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
  if (!d) return null;
  const r = d.getBoundingClientRect();
  return `${Math.round(r.width)}x${Math.round(r.height)} | ${d.innerText.replace(/\n+/g, ' | ')} | ${[...d.querySelectorAll('button')].map((x) => `${x.innerText.trim()} ${getComputedStyle(x).backgroundColor} ${getComputedStyle(x).cursor} pressed ${x.getAttribute('aria-pressed')} dis ${x.disabled || x.getAttribute('aria-disabled')}`).join(' ; ')}`;
});
const tl = (p) => p.evaluate(() => {
  const block = document.querySelector('[data-timeline]');
  if (!block) return null;
  const head = block.querySelector('button[aria-expanded]');
  const rows = [...block.querySelectorAll('li')].map((li) => `${li.innerText.replace(/\n/g, ' | ')} dot ${getComputedStyle(li.querySelector('[data-dot]')).backgroundColor}`);
  const more = [...block.querySelectorAll('button')].find((x) => x.innerText.startsWith('Daha çox'));
  return {
    head: `«${head.innerText.replace(/\n/g, ' | ')}» expanded ${head.getAttribute('aria-expanded')}`,
    chips: [...block.querySelectorAll('button[aria-pressed]')].map((x) => `${x.innerText}${x.getAttribute('aria-pressed') === 'true' ? '*' : ''} ${Math.round(x.getBoundingClientRect().height)}`),
    count: rows.length,
    first: rows.slice(0, 4),
    more: more ? `«${more.innerText}» ${Math.round(more.getBoundingClientRect().width)}x${Math.round(more.getBoundingClientRect().height)}` : null,
    empty: block.querySelector('p')?.innerText ?? null,
    scroll: `${document.documentElement.scrollWidth} / ${innerWidth}`,
  };
});

const browser = await launch();
try {
  let p = await openApp(browser, '/orchards/f1k1', width);
  await settle(p, 3000);
  await step('cells', async () => {
    for (const id of ['f1k1', 'f1k2', 'f1k3']) { await go(p, `/orchards/${id}`); show(`C ${id}`, await cells(p)); }
    await p.locator('main dl a').first().click(); await settle(p, 1500);
    show('C f1k2 season click → url', p.url().replace(/^https?:\/\/[^/]+/, ''));
    show('C f1k2 season click → first lines', await p.evaluate(() => document.querySelector('main')?.innerText.split('\n').filter(Boolean).slice(0, 6)));
  });
  await step('mats', async () => {
    await go(p, '/orchards/f1k1');
    show('M closed', await mats(p));
    const head = p.locator('[data-field-materials] > button');
    await head.click(); await settle(p, 400);
    show('M open', await mats(p));
    await head.dblclick(); await settle(p, 400);
    show('M dblclick expanded', await head.getAttribute('aria-expanded'));
    const row = (n) => p.locator('[data-field-materials] li').filter({ hasText: n });
    await row('Məftil').getByRole('button', { name: 'Anbara qaytar' }).click(); await settle(p, 500);
    show('M return dialog', await dialog(p));
    const qty = p.locator('[role=dialog] input');
    for (const v of ['', '0', '-5', '99999']) { await qty.fill(v); await settle(p, 150); show(`M qty «${v}» value ${await qty.inputValue()}`, await dialog(p)); }
    await p.keyboard.press('Escape'); await settle(p, 300);
    show('M after Escape open', (await dialog(p)) !== null);
    if (await dialog(p)) { await p.mouse.click(5, 5); await settle(p, 300); show('M after outside click open', (await dialog(p)) !== null); }
    if (await dialog(p)) { await p.getByRole('button', { name: 'İmtina' }).click(); await settle(p, 300); }
    await row('Məftil').getByRole('button', { name: 'Anbara qaytar' }).click(); await settle(p, 300);
    show('M reopen qty', await qty.inputValue());
    await qty.fill('5');
    await p.locator('[role=dialog] button[type=submit]').dblclick(); await settle(p, 1500);
    show('M return toasts', await toasts(p));
    show('M after return', (await mats(p))?.rows.map((r) => r.split(' | ').slice(1, 3).join(' | ')));
    await row('Tros').getByRole('button', { name: 'Yararsız' }).click(); await settle(p, 500);
    show('M loss dialog', await dialog(p));
    await p.locator('[role=dialog] button[type=submit]').click({ force: true }); await settle(p, 500);
    show('M Seçin click toasts', await toasts(p));
    await p.locator('[role=dialog] button[aria-pressed]').first().click(); await settle(p, 200);
    show('M Ziyan on', await dialog(p));
    await p.getByRole('button', { name: 'İmtina' }).click(); await settle(p, 300);
  });
  await step('tl', async () => {
    const head = p.locator('[data-timeline] button[aria-expanded]');
    show('T f1k1 closed', await tl(p));
    await head.click(); await settle(p, 800);
    show('T f1k1 open', await tl(p));
    const more = p.locator('[data-timeline] button', { hasText: 'Daha çox' });
    if (await more.count()) { await more.click(); await settle(p, 1200); show('T f1k1 more', await tl(p)); }
    const chip = (n) => p.locator('[data-timeline] button[aria-pressed]').filter({ hasText: n });
    await chip('Əkmə & itki').click(); await settle(p, 1000);
    show('T chip Əkmə & itki', await tl(p));
    await chip('Əkmə & itki').dblclick(); await settle(p, 800);
    show('T chip dblclick', (await tl(p)).chips);
    await go(p, '/orchards/f1k3');
    show('T f1k3 next kvartal', await tl(p));
    await go(p, '/orchards/f1k4');
    await chip('Sahə işləri').click(); await settle(p, 1000);
    show('T f1k4 Sahə işləri', await tl(p));
  });
  await p.context().close();

  p = await openApp(browser, '/orchards', width);
  await step('Şamaxı f2k1 f2k4', async () => {
    await p.locator('button[aria-label^="Bağ seçimi"]').first().click(); await settle(p, 300);
    await p.getByRole('menuitemradio', { name: /^Şamaxı/ }).click(); await settle(p, 1200);
    for (const id of ['f2k1', 'f2k4']) { await go(p, `/orchards/${id}`); show(`C ${id}`, await cells(p)); }
  });
  await step('all f1k1', async () => {
    await p.locator('button[aria-label^="Bağ seçimi"]').first().click(); await settle(p, 300);
    await p.getByRole('menuitemradio', { name: /^Bütün bağlar/ }).click(); await settle(p, 1200);
    await go(p, '/orchards/f1k1');
    show('A f1k1 cells', (await cells(p))?.cells.map((c) => c.split(' [')[0]));
    await p.locator('[data-field-materials] > button').click(); await settle(p, 400);
    show('A f1k1 mats', await mats(p));
    show('A f1k1 tl', await tl(p));
  });
  await p.context().close();

  for (const email of ['baxis@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az']) {
    p = await openApp(browser, '/orchards/f1k1', width, 900, email);
    await step(`R ${email}`, async () => {
      await settle(p, 3000);
      show(`R ${email} url`, p.url().replace(/^https?:\/\/[^/]+/, ''));
      show(`R ${email} cells`, (await cells(p))?.cells.map((c) => c.split(' [')[0]));
      await p.locator('[data-field-materials] > button').click(); await settle(p, 400);
      show(`R ${email} mats`, await mats(p));
      await p.locator('[data-timeline] button[aria-expanded]').click(); await settle(p, 800);
      const t = await tl(p);
      show(`R ${email} tl`, { head: t?.head, chips: t?.chips, count: t?.count });
    });
    await p.context().close();
  }
} finally {
  await browser.close();
}
