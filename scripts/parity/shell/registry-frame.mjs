// M6 Registry frame: tabs, titles, columns, banners, search, sort, deactivate / restore, delete dialog, «Bütün bağlar»,
// phone select and cards, import modal. Map: wiki/prototype/Registry Logic.md (+ Registry Import Logic.md).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/shell/registry-frame.mjs proto [width]
// Prototype only (the app has no full Registry yet). Writes happen in the throw-away browser context only.
import { chromium, openProto, protoFarm } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[3] ?? 1280);
const phone = width < 820;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

const toast = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.style.zIndex === '130').map((d) => d.innerText.trim()).join(' | '));
const head = (p) => p.evaluate(() => { const m = document.querySelector('main'); const t = m.querySelector('div > div > div'); return m.innerText.split('\n').slice(0, 3); });
const table = (p, n = 3) => p.evaluate((n) => {
  const t = document.querySelector('main table'); if (!t) return null;
  const th = [...t.querySelectorAll('thead th')].map((e) => e.innerText.trim());
  const rows = [...t.querySelectorAll('tbody tr')];
  return { th, count: rows.length, first: rows.slice(0, n).map((r) => [...r.cells].map((c) => c.innerText.trim() || (c.querySelector('button') ? `[btn ${c.querySelector('button').title || ''}]` : ''))), dim: rows.filter((r) => r.style.opacity === '0.5').length };
}, n);
const cards = (p) => p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => /border-radius: 12px/.test(d.getAttribute('style') || '') && d.style.cursor === 'pointer' && d.style.flexDirection === 'column').slice(0, 3).map((d) => { const r = d.getBoundingClientRect(); return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, text: d.innerText.split('\n') }; }));
const banner = (p) => p.evaluate(() => [...document.querySelectorAll('main span')].filter((s) => /line-height: 1.5/.test(s.getAttribute('style') || '') && s.closest('div')?.style.background === 'rgb(248, 250, 252)').map((s) => s.innerText.trim()).slice(0, 2));
const headBtns = (p) => p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && b.getBoundingClientRect().y < 160).map((b) => b.innerText.trim()).filter(Boolean));
const dialog = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && /rgba\(15, 23, 42, 0\.(5|42)\)/.test(getComputedStyle(d).backgroundColor)).at(-1);
  if (!ov) return null; const card = ov.firstElementChild; const r = card.getBoundingClientRect(); const c = getComputedStyle(ov);
  return { z: c.zIndex, box: `${Math.round(r.width)}x${Math.round(r.height)}`, text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    buttons: [...card.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => { const s = getComputedStyle(b); return `${b.innerText.trim()}|${s.backgroundColor}|${s.color}|${s.cursor}`; }) };
});

async function goReg(p) {
  if (phone) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
  await p.waitForTimeout(800);
  if (phone) { // the drawer stays open on Reyestr (sub-nav): close it with the backdrop
    await p.mouse.click(380, 600); await p.waitForTimeout(400);
  }
}
async function tab(p, label) {
  if (phone) {
    const sel = p.locator('main select').first();
    const v = await sel.evaluate((s, l) => [...s.options].find((o) => o.text === l)?.value, label);
    if (v) { await sel.selectOption(v); await p.waitForTimeout(600); return true; }
    return false;
  }
  await p.locator('aside div', { hasText: new RegExp(`^${label}$`) }).last().click();
  await p.waitForTimeout(600);
  return true;
}

