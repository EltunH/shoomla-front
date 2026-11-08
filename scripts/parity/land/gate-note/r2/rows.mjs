// Gate land-material-note round 2: re-checks G-1 / G-3 and every block that reads the changed layout: the note and the
// row-group block (with and without a note, with and without the lease notice) and what follows the row groups.
// For each block: rect, the nearest element above (gap), border-top, padding-top, caption offset, and the element below
// (gap, border-top, padding-top, first text offset). Prototype: owner data changed in this browser only (notes, lease
// dates; field materials of the QA-SEZON kvartals cancelled so the row groups follow the note, P:10708). App: a fresh
// page per case, MSW db changed before the first navigation.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/land/gate-note/r2/rows.mjs proto|app [width]
import { chromium, openApp, openProto } from '../../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v, null, 1)}`);
const browser = await chromium.launch();
const LONG =
  'Parsinkalar yerin 3 m dərinliyinə basdırılıb; məftil hazırda 2 sıra, payızda 3-cü çəkiləcək.\nİkinci sətir: dirəklər köhnədir, növbəti mövsüm dəyişdiriləcək, tros 1 ədəd, gərginlik yoxlanmalıdır.';

const read = (p) =>
  p.evaluate((noteStart) => {
    const vis = (e) => e.getClientRects().length > 0;
    const f = (n) => Math.round(n * 10) / 10;
    const leafText = (re) =>
      [...document.querySelectorAll('main *')].find(
        (e) => vis(e) && re.test((e.innerText || '').trim()) && ![...e.children].some((c) => re.test((c.innerText || '').trim())),
      );
    const out = { overflow: document.documentElement.scrollWidth > innerWidth };
    const blocks = [];
    const note = [...document.querySelectorAll('main span')].find((e) => vis(e) && (e.innerText || '').trim().startsWith(noteStart));
    if (note) {
      let b = note;
      while (b && getComputedStyle(b).backgroundColor === 'rgba(0, 0, 0, 0)') b = b.parentElement;
      blocks.push(['note', b]);
    }
    const cap = leafText(/^Cərgə qrupları/);
    if (cap) {
      let b = cap;
      while (b && parseFloat(getComputedStyle(b).borderTopWidth) < 1) b = b.parentElement;
      blocks.push(['rowGroups', b, cap]);
    }
    if (!blocks.length) return out;
    let card = blocks[0][1].parentElement;
    while (card && !(getComputedStyle(card).backgroundColor === 'rgb(255, 255, 255)' && parseFloat(getComputedStyle(card).borderTopWidth) > 0)) card = card.parentElement;
    const firstText = (e) =>
      [e, ...e.querySelectorAll('*')]
        .filter((x) => vis(x) && [...x.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
        .sort((a, z) => a.getBoundingClientRect().top - z.getBoundingClientRect().top)[0];
    const desc = (e) => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      const t = firstText(e);
      return `${e.tagName} «${(e.innerText || '').trim().slice(0, 45).replace(/\n/g, ' | ')}» ${f(r.width)}x${f(r.height)} borderTop ${c.borderTopWidth} ${c.borderTopColor} padTop ${c.paddingTop} text+${t ? f(t.getBoundingClientRect().top - r.top) : '-'}`;
    };
    for (const [name, b, capEl] of blocks) {
      const r = b.getBoundingClientRect();
      const others = [...card.querySelectorAll('*')].filter((e) => vis(e) && !e.contains(b) && !b.contains(e) && e.getBoundingClientRect().height > 0);
      const above = others.filter((e) => e.getBoundingClientRect().bottom <= r.top + 0.5).sort((a, z) => z.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom)[0];
      const belowAll = others.filter((e) => e.getBoundingClientRect().top >= r.bottom - 0.5);
      const minTop = Math.min(...belowAll.map((e) => e.getBoundingClientRect().top));
      const below = belowAll.filter((e) => Math.abs(e.getBoundingClientRect().top - minTop) < 0.5).sort((a, z) => (a.contains(z) ? -1 : 1))[0];
      const c = getComputedStyle(b);
      out[name] = {
        self: `${f(r.x)},${f(r.y)} ${f(r.width)}x${f(r.height)} borderTop ${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor} padTop ${c.paddingTop}${capEl ? ` caption+${f(capEl.getBoundingClientRect().top - r.top)} «${capEl.innerText.trim().slice(0, 30)}»` : ''}`,
        above: desc(above),
        gapAbove: above ? f(r.top - above.getBoundingClientRect().bottom) : null,
        below: desc(below),
        gapBelow: below ? f(below.getBoundingClientRect().top - r.bottom) : null,
      };
    }
    return out;
  }, LONG.slice(0, 20));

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

const cancelMats = (u, id) => {
  for (const m of u.userMaterials || []) if (m && m.kvId === id) m.cancelled = true;
};
const LEASE = { tenure: 'İcarə', owner: 'Quba Bələdiyyəsi', leaseStart: '2021-03-01', leaseEnd: '2026-12-01' };
const mutate = (u) => {
  const k = u.userKvartals;
  k.u1792579484103.matNote = LONG; // Alma 1-ci: note + 2 groups, owned
  cancelMats(u, 'u1792579484103');
  delete k.u1792590078489.matNote; // Gilas 3-cü: no note + 2 groups, owned
  cancelMats(u, 'u1792590078489');
  Object.assign(k.u1792590088622, LEASE); // Alma 5-ci: no note + 2 groups + expiring notice
  delete k.u1792590088622.matNote;
  cancelMats(u, 'u1792590088622');
  Object.assign(k.u1792590156669, LEASE, { matNote: LONG }); // Gilas 7-ci: note + 2 groups + expiring notice
  cancelMats(u, 'u1792590156669');
};
const PROTO_CASES = [
  ['note + groups', 'Alma bağı · 1-ci kvartal'],
  ['no note + groups', 'Gilas bağı · 3-cü kvartal'],
  ['notice + no note + groups', 'Alma bağı · 5-ci kvartal'],
  ['notice + note + groups', 'Gilas bağı · 7-ci kvartal'],
];
const EXPIRED = { tenure: 'LEASE', ownerPartyId: 'pty-l-02', leaseFee: 12_000, leasePay: 'ANNUAL', contractNo: null, leaseStart: null, leaseEnd: '2026-07-06', updatedAt: '2026-09-24T08:00:00.000Z' };
const APP_CASES = [
  ['note + groups (f2k4)', LONG, null],
  ['no note + groups (f2k4)', null, null],
  ['notice + no note + groups (f2k4)', null, EXPIRED],
  ['notice + note + groups (f2k4)', LONG, EXPIRED],
];

try {
  if (side === 'proto') {
    for (const [tag, name] of PROTO_CASES) {
      const p = await openProto(browser, width, { mutate, noNav: true });
      try {
        await protoNav(p, width, 'Bağlar & Torpaq');
        await openKv(p, name, 'QA-SEZON');
        show(`P ${width} ${tag}`, await read(p));
      } catch (e) {
        show(`P ${width} ${tag} FAILED`, String(e).slice(0, 300));
      }
      await p.context().close();
    }
  } else {
    for (const [tag, note, tenure] of APP_CASES) {
      const p = await openApp(browser, width, 'sahib@shoomla.az', '/dashboard');
      await p.waitForTimeout(800);
      await p.evaluate(async ({ note, tenure }) => {
        const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
        const { db } = await import(url);
        db.parcels.find((x) => x.id === 'f2k4').materialNote = note;
        if (tenure) db.tenures.set('f2k4', tenure);
        else db.tenures.delete('f2k4');
        const s = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/farm-scope/store/useFarmScopeStore'));
        if (s) {
          const { useFarmScopeStore } = await import(s);
          useFarmScopeStore.getState().select('f2');
        }
        history.pushState({}, '', '/orchards/f2k4');
        dispatchEvent(new PopStateEvent('popstate'));
      }, { note, tenure });
      await p.waitForTimeout(1800);
      show(`A ${width} ${tag} url=${new URL(p.url()).pathname}`, await read(p));
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
