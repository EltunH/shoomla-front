// S3 B9a gate round 2 (app side): re-checks of the round 1 fixes that the round 1 scripts cannot reach.
// Usage: node scripts/parity/s3-b9/gate-r2-app.mjs [width] [mode]
// mode: refresh (G-7: Anbar read first, then a tree loss through the Əkmələr dialog, back to Anbar inside the SPA),
//       wizard (G-6: a kvartal with two row groups, a split norm line and three custom lines, posted as the wizard
//       sends it, then the «Sahədə işlək» places of that kvartal), money (Operator / Baxış / Mühasib field rows),
//       narrow (390: field group rows and lines, scroll width).
// Read-only on the repo; a page load resets the mock DB, so nothing survives.
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const mode = process.argv[3] ?? 'refresh';
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const browser = await chromium.launch();

async function login(path, email = 'sahib@shoomla.az') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    window.__auth = null;
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const headers = new Headers(init?.headers ?? (typeof input === 'string' ? undefined : input.headers));
      if (headers.get('authorization')) window.__auth = headers.get('authorization');
      return original(input, init);
    };
  });
  const p = await context.newPage();
  await p.goto(`http://localhost:5173${path}`);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1500);
  return p;
}
const fieldGroup = (p) =>
  p.evaluate(() => {
    const s = [...document.querySelectorAll('section')].find((x) => x.querySelector('h2')?.innerText === 'Sahədə işlək');
    if (!s) return null;
    return {
      head: s.querySelector('h2').parentElement.parentElement.innerText.replace(/\n+/g, ' · '),
      rows: [...s.querySelectorAll('div')].filter((d) => d.querySelector(':scope > button[aria-expanded]')).map((d) => d.innerText.replace(/\n+/g, ' · ')),
      lines: [...s.querySelectorAll('div')].filter((d) => d.offsetParent && getComputedStyle(d).paddingInlineStart === '48px').map((d) => d.innerText.replace(/\n+/g, ' · ')),
    };
  });
const fieldCard = (p) =>
  p.evaluate(() => [...document.querySelectorAll('button[aria-pressed]')].find((b) => b.offsetParent && /^Sahədə işlək/.test(b.innerText))?.innerText.replace(/\s+/g, ' ') ?? null);
async function openAll(p) {
  const sec = p.locator('section').filter({ has: p.getByRole('heading', { name: 'Sahədə işlək', exact: true }) });
  if (!(await sec.count())) return;
  const n = await sec.getByRole('button', { expanded: false }).count();
  for (let i = 0; i < n; i++) await sec.getByRole('button', { expanded: false }).first().click();
  await p.waitForTimeout(300);
}
async function toMaterials(p) {
  await p.getByRole('link', { name: /Materiallar/ }).first().click();
  await p.getByRole('heading', { name: 'Sahədə işlək', exact: true }).waitFor({ timeout: 15000 });
  await p.waitForTimeout(800);
  await openAll(p);
}

