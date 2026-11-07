// M6 Shell: header, farm switcher, «Yeni bağ» and «Lisenziya» modals, global search, device toggle, language, bell,
// avatar, sidebar (collapse, Reyestr sub-nav, phone drawer), page head, toast, modal frame width rule.
// Map: wiki/prototype/Shell Logic.md. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/shell/shell.mjs [width]
// Prototype only (http://127.0.0.1:8090), signed in as Sahib. Never resizes a page.
import { chromium, openProto, st } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const box = (loc, props = []) => loc.evaluate((e, props) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; for (const k of props) o[k] = c[k]; return o; }, props);
const modal = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && getComputedStyle(d).backgroundColor === 'rgba(15, 23, 42, 0.44)').at(-1);
  if (!ov) return null;
  const card = ov.firstElementChild; const r = card.getBoundingClientRect(); const c = getComputedStyle(card);
  return { card: `${Math.round(r.width)}x${Math.round(r.height)}`, pad: c.padding, borderTop: c.borderTopWidth, z: getComputedStyle(ov).zIndex,
    text: ov.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    inputs: [...ov.querySelectorAll('input')].map((i) => `${i.value}|${i.placeholder}`),
    buttons: [...ov.querySelectorAll('button')].map((b) => { const s = getComputedStyle(b); return `${b.innerText.trim()} ${s.backgroundColor} ${s.cursor}`; }) };
});
const openNav = async (p) => { if (phone && !(await p.locator('.agri-nav', { hasText: 'Çıxış' }).isVisible())) { await p.locator('header button').first().click(); await p.waitForTimeout(400); } };
/** Reyestr sub-nav rows under the nav item: group heads (10px caps) and items (12.5px). */
const subNav = (p) => p.evaluate(() => [...document.querySelectorAll('aside [style*="font-size: 12.5px"], aside [style*="text-transform: uppercase"]')].map((d) => { const c = getComputedStyle(d); return [d.textContent.trim(), c.fontSize, c.fontWeight, c.color, c.backgroundColor, Math.round(d.getBoundingClientRect().height)]; }));
const farmBtn = (p) => p.locator('header button').nth(1);

