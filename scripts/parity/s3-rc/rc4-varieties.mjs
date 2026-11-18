// S3 RC4 inventory draft: Reyestr › Sortlar (varieties) on the prototype with the owner data: rows (base, user, extra
// from plantings), colour palette, switch and the `_varOff` prefix rule across orchards, «Yeni sort» add with the
// same-name-other-product rule, base-sort edit (ripen / keep override), user-sort edit, delete, detail, roles,
// «Bütün bağlar», phone. Map: wiki/prototype/Registry Catalog Logic.md §1, §3. Writes stay in the browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rc/rc4-varieties.mjs [width] [part]
//   part: all | view | palette | add | base | user | switch | extra | detail | allfarms | ro
import { chromium, open, tab, view, modal, toasts, state, rowByName, header, closeModal, saveBtn, clearToasts, farm, show, EMAIL, M } from './rc3-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const browser = await chromium.launch();
const V = { tabId: 'varieties' };
const fieldIn = (p, ph) => p.locator(`${M} input[placeholder="${ph}"]`);
const rowsOf = async (p) => (await view(p)).rows.map((r) => r.replace(/palette\(12; ring=([^)]*)\)/, 'PAL[$1]').replace(/btn\[Aktivdir\|rgb\(22, 163, 74\)\|40x22\]/, 'SW-on').replace(/btn\[Deaktivdir — seçimlərdə görünmür\|rgb\(203, 213, 225\)\|40x22\]/, 'SW-off').replace(/btn\[Redaktə et\|rgb\(255, 255, 255\)\|32x32\]/, 'ED'));
const addSort = async (p, { name, product, ripen, keep, dbl } = {}) => {
  await clearToasts(p);
  await header(p).click(); await p.waitForTimeout(300);
  await fieldIn(p, 'məs. Qırmızı Aport').fill(name);
  if (product) await p.locator(`${M} select`).first().selectOption({ label: product });
  if (ripen != null) await fieldIn(p, 'məs. Payız').fill(ripen);
  if (keep != null) await fieldIn(p, 'məs. 4-6').fill(keep);
  await p.waitForTimeout(150);
  const b = p.locator(`${M} button`, { hasText: /^Əlavə et$/ });
  if (dbl) await b.dblclick(); else await b.click();
  await p.waitForTimeout(400);
};
const after = async (p, tag, extra = {}) => show(tag, { open: Boolean(await modal(p)), toast: await toasts(p), rows: (await rowsOf(p)).filter((r) => !/^(Golden Delicious|Fuji|Gala|Mədrəsə|Bayanşirə|Rozblov|Cresthaven|Redhaven|Elegant Lady|Konfrans|Williams|Gülöyşə) /.test(r)), ...extra });
const editRow = async (p, name) => { await rowByName(p, name).locator('button[title="Redaktə et"]').click(); await p.waitForTimeout(300); };
try {
  if (on('view')) {
    const p = await open(browser, width, V);
    show('V view', await view(p));
    show('V header buttons', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && b.getBoundingClientRect().y < 160).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()}|${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}|${b.title}`; })));
    if (width >= 960) show('V palette cell', await rowByName(p, 'Fuji').evaluate((tr) => { const tds = [...tr.querySelectorAll('td')]; const td = tds.find((t) => t.querySelector('span[title^="#"]')); const box = td.querySelector('span[title^="#"]').parentElement; const cb = getComputedStyle(box); const sw = [...box.querySelectorAll('span[title^="#"]')]; return { box: `${cb.display}|gap ${cb.gap}|wrap ${cb.flexWrap}|maxw ${cb.maxWidth}|${Math.round(box.getBoundingClientRect().width)}x${Math.round(box.getBoundingClientRect().height)}`, swatches: sw.map((s) => `${s.title}|${s.offsetWidth}x${s.offsetHeight}|${getComputedStyle(s).borderRadius}|${getComputedStyle(s).cursor}${s.style.boxShadow ? `|${s.style.boxShadow}` : ''}`) }; }));
    for (const f of ['QA-SEZON', 'QA-Bağ']) { await farm(p, f); show(`V ${f} rows`, { head: (await view(p)).head, rows: await rowsOf(p) }); }
  }
  if (on('palette')) {
    const p = await open(browser, width, V);
    const pick = async (row, hex, tag) => { await clearToasts(p); await rowByName(p, row).locator(`span[title="${hex}"]`).click(); await p.waitForTimeout(300); show(tag, { toast: await toasts(p), ring: (await rowsOf(p)).find((r) => r.startsWith(`${row} `)), st: await state(p, ['userSortColors', 'userAudit']) }); };
    await pick('Fuji', '#7c3aed', 'P Fuji → #7c3aed');
    await pick('Fuji', '#7c3aed', 'P Fuji same colour again');
    await pick('Golden Delicious', '#ef4444', 'P Golden Delicious → #ef4444 (key)');
    await clearToasts(p); await rowByName(p, 'Gala').locator('span[title="#2563eb"]').dblclick(); await p.waitForTimeout(300);
    show('P Gala double click', { toast: await toasts(p), st: await state(p, ['userSortColors']) });
    await farm(p, 'QA-SEZON');
    show('P QA-SEZON Fuji ring (global colour)', (await rowsOf(p)).find((r) => r.startsWith('Fuji ')));
    await pick('QA-S Ağ Sinap', '#475569', 'P QA-S Ağ Sinap (user sort) → #475569');
    await farm(p, 'Bütün bağlar');
    await pick('Redhaven', '#16a34a', 'P Bütün bağlar Redhaven → #16a34a');
  }
  if (on('add')) {
    const p = await open(browser, width, V);
    await header(p).click(); await p.waitForTimeout(300);
    show('A open', await modal(p));
    for (const v of ['', 'Q', ' Q ', 'Qı', '   ']) { await fieldIn(p, 'məs. Qırmızı Aport').fill(v); await p.waitForTimeout(150); show(`A name «${v}»`, (await modal(p)).buttons[0]); }
    await fieldIn(p, 'məs. Qırmızı Aport').focus(); for (let i = 0; i < 3; i += 1) await p.keyboard.press('Tab');
    show('A Tab x3 focus', await p.evaluate(() => `${document.activeElement.tagName}|${document.activeElement.placeholder ?? ''}`));
    await p.keyboard.press('Escape'); await p.waitForTimeout(200); show('A Escape open', Boolean(await modal(p)));
    await p.mouse.click(5, 5); await p.waitForTimeout(200); show('A outside click open', Boolean(await modal(p)));
    await closeModal(p);
    for (const [n, pr] of [['golden delicious', 'Alma'], ['GOLDEN-DELICIOUS', 'Alma'], ['Golden', 'Alma'], ['gulöyşe', 'Nar'], ['Fuji', 'Alma']]) { await addSort(p, { name: n, product: pr }); await after(p, `A dup «${n}» on ${pr}`); if (await modal(p)) await closeModal(p); }
    await addSort(p, { name: 'Fuji', product: 'Armud' }); await after(p, 'A «Fuji» on Armud', { st: await state(p, ['userRegSorts', 'userAudit']) });
    await addSort(p, { name: 'fuji', product: 'Armud' }); await after(p, 'A «fuji» on Armud again');
    await addSort(p, { name: 'Konfrans', product: 'Şaftalı' }); await after(p, 'A «Konfrans» on Şaftalı');
    await addSort(p, { name: 'Gala', product: 'QA-Fındıq' }); await after(p, 'A «Gala» on QA-Fındıq');
    await addSort(p, { name: 'QA-Aport', product: 'Alma' }); await after(p, 'A «QA-Aport» (QA-Bağ user sort) on Alma in Quba');
    await addSort(p, { name: '  Qızıl Əhmədi  ', product: 'Alma', ripen: '  Payız ', keep: '4,5' }); await after(p, 'A valid «  Qızıl Əhmədi  » ripen «  Payız » keep «4,5»', { st: await state(p, ['userRegSorts', 'userAudit']) });
    await addSort(p, { name: 'Sarı Aport', product: 'Alma', keep: '-3', dbl: true }); await after(p, 'A «Sarı Aport» keep «-3» double click', { overlay: (await modal(p))?.text?.slice(0, 3) });
    if (await modal(p)) { await p.locator(`${M} button`).filter({ has: p.locator('svg') }).first().click(); await p.waitForTimeout(300); }
    await tab(p, 'products', width);
    show('A Məhsullar Sortlar after adds', (await view(p)).rows.slice(0, 5));
  }
  if (on('base')) {
    const p = await open(browser, width, V);
    await editRow(p, 'Golden Delicious');
    show('B modal', await modal(p));
    await fieldIn(p, 'məs. Payız').fill('Qış'); await fieldIn(p, 'məs. 4-6').fill('');
    await clearToasts(p); await saveBtn(p);
    show('B save ripen «Qış», keep empty', { toast: await toasts(p), row: (await rowsOf(p)).find((r) => r.startsWith('Golden Delicious ')), st: await state(p, ['userRegSortEdits', 'userAudit']) });
    await rowByName(p, 'Golden Delicious').locator('td').nth(2).click(); await p.waitForTimeout(300);
    show('B detail after override', (await modal(p))?.text); await p.locator(`${M} button`).filter({ has: p.locator('svg') }).first().click(); await p.waitForTimeout(300);
    await farm(p, 'QA-SEZON');
    show('B QA-SEZON row', (await rowsOf(p)).find((r) => r.startsWith('Golden Delicious ')));
    await farm(p, 'Quba Bağı');
    await editRow(p, 'Golden Delicious'); show('B modal prefilled', (await modal(p)).fields);
    await fieldIn(p, 'məs. Payız').fill('Payız'); await fieldIn(p, 'məs. 4-6').fill('6-8');
    await clearToasts(p); await saveBtn(p);
    show('B back to the seed values', { toast: await toasts(p), row: (await rowsOf(p)).find((r) => r.startsWith('Golden Delicious ')), st: await state(p, ['userRegSortEdits', 'userAudit']) });
    await editRow(p, 'Mədrəsə'); await fieldIn(p, 'məs. 4-6').fill('2'); await clearToasts(p); await saveBtn(p);
    show('B Mədrəsə keep «2» (seed «—»)', { toast: await toasts(p), row: (await rowsOf(p)).find((r) => r.startsWith('Mədrəsə ')), st: await state(p, ['userRegSortEdits']) });
    await editRow(p, 'Mədrəsə'); await clearToasts(p); await saveBtn(p);
    show('B Mədrəsə save again unchanged', { toast: await toasts(p), st: await state(p, ['userRegSortEdits', 'userAudit']) });
    await farm(p, 'Bütün bağlar');
    await editRow(p, 'Fuji'); show('B Bütün bağlar modal', (await modal(p))?.text);
    await fieldIn(p, 'məs. 4-6').fill('10'); await clearToasts(p); await saveBtn(p);
    show('B Bütün bağlar Fuji keep «10»', { toast: await toasts(p), st: await state(p, ['userRegSortEdits', 'userAudit']) });
    await farm(p, 'QA-SEZON');
    show('B QA-SEZON Fuji after the global key', (await rowsOf(p)).find((r) => r.startsWith('Fuji ')));
  }
  if (on('user')) {
    const p = await open(browser, width, { ...V, farmName: 'QA-Bağ' });
    show('U QA-Bağ rows', await rowsOf(p));
    await editRow(p, 'QA-Aport'); show('U modal', await modal(p));
    await fieldIn(p, 'məs. Qırmızı Aport').fill('QA-Aport2'); await p.locator(`${M} select`).first().selectOption({ label: 'Armud' });
    await clearToasts(p); await saveBtn(p);
    show('U rename + product', { toast: await toasts(p), rows: (await rowsOf(p)).filter((r) => /QA-Aport/.test(r)), st: await state(p, ['userRegSorts', 'userRenames', 'userAudit']) });
    await farm(p, 'Quba Bağı');
    show('U Quba Bağı rows after the edit', (await rowsOf(p)).filter((r) => /QA-/.test(r)));
    const q = await open(browser, width, { ...V, farmName: 'QA-Bağ' });
    await editRow(q, 'QA-Aport'); await fieldIn(q, 'məs. Qırmızı Aport').fill('Fuji'); await clearToasts(q); await saveBtn(q);
    show('U rename onto a base name «Fuji»', { toast: await toasts(q), rows: (await rowsOf(q)).filter((r) => /^Fuji/.test(r)) });
    const r = await open(browser, width, { ...V, farmName: 'QA-Bağ' });
    await editRow(r, 'QA-Aport'); await r.locator(`${M} button`, { hasText: /^Sil$/ }).click(); await r.waitForTimeout(300);
    show('U delete dialog', await modal(r));
    await clearToasts(r); await r.locator(`${M} button`, { hasText: /^Sil$/ }).last().click(); await r.waitForTimeout(400);
    show('U delete confirm', { toast: await toasts(r), rows: (await rowsOf(r)).filter((x) => /QA-/.test(x)), st: await state(r, ['userRegSorts', 'userAudit']) });
  }
  if (on('switch')) {
    const p = await open(browser, width, V);
    await clearToasts(p);
    await rowByName(p, 'Golden Delicious').locator('button[title^="Aktiv"]').click(); await p.waitForTimeout(300);
    show('W Golden Delicious off (Quba)', { toast: await toasts(p), row: (await rowsOf(p)).find((r) => r.includes('Golden Delicious')), st: await state(p, ['userAudit']), off: await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('agriUserData.v1')).userRegOff).filter((k) => k.startsWith('varieties'))) });
    await rowByName(p, 'Fuji').locator('button[title^="Aktiv"]').click(); await p.waitForTimeout(300);
    await tab(p, 'products', width);
    show('W Quba Məhsullar Alma', (await view(p)).rows[0]);
    await farm(p, 'QA-SEZON');
    show('W QA-SEZON Məhsullar Alma (leak?)', (await view(p)).rows[0]);
    await tab(p, 'varieties', width);
    show('W QA-SEZON Sortlar rows', (await rowsOf(p)).filter((r) => /Golden|Fuji/.test(r)));
    await p.locator('.agri-nav', { hasText: /Əkmə/ }).first().click().catch(() => {}); await p.waitForTimeout(300);
  }
  if (on('extra')) {
    const mutate = (u) => { const base = u.userEkmeler.find((e) => e.kvartalId === 'f1k1'); u.userEkmeler.push({ ...base, id: 'rc4x1', sort: 'Qızıl Əhmədi', seasons: [] }, { ...base, id: 'rc4x2', sort: 'Gold', seasons: [] }, { ...base, id: 'rc4x3', sort: 'Golden Delicious', seasons: [] }); };
    const p = await open(browser, width, { ...V, mutate });
    show('X rows', { head: (await view(p)).head, rows: await rowsOf(p) });
    if (width >= 960) {
      await rowByName(p, 'Qızıl Əhmədi').locator('td').nth(1).click(); await p.waitForTimeout(300);
      show('X detail of the extra row', await modal(p));
      await p.locator(`${M} button`, { hasText: /^Redaktə et$/ }).click().catch(() => {}); await p.waitForTimeout(300);
      show('X detail «Redaktə et» click', { overlay: (await modal(p))?.text?.slice(0, 2), toast: await toasts(p) });
      if (await modal(p)) await p.locator(`${M} button`).filter({ has: p.locator('svg') }).first().click().catch(() => {});
      await clearToasts(p);
      await rowByName(p, 'Qızıl Əhmədi').locator('span[title="#0ea5e9"]').click(); await p.waitForTimeout(300);
      show('X palette on extra', { toast: await toasts(p), st: await state(p, ['userSortColors']) });
      await rowByName(p, 'Qızıl Əhmədi').locator('button[title^="Aktiv"]').click(); await p.waitForTimeout(300);
      show('X switch on extra', { toast: await toasts(p), row: (await rowsOf(p)).find((r) => r.startsWith('Qızıl')) });
      await rowByName(p, 'Golden Delicious').locator('td').nth(1).click(); await p.waitForTimeout(300);
      show('X detail Golden Delicious (planting sorts Golden + Golden Delicious)', (await modal(p))?.text);
      await p.locator(`${M} button`).filter({ has: p.locator('svg') }).first().click().catch(() => {}); await p.waitForTimeout(300);
    }
    await farm(p, 'QA-SEZON');
    show('X QA-SEZON rows (extra is per orchard)', (await rowsOf(p)).filter((r) => /Qızıl|Gold /.test(r)));
  }
  if (on('detail')) {
    const p = await open(browser, width, V);
    for (const n of ['Fuji', 'Golden Delicious', 'Mədrəsə', 'Konfrans']) {
      await (width < 960 ? p.locator('main div[style*="border-radius: 12px"][style*="cursor: pointer"]', { hasText: new RegExp(`^${n}`) }).first() : rowByName(p, n).locator('td').nth(1)).click(); await p.waitForTimeout(300);
      show(`T detail «${n}»`, await modal(p));
      await p.keyboard.press('Escape'); await p.waitForTimeout(200); show(`T «${n}» Escape open`, Boolean(await modal(p)));
      await p.locator(`${M} button`).filter({ has: p.locator('svg') }).first().click().catch(() => {}); await p.waitForTimeout(300);
    }
    if (width >= 960) {
      await rowByName(p, 'Fuji').locator('td').first().click(); await p.waitForTimeout(300);
      await p.locator(`${M} button`, { hasText: /^Redaktə et$/ }).click(); await p.waitForTimeout(300);
      show('T detail Fuji → Redaktə et', (await modal(p))?.text);
    }
  }
  if (on('allfarms')) {
    const p = await open(browser, width, { ...V, farmName: 'Bütün bağlar' });
    show('F view', { head: (await view(p)).head, th: (await view(p)).th, rows: await rowsOf(p), cards: (await view(p)).cards.slice(0, 3) });
    await clearToasts(p); await header(p).click(); await p.waitForTimeout(300);
    show('F header +', { open: Boolean(await modal(p)), toast: await toasts(p) });
    if (width >= 960) {
      await clearToasts(p);
      await rowByName(p, 'Gala').locator('button[title^="Aktiv"]').click(); await p.waitForTimeout(300);
      show('F Gala off in Bütün bağlar', { toast: await toasts(p), off: await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('agriUserData.v1')).userRegOff).filter((k) => k.startsWith('varieties'))), row: (await rowsOf(p)).find((r) => r.startsWith('Gala ')) });
      await editRow(p, 'QA-S Kordia'); await fieldIn(p, 'məs. 4-6').fill('3'); await clearToasts(p); await saveBtn(p);
      show('F user sort edit in Bütün bağlar', { toast: await toasts(p), st: await state(p, ['userRegSorts', 'userAudit']) });
      await farm(p, 'QA-Bağ');
      show('F QA-Bağ rows after the Bütün bağlar edit', (await rowsOf(p)).filter((r) => /QA-S/.test(r)));
      await farm(p, 'Quba Bağı');
      show('F Quba Gala row after the global key', (await rowsOf(p)).find((r) => r.startsWith('Gala ')));
      await tab(p, 'products', width);
      show('F Quba Məhsullar Alma', (await view(p)).rows[0]);
    }
  }
  if (on('ro')) {
    for (const role of ['muhasib', 'baxis']) {
      const p = await open(browser, width, { ...V, email: EMAIL[role] });
      show(`R ${role}`, { v: await view(p, 3) });
      if (width >= 960) { await rowByName(p, 'Fuji').locator('td').first().click(); await p.waitForTimeout(300); show(`R ${role} detail Fuji`, await modal(p)); }
    }
  }
} finally {
  await browser.close();
}
