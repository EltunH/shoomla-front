// Gate land-material-note round 1: the parcel detail's material note box (P:578-583) on both sides. For every case it
// reads the box (rect, colours, radius, padding, gap, align), the icon (class, size, colour, offset to the text top),
// the text (font, colour, line height, innerText, line count), the nearest element above and below it (gap and what it
// is), the column width and horizontal page overflow.
// Prototype: owner data with matNote / lease dates changed in agriUserData.v1.userKvartals (this browser only).
// App: the page's own MSW db (materialNote, tenures) changed, then SPA navigation.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/land/gate-note/note.mjs proto|app [width]
import { chromium, openApp, openProto } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v, null, 1)}`);
const browser = await chromium.launch();

const SHORT = 'Damcı xətti 2-ci cərgədə dəyişilib';
const LONG =
  'Parsinkalar yerin 3 m dərinliyinə basdırılıb; məftil hazırda 2 sıra, payızda 3-cü çəkiləcək.\nİkinci sətir: dirəklər köhnədir, növbəti mövsüm dəyişdiriləcək, tros 1 ədəd, gərginlik yoxlanmalıdır.';
const TOKEN = 'https://example.az/sened/kvartal-materiallari-uzun-bir-kecid-ünvanı-bosluqsuz-0123456789';

const read = (p, start) =>
  p.evaluate((start) => {
    const vis = (e) => e.getClientRects().length > 0;
    const f = (n) => Math.round(n * 10) / 10;
    const span = [...document.querySelectorAll('main span')].find((e) => vis(e) && (e.innerText || '').trim().startsWith(start));
    if (!span) return { note: null, overflow: document.documentElement.scrollWidth > innerWidth };
    let box = span;
    while (box && getComputedStyle(box).backgroundColor === 'rgba(0, 0, 0, 0)') box = box.parentElement;
    const r = box.getBoundingClientRect();
    const b = getComputedStyle(box);
    const t = getComputedStyle(span);
    const tr = span.getBoundingClientRect();
    // The card: the nearest ancestor with a 1px border and a white background.
    let card = box.parentElement;
    while (card && !(getComputedStyle(card).backgroundColor === 'rgb(255, 255, 255)' && parseFloat(getComputedStyle(card).borderTopWidth) > 0)) card = card.parentElement;
    const cr = card.getBoundingClientRect();
    const others = [...card.querySelectorAll('*')].filter((e) => vis(e) && !e.contains(box) && !box.contains(e) && e.getBoundingClientRect().height > 0);
    const above = others.filter((e) => e.getBoundingClientRect().bottom <= r.top + 0.5).sort((a, z) => z.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom)[0];
    // Below: the outermost element starting first under the box.
    const belowAll = others.filter((e) => e.getBoundingClientRect().top >= r.bottom - 0.5);
    const minTop = Math.min(...belowAll.map((e) => e.getBoundingClientRect().top));
    let below = belowAll.filter((e) => Math.abs(e.getBoundingClientRect().top - minTop) < 0.5).sort((a, z) => (a.contains(z) ? -1 : 1))[0];
    const desc = (e) => {
      if (!e) return null;
      const er = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      return `${e.tagName} «${(e.innerText || '').trim().slice(0, 50).replace(/\n/g, ' | ')}» top ${f(er.top)} bottom ${f(er.bottom)} borderTop ${c.borderTopWidth} ${c.borderTopColor} padTop ${c.paddingTop}`;
    };
    // First visible text below the box (caption / button label), for the visual distance.
    const textBelow = [...card.querySelectorAll('*')].filter((e) => vis(e) && e.children.length === 0 && (e.innerText || '').trim() && e.getBoundingClientRect().top >= r.bottom - 0.5).sort((a, z) => a.getBoundingClientRect().top - z.getBoundingClientRect().top)[0];
    const icons = [...box.querySelectorAll('svg')].map((i) => {
      const ir = i.getBoundingClientRect();
      const ic = getComputedStyle(i);
      return `${i.getAttribute('class')} ${f(ir.width)}x${f(ir.height)} color ${ic.color} stroke ${ic.stroke} sw ${i.getAttribute('stroke-width')} left+${f(ir.left - r.left)} top text+${f(ir.top - tr.top)} box+${f(ir.top - r.top)} flex ${ic.flex}`;
    });
    return {
      box: `${f(r.x)},${f(r.y)} ${f(r.width)}x${f(r.height)} (card inner ${f(cr.width - parseFloat(getComputedStyle(card).paddingLeft) * 2)}) bg ${b.backgroundColor} border ${b.borderTopWidth} ${b.borderTopStyle} ${b.borderTopColor} r ${b.borderRadius} pad ${b.padding} display ${b.display} gap ${b.columnGap} align ${b.alignItems} ws ${b.whiteSpace}`,
      text: `${t.fontSize}/${t.fontWeight} ${t.color} lh ${t.lineHeight} family ${t.fontFamily.slice(0, 30)} ws ${t.whiteSpace} wrap ${t.overflowWrap} ${f(tr.width)}x${f(tr.height)} lines ${Math.round(tr.height / parseFloat(t.lineHeight))} textTop box+${f(tr.top - r.top)} textLeft box+${f(tr.left - r.left)}`,
      innerText: span.innerText,
      icons,
      role: box.getAttribute('role'),
      above: desc(above),
      gapAbove: above ? f(r.top - above.getBoundingClientRect().bottom) : null,
      below: desc(below),
      gapBelow: below ? f(below.getBoundingClientRect().top - r.bottom) : null,
      textBelow: textBelow ? `«${textBelow.innerText.trim().slice(0, 40)}» +${f(textBelow.getBoundingClientRect().top - r.bottom)}` : null,
      boxOverflow: f(span.scrollWidth - span.clientWidth),
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  }, start);

// ---- prototype ----
const openKv = async (p, name, farm) => {
  if (!(await p.locator('header input').first().isVisible())) {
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

const mutate = (u) => {
  const k = u.userKvartals;
  k.f1k1.matNote = SHORT; // owned, 1 group
  k.u1783072692380.matNote = LONG; // Şaftalı 2-ci: owned, 3 groups
  k.u1783335924899.matNote = LONG; // Alma 4-cü: lease (expired), 3 groups, field materials
  Object.assign(k.f1k2, { matNote: SHORT, leaseStart: '2021-03-01', leaseEnd: '2026-12-01' }); // expiring notice, 1 group
  k.u1784120320989.matNote = TOKEN; // Şaftalı 3-cü: owned, 1 group, one long token
  k.u1792579484103.matNote = LONG; // QA-SEZON Alma 1-ci: owned, 2 groups
  // Its field-material records cancelled (P:10708 filter), so the row-group block follows the note directly.
  for (const m of u.userMaterials || []) if (m && m.kvId === 'u1792579484103') m.cancelled = true;
};

const PROTO_CASES = [
  ['short, no notice, 1 group (f1k1)', 'Alma bağı · 1-ci kvartal', SHORT],
  ['short, expiring notice, 1 group (f1k2)', 'Alma bağı · 2-ci kvartal', SHORT],
  ['long multi-line, no notice, 3 groups', 'Şaftalı bağı · 2-ci kvartal', LONG.slice(0, 20)],
  ['long multi-line, expired notice, 3 groups + materials', 'Alma bağı · 4-cü kvartal', LONG.slice(0, 20)],
  ['long token, no notice, 1 group', 'Şaftalı bağı · 3-cü kvartal', TOKEN.slice(0, 20)],
  ['long multi-line, no notice, 2 groups, no materials (QA-SEZON)', 'Alma bağı · 1-ci kvartal', LONG.slice(0, 20), 'QA-SEZON'],
];

// ---- app ----
const APP_CASES = [
  ['short, no notice, 1 group (f1k1)', 'f1k1', SHORT],
  ['short, expiring notice, 1 group (f1k3)', 'f1k3', SHORT],
  ['long multi-line, no notice, 2 groups (f2k4)', 'f2k4', LONG.slice(0, 20)],
  ['long multi-line, expired notice, 2 groups (f2k4 + tenure)', 'f2k4', LONG.slice(0, 20), 'tenure'],
  ['long token, no notice, 1 group (f2k3)', 'f2k3', TOKEN.slice(0, 20)],
];
const APP_NOTES = { f1k1: SHORT, f1k3: SHORT, f2k4: LONG, f2k3: TOKEN };

try {
  if (side === 'proto') {
    let p = null;
    for (const [tag, name, start, farm = 'Quba Bağı'] of PROTO_CASES) {
      try {
        if (!p || width < 960) {
          if (p) await p.context().close();
          p = await openProto(browser, width, { mutate, noNav: true });
          await protoNav(p, width, 'Bağlar & Torpaq');
        }
        await openKv(p, name, farm);
        show(`P ${width} ${tag}`, await read(p, start));
      } catch (e) {
        show(`P ${width} ${tag} FAILED`, String(e).slice(0, 300));
      }
    }
  } else {
    const run = async (cases, tenure) => {
      const p = await openApp(browser, width, 'sahib@shoomla.az', '/dashboard');
      await p.waitForTimeout(800);
      await p.evaluate(async ({ notes, tenure }) => {
        const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
        const { db } = await import(url);
        for (const [id, note] of Object.entries(notes)) db.parcels.find((x) => x.id === id).materialNote = note;
        if (tenure) db.tenures.set('f2k4', { tenure: 'LEASE', ownerPartyId: 'pty-l-02', leaseFee: 12_000, leasePay: 'ANNUAL', contractNo: null, leaseStart: null, leaseEnd: '2026-07-06', updatedAt: '2026-09-24T08:00:00.000Z' });
      }, { notes: APP_NOTES, tenure });
      for (const [tag, id, start] of cases) {
        await p.evaluate(async (id) => {
          const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/farm-scope/store/useFarmScopeStore'));
          if (url) { const { useFarmScopeStore } = await import(url); useFarmScopeStore.getState().select(id.slice(0, 2)); }
          history.pushState({}, '', '/orchards/' + id);
          dispatchEvent(new PopStateEvent('popstate'));
        }, id);
        await p.waitForTimeout(1800);
        show(`A ${width} ${tag} url=${new URL(p.url()).pathname}`, await read(p, start));
      }
      await p.context().close();
    };
    await run(APP_CASES.filter((c) => !c[3]), false);
    await run(APP_CASES.filter((c) => c[3]), true);
  }
} finally {
  await browser.close();
}