try {
  const p = await openProto(browser, width);
  // S1 header elements.
  show('S1 header', await p.evaluate(() => {
    const h = document.querySelector('header'); const r = h.getBoundingClientRect(); const c = getComputedStyle(h);
    const kids = [...h.querySelectorAll('button, input, [title]')].filter((e) => e.offsetParent !== null).map((e) => { const b = e.getBoundingClientRect(); return [e.tagName, (e.innerText || e.placeholder || e.title || '').trim().slice(0, 40), Math.round(b.x), Math.round(b.width), Math.round(b.height)]; });
    return { h: Math.round(r.height), pad: c.padding, gap: c.gap, text: h.innerText.split('\n').filter(Boolean), kids };
  }));
  // S2 farm menu.
  await farmBtn(p).click(); await p.waitForTimeout(300);
  show('S2 farm menu', await p.evaluate(() => {
    const m = [...document.querySelectorAll('div')].find((d) => d.style.width === '248px'); if (!m) return null; const r = m.getBoundingClientRect();
    return { box: [Math.round(r.x), Math.round(r.y), Math.round(r.width)], rows: [...m.children].map((row) => { const b = row.getBoundingClientRect(); return [row.innerText.replace(/\n/g, ' | '), Math.round(b.height)]; }) };
  }));
  // S3 outside click keeps the menu open?
  await p.mouse.click(width - 20, 880); await p.waitForTimeout(300);
  show('S3 menu open after outside click', await p.evaluate(() => !![...document.querySelectorAll('div')].find((d) => d.style.width === '248px')));
  // S4 «Yeni bağ yarat» modal: empty / 1 char / 2 chars, Escape, outside click, İmtina.
  const menuOpen = await p.evaluate(() => !![...document.querySelectorAll('div')].find((d) => d.style.width === '248px'));
  if (!menuOpen) { await farmBtn(p).click(); await p.waitForTimeout(300); }
  await p.getByText('Yeni bağ yarat').click(); await p.waitForTimeout(400);
  show('S4a new farm modal', await modal(p));
  const name = p.locator('input[placeholder="məs. Xaçmaz Bağı"]');
  for (const v of ['A', 'AB', '  A ']) { await name.fill(v); await p.waitForTimeout(200); show(`S4b name «${v}»`, (await modal(p)).buttons); }
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.mouse.click(5, 880); await p.waitForTimeout(200);
  show('S4c open after Escape + outside click', !!(await modal(p)));
  await p.getByRole('button', { name: 'İmtina' }).click(); await p.waitForTimeout(300);
  // S5 «Lisenziya» modal and key errors.
  await farmBtn(p).click(); await p.waitForTimeout(300);
  await p.getByText('Lisenziya', { exact: true }).click(); await p.waitForTimeout(400);
  show('S5a licence modal', await modal(p));
  const key = p.locator('input[placeholder="AGRI-XXXX-8"]');
  for (const v of ['abc', 'agri-k7m2-8', 'AGRI-ABCD-8', 'AGRI-ABCD-3', ' agri-zz99-9 ']) {
    await key.fill(v); await p.getByRole('button', { name: 'Aktivləşdir' }).click(); await p.waitForTimeout(300);
    show(`S5b key «${v}»`, (await modal(p))?.text.filter((t) => /Açar|açar|limit|Bu /.test(t)) ?? 'closed');
    if (!(await modal(p))) break;
  }
  if (await modal(p)) { await p.getByRole('button', { name: 'Aydındır' }).click(); await p.waitForTimeout(300); }
  show('S5c toasts', await p.evaluate(() => [...document.querySelectorAll('[role="alert"],[role="status"]')].map((t) => t.innerText.replace(/\n/g, ' | '))));
  // S6 farm switch to «Bütün bağlar» and back.
  await farmBtn(p).click(); await p.waitForTimeout(300);
  await p.locator('.agri-row', { hasText: 'Bütün bağlar' }).first().click(); await p.waitForTimeout(500);
  show('S6 after Bütün bağlar', { label: await farmBtn(p).innerText(), head: await p.evaluate(() => document.querySelector('main').innerText.split('\n').slice(0, 2)) });
  await farmBtn(p).click(); await p.waitForTimeout(300);
  await p.locator('.agri-row', { hasText: 'Quba Bağı' }).first().click(); await p.waitForTimeout(500);
  // S7 global search (desktop only: hidden on the phone).
  const gq = p.locator('input[placeholder^="Axtarış"]');
  show('S7a search visible', await gq.isVisible());
  if (await gq.isVisible()) {
    const drop = () => p.evaluate(() => { const d = [...document.querySelectorAll('div')].find((x) => x.style.maxHeight === '340px'); if (!d) return null; const r = d.getBoundingClientRect(); return { w: Math.round(r.width), rows: d.innerText.split('\n').filter(Boolean).slice(0, 20) }; });
    for (const v of ['G', 'Go', 'golden', 'GS-01', 'Bakı', 'zzzz', '  ']) { await gq.fill(v); await p.waitForTimeout(300); show(`S7b q «${v}»`, await drop()); }
    await gq.fill('golden'); await p.waitForTimeout(300);
    await p.locator('.agri-row', { hasText: 'əkmə' }).first().click(); await p.waitForTimeout(600);
    show('S7c after hit click', { q: await gq.inputValue(), head: await p.evaluate(() => document.querySelector('main').innerText.split('\n').slice(0, 2)) });
  }
  // S8 bell.
  const bell = p.locator('header button[title="Xəbərdarlıqlar"]');
  show('S8a bell', await box(bell, ['borderRadius', 'backgroundColor']));
  show('S8b badge', await p.evaluate(() => { const b = document.querySelector('header button[title="Xəbərdarlıqlar"] span'); if (!b) return null; const c = getComputedStyle(b); return { t: b.innerText, bg: c.backgroundColor, fs: c.fontSize, h: c.height }; }));
  // A live toast (top 16, right 16, width min(360, 100vw - 32)) lies over the 60px header: at 390 it covers the bell.
  show('S8c bell covered by a toast', await bell.click({ trial: true, timeout: 1500 }).then(() => false, () => true));
  await p.waitForTimeout(6500);
  await bell.click(); await p.waitForTimeout(500);
  show('S8c after bell', await p.evaluate(() => document.querySelector('main').innerText.split('\n').slice(0, 2)));
  // S9 language toggle in the app.
  const lang = p.locator('header button', { hasText: /^(EN|AZ)$/ });
  await lang.click(); await p.waitForTimeout(400);
  await openNav(p);
  show('S9 EN', { nav: await p.evaluate(() => [...document.querySelectorAll('.agri-nav')].map((n) => n.innerText.trim()).filter(Boolean)), head: await p.evaluate(() => document.querySelector('main').innerText.split('\n').slice(0, 2)), btn: await lang.innerText() });
  if (phone) { await p.locator('header button').first().click(); await p.waitForTimeout(300); }
  await lang.click(); await p.waitForTimeout(300);
  // S10 sidebar: items, active style, collapse.
  await openNav(p);
  show('S10a nav rows', await p.evaluate(() => [...document.querySelectorAll('.agri-nav')].map((n) => { const c = getComputedStyle(n); const r = n.getBoundingClientRect(); return [n.innerText.trim(), Math.round(r.height), c.backgroundColor, c.color, c.fontWeight, c.padding]; })));
  show('S10b aside', await p.evaluate(() => { const a = document.querySelector('aside'); const r = a.getBoundingClientRect(); const c = getComputedStyle(a); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), pos: c.position, z: c.zIndex, shadow: c.boxShadow !== 'none' }; }));
  if (phone) {
    show('S10c backdrop', await p.evaluate(() => { const b = [...document.querySelectorAll('div')].find((d) => getComputedStyle(d).backgroundColor === 'rgba(15, 23, 42, 0.42)'); if (!b) return null; const r = b.getBoundingClientRect(); return { y: Math.round(r.y), z: getComputedStyle(b).zIndex }; }));
    await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await p.waitForTimeout(600);
    show('S10d after Reyestr on phone: drawer still open', await p.locator('.agri-nav', { hasText: 'Çıxış' }).isVisible());
    show('S10e sub-nav', await subNav(p));
    await p.locator('aside [style*="font-size: 12.5px"]', { hasText: 'Sortlar' }).click(); await p.waitForTimeout(500);
    show('S10f after sub click', { drawer: await p.locator('.agri-nav', { hasText: 'Çıxış' }).isVisible(), head: await p.evaluate(() => document.querySelector('main').innerText.split('\n').slice(0, 2)) });
    await openNav(p);
    await p.mouse.click(380, 500); await p.waitForTimeout(400);
    show('S10g after backdrop click: drawer open', await p.locator('.agri-nav', { hasText: 'Çıxış' }).isVisible());
  } else {
    await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await p.waitForTimeout(600);
    show('S10e sub-nav', await subNav(p));
    show('S10e2 page head', await p.evaluate(() => document.querySelector('main').innerText.split('\n').slice(0, 2)));
    await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await p.waitForTimeout(500);
    show('S10f Reyestr clicked again: sub-nav height', await p.evaluate(() => { const g = [...document.querySelectorAll('aside div')].find((d) => d.style.display === 'grid'); return g ? Math.round(g.getBoundingClientRect().height) : null; }));
    await p.locator('header button').first().click(); await p.waitForTimeout(500);
    show('S10g collapsed', await p.evaluate(() => { const a = document.querySelector('aside'); return { w: Math.round(a.getBoundingClientRect().width), labelW: [...a.querySelectorAll('.agri-nav span')].slice(0, 2).map((s) => Math.round(s.getBoundingClientRect().width)), caret: [...a.querySelectorAll('.agri-nav span')].filter((s) => getComputedStyle(s).display === 'inline-flex').length }; }));
    await p.locator('header button').first().click(); await p.waitForTimeout(400);
    // S11 device toggle: phone preview frame.
    await p.locator('header button[title="Mobil görünüş"]').click(); await p.waitForTimeout(600);
    show('S11 phone preview', await p.evaluate(() => { const f = [...document.querySelectorAll('div')].find((d) => d.style.width === '412px'); const r = f && f.getBoundingClientRect(); return { frame: r && [Math.round(r.x), Math.round(r.width), getComputedStyle(f).borderRadius], mobBtn: !!document.querySelector('button[title="Mobil görünüş"]') }; }));
    await p.locator('button[title="Masaüstü görünüş"]').click(); await p.waitForTimeout(500);
  }
  // S12 page head and primary button (Reyestr › Sortlar on phone, Reyestr › Müştərilər on desktop).
  show('S12 page head', await p.evaluate(() => { const m = document.querySelector('main'); const head = m.firstElementChild; const r = head.getBoundingClientRect(); const t = head.firstElementChild && head.firstElementChild.firstElementChild; const btns = [...head.querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); const q = b.getBoundingClientRect(); return [b.innerText.trim(), Math.round(q.width), Math.round(q.height), c.backgroundColor, c.padding]; }); return { h: Math.round(r.height), dir: getComputedStyle(head).flexDirection, title: t && getComputedStyle(t).fontSize, btns }; }));
  // S13 modal width rule: the farm modal card (inline max-width 400) at this width.
  await farmBtn(p).click(); await p.waitForTimeout(300);
  await p.getByText('Yeni bağ yarat').click(); await p.waitForTimeout(400);
  show('S13 farm modal card at this width', (await modal(p))?.card);
  await p.getByRole('button', { name: 'İmtina' }).click(); await p.waitForTimeout(300);
  // S14 views with no titleMap entry: the page-head title and subtitle.
  for (const label of ['Aqronomluq', 'Suvarma & Göllər', 'Texnika', 'Audit jurnalı']) {
    await openNav(p);
    await p.locator('.agri-nav', { hasText: label }).click(); await p.waitForTimeout(600);
    show(`S14 head «${label}»`, await p.evaluate(() => { const h = document.querySelector('main').firstElementChild; const t = h.firstElementChild; return { title: t.children[0]?.textContent, sub: t.children[1]?.textContent, buttons: [...h.querySelectorAll('button')].map((b) => b.innerText.trim()) }; }));
  }
} finally {
  await browser.close();
}
