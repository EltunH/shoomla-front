// M5 land: kvartal detail (breadcrumb, attribute card, lease, materials, groups, history timeline, rows card) and the
// delete / archive dialog on the prototype. Maps: wiki/prototype/Land Kvartal Detail Logic.md, Land Tenure Archive Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/land/detail.mjs proto [width] [delete]
// «delete» also confirms a hard delete of an unlinked kvartal and an archive (only inside this throwaway browser context).
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[3] ?? 1280);
const doDelete = process.argv[4] === 'delete';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

const lines = (p, root = 'main') => p.evaluate((root) => document.querySelector(root).innerText.split('\n').map((t) => t.trim()).filter(Boolean), root);
/** Open a kvartal through the header search («{product} bağı · {label}», sub «{orchard} · kvartal»). */
const openKv = async (p, name, farm) => {
  if (!(await p.locator('header input').first().isVisible())) {
    // Phone: the header search is hidden; pick the orchard, then the kvartal card.
    await p.locator('header button').nth(1).click(); await p.waitForTimeout(300);
    await p.locator('header .agri-row').getByText(farm, { exact: true }).first().click(); await p.waitForTimeout(800);
    const [prod, label] = name.split(' bağı · ');
    const card = await p.evaluateHandle(({ prod, label }) => [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).borderRadius === '12px' && getComputedStyle(d).cursor === 'pointer' && d.innerText.split('\n')[0].trim() === label && d.innerText.includes(prod + ' ·')), { prod, label });
    await card.asElement().click();
    await p.waitForTimeout(900);
    return;
  }
  await p.locator('header input').first().fill(name);
  await p.waitForTimeout(500);
  await p.locator('header .agri-row').filter({ hasText: name }).filter({ hasText: farm + ' · kvartal' }).first().click();
  await p.waitForTimeout(900);
};
/** The detail cards: attribute card, rows card, row card (desktop grid children). */
const cards = (p) => p.evaluate(() => {
  const grid = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).display === 'grid' && /Cərgələr → sort/.test(d.innerText) && d.children.length >= 2 && /Sortlar/.test(d.innerText));
  if (!grid) return null;
  const c = getComputedStyle(grid);
  return { grid: `${c.gridTemplateColumns} gap ${c.gap}`, cards: [...grid.children].map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} | ${e.innerText.split('\n')[0]}`; }) };
});
const attr = (p) => p.evaluate(() => {
  const g = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).gridTemplateColumns.split(' ').length === 2 && /^Sortlar/.test(d.innerText.trim()));
  return g ? [...g.children].map((c) => c.innerText.replace(/\n/g, ' | ')) : null;
});
const styleOf = (p, re, props, up = '') => p.evaluate(({ src, props, up }) => {
  const re = new RegExp(src);
  return [...document.querySelectorAll('main *')].filter((e) => e.offsetParent && re.test((e.innerText || '').trim()) && ![...e.children].some((c) => re.test((c.innerText || '').trim()))).slice(0, 3).map((e0) => {
    const e = (up && e0.closest(up)) || e0; const c = getComputedStyle(e), r = e.getBoundingClientRect();
    return [(e.innerText || '').trim().slice(0, 90), `${Math.round(r.width)}x${Math.round(r.height)}`, ...props.map((k) => c[k])];
  });
}, { src: re.source, props, up });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('span')].filter((s) => s.style.wordBreak === 'break-word').map((s) => s.innerText));
const modal = (p) => p.evaluate(() => {
  const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
  if (!card) return null; const r = card.getBoundingClientRect(), o = getComputedStyle(card.parentElement);
  return { z: o.zIndex, card: `${Math.round(r.width)}x${Math.round(r.height)}`, text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    inputs: [...card.querySelectorAll('textarea,input')].map((i) => `${i.tagName}=${i.value}|${i.placeholder}`),
    buttons: [...card.querySelectorAll('button')].map((b) => { const s = getComputedStyle(b); return `${b.innerText.trim()} ${s.backgroundColor} ${s.color} ${s.cursor} mh${s.minHeight}`; }) };
});

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Bağlar & Torpaq');

  // D1: «Alma bağı · 1-ci kvartal» (Quba).
  await openKv(p, 'Alma bağı · 1-ci kvartal', 'Quba Bağı');
  show('D1 crumb', await p.evaluate(() => { const c = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && /›/.test(d.innerText) && d.children.length >= 5 && d.innerText.length < 120); return c ? [...c.children].map((s) => `${s.innerText}|${getComputedStyle(s).fontWeight}|${getComputedStyle(s).color}|${getComputedStyle(s).cursor}`) : null; }));
  show('D1 layout', await cards(p));
  show('D1 title+buttons', await styleOf(p, /^1-ci kvartal · Alma$|^Əkmə qeyd et$|^Redaktə$|^Sil$/, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'padding'], 'button'));
  show('D1 attributes', await attr(p));
  show('D1 label style', await styleOf(p, /^Sortlar$|^Mülkiyyət$/, ['fontSize', 'color']));
  show('D1 rows card head', (await lines(p)).filter((t) => /Cərgələr → sort|Cərgə 1 · başlanğıc|Cərgəyə klikləyin|sortsuz/.test(t)));
  show('D1 first rows', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.offsetParent && /^Cərgə \d+$/.test((d.children[1] || {}).innerText || '')).filter((d, i) => [0, 9, 49, 59, 63, 83].includes(i)).map((d) => `${d.innerText.replace(/\n/g, ' | ')} || dot ${getComputedStyle(d.children[0]).backgroundColor} sort ${getComputedStyle(d.children[2]).color} ${getComputedStyle(d.children[2]).fontStyle} pad ${getComputedStyle(d).padding}`)));
  show('D1 rows scroll', await p.evaluate(() => { const r = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).overflowY === 'auto' && /^Cərgə 1/.test(d.innerText.trim())); if (!r) return null; const b = r.getBoundingClientRect(); return `${Math.round(b.width)}x${Math.round(b.height)} scrollH ${r.scrollHeight} maxH ${getComputedStyle(r).maxHeight}`; }));
  // History timeline.
  const hist = p.locator('main div', { hasText: /^Tarixçə/ }).last();
  show('D2 hist head', (await lines(p)).filter((t) => /^Tarixçə$|hadisə · struktur/.test(t)));
  await p.locator('main span', { hasText: /^Tarixçə$/ }).last().click(); await p.waitForTimeout(500);
  show('D2 chips', await styleOf(p, /^(Hamısı|Sahə işləri|Əkmə & itki|Struktur) · \d+$/, ['backgroundColor', 'color', 'borderTopColor', 'minHeight', 'borderRadius', 'fontSize'], 'button'));
  show('D2 rows', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.offsetParent && d.firstElementChild && d.firstElementChild.tagName === 'SPAN' && getComputedStyle(d.firstElementChild).borderRadius === '50%' && getComputedStyle(d.firstElementChild).width === '9px').slice(0, 8).map((d) => `${getComputedStyle(d.firstElementChild).backgroundColor} | ${d.innerText.replace(/\n/g, ' | ')}`)));
  show('D2 more', await styleOf(p, /^Daha çox göstər \(\d+ qalıb\)$/, ['minHeight', 'borderTopStyle', 'borderTopColor', 'fontSize', 'color'], 'button'));
  for (const chip of ['Struktur', 'Əkmə & itki', 'Sahə işləri']) {
    await p.locator('main button', { hasText: new RegExp('^' + chip + ' · ') }).click(); await p.waitForTimeout(400);
    show(`D3 chip ${chip}`, (await lines(p)).filter((t) => /^(Kvartal|Əkmə ·|İtki ·|Arxiv|Sİ-|.*· (gözləyir|tamamlandı|yarımçıq|ləğv)$)|Daha çox|hadisə yoxdur/.test(t)).slice(0, 6));
  }
  const moreBtn = p.locator('main button', { hasText: /^Daha çox göstər/ });
  if (await moreBtn.count()) { await moreBtn.click(); await p.waitForTimeout(400); show('D3 after more', (await lines(p)).filter((t) => /Daha çox göstər/.test(t))); }
  await p.locator('main span', { hasText: /^Tarixçə$/ }).last().click(); await p.waitForTimeout(300);

  // D4 delete dialog (linked kvartal → archive variant).
  await p.locator('main button', { hasText: /^Sil$/ }).click(); await p.waitForTimeout(500);
  show('D4 archive dialog', await modal(p));
  const ta = p.locator('.agri-modal-card textarea');
  for (const v of ['', 'ab', ' ab ', 'abc']) { await ta.fill(v); await p.waitForTimeout(200); show(`D4 reason «${v}»`, (await modal(p)).buttons); }
  await ta.fill('ab'); await p.locator('.agri-modal-card button', { hasText: 'Arxivə göndər' }).click(); await p.waitForTimeout(300);
  show('D4 click with «ab»: toasts', await toasts(p)); show('D4 still open', Boolean(await modal(p)));
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); show('D4 after Escape open', Boolean(await modal(p)));
  await p.mouse.click(4, 400); await p.waitForTimeout(200); show('D4 after outside click open', Boolean(await modal(p)));
  await p.locator('.agri-modal-card button', { hasText: 'İmtina' }).click(); await p.waitForTimeout(300);
  await p.locator('main button', { hasText: /^Sil$/ }).click(); await p.waitForTimeout(300);
  show('D4 reopen keeps reason', (await modal(p)).inputs);
  await p.locator('.agri-modal-card button', { hasText: 'İmtina' }).click(); await p.waitForTimeout(300);

  // D5 row card shell (row 50) is in row.mjs; here only that the crumb grows.
  // D6 lease kvartal «Alma bağı · 2-ci kvartal» (Quba, fee without start).
  await openKv(p, 'Alma bağı · 2-ci kvartal', 'Quba Bağı');
  show('D6 attributes', await attr(p));
  show('D6 lease line style', await styleOf(p, /müqavilə: /, ['fontSize', 'fontWeight', 'color']));
  show('D6 rows head', (await lines(p)).filter((t) => /sortsuz|Cərgə 1 · başlanğıc/.test(t)));
  // D7 «Alma bağı · 4-cü kvartal» (Quba, lease ended, row groups without sections).
  await openKv(p, 'Alma bağı · 4-cü kvartal', 'Quba Bağı');
  show('D7 attributes', await attr(p));
  show('D7 notes', (await lines(p)).filter((t) => /İcarə müqavil|Cərgə qrupları|cərgə ×|Sahədəki materiallar|Salamat material|sortsuz/.test(t)));
  show('D7 lease warn style', await styleOf(p, /^İcarə müqavil/, ['fontSize', 'fontWeight', 'color', 'lineHeight']));
  show('D7 lease warn box', await styleOf(p, /^İcarə müqavil/, ['backgroundColor', 'borderTopColor', 'borderRadius', 'padding'], 'div'));
  show('D7 group chips', await styleOf(p, /^\d+ cərgə × \d+ m/, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'padding', 'borderRadius']));
  const kvm = p.locator('main button', { hasText: /^Sahədəki materiallar/ });
  if (await kvm.count()) {
    show('D7 mat head', await styleOf(p, /^Sahədəki materiallar · \d+ qeyd$/, ['fontSize', 'fontWeight', 'color']));
    await kvm.click(); await p.waitForTimeout(400);
    show('D7 mat open', (await lines(p)).filter((t, i, a) => i > a.findIndex((x) => /^Sahədəki materiallar/.test(x)) && i < a.findIndex((x) => /^Sahədəki materiallar/.test(x)) + 12));
    show('D7 mat buttons', await styleOf(p, /^Anbara qaytar$|^Yararsız$/, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'minHeight']));
    await p.locator('main button', { hasText: /^Anbara qaytar$/ }).first().click(); await p.waitForTimeout(400);
    show('D7 return dialog (materials module)', (await modal(p))?.text.slice(0, 3));
    await p.keyboard.press('Escape'); await p.locator('.agri-modal-card button', { hasText: /İmtina|Bağla|Ləğv/ }).first().click().catch(() => {}); await p.waitForTimeout(300);
  }
  // D8 «Şaftalı bağı · 2-ci kvartal» (Quba: 3 groups, 6 sections, material note).
  await openKv(p, 'Şaftalı bağı · 2-ci kvartal', 'Quba Bağı');
  show('D8 attributes', await attr(p));
  show('D8 notes', (await lines(p)).filter((t) => /test test|Cərgə qrupları|cərgə ×|seksiya boşdur|Sahədəki materiallar|sortsuz/.test(t)));
  show('D8 empty section chip', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /seksiya boşdur/.test(b.innerText)).slice(0, 2).map((b) => { const c = getComputedStyle(b); return [b.innerText.replace(/\n/g, ' '), c.fontSize, c.fontWeight, c.color, c.backgroundColor, c.boxShadow, c.padding, c.borderRadius]; })));
  show('D8 mat note', await styleOf(p, /^test test test$/, ['fontSize', 'color', 'lineHeight']));
  show('D8 empty rows banner', await styleOf(p, /cərgə sortsuz — əkməni qeyd edin$/, ['fontSize', 'color', 'whiteSpace', 'textOverflow']));
  const es = p.locator('main button', { hasText: /boşdur — əkmə qeyd et$/ });
  if (await es.count()) { await es.first().click(); await p.waitForTimeout(600); show('D8 empty chip opens', await p.evaluate(() => [...document.querySelectorAll('input')].filter((i) => i.offsetParent && i.type === 'number').slice(0, 2).map((i) => i.value))); show('D8 drawer title', (await lines(p, 'body')).filter((t) => /^Yeni əkmə$|^Əkməni/.test(t))); await p.locator('button[title], button').filter({ has: p.locator('svg, i') }).first(); }
  await p.goto(p.url()); await p.waitForTimeout(1500);
  await p.getByRole('button', { name: 'Daxil ol' }).click().catch(() => {}); await p.waitForTimeout(1200);
  await protoNav(p, width, 'Bağlar & Torpaq');

  // D9 QA-SEZON: contract area warning, pai lease ended, unlinked delete.
  await openKv(p, 'Alma bağı · 2-ci kvartal', 'QA-SEZON');
  show('D9 attributes', await attr(p));
  show('D9 warn style', await styleOf(p, /^Müqavilədəki sahə/, ['fontSize', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'padding', 'lineHeight']));
  show('D9 lease warn', (await lines(p)).filter((t) => /İcarə müqavil/.test(t)));
  await openKv(p, 'Qoz-fındıq bağı · 1-ci kvartal', 'QA-SEZON');
  show('D10 attributes', await attr(p));
  show('D10 lease warn', (await lines(p)).filter((t) => /İcarə müqavil/.test(t)));
  await openKv(p, 'Albalı bağı · 4-cü kvartal', 'QA-SEZON');
  show('D11 attributes', await attr(p));
  show('D11 rows head', (await lines(p)).filter((t) => /sortsuz|Cərgə 1 · başlanğıc|hadisə/.test(t)));
  await p.locator('main button', { hasText: /^Sil$/ }).click(); await p.waitForTimeout(400);
  show('D11 delete dialog', await modal(p));
  if (doDelete) {
    await p.locator('.agri-modal-card button', { hasText: /^Sil$/ }).click(); await p.waitForTimeout(500);
    show('D11 after delete: toasts', await toasts(p)); show('D11 page', (await lines(p)).slice(0, 8));
    await openKv(p, 'Alma bağı · 3-cü kvartal', 'QA-SEZON');
    await p.locator('main button', { hasText: /^Sil$/ }).click(); await p.waitForTimeout(300);
    show('D12 dialog', (await modal(p))?.text);
    if (await p.locator('.agri-modal-card textarea').count()) {
      await p.locator('.agri-modal-card textarea').fill('  sınaq  ');
      await p.locator('.agri-modal-card button', { hasText: 'Arxivə göndər' }).click(); await p.waitForTimeout(500);
      show('D12 after archive: toasts', await toasts(p)); show('D12 page', (await lines(p)).slice(0, 6));
      await p.locator('main button', { hasText: /Arxiv kvartallar/ }).click(); await p.waitForTimeout(300);
      show('D12 archive rows', (await lines(p)).filter((t) => /Arxiv kvartallar|arxivə:|Səbəb:|Geri qaytar/.test(t)));
      await p.locator('main button', { hasText: /^Geri qaytar$/ }).last().click(); await p.waitForTimeout(500);
      show('D12 after restore: toasts', await toasts(p)); show('D12 archive after', (await lines(p)).filter((t) => /Arxiv kvartallar|Səbəb:/.test(t)));
    }
  } else {
    await p.locator('.agri-modal-card button', { hasText: 'İmtina' }).click();
  }
} finally {
  await browser.close();
}
