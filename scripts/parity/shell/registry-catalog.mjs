// M6 Registry catalogue tabs (Məhsullar, Sortlar, Əməliyyatlar, Vahidlər, İtki səbəbləri, Materiallar, Günəmuzd
// kateqoriyaları, Maliyyə kateqoriyaları) on the prototype: rows, cells, detail modal, add / edit modal edges,
// deactivate + restore, delete dialog, task norm input, sort colour palette, read-only role, «Bütün bağlar».
// Maps: wiki/prototype/Registry Catalog Logic.md, wiki/prototype/Registry Catalog 2 Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/shell/registry-catalog.mjs proto [width] [part]
//   part: all (default) | tabs | detail | add | edit | norm | ro | allfarms
// Writes happen only inside the throw-away browser context (seeded from the owner file once per tab).
import { readFileSync } from 'node:fs';
import { chromium, protoFarm } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const PROTO = 'http://127.0.0.1:8090/agri%20FMS.dc.html';
const TABS = {
  products: 'Məhsullar', varieties: 'Sortlar', tasks: 'Əməliyyatlar', units: 'Vahidlər', losses: 'İtki səbəbləri',
  materials: 'Materiallar', workers: 'Günəmuzd kateqoriyaları', categories: 'Maliyyə kateqoriyaları',
};

function seed() {
  const path = process.env.SHOOMLA_OWNER_DATA;
  if (!path) return null;
  const data = JSON.parse(readFileSync(path, 'utf8'));
  return Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
}

/** A new prototype page logged in as `email` (never resized). */
async function openAs(browser, email = 'sahib@agroshefa.az') {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const s = seed();
  if (s) await ctx.addInitScript((sd) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, s);
  const p = await ctx.newPage();
  p.on('dialog', (d) => d.dismiss());
  await p.goto(PROTO);
  await p.locator('input').first().fill(email);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  if (width < 960) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
  await p.waitForTimeout(800);
  return p;
}

async function tab(p, id) {
  if (width < 960) { await p.locator('select').filter({ has: p.locator('option[value="customers"]') }).selectOption(id); }
  else await p.locator('aside div').filter({ hasText: new RegExp(`^${TABS[id]}$`) }).last().click();
  await p.waitForTimeout(600);
}

const toasts = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('div')].find((e) => getComputedStyle(e).zIndex === '130' && getComputedStyle(e).position === 'fixed'); return c ? c.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : []; });

/** The registry view: page title, banner, chips, header cells, first rows (cell kinds), cards at phone width. */
const view = (p, nRows = 4) => p.evaluate((nRows) => {
  const main = document.querySelector('main');
  const head = main.querySelector('div');
  const table = [...main.querySelectorAll('table')].at(-1);
  const kind = (td) => { const b = td.querySelector('button'); const i = td.querySelector('input'); const pal = td.querySelectorAll('span[title^="#"]'); if (pal.length) return `palette(${pal.length}; ring=${[...pal].filter((x) => x.style.boxShadow).map((x) => x.title).join(',')})`; if (i) return `input[${i.value}|${i.placeholder}]`; if (b) { const c = getComputedStyle(b); return `btn[${b.innerText.trim() || b.title}|${c.backgroundColor}|${c.color}|${b.offsetWidth}x${b.offsetHeight}]`; } return td.innerText.trim(); };
  const rows = table ? [...table.querySelectorAll('tbody tr')] : [];
  return {
    title: head?.innerText.split('\n').slice(0, 2),
    banner: [...main.querySelectorAll('span')].filter((s) => /Norma necə|Günəmuzd briqada|Bütün bağlar — yalnız/.test(s.innerText)).map((s) => s.innerText),
    chips: [...main.querySelectorAll('button')].filter((b) => /·\s*\d+$|Yeni kateqoriya/.test(b.innerText.trim())).map((b) => `${b.innerText.trim()}|${getComputedStyle(b).backgroundColor}|${getComputedStyle(b).color}`),
    th: table ? [...table.querySelectorAll('th')].map((t) => t.innerText.trim()) : [],
    rowCount: rows.length,
    rows: rows.slice(0, nRows).map((r) => ({ op: r.style.opacity || '1', cells: [...r.querySelectorAll('td')].map(kind) })),
    cards: [...main.querySelectorAll('div[style*="border-radius:12px"][style*="cursor:pointer"], div[style*="border-radius: 12px"][style*="cursor: pointer"]')].slice(0, 3).map((c) => c.innerText.replace(/\n+/g, ' | ')),
    cardCount: [...main.querySelectorAll('div')].filter((d) => d.style.cursor === 'pointer' && d.style.borderRadius === '12px').length,
    search: main.querySelector('input[placeholder="bu siyahıda axtar…"]') ? 'search' : null,
  };
}, nRows);

