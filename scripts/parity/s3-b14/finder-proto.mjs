// S3 B14 sort finder (LND-13), prototype, one width. Read-only besides local UI state (a throwaway context).
// Usage: SHOOMLA_OWNER_DATA=<file> node finder-proto.mjs [width]
import { chromium, openProto, protoNav } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();

const sty = (e) => {
  const r = e.getBoundingClientRect();
  const c = getComputedStyle(e);
  return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} col ${c.color} bd ${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor} r ${c.borderTopLeftRadius} pad ${c.padding} font ${c.fontSize}/${c.fontWeight} op ${c.opacity} sh ${c.boxShadow} cur ${c.cursor} mb ${c.marginBottom} mt ${c.marginTop}`;
};

// Every helper below runs in the page; `sty` is passed as source.
const inPage = (p, fn, arg) => p.evaluate(({ src, fnSrc, arg }) => {
  // eslint-disable-next-line no-new-func
  const sty = new Function(`return (${src})`)();
  const fn = new Function('sty', 'arg', `return (${fnSrc})(sty, arg)`);
  return fn(sty, arg);
}, { src: sty.toString(), fnSrc: fn.toString(), arg });

const filtrBtn = (p) => inPage(p, (sty) => {
  const b = [...document.querySelectorAll('main button')].find((e) => e.offsetParent && /^Filtr/.test(e.innerText.trim()));
  if (!b) return 'none';
  const svg = b.querySelector('svg');
  const sr = svg ? svg.getBoundingClientRect() : null;
  return `«${b.innerText.trim()}» ${sty(b)} gap ${getComputedStyle(b).gap} icon ${sr ? Math.round(sr.width) + 'x' + Math.round(sr.height) : '-'} flex ${getComputedStyle(b).flex}`;
});

const panel = (p) => inPage(p, (sty) => {
  const t = [...document.querySelectorAll('main span')].find((e) => e.offsetParent && e.innerText.trim() === 'Sort tapıcı');
  if (!t) return null;
  const box = t.parentElement.parentElement;
  const head = t.parentElement;
  const out = { box: sty(box), head: sty(head) };
  out.headKids = [...head.children].map((e) => `${e.tagName} «${(e.innerText || '').trim()}» ${sty(e)}`);
  const chipsRow = head.nextElementSibling;
  out.chipsRow = chipsRow ? `${sty(chipsRow)} gap ${getComputedStyle(chipsRow).gap}` : null;
  out.chips = chipsRow ? [...chipsRow.querySelectorAll('button')].map((b) => {
    const d = b.querySelector('span');
    const dc = d ? getComputedStyle(d) : null;
    return `«${b.innerText.trim()}» ${sty(b)} gap ${getComputedStyle(b).gap} dot ${dc ? dc.width + 'x' + dc.height + ' ' + dc.backgroundColor + ' r ' + dc.borderTopLeftRadius : '-'}`;
  }) : [];
  const hitsBox = chipsRow ? chipsRow.nextElementSibling : null;
  out.hitsBox = hitsBox ? `${sty(hitsBox)} gap ${getComputedStyle(hitsBox).gap} bt ${getComputedStyle(hitsBox).borderTopColor} pt ${getComputedStyle(hitsBox).paddingTop}` : null;
  out.hits = hitsBox ? [...hitsBox.children].map((h) => `«${h.innerText.trim().replace(/\n/g, ' | ')}» ${sty(h)} :: ${[...h.children].map((k) => sty(k)).join(' ;; ')}`) : [];
  return out;
});

// Desktop ledger rows / phone cards: label + opacity + shadow.
const ledger = (p) => inPage(p, () => [...document.querySelectorAll('main div')]
  .filter((d) => d.offsetParent && getComputedStyle(d).cursor === 'pointer' && /^\d+-(ci|cı|cu|cü|ncı|nci|ncu|ncü) (kvartal|parsel)/.test(d.innerText.trim()))
  .slice(0, 6)
  .map((d) => { const c = getComputedStyle(d); return `${d.innerText.trim().split('\n')[0]} op ${c.opacity} sh ${c.boxShadow} bg ${c.backgroundColor}`; }));

const detailRows = (p) => inPage(p, () => [...document.querySelectorAll('main div')]
  .filter((d) => d.offsetParent && getComputedStyle(d).cursor === 'pointer' && /^Cərgə \d+/.test(d.innerText.trim()) && d.children.length >= 2)
  .map((d) => { const c = getComputedStyle(d); return `${d.innerText.trim().replace(/\n/g, ' | ').slice(0, 60)} op ${c.opacity} sh ${c.boxShadow} bg ${c.backgroundColor}`; }));

const crumb = (p) => inPage(p, () => {
  const t = (document.querySelector('main').innerText || '').split('\n').map((x) => x.trim()).filter(Boolean);
  return t.slice(0, 14).join(' / ');
});

const clickFiltr = (p) => p.locator('main button').filter({ hasText: /^Filtr/ }).first().click();
const chip = (p, name) => p.locator('main button').filter({ hasText: new RegExp(`^${name}$`) }).first();
const farm = async (p, name) => {
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText(name, { exact: true }).first().click();
  await p.waitForTimeout(900);
};
const pause = (p, ms = 500) => p.waitForTimeout(ms);

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Bağlar & Torpaq');
  await p.locator('header button').nth(1).click();
  await pause(p, 400);
  show('switcher', await p.evaluate(() => [...document.querySelectorAll('header .agri-row')].map((e) => e.innerText.replace(/\n/g, ' | '))));
  await p.keyboard.press('Escape');
  await p.locator('header button').nth(1).click();
  await pause(p, 300);
  show('menu still open after Escape+click?', await p.evaluate(() => document.querySelectorAll('header .agri-row').length));
  if (await p.locator('header .agri-row').count()) await farm(p, 'Quba Bağı').catch(() => {});

  show('A filtr closed', await filtrBtn(p));
  show('A panel', await panel(p));
  show('A ledger', await ledger(p));
  await clickFiltr(p); await pause(p);
  show('B filtr open', await filtrBtn(p));
  show('B panel', await panel(p));
  show('B page top', await crumb(p));
  await chip(p, 'Fuji').click(); await pause(p);
  show('C filtr Fuji', await filtrBtn(p));
  show('C panel', await panel(p));
  show('C ledger', await ledger(p));
  // Same chip again.
  await chip(p, 'Fuji').click(); await pause(p);
  show('D same chip again filtr', await filtrBtn(p));
  show('D panel hits', (await panel(p))?.hits);
  // Double click on a chip.
  await chip(p, 'Gala').dblclick(); await pause(p);
  show('E dblclick Gala filtr', await filtrBtn(p));
  await chip(p, 'Gala').click(); await pause(p);
  show('F Gala', await filtrBtn(p));
  show('F Gala hits', (await panel(p))?.hits);
  // Escape and outside click.
  await p.keyboard.press('Escape'); await pause(p);
  show('G after Escape panel?', !!(await panel(p)));
  await p.mouse.click(width - 20, 860); await pause(p);
  show('H after outside click panel?', !!(await panel(p)));
  show('H filtr', await filtrBtn(p));
  // Close by the header button while a sort is picked.
  await clickFiltr(p); await pause(p);
  show('I header toggle closes, panel?', !!(await panel(p)));
  show('I filtr (sort kept?)', await filtrBtn(p));
  show('I ledger', await ledger(p));
  await clickFiltr(p); await pause(p);
  show('J reopen: picked chip kept?', (await panel(p))?.chips);
  // Double click on the header button.
  await p.locator('main button').filter({ hasText: /^Filtr/ }).first().dblclick(); await pause(p);
  show('K dblclick header, panel?', !!(await panel(p)));
  // Pick Fuji, open first hit.
  await chip(p, 'Gala').click(); await pause(p, 300);
  await chip(p, 'Fuji').click(); await pause(p);
  show('L Fuji hits', (await panel(p))?.hits);
  const hit = p.locator('main').getByText('Alma bağı · 1-ci kvartal', { exact: true }).first();
  await hit.click(); await pause(p, 900);
  show('M after hit click top', await crumb(p));
  show('M panel still?', !!(await panel(p)));
  show('M detail rows', await detailRows(p));
  // Click a hit again (the same one) while on the detail.
  await hit.click(); await pause(p, 600);
  show('M2 same hit again top', await crumb(p));
  // Open a row card under the filter.
  const row50 = p.locator('main').getByText('Cərgə 50', { exact: true }).first();
  if (await row50.count()) { await row50.click(); await pause(p, 700); show('N row card top', await crumb(p)); show('N panel still?', !!(await panel(p))); }
  // Gala in the detail (substring).
  await chip(p, 'Fuji').click(); await pause(p, 300);
  await chip(p, 'Golden').click(); await pause(p);
  show('O Golden detail rows', await detailRows(p));
  await chip(p, 'Golden').click(); await pause(p, 300);
  await chip(p, 'Gala').click(); await pause(p);
  show('O2 Gala detail rows', await detailRows(p));
  // Breadcrumb back to the list with the filter.
  await p.locator('main span').filter({ hasText: /^Quba Bağı$/ }).first().click().catch(() => {});
  await pause(p, 700);
  show('P back to list top', await crumb(p));
  show('P panel?', !!(await panel(p)));
  show('P ledger', await ledger(p));
  // Switch orchards with the panel open and Gala picked.
  const sw = await p.evaluate(() => 0);
  await farm(p, 'Bütün bağlar');
  show('Q all filtr', await filtrBtn(p));
  show('Q all panel', await panel(p));
  await chip(p, 'Gala').click().catch(() => {}); await pause(p, 300);
  show('Q all after Gala click filtr', await filtrBtn(p));
  // every chip under «Bütün bağlar»: hits
  const chipNames = ((await panel(p))?.chips ?? []).map((c) => c.match(/^«(.*?)»/)[1]);
  for (const name of chipNames) {
    await chip(p, name).click(); await pause(p, 350);
    show(`R all ${name}`, ((await panel(p))?.hits ?? []).map((h) => h.split('» ')[0] + '»'));
    await chip(p, name).click(); await pause(p, 250);
  }
  // A picked sort that the next orchard does not have.
  await chip(p, chipNames[0]).click(); await pause(p, 300);
  show('S picked', await filtrBtn(p));
  for (const f of ['Şamaxı Bağı', 'Test', 'QA-SEZON']) {
    try {
      await farm(p, f);
      show(`S ${f} filtr`, await filtrBtn(p));
      show(`S ${f} panel`, await panel(p));
    } catch (e) { show(`S ${f} ERR`, e.message.slice(0, 120)); }
  }
  // Archive names under «Bütün bağlar» to compare with hits.
  await farm(p, 'Bütün bağlar');
  const arch = p.locator('main button', { hasText: /Arxiv kvartallar/ });
  if (await arch.count()) { await arch.click(); await pause(p, 400); show('T archive lines', (await p.evaluate(() => document.querySelector('main').innerText)).split('\n').map((t) => t.trim()).filter((t) => /arxiv|Arxiv|kvartal/.test(t)).slice(-30)); }
  // Other module and back.
  await protoNav(p, width, 'İdarə paneli').catch(async () => { await protoNav(p, width, 'Əkmələr & Mövsümlər'); });
  await protoNav(p, width, 'Bağlar & Torpaq');
  show('U after other module: filtr', await filtrBtn(p));
  show('U panel?', !!(await panel(p)));
  await p.reload(); await pause(p, 1500);
  const login = p.getByRole('button', { name: 'Daxil ol' });
  if (await login.count()) { await login.click(); await pause(p, 1500); }
  await protoNav(p, width, 'Bağlar & Torpaq').catch(() => {});
  show('V after reload: filtr', await filtrBtn(p));
  show('V panel?', !!(await panel(p)));
  show('scrollWidth', await p.evaluate(() => `${document.documentElement.scrollWidth} / ${innerWidth}`));
} finally {
  await browser.close();
}
