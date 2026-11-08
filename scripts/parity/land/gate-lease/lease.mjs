// Gate LND-04 (land-lease-term) round 1: the kvartal «İcarə şərtləri» value and the lease expiry notice on both sides,
// for the states both dates / only end / only start / no dates / expired / expiring / «İcarə (pai)» / owned.
// Prototype: owner data with some Quba kvartals changed in agriUserData.v1.userKvartals (this browser only).
// App: the page's own MSW db (`/src/mocks/db.ts?t=…` from the performance entries) changed, then SPA navigation.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/land/gate-lease/lease.mjs proto|app [width]
import { chromium, openApp, openProto } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

/** The lease cell (label «İcarə şərtləri» + value), the notice and the page overflow, measured. */
const read = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0;
    const leaf = (re) =>
      [...document.querySelectorAll('main *')].filter(
        (e) => vis(e) && re.test((e.innerText || '').trim()) && ![...e.children].some((c) => re.test((c.innerText || '').trim())),
      );
    const label = leaf(/^İcarə şərtləri$/)[0];
    let value = null;
    if (label) {
      const v = label.nextElementSibling;
      const c = getComputedStyle(v);
      const r = v.getBoundingClientRect();
      const lh = parseFloat(c.lineHeight) || parseFloat(c.fontSize) * 1.2;
      value = {
        text: v.innerText,
        box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
        lines: Math.round(r.height / lh),
        font: `${c.fontSize}/${c.fontWeight} ${c.color} lh ${c.lineHeight} ws ${c.whiteSpace} wb ${c.overflowWrap} ${c.fontVariantNumeric}`,
        overflow: v.scrollWidth > v.clientWidth + 1,
        // The rendered lines (characters grouped by their rect top).
        wrapped: (() => {
          const out = []; let top = null;
          const walker = document.createTreeWalker(v, NodeFilter.SHOW_TEXT);
          for (let t = walker.nextNode(); t; t = walker.nextNode()) {
            for (let i = 0; i < t.data.length; i++) {
              const rg = document.createRange(); rg.setStart(t, i); rg.setEnd(t, i + 1);
              const rc = rg.getClientRects()[0]; if (!rc) continue;
              if (top === null || Math.abs(rc.top - top) > 4) { out.push(''); top = rc.top; }
              out[out.length - 1] += t.data[i];
            }
          }
          return out.map((l) => l.trim());
        })(),
        cell: (() => { const cr = label.parentElement.getBoundingClientRect(); return `${Math.round(cr.x)},${Math.round(cr.y)} ${Math.round(cr.width)}x${Math.round(cr.height)}`; })(),
        labelFont: `${getComputedStyle(label).fontSize} ${getComputedStyle(label).color}`,
      };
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
      notice = {
        text: n.innerText,
        font: `${c.fontSize}/${c.fontWeight} ${c.color} lh ${c.lineHeight}`,
        textBox: `${Math.round(nr.x)},${Math.round(nr.y)} ${Math.round(nr.width)}x${Math.round(nr.height)}`,
        box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} bg ${b.backgroundColor} border ${b.borderTopColor} r ${b.borderRadius} pad ${b.padding} mt-gap ${Math.round(r.y - (box.previousElementSibling?.getBoundingClientRect().bottom ?? r.y))}`,
        icons: [...box.querySelectorAll('svg')].map((i) => { const ir = i.getBoundingClientRect(); return `${i.getAttribute('class')} ${Math.round(ir.x)},${Math.round(ir.y)} ${Math.round(ir.width)}x${Math.round(ir.height)} ${getComputedStyle(i).color}`; }),
      };
    }
    const tenure = leaf(/^Mülkiyyət$/)[0]?.nextElementSibling?.innerText ?? null;
    return { tenure, value, notice, pageOverflow: document.documentElement.scrollWidth > innerWidth };
  });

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
    for (const f of ['leaseFee', 'leaseHa', 'leaseStart', 'leaseEnd', 'leasePay']) delete k[id][f];
    Object.assign(k[id], patch);
  };
  // only a start, no fee, no pay
  set('u1783072692380', { tenure: 'İcarə', owner: 'Quba Bələdiyyəsi', leaseStart: '2021-03-01' });
  // no dates, fee + pay
  set('u1784120320989', { tenure: 'İcarə', owner: 'Quba Bələdiyyəsi', leaseFee: 100, leasePay: 'İllik' });
  // İcarə (pai), both dates, single-digit days, expiring
  set('u1790852415449', { tenure: 'İcarə (pai)', owner: 'Vüqar Nəsibov', leaseFee: 80, leasePay: 'Rüblük', leaseStart: '2024-01-09', leaseEnd: '2027-02-03' });
};

const PROTO_CASES = [
  ['owned f1k1', 'Alma bağı · 1-ci kvartal'],
  ['only end f1k2', 'Alma bağı · 2-ci kvartal'],
  ['expired, no start', 'Alma bağı · 4-cü kvartal'],
  ['only start, no fee/pay', 'Şaftalı bağı · 2-ci kvartal'],
  ['no dates', 'Şaftalı bağı · 3-cü kvartal'],
  ['pai, both dates, expiring', 'Nar bağı · 1-ci kvartal'],
];

// ---- app ----
const APP_SEED = {
  f1k4: { tenure: 'LEASE', ownerPartyId: 'pty-l-01', leaseFee: null, leasePay: null, contractNo: null, leaseStart: '2021-03-01', leaseEnd: null },
  f2k3: { tenure: 'LEASE', ownerPartyId: 'pty-l-02', leaseFee: 10_000, leasePay: 'ANNUAL', contractNo: null, leaseStart: null, leaseEnd: null },
  f2k4: { tenure: 'LEASE', ownerPartyId: 'pty-l-02', leaseFee: 12_000, leasePay: 'ANNUAL', contractNo: null, leaseStart: null, leaseEnd: '2026-07-06' },
  f2k1: { tenure: 'SHARE_LEASE', ownerPartyId: 'pty-l-03', leaseFee: 8_000, leasePay: 'QUARTERLY', contractNo: null, leaseStart: '2024-01-09', leaseEnd: '2027-02-03' },
};
const APP_CASES = [
  ['owned f1k1', 'f1k1'],
  ['both dates f1k2', 'f1k2'],
  ['expiring f1k3', 'f1k3'],
  ['only start, no fee/pay f1k4', 'f1k4'],
  ['no dates f2k3', 'f2k3'],
  ['expired, no start f2k4', 'f2k4'],
  ['pai, both dates, expiring f2k1', 'f2k1'],
  ['pai seed, no fee/pay f2k2', 'f2k2'],
];

try {
  if (side === 'proto') {
    let p = null;
    for (const [tag, name] of PROTO_CASES) {
      try {
        // Phone: a fresh page per kvartal (the header farm picker path only works from the start screen).
        if (!p || width < 960) {
          if (p) await p.context().close();
          p = await openProto(browser, width, { mutate, noNav: true });
          await protoNav(p, width, 'Bağlar & Torpaq');
        }
        await openKv(p, name, 'Quba Bağı');
        show(`P ${width} ${tag}`, await read(p));
      } catch (e) {
        show(`P ${width} ${tag} FAILED`, String(e).slice(0, 200));
      }
    }
  } else {
    const p = await openApp(browser, width, 'sahib@shoomla.az', '/orchards/f1k1');
    await p.waitForTimeout(1200);
    await p.evaluate(async (seed) => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
      const { db } = await import(url);
      for (const [id, row] of Object.entries(seed)) db.tenures.set(id, { ...row, updatedAt: '2026-09-24T08:00:00.000Z' });
    }, APP_SEED);
    for (const [tag, id] of APP_CASES) {
      await p.evaluate(async (id) => {
        // f2 parcels show only with «Şamaxı Bağı» chosen: set the page's own farm-scope store.
        const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/farm-scope/store/useFarmScopeStore'));
        const { useFarmScopeStore } = await import(url);
        useFarmScopeStore.getState().select(id.slice(0, 2));
        history.pushState({}, '', '/orchards/' + id);
        dispatchEvent(new PopStateEvent('popstate'));
      }, id);
      await p.waitForTimeout(1500);
      show(`A ${width} ${tag} url=${new URL(p.url()).pathname}`, await read(p));
    }
  }
} finally {
  await browser.close();
}