try {
  if (mode === 'refresh') {
    const p = await login('/materials');
    await p.getByRole('heading', { name: 'Sahədə işlək', exact: true }).waitFor({ timeout: 15000 });
    await openAll(p);
    const before = await fieldGroup(p);
    show('R0 card', await fieldCard(p));
    show('R0 Fuji', [before.rows.find((r) => r.includes('Fuji')), before.lines]);
    const t0 = Date.now();
    await p.getByRole('link', { name: /Əkmə/ }).first().click();
    await p.waitForTimeout(1200);
    await p.getByRole('button', { name: '1-ci kvartal' }).first().click();
    const panel = p.getByRole('region', { name: 'Alma · 1-ci kvartal' });
    await panel.getByRole('button', { name: /Fuji/ }).click();
    await panel.getByRole('button', { name: 'İtki / köçür' }).click();
    const dialog = p.getByRole('dialog', { name: 'Ağac itkisi / köçürmə' });
    await dialog.getByLabel('İtən ağac sayı').fill('5');
    await dialog.getByRole('button', { name: 'İtkini qeyd et' }).click();
    await p.waitForTimeout(800);
    await toMaterials(p);
    const after = await fieldGroup(p);
    show('R1 seconds since first read', Math.round((Date.now() - t0) / 1000));
    show('R1 card', await fieldCard(p));
    show('R1 Fuji', [after.rows.find((r) => r.includes('Fuji')), after.lines]);
  }
  if (mode === 'wizard') {
    const p = await login('/plantings');
    // Two row groups (20 + 10 rows), the wire of group 0 split over its whole span (rows 1–20), custom lines: plain,
    // typed rows over every row (1-30), typed rows 5-9, and an interval line 1–30.
    const body = {
      clientUuid: crypto.randomUUID(), farmId: 'f1', productId: 'prd-f1-alma', rowSpacingCm: 220, treeSpacingCm: 300,
      irrigation: null, startPoint: 'gate r2', lakeId: null,
      rowGroups: [{ rowCount: 20, lengthCm: 10000 }, { rowCount: 10, lengthCm: 8000 }],
      sectionLengthsCm: null, sectionGapCm: 0, materialNote: null,
      trellis: {
        wireRows: 2, cablesPerRow: 1,
        lines: [{ group: 0, key: 'wire', isOff: false, quantityMilli: null, note: null, intervals: [{ fromRow: 1, toRow: 20, perRowMilli: null }] }],
        custom: [
          { name: 'GateA', unit: 'PIECE', perRowMilli: 2000, rows: '', intervals: null },
          { name: 'GateB', unit: 'PIECE', perRowMilli: 2000, rows: '1-30', intervals: null },
          { name: 'GateC', unit: 'PIECE', perRowMilli: 2000, rows: '5-9', intervals: null },
          { name: 'GateD', unit: 'PIECE', perRowMilli: null, rows: '', intervals: [{ fromRow: 1, toRow: 30, perRowMilli: 1000 }] },
        ],
      },
    };
    const res = await p.evaluate(async (b) => {
      const r = await fetch('http://localhost:3000/v1/parcels', { method: 'POST', headers: { 'content-type': 'application/json', authorization: window.__auth }, body: JSON.stringify(b) });
      return `${r.status} ${(await r.text()).slice(0, 160)}`;
    }, body);
    show('W0 create', res);
    await toMaterials(p);
    const g = await fieldGroup(p);
    show('W1 card', await fieldCard(p));
    show('W1 rows', g.rows);
    show('W1 new kvartal lines', g.lines.filter((l) => /4-cü kvartal/.test(l)));
  }
  if (mode === 'money') {
    for (const email of ['operator@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az', 'menecer@shoomla.az']) {
      const p = await login('/materials', email);
      await p.getByRole('heading', { name: 'Sahədə işlək', exact: true }).waitFor({ timeout: 15000 }).catch(() => {});
      await openAll(p);
      const g = await fieldGroup(p);
      show(`M ${email}`, { card: await fieldCard(p), head: g?.head, rows: g?.rows.slice(0, 5), lines: g?.lines.slice(0, 3) });
      await p.context().close();
    }
  }
  if (mode === 'narrow') {
    const p = await login('/materials');
    await p.getByRole('heading', { name: 'Sahədə işlək', exact: true }).waitFor({ timeout: 15000 });
    await openAll(p);
    const g = await fieldGroup(p);
    show('N card', await fieldCard(p));
    show('N group', g);
    show('N sizes', await p.evaluate(() => {
      const s = [...document.querySelectorAll('section')].find((x) => x.querySelector('h2')?.innerText === 'Sahədə işlək');
      const row = [...s.querySelectorAll('div')].find((d) => d.querySelector(':scope > button[aria-expanded]'));
      const line = [...s.querySelectorAll('div')].find((d) => getComputedStyle(d).paddingInlineStart === '48px');
      const r = (e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.width)}x${Math.round(b.height)}`; };
      return { row: r(row), line: r(line), scroll: [document.documentElement.scrollWidth, document.documentElement.clientWidth] };
    }));
  }
} finally {
  await browser.close();
}
