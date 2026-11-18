// S3 RC3 inventory draft: Reyestr › Məhsullar (products) on the prototype with the owner data: rows, category chips,
// «Yeni məhsul» add / edit / delete, «Məhsul kateqoriyası» (prodcat) add / rename / delete, switch, detail, roles,
// «Bütün bağlar», phone. Map: wiki/prototype/Registry Catalog Logic.md §1, §2. Writes stay in the browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rc/rc3-products.mjs [width] [part]
//   part: all | view | chips | add | dup | edit | prodcat | spread | extra | detail | switch | allfarms | ro
import { chromium, open, tab, view, modal, toasts, state, rowByName, header, closeModal, saveBtn, clearToasts, farm, show, EMAIL, M } from './rc3-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const browser = await chromium.launch();
const nameIn = (p) => p.locator(`${M} input`).first();
const after = async (p, tag) => { show(tag, { open: Boolean(await modal(p)), toast: await toasts(p), rows: (await view(p)).rows }); };
const addProduct = async (p, { name, cat, catNew, unit, dbl } = {}) => {
  await clearToasts(p);
  await header(p).click(); await p.waitForTimeout(300);
  await nameIn(p).fill(name);
  if (cat) await p.locator(`${M} select`).first().selectOption({ label: cat });
  if (catNew != null) { await p.locator(`${M} select`).first().selectOption({ label: '+ Yeni kateqoriya əlavə et' }); await p.waitForTimeout(150); await p.locator(`${M} input[placeholder^="yeni kateqoriya"]`).fill(catNew); }
  if (unit != null) await p.locator(`${M} input[placeholder="məs. kq / ton"]`).fill(unit);
  await p.waitForTimeout(150);
  const b = p.locator(`${M} button`, { hasText: /^Əlavə et$/ });
  if (dbl) await b.dblclick(); else await b.click();
  await p.waitForTimeout(400);
};
try {
  if (on('view')) {
    const p = await open(browser, width);
    show('V view', await view(p));
    show('V header buttons', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && b.getBoundingClientRect().y < 160).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()}|${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}|${b.title}`; })));
    show('V icons', await p.evaluate(() => [...document.querySelectorAll('main button[title="Sil"] svg, main button[title^="Adı dəyiş"] svg, main button svg')].slice(0, 3).map((s) => `${s.parentElement.title || s.parentElement.innerText}|${s.getBoundingClientRect().width}x${s.getBoundingClientRect().height}`)));
    if (width < 960) show('V card style', await p.evaluate(() => { const c = [...document.querySelectorAll('main div')].find((d) => d.style.cursor === 'pointer' && d.style.borderRadius === '12px'); if (!c) return null; const cs = getComputedStyle(c); const st = [...c.querySelectorAll('span')].find((s) => /^(Aktiv|Deaktiv)$/.test(s.innerText.trim())); return { pad: cs.padding, border: cs.borderTopColor, st: st && [getComputedStyle(st).backgroundColor, getComputedStyle(st).color, getComputedStyle(st).fontSize], ed: [...c.querySelectorAll('button')].map((b) => `${b.innerText}|${b.offsetWidth}x${b.offsetHeight}`) }; }));
  }
  if (on('chips')) {
    const p = await open(browser, width);
    for (const c of ['Meyvə', 'Meyvə', 'Sirf test ucun', 'Hamısı']) {
      await p.locator('main button', { hasText: new RegExp(`^${c} · `) }).first().click(); await p.waitForTimeout(250);
      const v = await view(p); show(`C click «${c}»`, { head: v.head, chips: v.chips.map((x) => x.split('|').slice(0, 3).join('|')), rowCount: v.rowCount, rows: v.rows, cards: v.cards.length, empty: await p.evaluate(() => document.querySelector('main table tbody')?.innerText ?? null) });
    }
    await p.locator('main button', { hasText: /^Sirf test ucun · / }).dblclick(); await p.waitForTimeout(250);
    show('C dblclick «Sirf test ucun»', { rowCount: (await view(p)).rowCount });
  }
  if (on('add')) {
    const p = await open(browser, width);
    await header(p).click(); await p.waitForTimeout(300);
    show('A open', await modal(p));
    await nameIn(p).focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
    show('A Tab x2 focus', await p.evaluate(() => `${document.activeElement.tagName}|${document.activeElement.placeholder ?? ''}|${document.activeElement.value ?? ''}`));
    for (const v of ['', 'A', ' A ', 'Al', '12', '   ']) { await nameIn(p).fill(v); await p.waitForTimeout(150); show(`A name «${v}»`, (await modal(p)).buttons[0]); }
    await p.locator(`${M} select`).first().selectOption({ label: '+ Yeni kateqoriya əlavə et' }); await p.waitForTimeout(200);
    show('A new cat open', await modal(p));
    await nameIn(p).fill('Limon');
    for (const v of ['', 'S', ' S ', 'Si']) { await p.locator(`${M} input[placeholder^="yeni kateqoriya"]`).fill(v); await p.waitForTimeout(150); show(`A new cat «${v}»`, (await modal(p)).buttons[0]); }
    await p.keyboard.press('Escape'); await p.waitForTimeout(200); show('A Escape open', Boolean(await modal(p)));
    await p.mouse.click(5, 5); await p.waitForTimeout(200); show('A outside click open', Boolean(await modal(p)));
    await closeModal(p);
    // valid adds
    await addProduct(p, { name: '  Fındıq  ', unit: '  kq  ' }); await after(p, 'A valid «  Fındıq  » unit «  kq  »');
    show('A valid state', await state(p, ['userProducts', 'userAudit']));
    await addProduct(p, { name: 'Limon', catNew: 'MEYVƏ' }); await after(p, 'A «Limon» new cat «MEYVƏ»');
    await addProduct(p, { name: 'Portağal', catNew: 'meyve' }); await after(p, 'A «Portağal» new cat «meyve»');
    show('A prodcats', await state(p, ['userProdCats', 'userAudit']));
    show('A chips', (await view(p)).chips.map((x) => x.split('|')[0]));
    await addProduct(p, { name: 'Heyva', catNew: 'sitrus' }); await after(p, 'A «Heyva» new cat «sitrus»');
    await addProduct(p, { name: 'Ərik', dbl: true }); await after(p, 'A «Ərik» double click');
    show('A state end', await state(p, ['userProducts']));
  }
  if (on('dup')) {
    const p = await open(browser, width);
    for (const n of ['alma', 'ALMA', 'Armud', 'şaftalı', 'saftali', 'qa-findiq', 'QA Fındıq', 'Nar ']) { await addProduct(p, { name: n }); await after(p, `D dup «${n}»`); await closeModal(p); }
    // a switched-off user product is not in productNames (P:16578)
    await rowByName(p, 'QA-Fındıq').locator('button[title^="Aktiv"]').click(); await p.waitForTimeout(300);
    await clearToasts(p);
    await addProduct(p, { name: 'QA-Fındıq' }); await after(p, 'D dup «QA-Fındıq» while off');
    // a switched-off base product is still a sortsByProduct key
    await rowByName(p, 'Nar').locator('button[title^="Aktiv"]').click(); await p.waitForTimeout(300);
    await addProduct(p, { name: 'nar' }); await after(p, 'D dup «nar» while off'); await closeModal(p);
    // name of another orchard's product (Gilas is QA-SEZON's)
    await addProduct(p, { name: 'Gilas' }); await after(p, 'D «Gilas» (QA-SEZON product) in Quba Bağı');
  }
  if (on('edit')) {
    const p = await open(browser, width);
    await rowByName(p, 'QA-Fındıq').locator('button[title="Redaktə et"]').click(); await p.waitForTimeout(300);
    show('E modal', await modal(p));
    await nameIn(p).fill('Alma'); await saveBtn(p); await after(p, 'E rename → «Alma»');
    show('E state', await state(p, ['userProducts', 'userAudit']));
    const q = await open(browser, width);
    await rowByName(q, 'QA-Fındıq').locator('button[title="Redaktə et"]').click(); await q.waitForTimeout(300);
    await q.locator(`${M} select`).first().selectOption({ label: 'Sirf test ucun' });
    await q.locator(`${M} input[placeholder="məs. kq / ton"]`).fill('');
    await saveBtn(q); await after(q, 'E cat → «Sirf test ucun», unit empty');
    show('E chips', (await view(q)).chips.map((x) => x.split('|')[0]));
    await rowByName(q, 'QA-Fındıq').locator('button[title="Redaktə et"]').click(); await q.waitForTimeout(300);
    await saveBtn(q); await after(q, 'E same values again');
    show('E audit same', await state(q, ['userAudit']));
    await rowByName(q, 'QA-Fındıq').locator('button[title="Redaktə et"]').click(); await q.waitForTimeout(300);
    await q.locator(`${M} button`, { hasText: /^Sil$/ }).click(); await q.waitForTimeout(300);
    show('E delete dialog', await modal(q));
    await q.locator(`${M} button`, { hasText: /^Ləğv et$/ }).last().click(); await q.waitForTimeout(300);
    show('E delete cancel', { open: Boolean(await modal(q)), rows: (await view(q)).rowCount });
    await rowByName(q, 'QA-Fındıq').locator('button[title="Redaktə et"]').click(); await q.waitForTimeout(300);
    await q.locator(`${M} button`, { hasText: /^Sil$/ }).click(); await q.waitForTimeout(300);
    const btns = (await modal(q)).buttons; show('E delete buttons', btns);
    await q.locator(`${M} button`).filter({ hasText: /Sil|silin/ }).last().click(); await q.waitForTimeout(400);
    await after(q, 'E delete confirm');
    show('E delete state', await state(q, ['userProducts', 'userAudit']));
  }
  if (on('prodcat')) {
    const p = await open(browser, width);
    await p.locator('main button', { hasText: 'Yeni kateqoriya' }).click(); await p.waitForTimeout(300);
    show('P add modal', await modal(p));
    for (const v of ['', 'A', ' A ', 'Ab']) { await nameIn(p).fill(v); await p.waitForTimeout(150); show(`P name «${v}»`, (await modal(p)).buttons[0]); }
    for (const v of ['meyve', 'SIRF TEST UCUN', 'cekirdekli-meyve', 'Üzüm']) { await clearToasts(p); await nameIn(p).fill(v); await saveBtn(p); show(`P dup «${v}»`, { open: Boolean(await modal(p)), toast: await toasts(p) }); if (!(await modal(p))) { await p.locator('main button', { hasText: 'Yeni kateqoriya' }).click(); await p.waitForTimeout(300); } }
    await clearToasts(p); await nameIn(p).fill('  Tropik  '); await saveBtn(p);
    show('P valid «  Tropik  »', { open: Boolean(await modal(p)), toast: await toasts(p), chips: (await view(p)).chips.map((x) => x.split('|')[0]), st: await state(p, ['userProdCats', 'userAudit']) });
    await p.locator('main button[title^="Adı dəyiş"]').last().click(); await p.waitForTimeout(300);
    show('P edit modal', await modal(p));
    await clearToasts(p); await nameIn(p).fill('Meyvə'); await saveBtn(p);
    show('P rename «Tropik» → «Meyvə»', { open: Boolean(await modal(p)), toast: await toasts(p), chips: (await view(p)).chips.map((x) => x.split('|')[0]), st: await state(p, ['userProdCats', 'userAudit']) });
    await header(p).click(); await p.waitForTimeout(300);
    show('P product cat options after rename', (await modal(p)).fields[1]); await closeModal(p);
    await p.locator('main button[title="Sil"]').first().click(); await p.waitForTimeout(300);
    show('P delete dialog (unused)', await modal(p)); await closeModal(p);
  }
  if (on('spread')) {
    const p = await open(browser, width);
    await addProduct(p, { name: 'Limon', catNew: 'Tropik' });
    show('S Quba add «Limon» cat «Tropik»', { toast: await toasts(p), chips: (await view(p)).chips.map((x) => x.split('|')[0]) });
    await farm(p, 'QA-SEZON');
    show('S QA-SEZON chips', (await view(p)).chips.map((x) => x.split('|')[0]));
    await p.locator('main button[title^="Adı dəyiş"]').last().click(); await p.waitForTimeout(300);
    await clearToasts(p); await nameIn(p).fill('Tropik2'); await saveBtn(p);
    show('S QA-SEZON rename → «Tropik2»', { toast: await toasts(p), chips: (await view(p)).chips.map((x) => x.split('|')[0]), st: await state(p, ['userProdCats', 'userAudit']) });
    await farm(p, 'Quba Bağı');
    show('S Quba after rename', { rows: (await view(p)).rows, chips: (await view(p)).chips.map((x) => x.split('|')[0]) });
    const x = p.locator('main button[title="Sil"]').last(); await x.click(); await p.waitForTimeout(300);
    show('S delete dialog (used)', await modal(p));
    await p.locator(`${M} button`).filter({ hasText: /Sil|silin/ }).last().click(); await p.waitForTimeout(400);
    show('S after delete', { toast: await toasts(p), chips: (await view(p)).chips.map((x) => x.split('|')[0]), rows: (await view(p)).rows, st: await state(p, ['userProdCats', 'userAudit']) });
    await header(p).click(); await p.waitForTimeout(300);
    show('S product cat options after delete', (await modal(p)).fields[1]); await closeModal(p);
    await rowByName(p, 'Limon').locator('button[title="Redaktə et"]').click(); await p.waitForTimeout(300);
    show('S edit of a product whose category was deleted', (await modal(p)).fields); await closeModal(p);
  }
  if (on('extra')) {
    const p = await open(browser, width);
    await addProduct(p, { name: 'Limon', catNew: 'Tropik' }); await clearToasts(p);
    const chipX = (c) => p.locator('main span').filter({ has: p.locator('button', { hasText: new RegExp(`^${c} · `) }) }).locator('button[title="Sil"]');
    await chipX('Tropik').click(); await p.waitForTimeout(300);
    show('X delete dialog (used «Tropik»)', await modal(p));
    await p.locator(`${M} button`, { hasText: /^Sil$/ }).last().click(); await p.waitForTimeout(400);
    const v = await view(p);
    show('X after delete of a used category', { toast: await toasts(p), chips: v.chips.map((x) => x.split('|')[0]), rows: v.rows, st: await state(p, ['userProdCats', 'userAudit']) });
    await p.locator('main button', { hasText: /^Tropik · / }).click(); await p.waitForTimeout(250);
    show('X filter by the deleted category', (await view(p)).rows);
    await p.locator('main button', { hasText: /^Hamısı · / }).click(); await p.waitForTimeout(250);
    await p.locator('main button', { hasText: /^Sirf test ucun · / }).click(); await p.waitForTimeout(250);
    show('X empty filter main text', await p.evaluate(() => document.querySelector('main').innerText.split('\n').filter(Boolean).slice(0, 30)));
    await p.locator('main button', { hasText: /^Hamısı · / }).click(); await p.waitForTimeout(250);
    await addProduct(p, { name: 'Ərik', dbl: true });
    show('X after double click save', { overlay: (await modal(p))?.text, rows: (await view(p)).rowCount });
  }
  if (on('detail')) {
    const p = await open(browser, width);
    for (const n of ['Alma', 'Üzüm', 'Nar', 'QA-Fındıq']) {
      await (width < 960 ? p.locator('main div[style*="border-radius: 12px"][style*="cursor: pointer"]', { hasText: new RegExp(`^${n}`) }).first() : rowByName(p, n).locator('td').nth(2)).click(); await p.waitForTimeout(300);
      show(`T detail «${n}»`, await modal(p));
      await p.keyboard.press('Escape'); await p.waitForTimeout(200); show(`T «${n}» after Escape open`, Boolean(await modal(p)));
      await p.mouse.click(5, 5); await p.waitForTimeout(200); show(`T «${n}» after outside open`, Boolean(await modal(p)));
      await p.locator(`${M} button`).filter({ has: p.locator('svg') }).first().click().catch(() => {}); await p.waitForTimeout(300);
    }
    await rowByName(p, 'QA-Fındıq').locator('td').first().click(); await p.waitForTimeout(300);
    await p.locator(`${M} button`, { hasText: /^Redaktə et$/ }).click().catch(() => {}); await p.waitForTimeout(300);
    show('T detail QA-Fındıq → Redaktə et', (await modal(p))?.text?.slice(0, 2));
  }
  if (on('switch')) {
    const p = await open(browser, width);
    await clearToasts(p);
    await rowByName(p, 'Nar').locator('button[title^="Aktiv"]').click(); await p.waitForTimeout(300);
    show('W Nar off', { toast: await toasts(p), rows: (await view(p)).rows, st: await state(p, ['userRegOff', 'userAudit']) });
    await tab(p, 'varieties', width); await header(p).click(); await p.waitForTimeout(300);
    show('W «Yeni sort» product options with Nar off', (await modal(p)).fields[1]); await closeModal(p);
    await farm(p, 'QA-SEZON'); await tab(p, 'products', width);
    show('W QA-SEZON rows', (await view(p)).rows);
    await farm(p, 'Bütün bağlar');
    show('W Bütün bağlar rows', (await view(p)).rows);
    await clearToasts(p);
    await rowByName(p, 'Üzüm').locator('button[title^="Aktiv"]').click(); await p.waitForTimeout(300);
    show('W Bütün bağlar Üzüm off', { toast: await toasts(p), st: await state(p, ['userRegOff', 'userAudit']) });
    await farm(p, 'QA-SEZON');
    show('W QA-SEZON after the global key', (await view(p)).rows);
    await tab(p, 'varieties', width); await header(p).click(); await p.waitForTimeout(300);
    show('W QA-SEZON «Yeni sort» product options with the global Üzüm key', (await modal(p)).fields[1]); await closeModal(p);
    await tab(p, 'products', width);
    await clearToasts(p);
    await rowByName(p, 'Üzüm').locator('button[title^="Aktiv"]').click(); await p.waitForTimeout(300);
    show('W QA-SEZON Üzüm switch click (shown on)', { toast: await toasts(p), rows: (await view(p)).rows.slice(0, 3), st: await state(p, ['userRegOff']) });
  }
  if (on('allfarms')) {
    const p = await open(browser, width, { farmName: 'Bütün bağlar' });
    show('F view', await view(p));
    await clearToasts(p); await header(p).click(); await p.waitForTimeout(300);
    show('F header +', { open: Boolean(await modal(p)), toast: await toasts(p) });
    await clearToasts(p);
    await p.locator('main button', { hasText: 'Yeni kateqoriya' }).click(); await p.waitForTimeout(300);
    show('F prodcat modal', (await modal(p))?.text);
    await nameIn(p).fill('Tropik'); await saveBtn(p);
    show('F prodcat save', { open: Boolean(await modal(p)), toast: await toasts(p), chips: (await view(p)).chips.map((x) => x.split('|')[0]), st: await state(p, ['userProdCats', 'userAudit']) });
    await rowByName(p, 'QA-Fındıq').locator('button[title="Redaktə et"]').click(); await p.waitForTimeout(300);
    show('F edit modal', (await modal(p))?.text);
    await clearToasts(p); await nameIn(p).fill('QA-Fındıq2'); await saveBtn(p);
    show('F rename all orchards', { toast: await toasts(p), rows: (await view(p)).rows, st: await state(p, ['userProducts', 'userAudit']) });
  }
  if (on('ro')) {
    for (const [role, farmName] of [['muhasib', null], ['muhasib', 'Quba Bağı'], ['baxis', null]]) {
      const p = await open(browser, width, { email: EMAIL[role], farmName: farmName ?? undefined });
      const v = await view(p);
      show(`R ${role} ${farmName ?? 'default'}`, v);
      await p.locator('main button', { hasText: /^Meyvə · / }).first().click().catch(() => {}); await p.waitForTimeout(200);
      show(`R ${role} chip click`, (await view(p)).chips?.map((x) => x.split('|').slice(0, 3).join('|')));
      if (width >= 960) { await rowByName(p, 'Alma').locator('td').first().click(); await p.waitForTimeout(300); show(`R ${role} detail Alma`, await modal(p)); }
    }
  }
} finally {
  await browser.close();
}