/** The open modal (fixed overlay rgba(15,23,42,.5)): card size, text, fields, buttons. */
const modal = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.5)' && e.getClientRects().length > 0).at(-1);
  if (!ov) return null;
  const card = ov.firstElementChild; const r = card.getBoundingClientRect();
  return {
    box: `${Math.round(r.width)}x${Math.round(r.height)}`,
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    fields: [...card.querySelectorAll('input, select, textarea')].map((i) => i.tagName === 'SELECT' ? `select=${i.value}[${[...i.options].map((o) => o.text).join('/')}]` : `${i.type || 'textarea'}=${i.value}|${i.placeholder}`),
    buttons: [...card.querySelectorAll('button')].filter((b) => b.innerText.trim()).map((b) => { const c = getComputedStyle(b); return `${b.innerText.trim()}|${c.backgroundColor}|${c.cursor}`; }),
  };
});

const header = (p) => p.locator('main button.agri-btn').last();
async function closeModal(p) { const b = p.locator('button', { hasText: /^Ləğv et$/ }).last(); if (await b.count()) await b.click(); await p.waitForTimeout(300); }
const rowByName = (p, name) => p.locator('main table tbody tr').filter({ has: p.locator('td', { hasText: new RegExp(`^${name}$`) }) }).first();

const browser = await chromium.launch();
try {
  const p = await openAs(browser);
  if (part === 'all' || part === 'tabs') {
    for (const id of Object.keys(TABS)) {
      await tab(p, id);
      show(`T ${id}`, await view(p));
      show(`T ${id} primary`, await header(p).innerText().catch(() => null));
    }
    if (width < 960) {
      await tab(p, 'workers');
      show('T card style', await p.evaluate(() => { const c = [...document.querySelectorAll('main div')].find((d) => d.style.cursor === 'pointer' && d.style.borderRadius === '12px'); if (!c) return null; const cs = getComputedStyle(c); const r = c.getBoundingClientRect(); const st = [...c.querySelectorAll('span')].find((s) => /^(Aktiv|Deaktiv)$/.test(s.innerText.trim())); const ed = c.querySelector('button'); return { w: Math.round(r.width), h: Math.round(r.height), pad: cs.padding, radius: cs.borderRadius, border: cs.borderTopColor, st: st && [getComputedStyle(st).backgroundColor, getComputedStyle(st).color, getComputedStyle(st).fontSize], ed: ed && [ed.innerText, ed.offsetHeight] }; }));
    }
    await tab(p, 'products');
    await p.locator('main button', { hasText: /^Sirf test ucun/ }).first().dispatchEvent('click').catch(() => {});
    await p.waitForTimeout(300);
    show('T products chip «Sirf test ucun»', { rows: (await view(p, 10)).rowCount, chips: (await view(p, 0)).chips });
    await p.locator('main button', { hasText: /^Sirf test ucun/ }).first().dispatchEvent('click').catch(() => {});
    await tab(p, 'categories');
    await p.locator('main button', { hasText: /^Sərmayə · / }).dispatchEvent('click');
    await p.waitForTimeout(300);
    const v = await view(p, 2); show('T categories Sərmayə', { chips: v.chips, n: v.rowCount });
    await p.locator('main button', { hasText: /^Sərmayə · / }).dispatchEvent('click');
    await p.waitForTimeout(300);
    show('T categories chip again', (await view(p, 1)).chips);
  }
  if (width >= 960 && (part === 'all' || part === 'detail')) {
    for (const [id, name] of [['products', 'Alma'], ['products', 'QA-Fındıq'], ['varieties', 'Fuji'], ['tasks', 'Budama'], ['tasks', 'Məhsul yığımı'], ['units', 'Kiloqram'], ['units', 'test'], ['materials', 'Anker'], ['materials', 'Əlcək'], ['workers', 'Göylərdən'], ['workers', 'Dəvəçidən gələnlər'], ['categories', 'Əmək'], ['categories', 'dwawd'], ['losses', 'Quruma']]) {
      await tab(p, id);
      const row = rowByName(p, name);
      if (!(await row.count())) { show(`D ${id} ${name}`, 'row not found'); continue; }
      await row.locator('td').first().click();
      await p.waitForTimeout(400);
      show(`D ${id} ${name}`, await modal(p));
      const x = p.locator('div[style*="position: fixed"] button').filter({ has: p.locator('svg, i') }).first();
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      show(`D ${id} ${name} after Escape open`, Boolean(await modal(p)));
      await p.mouse.click(5, 5); await p.waitForTimeout(200);
      show(`D ${id} ${name} after outside click open`, Boolean(await modal(p)));
      if (await modal(p)) { await x.click().catch(() => {}); await p.waitForTimeout(300); }
    }
  }
  if (part === 'all' || part === 'add') {
    const cases = [
      ['products', [['', ''], ['A', ''], ['Al', '']], 'alma'],
      ['varieties', [['', ''], ['Q', ''], ['Qırmızı', '']], 'golden delicious'],
      ['tasks', [['', ''], ['B', ''], ['Bu', '']], 'Budama'],
      ['units', [['', ''], ['Li', ''], ['Litr', 'l']], 'Kiloqram'],
      ['losses', [['', ''], ['D', ''], ['Do', '']], 'quruma'],
      ['materials', [['', ''], ['A', ''], ['Ankerr', '']], 'anker'],
      ['workers', [['', ''], ['Te', '']], 'göylərdən'],
      ['categories', [['', ''], ['S', ''], ['Sığ', '']], 'əmək'],
    ];
    for (const [id, steps, dup] of cases) {
      await tab(p, id);
      await header(p).click(); await p.waitForTimeout(400);
      show(`A ${id} open`, await modal(p));
      const nameIn = p.locator('div[style*="position: fixed"] input:not([type=checkbox])').first();
      for (const [nm, second] of steps) {
        await nameIn.fill(nm);
        if (second) await p.locator('div[style*="position: fixed"] input:not([type=checkbox])').nth(1).fill(second);
        await p.waitForTimeout(200);
        show(`A ${id} name «${nm}»${second ? ` 2nd «${second}»` : ''}`, (await modal(p))?.buttons);
      }
      if (id === 'workers') {
        for (const v of ['0', '25']) { await p.locator('div[style*="position: fixed"] input').nth(1).fill(v); await p.waitForTimeout(200); show(`A workers rate «${v}»`, (await modal(p))?.buttons); }
        for (const opt of ['Hər N gündən bir', 'Həftə günləri', 'Aylıq maaşlı', 'Sürücü']) {
          const sel = p.locator('div[style*="position: fixed"] select').filter({ has: p.locator(`option`, { hasText: opt }) }).first();
          await sel.selectOption({ label: opt }); await p.waitForTimeout(250);
          show(`A workers «${opt}»`, await modal(p));
          if (opt === 'Həftə günləri') { const ptype = p.locator('div[style*="position: fixed"] select').first(); await ptype.selectOption({ label: 'Günəmuzd' }).catch(() => {}); }
        }
        await p.locator('div[style*="position: fixed"] select').first().selectOption({ label: 'Günəmuzd' });
        await p.waitForTimeout(200);
        await nameIn.fill('Te');
        await p.locator('div[style*="position: fixed"] input').nth(1).fill('25');
        const ps = p.locator('div[style*="position: fixed"] select').nth(1);
        await ps.selectOption({ label: 'Hər N gündən bir' }); await p.waitForTimeout(200);
        await p.locator('div[style*="position: fixed"] input[placeholder="məs. 10"]').fill('61'); await p.waitForTimeout(200);
        await p.locator('div[style*="position: fixed"] button', { hasText: /^Əlavə et$/ }).click(); await p.waitForTimeout(300);
        show('A workers N=61 toast', await toasts(p));
        await ps.selectOption({ label: 'Ümumi qrafik (Tənzimləmələr)' }); await p.waitForTimeout(200);
      }
      if (id === 'materials') {
        const cat = p.locator('div[style*="position: fixed"] select').nth(1);
        await cat.selectOption({ label: 'Gübrə-dərman' }); await p.waitForTimeout(250);
        show('A materials Gübrə-dərman', await modal(p));
        await p.locator('div[style*="position: fixed"] input[placeholder^="məs. 14"]').fill('-3'); await p.waitForTimeout(250);
        show('A materials PHI «-3»', { modal: (await modal(p))?.fields, toast: await toasts(p), btn: (await modal(p))?.buttons });
        await p.locator('div[style*="position: fixed"] input[placeholder^="məs. 14"]').fill(''); await p.waitForTimeout(200);
        await p.locator('div[style*="position: fixed"] input[placeholder^="bu həddən"]').fill('.'); await p.waitForTimeout(200);
        await p.locator('div[style*="position: fixed"] button', { hasText: /^Əlavə et$/ }).click(); await p.waitForTimeout(300);
        show('A materials minQ «.» save', { open: Boolean(await modal(p)), toast: await toasts(p) });
        await p.locator('div[style*="position: fixed"] input[placeholder^="bu həddən"]').fill(''); await p.waitForTimeout(150);
        await cat.selectOption({ label: 'Ting' }); await p.waitForTimeout(250);
        show('A materials Ting', (await modal(p))?.fields);
        await cat.selectOption({ label: 'İnventar' }); await p.waitForTimeout(200);
        await nameIn.fill('Plastik yeşik qutusu'); await p.waitForTimeout(250);
        show('A materials tara-similar', await modal(p));
      }
      if (id === 'products') {
        const cat = p.locator('div[style*="position: fixed"] select').first();
        await cat.selectOption({ label: '+ Yeni kateqoriya əlavə et' }); await p.waitForTimeout(250);
        show('A products new cat', await modal(p));
        await cat.selectOption({ label: 'Meyvə' }); await p.waitForTimeout(150);
      }
      if (id === 'tasks') {
        const unit = p.locator('div[style*="position: fixed"] select').first();
        await unit.selectOption({ label: '+ Yeni vahid əlavə et' }); await p.waitForTimeout(250);
        show('A tasks new unit', await modal(p));
        await unit.selectOption({ label: 'cərgə' }); await p.waitForTimeout(150);
      }
      // duplicate
      await nameIn.fill(dup);
      if (id === 'units') await p.locator('div[style*="position: fixed"] input').nth(1).fill('kq');
      if (id === 'workers') await p.locator('div[style*="position: fixed"] input').nth(1).fill('25');
      if (id === 'categories') await p.locator('div[style*="position: fixed"] select').first().selectOption({ label: 'Xərc' });
      await p.waitForTimeout(200);
      await p.locator('div[style*="position: fixed"] button', { hasText: /^Əlavə et$/ }).click(); await p.waitForTimeout(400);
      show(`A ${id} dup «${dup}»`, { open: Boolean(await modal(p)), toast: await toasts(p), rows: (await view(p, 0)).rowCount });
      if (await modal(p)) await closeModal(p);
      await p.waitForTimeout(3500);
    }
    // valid adds that keep state for later checks
    await tab(p, 'varieties');
    await header(p).click(); await p.waitForTimeout(300);
    await p.locator('div[style*="position: fixed"] input').first().fill('Fuji');
    await p.locator('div[style*="position: fixed"] select').first().selectOption({ label: 'Armud' });
    await p.locator('div[style*="position: fixed"] button', { hasText: /^Əlavə et$/ }).click(); await p.waitForTimeout(400);
    show('A varieties «Fuji» on Armud', { toast: await toasts(p), row: await rowByName(p, 'Fuji \\(armud\\)').innerText().catch(() => null) });
    await p.waitForTimeout(3500);
    await tab(p, 'units');
    await header(p).click(); await p.waitForTimeout(300);
    await p.locator('div[style*="position: fixed"] input').first().fill('Litr');
    await p.locator('div[style*="position: fixed"] input').nth(1).fill('l');
    await p.locator('div[style*="position: fixed"] button', { hasText: /^Əlavə et$/ }).click(); await p.waitForTimeout(400);
    show('A units «Litr» valid', { toast: await toasts(p), row: await rowByName(p, 'Litr').innerText().catch(() => null) });
  }
  if (width >= 960 && (part === 'all' || part === 'edit')) {
    // Gəlir category edit (fincat in edit mode)
    await tab(p, 'categories');
    const r = rowByName(p, 'dwawd');
    show('E dwawd row', await r.innerText().catch(() => null));
    await r.locator('button[title="Redaktə et"]').click(); await p.waitForTimeout(300);
    show('E dwawd modal', await modal(p));
    await p.locator('div[style*="position: fixed"] input').first().fill('dwawd2');
    await p.locator('div[style*="position: fixed"] button', { hasText: /^Yadda saxla$/ }).click(); await p.waitForTimeout(400);
    show('E dwawd after save', { open: Boolean(await modal(p)), toast: await toasts(p), row2: await rowByName(p, 'dwawd2').count(), row: await rowByName(p, 'dwawd').count() });
    await p.waitForTimeout(3500);
    // Xərc category edit modal + delete dialog
    const r2 = rowByName(p, 'QA-Sığorta');
    if (await r2.count()) { await r2.locator('button[title="Redaktə et"]').click(); await p.waitForTimeout(300); show('E QA-Sığorta modal', await modal(p));
      await p.locator('div[style*="position: fixed"] button', { hasText: /^Sil$/ }).click(); await p.waitForTimeout(300); show('E QA-Sığorta delete dialog', await modal(p)); await closeModal(p); }
    // base worker edit
    await tab(p, 'workers');
    const w = rowByName(p, 'Göylərdən');
    await w.locator('button[title="Redaktə et"]').click(); await p.waitForTimeout(300);
    show('E base worker modal', await modal(p));
    await closeModal(p);
    const w2 = rowByName(p, 'Dəvəçidən gələnlər');
    await w2.locator('button[title="Redaktə et"]').click(); await p.waitForTimeout(300);
    show('E user worker modal', await modal(p));
    await p.locator('div[style*="position: fixed"] button', { hasText: /^Sil$/ }).click(); await p.waitForTimeout(300); show('E user worker delete dialog', await modal(p)); await closeModal(p);
    // base sort edit
    await tab(p, 'varieties');
    await rowByName(p, 'Golden Delicious').locator('button[title="Redaktə et"]').click(); await p.waitForTimeout(300);
    show('E base sort modal', await modal(p));
    await closeModal(p);
    // material delete (used, stock) and unit delete (unused)
    await tab(p, 'materials');
    for (const nm of ['Əlcək', 'Test derman', 'salam']) {
      const m = rowByName(p, nm); if (!(await m.count())) { show(`E material ${nm}`, 'not found'); continue; }
      await m.locator('button[title="Redaktə et"]').click(); await p.waitForTimeout(300);
      if (nm === 'Əlcək') show('E material modal', await modal(p));
      await p.locator('div[style*="position: fixed"] button', { hasText: /^Sil$/ }).click(); await p.waitForTimeout(300); show(`E material ${nm} delete dialog`, await modal(p)); await closeModal(p);
    }
    await tab(p, 'units');
    await rowByName(p, 'test').locator('button[title="Redaktə et"]').click(); await p.waitForTimeout(300);
    show('E unit modal', await modal(p));
    await p.locator('div[style*="position: fixed"] button', { hasText: /^Sil$/ }).click(); await p.waitForTimeout(300); show('E unit test delete dialog', await modal(p)); await closeModal(p);
    // deactivate + restore (unit «test», loss «Quruma»), system rows
    for (const [id, nm] of [['units', 'test'], ['losses', 'Quruma'], ['tasks', 'Fertiqasiya']]) {
      await tab(p, id);
      const sw = rowByName(p, nm).locator('button[title^="Aktiv"], button[title^="Deaktiv"]');
      await sw.click(); await p.waitForTimeout(300);
      show(`E ${id} ${nm} off`, { row: (await view(p, 0)).rowCount, toast: await toasts(p), op: await rowByName(p, nm).evaluate((r) => r.style.opacity), title: await sw.getAttribute('title') });
      await p.waitForTimeout(3500);
      await sw.click(); await p.waitForTimeout(300);
      show(`E ${id} ${nm} on`, { toast: await toasts(p), op: await rowByName(p, nm).evaluate((r) => r.style.opacity) });
      await p.waitForTimeout(3500);
    }
    // product category chip x (user category) → dialog
    await tab(p, 'products');
    const x = p.locator('main button[title="Sil"]').first();
    if (await x.count()) { await x.click(); await p.waitForTimeout(300); show('E prodcat delete dialog', await modal(p)); await closeModal(p); }
    const pen = p.locator('main button[title^="Adı dəyiş"]').first();
    if (await pen.count()) { await pen.click(); await p.waitForTimeout(300); show('E prodcat edit modal', await modal(p)); await closeModal(p); }
    await p.locator('main button', { hasText: 'Yeni kateqoriya' }).click(); await p.waitForTimeout(300);
    show('E prodcat add modal', await modal(p));
    await p.locator('div[style*="position: fixed"] input').first().fill('meyve');
    await p.locator('div[style*="position: fixed"] button', { hasText: /^Əlavə et$/ }).click(); await p.waitForTimeout(400);
    show('E prodcat dup «meyve»', { open: Boolean(await modal(p)), toast: await toasts(p) });
    if (await modal(p)) await closeModal(p);
  }
  if (width >= 960 && (part === 'all' || part === 'norm')) {
    await tab(p, 'tasks');
    const row = rowByName(p, 'Budama');
    const inp = row.locator('input');
    show('N Budama before', await inp.evaluate((i) => [i.value, i.placeholder, i.type, i.className]));
    for (const v of ['', '0', '1,5', '-3', '12']) {
      await inp.fill(v); await p.waitForTimeout(250);
      show(`N «${v}»`, { value: await inp.inputValue(), ph: await inp.getAttribute('placeholder'), toast: await toasts(p) });
      await p.waitForTimeout(3300);
    }
    await inp.fill(''); await p.waitForTimeout(3300);
    const tog = row.locator('button', { hasText: /Tələb olunur|Tələb olunmur/ });
    show('N toggle before', await tog.innerText());
    await tog.click(); await p.waitForTimeout(300);
    show('N toggle after', { label: await tog.innerText(), toast: await toasts(p) });
    await p.waitForTimeout(3300); await tog.click(); await p.waitForTimeout(300);
    show('N Məhsul yığımı row', await rowByName(p, 'Məhsul yığımı').innerText());
    show('N Dərmanlama row', await rowByName(p, 'Dərmanlama').innerText());
    await tab(p, 'varieties');
    const pal = rowByName(p, 'Fuji').locator('span[title]');
    show('N Fuji palette', await pal.evaluateAll((a) => a.map((x) => `${x.title}${x.style.boxShadow ? '*' : ''}`)));
    await pal.nth(5).click(); await p.waitForTimeout(300);
    show('N Fuji after pick', { pal: await pal.evaluateAll((a) => a.map((x) => `${x.title}${x.style.boxShadow ? '*' : ''}`)), toast: await toasts(p) });
    show('N Fuji palette box', await pal.first().evaluate((x) => { const c = getComputedStyle(x); return [x.offsetWidth, x.offsetHeight, c.borderRadius]; }));
  }
  if (part === 'all' || part === 'allfarms') {
    await protoFarm(p, 'Bütün bağlar');
    await tab(p, 'tasks');
    const v = await view(p, 3); show('F tasks all farms', { banner: v.banner, th: v.th, rows: v.rows });
    show('F tasks Budama', await rowByName(p, 'Budama').innerText().catch(() => null));
    await header(p).click(); await p.waitForTimeout(300);
    show('F tasks + toast', { modal: Boolean(await modal(p)), toast: await toasts(p) });
    await p.waitForTimeout(3300);
    await tab(p, 'products');
    show('F products all farms', await view(p, 3));
    await tab(p, 'units');
    await header(p).click(); await p.waitForTimeout(300);
    show('F units + (shared)', { modal: (await modal(p))?.text?.slice(0, 2), toast: await toasts(p) });
    if (await modal(p)) await closeModal(p);
  }
  if (part === 'all' || part === 'ro') {
    const q = await openAs(browser, 'test@agroshefa.az');
    for (const id of ['products', 'varieties', 'tasks', 'workers']) {
      await tab(q, id);
      show(`R Mühasib ${id}`, await view(q, 2));
    }
    show('R Mühasib primary', await q.locator('main button.agri-btn').count());
  }
} finally {
  await browser.close();
}
