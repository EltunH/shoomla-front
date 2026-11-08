// Gate LND-04 (land-lease-term) round 2: re-checks G-1..G-3 on both sides and the notice's place in the card column:
// the gap above it (grid → notice), the gap below it (notice → next element, the material note when present), the
// icon against the first text line (fractional px), and the cells next to the lease cell.
// Prototype: owner data with some Quba kvartals changed in agriUserData.v1.userKvartals (this browser only), two of
// them with a matNote. App: the page's own MSW db changed (tenures + materialNote on two Şamaxı parcels).
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/land/gate-lease/r2/lease2.mjs proto|app [width]
import { chromium, openApp, openProto } from '../../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const NOTE = 'Qeyd: dirəklər köhnədir, növbəti mövsüm dəyişdiriləcək.';

const read = (p, note) =>
  p.evaluate((note) => {
    const vis = (e) => e.getClientRects().length > 0;
    const f = (n) => Math.round(n * 10) / 10;
    const leaf = (re) =>
      [...document.querySelectorAll('main *')].filter(
        (e) => vis(e) && re.test((e.innerText || '').trim()) && ![...e.children].some((c) => re.test((c.innerText || '').trim())),
      );
    const label = leaf(/^İcarə şərtləri$/)[0];
    const value = label ? label.nextElementSibling.innerText : null;
    // Every cell of the attribute grid: label → value text.
    let cells = null;
    if (label) {
      const grid = label.parentElement.parentElement;
      cells = [...grid.children].filter(vis).map((c) => {
        const r = c.getBoundingClientRect();
        return `${c.children[0]?.innerText} = ${c.children[1]?.innerText?.replace(/\n/g, ' / ')} @${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
      });
    }
    const n = leaf(/^İcarə müqavil/)[0];
    let notice = null;
    if (n) {
      let box = n;
      while (box && getComputedStyle(box).backgroundColor === 'rgba(0, 0, 0, 0)') box = box.parentElement;
      const c = getComputedStyle(n);
      const b = getComputedStyle(box);
      const r = box.getBoundingClientRect();
      const nr = n.getBoundingClientRect();
      // First text line rect.
      const rg = document.createRange(); rg.selectNodeContents(n); const first = rg.getClientRects()[0];
      const prev = box.previousElementSibling;
      // Next visible element in the same column (the prototype wraps blocks in sc-if, so walk to the next box).
      let next = box.nextElementSibling;
      let nextBox = null;
      if (next) {
        const all = [...box.parentElement.parentElement.querySelectorAll('*')].filter((e) => vis(e) && e.getBoundingClientRect().top >= r.bottom - 1 && e.getBoundingClientRect().height > 0);
        const firstBelow = all.sort((a, z) => a.getBoundingClientRect().top - z.getBoundingClientRect().top)[0];
        nextBox = firstBelow;
      }
      const noteEl = leaf(new RegExp('^' + note.slice(0, 10)))[0];
      let noteBox = null;
      if (noteEl) {
        let nb = noteEl;
        while (nb && getComputedStyle(nb).backgroundColor === 'rgba(0, 0, 0, 0)') nb = nb.parentElement;
        const nbr = nb.getBoundingClientRect();
        const s = getComputedStyle(nb);
        const nt = getComputedStyle(noteEl);
        noteBox = {
          gapFromNotice: f(nbr.top - r.bottom),
          box: `${f(nbr.x)},${f(nbr.y)} ${f(nbr.width)}x${f(nbr.height)} bg ${s.backgroundColor} border ${s.borderTopColor} r ${s.borderRadius} pad ${s.padding}`,
          text: `${nt.fontSize}/${nt.fontWeight} ${nt.color} lh ${nt.lineHeight}`,
          icons: [...nb.querySelectorAll('svg')].map((i) => `${i.getAttribute('class')} ${f(i.getBoundingClientRect().width)}x${f(i.getBoundingClientRect().height)} ${getComputedStyle(i).color}`),
        };
      }
      notice = {
        text: n.innerText,
        font: `${c.fontSize}/${c.fontWeight} ${c.color} lh ${c.lineHeight}`,
        box: `${f(r.x)},${f(r.y)} ${f(r.width)}x${f(r.height)} bg ${b.backgroundColor} border ${b.borderTopColor} ${b.borderTopWidth} r ${b.borderRadius} pad ${b.padding} gap ${b.gap} align ${b.alignItems}`,
        gapAbove: f(r.top - (prev?.getBoundingClientRect().bottom ?? r.top)),
        prevTag: prev ? `${prev.tagName} ${prev.getAttribute('style')?.slice(0, 40) ?? prev.className.slice(0, 40)}` : null,
        widthVsColumn: `${f(r.width)} of ${f(box.parentElement.getBoundingClientRect().width)}`,
        textTop: f(nr.top), firstLine: first ? `top ${f(first.top)} h ${f(first.height)}` : null,
        lines: Math.round(nr.height / parseFloat(c.lineHeight)),
        icons: [...box.querySelectorAll('svg')].map((i) => {
          const ir = i.getBoundingClientRect();
          return `${i.getAttribute('class')} ${f(ir.width)}x${f(ir.height)} top ${f(ir.top)} (text +${f(ir.top - nr.top)}) left ${f(ir.left - r.left)} ${getComputedStyle(i).color} flex ${getComputedStyle(i).flex}`;
        }),
        nextBelow: nextBox ? `${nextBox.tagName} gap ${f(nextBox.getBoundingClientRect().top - r.bottom)} «${(nextBox.innerText || '').slice(0, 40).replace(/\n/g, ' ')}»` : null,
        note: noteBox,
      };
    }
    return { value, cells, notice, pageOverflow: document.documentElement.scrollWidth > innerWidth };
  }, note);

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
  const set = (id, patch) => {
    for (const f of ['leaseFee', 'leaseHa', 'leaseStart', 'leaseEnd', 'leasePay', 'matNote']) delete k[id][f];
    Object.assign(k[id], patch);
  };
  // only a start, no fee, no pay
  set('u1783072692380', { tenure: 'İcarə', owner: 'Quba Bələdiyyəsi', leaseStart: '2021-03-01' });
  // no dates, fee + pay
  set('u1784120320989', { tenure: 'İcarə', owner: 'Quba Bələdiyyəsi', leaseFee: 100, leasePay: 'İllik' });
  // İcarə (pai), both dates, expiring, with a material note
  set('u1790852415449', { tenure: 'İcarə (pai)', owner: 'Vüqar Nəsibov', leaseFee: 80, leasePay: 'Rüblük', leaseStart: '2024-01-09', leaseEnd: '2027-02-03', matNote: 'Qeyd: dirəklər köhnədir, növbəti mövsüm dəyişdiriləcək.' });
};

const PROTO_CASES = [
  ['owned f1k1', 'Alma bağı · 1-ci kvartal'],
  ['only end', 'Alma bağı · 2-ci kvartal'],
  ['expired, no start', 'Alma bağı · 4-cü kvartal'],
  ['only start, no fee/pay', 'Şaftalı bağı · 2-ci kvartal'],
  ['no dates', 'Şaftalı bağı · 3-cü kvartal'],
  ['pai, both dates, expiring + note', 'Nar bağı · 1-ci kvartal'],
];

// ---- app ----
const APP_SEED = {
  f1k4: { tenure: 'LEASE', ownerPartyId: 'pty-l-01', leaseFee: null, leasePay: null, contractNo: null, leaseStart: '2021-03-01', leaseEnd: null },
  f2k3: { tenure: 'LEASE', ownerPartyId: 'pty-l-02', leaseFee: 10_000, leasePay: 'ANNUAL', contractNo: null, leaseStart: null, leaseEnd: null },
  f2k4: { tenure: 'LEASE', ownerPartyId: 'pty-l-02', leaseFee: 12_000, leasePay: 'ANNUAL', contractNo: null, leaseStart: null, leaseEnd: '2026-07-06' },
  f2k1: { tenure: 'SHARE_LEASE', ownerPartyId: 'pty-l-03', leaseFee: 8_000, leasePay: 'QUARTERLY', contractNo: null, leaseStart: '2024-01-09', leaseEnd: '2027-02-03' },
};
const APP_NOTES = ['f2k1', 'f2k4'];
const APP_CASES = [
  ['owned f1k1', 'f1k1'],
  ['both dates f1k2', 'f1k2'],
  ['expiring f1k3', 'f1k3'],
  ['only start, no fee/pay f1k4', 'f1k4'],
  ['no dates f2k3', 'f2k3'],
  ['expired, no start + note f2k4', 'f2k4'],
  ['pai, both dates, expiring + note f2k1', 'f2k1'],
  ['pai seed, no fee/pay f2k2', 'f2k2'],
];

try {
  if (side === 'proto') {
    let p = null;
    for (const [tag, name] of PROTO_CASES) {
      try {
        if (!p || width < 960) {
          if (p) await p.context().close();
          p = await openProto(browser, width, { mutate, noNav: true });
          await protoNav(p, width, 'Bağlar & Torpaq');
        }
        await openKv(p, name, 'Quba Bağı');
        show(`P ${width} ${tag}`, await read(p, NOTE));
      } catch (e) {
        show(`P ${width} ${tag} FAILED`, String(e).slice(0, 200));
      }
    }
  } else {
    const p = await openApp(browser, width, 'sahib@shoomla.az', '/orchards/f1k1');
    await p.waitForTimeout(1200);
    await p.evaluate(async ({ seed, notes, note }) => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
      const { db } = await import(url);
      for (const [id, row] of Object.entries(seed)) db.tenures.set(id, { ...row, updatedAt: '2026-09-24T08:00:00.000Z' });
      for (const id of notes) { const parcel = db.parcels.find((x) => x.id === id); if (parcel) parcel.materialNote = note; }
    }, { seed: APP_SEED, notes: APP_NOTES, note: NOTE });
    for (const [tag, id] of APP_CASES) {
      await p.evaluate(async (id) => {
        const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/farm-scope/store/useFarmScopeStore'));
        const { useFarmScopeStore } = await import(url);
        useFarmScopeStore.getState().select(id.slice(0, 2));
        history.pushState({}, '', '/orchards/' + id);
        dispatchEvent(new PopStateEvent('popstate'));
      }, id);
      await p.waitForTimeout(1500);
      show(`A ${width} ${tag} url=${new URL(p.url()).pathname}`, await read(p, NOTE));
    }
  }
} finally {
  await browser.close();
}