try {
  const p = await openProto(browser, width);
  await goReg(p);
  show('R0 head', await head(p));
  show('R0 header buttons', await headBtns(p));
  if (phone) {
    show('R0 select', await p.locator('main select').first().evaluate((s) => ({ label: s.closest('label').innerText.split('\n')[0], opts: [...s.options].map((o) => o.text), h: Math.round(s.getBoundingClientRect().height) })));
    show('R0 cards', await cards(p));
  } else {
    show('R0 sidebar subs', await p.locator('aside').innerText());
  }
  for (const t of ['Müştərilər', 'Təchizatçılar', 'Torpaq sahibləri', 'İşçilər', 'Günəmuzd kateqoriyaları', 'Məhsullar', 'Sortlar', 'Əməliyyatlar', 'Materiallar', 'Vahidlər', 'İtki səbəbləri', 'Maliyyə kateqoriyaları', 'Sistem girişi & Rollar', 'Tənzimləmələr']) {
    if (!(await tab(p, t))) { show(`T ${t}`, 'no option'); continue; }
    show(`T ${t}`, { head: await head(p), btns: await headBtns(p), banner: await banner(p), table: phone ? null : await table(p, 1), cards: phone ? (await cards(p)).slice(0, 1) : null });
  }
  if (phone) { // select edge: Torpaq sahibləri is not an option; after it, choosing Təchizatçılar
    await p.locator('button:visible').first().click(); await p.waitForTimeout(400);
    await p.locator('aside div', { hasText: /^Torpaq sahibləri$/ }).last().click(); await p.waitForTimeout(600);
    show('S1 landowners via drawer', await head(p));
    await tab(p, 'Müştərilər'); await tab(p, 'Təchizatçılar');
    show('S2 select Müştərilər → Təchizatçılar after landowners', await head(p));
  }
  await tab(p, 'Müştərilər');
  // search
  const q = p.locator('main input[placeholder="bu siyahıda axtar…"]');
  for (const v of ['bakı', 'BAKI', 'Hüquqi', 'zzzz', '  ']) {
    await q.fill(v); await p.waitForTimeout(400);
    show(`Q «${v}»`, { head: await head(p), rows: phone ? (await cards(p)).length : (await table(p, 1))?.count, clear: await p.locator('main button', { hasText: 'Təmizlə' }).count() });
  }
  await q.fill('bakı'); await p.waitForTimeout(300);
  await tab(p, 'Təchizatçılar');
  show('Q kept on tab switch', { val: await q.inputValue(), rows: phone ? null : (await table(p, 1))?.count });
  await p.locator('main button', { hasText: 'Təmizlə' }).click().catch(() => {}); await p.waitForTimeout(300);
  show('Q after Təmizlə', await q.inputValue());
  await tab(p, 'Müştərilər');
  if (!phone) {
    // sort: Ad header three clicks, then Balans
    for (let i = 0; i < 3; i++) {
      await p.locator('main table thead th').first().click(); await p.waitForTimeout(300);
      const t = await table(p, 40); show(`O Ad click ${i + 1}`, { th0: t.th[0], names: t.first.map((r) => r[0]).slice(0, 40) });
    }
    const balIx = (await table(p, 1)).th.findIndex((x) => /^balans/i.test(x));
    for (let i = 0; i < 2; i++) {
      await p.locator('main table thead th').nth(balIx).click(); await p.waitForTimeout(300);
      const t = await table(p, 40); show(`O Balans click ${i + 1}`, { th: t.th[balIx], bal: t.first.map((r) => r[balIx]) });
    }
    await p.locator('main table thead th').nth(balIx).click(); await p.waitForTimeout(300);
    show('O th styles', await p.locator('main table thead th').evaluateAll((ths) => ths.map((t) => { const c = getComputedStyle(t); return `${t.innerText}|${c.cursor}|${c.textAlign}|${c.fontSize}|${c.fontWeight}|${c.color}`; })));
    show('O cell styles', await p.locator('main table tbody tr').first().locator('td').evaluateAll((tds) => tds.map((t) => { const c = getComputedStyle(t); const b = t.querySelector('button,a'); const bc = b ? getComputedStyle(b) : null; return `${t.innerText.slice(0, 20)}|${c.color}|${c.fontWeight}|${c.cursor}|${c.textAlign}${bc ? `|el ${b.tagName} ${bc.color} ${bc.fontWeight} ${bc.textDecorationLine} ${bc.backgroundColor} ${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}` : ''}`; })));
    // deactivate / restore on the first row
    const sw = p.locator('main table tbody tr').first().locator('button[title^="Aktiv"], button[title^="Deaktiv"]').first();
    show('D sw title before', await sw.getAttribute('title'));
    await sw.click(); await p.waitForTimeout(500);
    show('D after off', { toast: await toast(p), title: await p.locator('main table tbody tr').first().locator('button[title]').first().getAttribute('title'), dim: (await table(p, 1)).dim });
    await p.locator('main table tbody tr').first().locator('button[title^="Deaktiv"]').first().click(); await p.waitForTimeout(500);
    show('D after on', { toast: await toast(p), dim: (await table(p, 1)).dim });
    // delete dialog through the edit modal for each of the first rows until a free and a used one are seen
    const n = Math.min(8, (await table(p, 1)).count); const seen = {};
    for (let i = 0; i < n && Object.keys(seen).length < 3; i++) {
      await p.locator('main table tbody tr').nth(i).locator('button[title="Redaktə et"]').click(); await p.waitForTimeout(400);
      await p.locator('button', { hasText: /^Sil$/ }).last().click(); await p.waitForTimeout(400);
      const d = await dialog(p); const kind = d.text.some((t) => /Açıq balans/.test(t)) ? 'blocked' : d.text.some((t) => /sərbəst/.test(t)) ? 'free' : 'warn';
      if (!seen[kind]) { seen[kind] = 1; show(`X delete ${kind}`, d); }
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      const afterEsc = Boolean(await dialog(p));
      await p.mouse.click(5, 5); await p.waitForTimeout(200);
      if (!seen.esc) { seen.esc = 1; show('X Escape / outside keep open', [afterEsc, Boolean(await dialog(p))]); }
      await p.locator('button', { hasText: /^Ləğv et$/ }).last().click(); await p.waitForTimeout(300);
    }
    // free variant: the landowner without movements
    await tab(p, 'Torpaq sahibləri');
    await p.locator('main table tbody tr').first().locator('button[title="Redaktə et"]').click(); await p.waitForTimeout(400);
    show('X edit modal landowner', await dialog(p));
    await p.locator('button', { hasText: /^Sil$/ }).last().click(); await p.waitForTimeout(400);
    show('X delete landowner', await dialog(p));
    await p.locator('button', { hasText: /^Ləğv et$/ }).last().click(); await p.waitForTimeout(300);
    await tab(p, 'Müştərilər');
  }
  // import modal (no save)
  await p.locator('main button', { hasText: 'İmport' }).click(); await p.waitForTimeout(500);
  show('I open', await dialog(p));
  await p.locator('textarea').last().fill('Ad;Növ;Telefon\nYeni Alıcı MMC;Hüquqi;+994 50 111 22 33\nBakı Marketləri ASC;;+994 1\nX;;\nYeni Alıcı MMC;Fiziki;\nTest Fiziki;Şirkət;\nNömrəsiz;;abc12');
  await p.waitForTimeout(500);
  show('I preview', await dialog(p));
  await p.locator('button', { hasText: 'İlk sətir başlıqdır' }).click(); await p.waitForTimeout(400);
  show('I header off', (await dialog(p))?.text.filter((t) => /yeni|XƏTA|YENİ|Sütun|BAZA|DƏYİŞ/.test(t)).slice(0, 12));
  await p.locator('button', { hasText: /^Bağla$/ }).last().click(); await p.waitForTimeout(300);
  show('I closed', !(await dialog(p)));
  // export: CSV download + toast
  const dl = p.waitForEvent('download', { timeout: 5000 }).catch(() => null);
  await p.locator('main button', { hasText: 'İxrac' }).click(); await p.waitForTimeout(600);
  const d1 = await dl;
  show('E export', { file: d1 ? d1.suggestedFilename() : null, title: await p.locator('main button', { hasText: 'İxrac' }).getAttribute('title'), toast: await toast(p) });
  if (d1) { const path = await d1.path(); const { readFileSync } = await import('node:fs'); show('E csv head', readFileSync(path, 'utf8').split('\r\n').slice(0, 3)); }
  if (!phone) { // landowner pseudo-tab: import label and export file
    await tab(p, 'Torpaq sahibləri');
    await p.locator('main button', { hasText: 'İmport' }).click(); await p.waitForTimeout(400);
    show('I landowners import title', (await dialog(p))?.text[0]);
    await p.locator('button', { hasText: /^Bağla$/ }).last().click(); await p.waitForTimeout(300);
    const dl2 = p.waitForEvent('download', { timeout: 5000 }).catch(() => null);
    await p.locator('main button', { hasText: 'İxrac' }).click(); await p.waitForTimeout(600);
    const d2 = await dl2; show('E landowners export', d2 ? d2.suggestedFilename() : null);
    if (d2) { const { readFileSync } = await import('node:fs'); show('E landowners csv', readFileSync(await d2.path(), 'utf8').split('\r\n').slice(0, 3)); }
    await tab(p, 'Müştərilər');
  }
  // all farms
  await protoFarm(p, 'Bütün bağlar');
  await tab(p, 'Müştərilər');
  show('A all farms', { head: await head(p), btns: await headBtns(p), banner: await banner(p), table: phone ? null : await table(p, 2), cards: phone ? (await cards(p)).slice(0, 2) : null });
  await p.locator('main button', { hasText: 'İmport' }).click().catch(() => {}); await p.waitForTimeout(300);
  show('A import open in all farms', Boolean(await dialog(p)));
  if (await dialog(p)) {
    await p.locator('textarea').last().fill('Ad\nTam Yeni Alıcı');
    await p.waitForTimeout(300);
    await p.locator('button', { hasText: /^Yaz — / }).click(); await p.waitForTimeout(400);
    show('A import save in all farms', { toast: await toast(p), open: Boolean(await dialog(p)) });
    await p.locator('button', { hasText: /^Bağla$/ }).last().click(); await p.waitForTimeout(300);
  }
  if (!phone) { await p.locator('main table tbody tr').first().locator('td').first().click(); await p.waitForTimeout(400); show('A detail in all farms', await dialog(p)); await p.locator('button:has(svg.lucide-x), button:has(i)').filter({ hasText: '' }).last().click().catch(() => {}); await p.keyboard.press('Escape'); }
  await tab(p, 'Məhsullar');
  show('A all farms products', { head: await head(p), btns: await headBtns(p), banner: await banner(p) });
  await p.locator('main button', { hasText: 'Yeni məhsul' }).click(); await p.waitForTimeout(400);
  show('A create in all farms (catalog)', { toast: await toast(p), open: Boolean(await dialog(p)) });
  await p.context().close();
} catch (e) {
  console.log('ERR', e.message.slice(0, 500));
}
await browser.close();
