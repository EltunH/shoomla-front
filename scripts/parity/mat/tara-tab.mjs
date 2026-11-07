// M3 Tara tab (Materiallar & Anbar › Tara): header, blocks, balance list, types table, receipt journal and its filters,
// per farm (Quba Bağı, Test, Şamaxı Bağı, qa-bağ, Bütün bağlar). Map: wiki/prototype/Materials Tara Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/mat/tara-tab.mjs proto [width]
// Read-only: it types into filters and switches farms only; nothing is saved.
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

/** The Tara view: every card's text lines, the header buttons and the segment styles. */
const view = (p) =>
  p.evaluate(() => {
    const v = [...document.querySelectorAll('.agri-view')].find((e) => e.offsetParent);
    if (!v) return null;
    const cards = [...v.children].filter((e) => e.offsetParent).map((e) => {
      const r = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, border: c.borderTopStyle + ' ' + c.borderTopColor, text: e.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 40) };
    });
    return cards;
  });
const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.trim()).filter(Boolean));
const segAndHeader = (p) =>
  p.locator('button').evaluateAll((all) =>
    all
      .filter((b) => b.offsetParent && /^(Anbar|Tara|Sayım|Tara növü|Yeni tara qəbzi|İmport|İxrac|Alış)$/.test(b.innerText.trim()))
      .map((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return [e.innerText.trim(), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.backgroundColor, c.color, c.fontSize, c.fontWeight, c.padding]; }),
  );

