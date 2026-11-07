// M5 land: orchard list (header, terminology, KPIs, ledger, paging, empty farm, sort finder, lakes, new orchard,
// licence, kvartal export) on the prototype. Map: wiki/prototype/Land Orchards Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/land/list.mjs proto [width]
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const NAV = 'Bağlar & Torpaq';

/** Visible element boxes and computed styles of the elements whose own text matches re. */
const styleOf = (p, re, props = ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderRadius', 'padding'], up = '') =>
  p.evaluate(({ src, props, up }) => {
    const re = new RegExp(src);
    return [...document.querySelectorAll('main *')]
      .filter((e) => e.offsetParent && re.test((e.innerText || '').trim()) && ![...e.children].some((c) => re.test((c.innerText || '').trim())))
      .slice(0, 4)
      .map((e0) => {
        const e = (up && e0.closest(up)) || e0;
        const c = getComputedStyle(e), r = e.getBoundingClientRect();
        return [e.tagName, (e.innerText || '').trim().slice(0, 80), `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, ...props.map((k) => c[k])];
      });
  }, { src: re.source, props, up });
const mainLines = (p, n = 80) => p.evaluate((n) => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n), n);
const pickFarm = async (p, name) => {
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText(name, { exact: true }).first().click();
  await p.waitForTimeout(900);
};
const modal = (p) =>
  p.evaluate(() => {
    const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    if (!card) return null;
    const ov = card.parentElement, r = card.getBoundingClientRect(), c = getComputedStyle(ov);
    return {
      z: c.zIndex, overlay: c.backgroundColor, card: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} r${getComputedStyle(card).borderRadius} p${getComputedStyle(card).padding}`,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...card.querySelectorAll('input, textarea, select')].map((i) => `${i.tagName}:${i.type}=${i.value}|${i.placeholder || ''}`),
      buttons: [...card.querySelectorAll('button')].map((b) => { const s = getComputedStyle(b); return `${b.innerText.trim()} ${s.backgroundColor} ${s.color} ${s.cursor}`; }),
    };
  });

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, NAV);
  show('L1 head lines', (await mainLines(p, 40)));
  show('L2 header buttons', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).slice(0, 8).map((b) => { const c = getComputedStyle(b), r = b.getBoundingClientRect(); return `${b.innerText.trim()}|${b.title}|${Math.round(r.width)}x${Math.round(r.height)}|${c.backgroundColor}|${c.color}|${c.borderTopColor}|${c.padding}|${c.fontSize}`; })));
  show('L3 TERMİNOLOGİYA', await styleOf(p, /^TERMİNOLOGİYA$/));
  show('L4 KPI value', await styleOf(p, /^\d+(,\d)? ha$|^Mülkiyyət \d+% · İcarə \d+%$/));
  show('L5 KPI grid', await p.evaluate(() => { const g = [...document.querySelectorAll('main div')].find((d) => getComputedStyle(d).display === 'grid' && /Ümumi sahə/.test(d.innerText)); return g ? [getComputedStyle(g).gridTemplateColumns, getComputedStyle(g).gap] : null; }));
  show('L6 bars', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.offsetParent && getComputedStyle(d).height === '9px').map((d) => [...d.children].map((c) => `${c.style.width} ${getComputedStyle(c).backgroundColor}`))));
  show('L7 ledger header', await styleOf(p, /^KVARTAL$|^MEYVƏ · SORT$|^CƏRGƏ$/, ['fontSize', 'fontWeight', 'color', 'textTransform', 'letterSpacing', 'backgroundColor']));
  show('L8 section header', await styleOf(p, /^Quba Bağı$/, ['fontSize', 'fontWeight', 'color']));
  show('L9 fruit group', await styleOf(p, /^ALMA BAĞI$|^ŞAFTALI BAĞI$/, ['fontSize', 'fontWeight', 'color', 'textTransform', 'letterSpacing']));
  show('L10 row', await p.evaluate(() => { const r = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && /grid/.test(getComputedStyle(d).display) && /^1-ci kvartal/.test(d.innerText.trim())); if (!r) return null; const c = getComputedStyle(r); return [c.gridTemplateColumns, c.padding, c.cursor, r.innerText.split('\n').map((t) => t.trim()).filter(Boolean)]; }));
  show('L11 mobile cards', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.offsetParent && getComputedStyle(d).borderRadius === '12px' && getComputedStyle(d).cursor === 'pointer').slice(0, 2).map((d) => d.innerText.split('\n').map((t) => t.trim()).filter(Boolean))));
  show('L12 tenure badge', await styleOf(p, /^Mülkiyyət$|^İcarə$|^İcarə \(pai\)$/, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'padding', 'borderRadius']));
  show('L13 lakes', await p.evaluate(() => { const h = [...document.querySelectorAll('main span')].find((s) => s.innerText.trim() === 'Göllər & Suvarma'); const box = h && h.closest('div').parentElement; return box ? box.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 20) : null; }));

  // Sort finder.
  await p.locator('main button', { hasText: /^Filtr/ }).first().click();
  await p.waitForTimeout(400);
  show('F1 finder open', (await mainLines(p, 30)).filter((t) => /Sort tapıcı|sort seçin|Təmizlə/.test(t)));
  const chips = p.locator('main button').filter({ has: p.locator('span') }).filter({ hasText: /^(Golden|Fuji|Gala|Rozblov|Cresthaven)$/ });
  show('F2 chips', await chips.allInnerTexts());
  await p.locator('main button', { hasText: /^Fuji$/ }).first().click();
  await p.waitForTimeout(500);
  show('F3 Fuji hits', (await mainLines(p, 60)).filter((t) => /cərgə|Filtr|tapılmadı/.test(t)).slice(0, 10));
  show('F4 Fuji chip style', await styleOf(p, /^Fuji$/, ['backgroundColor', 'color', 'borderTopColor', 'padding', 'fontSize'], 'button'));
  show('F4b other chip style', await styleOf(p, /^Golden$/, ['backgroundColor', 'color', 'borderTopColor', 'padding', 'fontSize'], 'button'));
  show('F4c hit row', await styleOf(p, /^Alma bağı · 1-ci kvartal$/, ['backgroundColor', 'borderTopColor', 'padding', 'borderRadius', 'cursor'], 'div[style*="cursor:pointer"]'));
  show('F5 header button', await styleOf(p, /^Filtr: Fuji$/, ['backgroundColor', 'color', 'borderTopColor'], 'button'));
  await p.locator('main span', { hasText: /^Alma bağı · 1-ci kvartal$/ }).first().click();
  await p.waitForTimeout(600);
  show('F6 after hit click', (await mainLines(p, 40)).slice(0, 12));
  show('F7 row dims', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.offsetParent && /^Cərgə \d+$/.test((d.children[1] || {}).innerText || '')).filter((d, i) => [0, 1, 9, 49, 59].includes(i)).map((d) => `${d.children[1].innerText} op=${getComputedStyle(d).opacity} sh=${getComputedStyle(d).boxShadow}`)));
  await p.locator('main button', { hasText: /^Fuji$/ }).first().click(); // same chip again clears it
  await p.waitForTimeout(400);
  show('F8 same chip again', (await mainLines(p, 60)).filter((t) => /^Filtr/.test(t)));
  await p.locator('main button', { hasText: 'Təmizlə ×' }).click();
  await p.waitForTimeout(400);
  show('F9 after Təmizlə', (await mainLines(p, 10)).slice(0, 6));

  // Archive and paging on QA-SEZON.
  await p.locator('main span', { hasText: /^Quba Bağı$/ }).first().click(); // crumb back to the list
  await p.waitForTimeout(400);
  await pickFarm(p, 'QA-SEZON');
  /** Per fruit group: label, summary, rows shown, more-button text. */
  const groups = () => p.evaluate(() => {
    const out = []; let cur = null;
    for (const e of document.querySelectorAll('main *')) {
      if (!e.offsetParent) continue;
      const t = (e.innerText || '').trim();
      if (e.tagName === 'SPAN' && /^[A-ZƏÖÜÇŞĞİ -]+ BAĞI$/.test(t)) { cur = { g: t, sum: e.nextElementSibling?.innerText, rows: 0, more: '' }; out.push(cur); }
      else if (cur && e.tagName === 'SPAN' && /^\d+-(ci|cı|cu|cü) kvartal$/.test(t) && getComputedStyle(e).fontWeight === '700') cur.rows++;
      else if (cur && e.tagName === 'BUTTON' && /kvartal göstər|Göstər —/.test(t)) cur.more = t;
    }
    return out.map((o) => `${o.g} | ${o.sum} | shown ${o.rows} | ${o.more}`);
  });
  show('P1 QA-SEZON groups', await groups());
  show('P2 more buttons', await styleOf(p, /^(Daha \d+ kvartal göstər|Göstər — \d+ kvartal)/, ['fontSize', 'fontWeight', 'color', 'borderTopColor', 'borderRadius', 'minHeight', 'padding'], 'button'));
  const more = p.locator('main button', { hasText: /kvartal göstər|Göstər — / });
  if (await more.count()) { await more.first().click(); await p.waitForTimeout(500); show('P3 after first more', await groups()); }
  const more2 = p.locator('main button', { hasText: /kvartal göstər/ });
  if (await more2.count()) { await more2.first().click(); await p.waitForTimeout(500); show('P4 after a «Daha» click', await groups()); }
  const arch = p.locator('main button', { hasText: /Arxiv kvartallar/ });
  show('A1 archive head', await styleOf(p, /^Arxiv kvartallar \(\d+\)$|^hesabatda qalır · siyahıda yox$|^▸$/, ['fontSize', 'fontWeight', 'color']));
  show('A1b archive button', await styleOf(p, /^Arxiv kvartallar \(\d+\)$/, ['backgroundColor', 'padding', 'minHeight'], 'button'));
  if (await arch.count()) {
    await arch.click(); await p.waitForTimeout(400);
    show('A2 archive open', await p.evaluate(() => { const b = [...document.querySelectorAll('main button')].find((x) => /Arxiv kvartallar/.test(x.innerText)); return b.parentElement.innerText.split('\n').map((t) => t.trim()).filter(Boolean); }));
    show('A3 restore button', await styleOf(p, /^Geri qaytar$/, ['fontSize', 'fontWeight', 'color', 'borderTopColor', 'backgroundColor', 'minHeight', 'borderRadius']));
    show('A4 archive row styles', await styleOf(p, /^Albalı bağı · 1-ci kvartal$|^QA-SEZON · arxivə|^Səbəb: /, ['fontSize', 'fontWeight', 'color']));
  }

  // Empty farm (no kvartal).
  await pickFarm(p, 'Test');
  show('E1 empty farm', (await mainLines(p, 30)).slice(0, 25));
  show('E2 empty button', await styleOf(p, /^İlk kvartalı yarat$/, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'padding', 'borderRadius']));
  await pickFarm(p, 'Bütün bağlar');
  show('E3 all farms', (await mainLines(p, 40)).slice(0, 30));

  // New orchard modal from the farm menu.
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  show('N0 menu', await p.evaluate(() => [...document.querySelectorAll('header .agri-row')].map((e) => e.innerText.replace(/\n/g, ' | '))));
  await p.locator('header .agri-row', { hasText: 'Yeni bağ yarat' }).click();
  await p.waitForTimeout(500);
  show('N1 new orchard', await modal(p));
  const nm = p.locator('input[placeholder="məs. Xaçmaz Bağı"]');
  for (const v of ['a', ' a ', 'ab']) { await nm.fill(v); await p.waitForTimeout(250); show(`N2 name «${v}»`, (await modal(p))?.buttons); }
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); show('N3 after Escape open', Boolean(await modal(p)));
  await p.mouse.click(5, 5); await p.waitForTimeout(300); show('N4 after outside click open', Boolean(await modal(p)));
  await p.getByRole('button', { name: 'İmtina' }).click(); await p.waitForTimeout(300);

  // Licence modal.
  await p.locator('header button').nth(1).click(); await p.waitForTimeout(300);
  await p.locator('header .agri-row', { hasText: 'Lisenziya' }).click(); await p.waitForTimeout(400);
  show('K1 licence', await modal(p));
  const key = p.locator('input[placeholder="AGRI-XXXX-8"]');
  for (const v of ['abc', 'AGRI-K7M2-8', 'agri-zzzz-2', 'AGRI-ZZZZ-30']) { await key.fill(v); await p.getByRole('button', { name: 'Aktivləşdir' }).click(); await p.waitForTimeout(300); show(`K2 key «${v}»`, (await modal(p))?.text.filter((t) => /Açar|açar|limit|bağ üçündür|istifadə/.test(t))); }
  await p.getByRole('button', { name: 'Aydındır' }).click().catch(() => {}); await p.waitForTimeout(300);

  // Kvartal export (header «İxrac»).
  await pickFarm(p, 'Quba Bağı');
  await p.locator('main button', { hasText: /^İxrac$/ }).first().click(); await p.waitForTimeout(600);
  show('X1 export drawer', await p.evaluate(() => [...document.querySelectorAll('select')].filter((s) => s.offsetParent).map((s) => s.options[s.selectedIndex]?.text)));
  show('X2 export hint', await p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.offsetParent && /sətir\. «İxrac et» faylı yükləyir/.test(d.innerText) && d.children.length === 0).map((d) => d.innerText)));
  const dl = p.waitForEvent('download', { timeout: 4000 }).catch(() => null);
  await p.getByRole('button', { name: /İxrac et/ }).last().click().catch(() => {});
  const d = await dl;
  if (d) { const path = await d.path(); const { readFileSync } = await import('node:fs'); const csv = readFileSync(path, 'utf8').split('\r\n'); show('X3 file', d.suggestedFilename()); show('X4 csv', csv.slice(0, 4)); show('X5 rows', csv.length - 1); }
} finally {
  await browser.close();
}