/** Farm switcher (sidebar button P:176, options P:184): open it, click the option whose label is exactly `name`. */
async function setFarm(p, name) {
  if (width < 960) { await p.locator('button:visible').first().click(); await p.waitForTimeout(400); }
  await p.locator('button').filter({ has: p.locator('span', { hasText: /^(Quba Bağı|Şamaxı Bağı|Test|QA-Bağ|qa-bağ|QA-SEZON|QA-SEZON-2|Bütün bağlar)$/ }) }).first().click();
  await p.waitForTimeout(300);
  await p.locator('div.agri-row').filter({ has: p.locator('span', { hasText: new RegExp(`^${name}$`) }) }).first().click();
  await p.waitForTimeout(700);
  if (width < 960) { await p.keyboard.press('Escape'); }
}

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await p.waitForTimeout(700);
  show('T0 segment + header', await segAndHeader(p));
  show('T1 Quba Bağı view', await view(p));
  // Balance list: row styles and the right column.
  show('T2 balance rows', await p.evaluate(() => [...document.querySelectorAll('[title="Klik — ətraflı"]')].filter((e) => e.tagName === 'DIV' && e.offsetParent).map((e) => { const c = getComputedStyle(e); return [e.innerText.replace(/\n+/g, ' | '), c.backgroundColor, c.padding]; })));
  show('T3 type rows', await p.evaluate(() => [...document.querySelectorAll('[title="Harada nə qədər — klik"]')].filter((e) => e.offsetParent).map((e) => { const c = getComputedStyle(e); return [e.innerText.replace(/\n+/g, ' | '), c.opacity, [...e.querySelectorAll('button')].map((b) => b.innerText.trim() || b.title)]; })));
  show('T4 journal rows', await p.evaluate(() => [...document.querySelectorAll('tr.agri-row')].filter((e) => e.offsetParent).slice(0, 6).map((e) => [...e.children].map((td) => td.innerText.trim()))));
  show('T4b journal chips', await p.evaluate(() => [...document.querySelectorAll('tr.agri-row')].filter((e) => e.offsetParent).map((e) => { const s = e.children[2].querySelector('span'); const c = getComputedStyle(s); return `${e.children[0].innerText} ${s.innerText} ${c.color} ${c.backgroundColor} dep ${getComputedStyle(e.children[6]).color}`; })));
  show('T4c journal table', await p.evaluate(() => { const t = [...document.querySelectorAll('table')].find((x) => x.offsetParent && /SƏNƏD/.test(x.innerText)); const r = t.getBoundingClientRect(); return { w: Math.round(r.width), minW: getComputedStyle(t).minWidth, wrapW: Math.round(t.parentElement.getBoundingClientRect().width), more: [...document.querySelectorAll('button')].filter((b) => /^Daha çox göstər/.test(b.innerText)).map((b) => b.innerText) }; }));
  // Journal filters.
  const q = p.locator('input[placeholder="axtar: №, növ, tərəf, qeyd…"]');
  for (const v of ['TA-01', 'fermer', 'zzz']) {
    await q.fill(v);
    await q.dispatchEvent('change');
    await p.waitForTimeout(400);
    show(`F1 search «${v}»`, await p.evaluate(() => ({ rows: [...document.querySelectorAll('tr.agri-row')].filter((e) => e.offsetParent).map((e) => e.children[0].innerText), cnt: [...document.querySelectorAll('span')].find((s) => / qəbz$/.test(s.innerText))?.innerText, empty: [...document.querySelectorAll('div')].find((d) => /^(Filtrə uyğun qəbz tapılmadı\.|Qəbz yoxdur\.)$/.test(d.innerText.trim()))?.innerText, clear: !![...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Filtri təmizlə') })));
  }
  await p.getByRole('button', { name: 'Filtri təmizlə' }).click();
  await p.waitForTimeout(400);
  show('F2 after clear search value', await q.inputValue());
  const sels = p.locator('select');
  show('F3 selects', await sels.evaluateAll((ss) => ss.filter((s) => s.offsetParent).map((s) => [...s.options].map((o) => `${o.value}=${o.text}`))));
  // kind filter = sayim, type filter = first type
  const kindSel = p.locator('select').filter({ has: p.locator('option[value="sayim"]') }).first();
  await kindSel.selectOption('sayim');
  await p.waitForTimeout(400);
  show('F4 kind sayim', await p.evaluate(() => [...document.querySelectorAll('tr.agri-row')].filter((e) => e.offsetParent).map((e) => e.children[0].innerText + ' ' + e.children[2].innerText + ' ' + e.children[4].innerText)));
  await kindSel.selectOption('');
  const dates = p.locator('input[type="date"]');
  await dates.nth(0).fill('2026-09-01');
  await dates.nth(0).dispatchEvent('change');
  await p.waitForTimeout(300);
  show('F5 from 2026-09-01', await p.evaluate(() => [...document.querySelectorAll('tr.agri-row')].filter((e) => e.offsetParent).map((e) => e.children[0].innerText + ' ' + e.children[1].innerText)));
  await dates.nth(1).fill('2026-08-01');
  await dates.nth(1).dispatchEvent('change');
  await p.waitForTimeout(300);
  show('F6 reversed 09-01 .. 08-01', await p.evaluate(() => ({ rows: [...document.querySelectorAll('tr.agri-row')].filter((e) => e.offsetParent).length, empty: [...document.querySelectorAll('div')].find((d) => /^Filtrə uyğun qəbz tapılmadı\.$/.test(d.innerText.trim()))?.innerText })));
  await p.getByRole('button', { name: 'Filtri təmizlə' }).click();
  await p.waitForTimeout(300);
  // Balance block filters.
  const bq = p.locator('input[placeholder="yer axtar…"]');
  if (await bq.count()) {
    for (const v of ['bakı', 'zzz']) {
      await bq.fill(v);
      await bq.dispatchEvent('change');
      await p.waitForTimeout(300);
      show(`B1 place search «${v}»`, await p.evaluate(() => [...document.querySelectorAll('div[title="Klik — ətraflı"]')].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\n+/g, ' | ')).concat([...document.querySelectorAll('div')].filter((d) => d.innerText.trim() === 'Axtarışa/filtrə uyğun yer tapılmadı.').map((d) => d.innerText))));
    }
    await bq.fill('');
    await bq.dispatchEvent('change');
    const tSel = p.locator('select').filter({ has: p.locator('option', { hasText: 'Növ — hamısı' }) }).first();
    const opts = await tSel.evaluate((s) => [...s.options].map((o) => o.value));
    if (opts[1]) {
      await tSel.selectOption(opts[1]);
      await p.waitForTimeout(300);
      show('B2 balance type filter', await p.evaluate(() => ({ sum: [...document.querySelectorAll('span')].find((s) => /^Bizdə /.test(s.innerText))?.innerText, rows: [...document.querySelectorAll('div[title="Klik — ətraflı"]')].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\n+/g, ' | ')) })));
      await tSel.selectOption('');
    }
  }
  // Other farms.
  // 390: layout of the default farm only (the farm switcher sits in the mobile menu).
  if (width < 960) {
    show('M1 header 390', await segAndHeader(p));
    show('M2 view 390', await p.evaluate(() => [...document.querySelectorAll('.agri-view')].find((e) => e.offsetParent)?.scrollWidth + ' / ' + document.documentElement.clientWidth));
    show('M3 journal wrap', await p.evaluate(() => { const t = [...document.querySelectorAll('table')].find((x) => x.offsetParent && /SƏNƏD/.test(x.innerText)); return { table: Math.round(t.getBoundingClientRect().width), wrap: Math.round(t.parentElement.getBoundingClientRect().width), overflowX: getComputedStyle(t.parentElement).overflowX }; }));
    show('M4 type rows 390', await p.evaluate(() => [...document.querySelectorAll('[title="Harada nə qədər — klik"]')].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} sw ${e.scrollWidth}`; })));
    show('M5 balance header 390', await p.evaluate(() => { const s = [...document.querySelectorAll('span')].find((x) => /^Bizdə /.test(x.innerText)); const r = s.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), s.parentElement.innerText.replace(/\n+/g, ' | ')]; }));
  }
  for (const farm of width < 960 ? [] : ['Test', 'Şamaxı Bağı', 'qa-bağ', 'Bütün bağlar']) {
    await setFarm(p, farm);
    await p.waitForTimeout(500);
    show(`V ${farm} header`, await segAndHeader(p));
    show(`V ${farm} view`, await view(p));
    if (farm === 'qa-bağ') {
      await p.getByRole('button', { name: /^Sayım$/ }).click();
      await p.waitForTimeout(300);
      show('V qa-bağ «Sayım» toasts', await toasts(p));
      await p.waitForTimeout(1700);
      await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
      await p.waitForTimeout(300);
      show('V qa-bağ «Yeni tara qəbzi» toasts', await toasts(p));
    }
    if (farm === 'Bütün bağlar') {
      const more = p.getByRole('button', { name: /^Daha çox göstər/ });
      show('V all more', (await more.count()) ? await more.innerText() : null);
      if (await more.count()) {
        await more.click();
        await p.waitForTimeout(400);
        show('V all after more', await p.evaluate(() => ({ cnt: [...document.querySelectorAll('span')].find((s) => / qəbz$/.test(s.innerText))?.innerText, more: !![...document.querySelectorAll('button')].find((b) => /^Daha çox göstər/.test(b.innerText)) })));
      }
      show('V all type row buttons', await p.evaluate(() => [...document.querySelectorAll('[title="Harada nə qədər — klik"]')].filter((e) => e.offsetParent).slice(0, 2).map((e) => [...e.querySelectorAll('button')].map((b) => b.innerText.trim() || b.title))));
      await p.locator('[title="Harada nə qədər — klik"] button', { hasText: 'Aktiv' }).first().click();
      await p.waitForTimeout(300);
      show('V all «Aktiv» toggle toasts', await toasts(p));
      await p.waitForTimeout(1700);
      await p.getByRole('button', { name: /^Tara növü$/ }).click().catch(() => {});
      await p.waitForTimeout(300);
      show('V all «Tara növü» toasts', await toasts(p));
      show('V all modal open', await p.evaluate(() => !![...document.querySelectorAll('div')].find((d) => d.innerText.trim().startsWith('Yeni tara növü'))));
    }
  }
} finally {
  await browser.close();
}
