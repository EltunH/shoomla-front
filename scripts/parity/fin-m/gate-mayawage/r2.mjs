// Gate finance-maya-wage-records round 2 (app, MSW in-page db, Sahib). Through the mock API in the page:
//   A  Scouting on Alma K1, 2 «Həmyəlidən gələnlər», closed PARTIAL (yarımçıq)  -> G-5
//   B  İplə bağlama on Alma K1, sorts Golden + Fuji                            -> G-6
//   C  Budama on Alma K1 with MTZ-82 + driver emp-f1-3 (hourly), 2 h, «Sərmayə» -> driver record of a capex line
// Then (client navigation, db kept): Xərc-izahat rows of the new docs and of MS-001 (driver seed + Kommunal seed), the
// driver row's modal and «Tam qeydə bax»; Məsrəf list rows naming the docs (search); the Balanslar / crew rows naming
// «Həmyəlidən»; fruit card; lots and loads tab heads.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-mayawage/r2.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  const explain = [];
  p.on('response', async (res) => {
    if (/\/finance\/maya\/explain/.test(res.url()) && res.ok()) explain.push(await res.json().catch(() => null));
  });
  await p.goto('http://localhost:5173/finance?tab=cost-price');
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(2000);
  const mainLines = async () => (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
  const fruit = async () => (await mainLines()).filter((t, i, a) => /^Alma$/.test(a[i - 1] ?? '') || /₼\/kq/.test(t)).slice(0, 6);
  show('R0 fruit before', await fruit());
  const out = await p.evaluate(async () => {
    const api = 'http://localhost:3000/v1';
    const login = await (await fetch(`${api}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'sahib@shoomla.az', password: 'demo1234' }) })).json();
    const h = { 'content-type': 'application/json', authorization: `Bearer ${login.data?.accessToken ?? login.accessToken}` };
    const post = async (path, body) => {
      const r = await fetch(`${api}${path}`, { method: 'POST', headers: h, body: JSON.stringify(body) });
      return { status: r.status, body: await r.json().catch(() => null) };
    };
    const plan = (key, entry) => ({
      clientUuid: `gate-r2-${key}-${Date.now()}`, farmId: 'f1', businessDate: '2026-10-28', responsibleId: 'emp-f1-1',
      workers: [{ categoryId: 'wc-f1-hemyeli', headcount: 2, gender: 'MALE' }], staffIds: [], dayOverReason: 'gate yoxlaması',
      entries: [{ parcelId: 'f1k1', varietyIds: [], rowRanges: null, planText: '2 cərgə', fertigation: false, ...entry }],
    });
    const res = {};
    const cases = [
      ['A', { taskTypeId: 'tt-f1-scout' }, { outcome: 'PARTIAL' }],
      ['B', { taskTypeId: 'tt-f1-tie', varietyIds: ['var-f1-golden', 'var-f1-fuji'] }, { actualMilli: 2000 }],
      ['C', { taskTypeId: 'tt-f1-prune', machineId: 'mc-f1-mtz82', driverId: 'emp-f1-3' }, { actualMilli: 2000, isCapex: true, machineHoursMilli: 2000 }],
    ];
    for (const [key, entry, extra] of cases) {
      const made = await post('/work-entries', plan(key, entry));
      const e = Array.isArray(made.body?.data) ? made.body.data[0] : null;
      if (!e) { res[key] = { err: JSON.stringify(made.body).slice(0, 300) }; continue; }
      const done = await post(`/work-entries/${e.id}/complete`, { farmId: 'f1', attendeeIds: [], wageStatus: 'PAYABLE', assignedById: 'emp-f1-1', belowNormReason: 'gate yoxlaması', ...extra });
      const d = done.body?.data;
      res[key] = { status: done.status, si: d?.docNo, st: d?.status, wage: d?.wageDocNo, capex: d?.isCapex, driver: d?.driverPay, err: d ? null : JSON.stringify(done.body).slice(0, 300) };
    }
    return res;
  });
  show('R1 completions', out);
  await p.locator('a[href="/field-work"]').first().click();
  await p.waitForTimeout(1200);
  await p.locator('a[href="/finance"]').first().click();
  await p.waitForTimeout(1200);
  await p.getByRole('tab', { name: 'Maya', exact: true }).or(p.getByRole('link', { name: 'Maya', exact: true })).or(p.getByRole('button', { name: 'Maya', exact: true })).first().click();
  await p.waitForTimeout(2500);
  show('R2 fruit after', await fruit());
  const q = p.getByPlaceholder('axtar: tərəf, sənəd №, təsvir');
  const docs = [out.A?.wage, out.B?.wage, out.C?.driver?.financeDocNo, 'MS-001'].filter(Boolean);
  for (const doc of docs) {
    await q.fill(doc);
    await p.waitForTimeout(1500);
    const recs = explain.at(-1)?.data?.records?.filter((r) => r.docNo === doc) ?? [];
    show(`R3 ${doc}`, recs.map((rec) => ({ desc: rec.description, party: rec.partyName, by: rec.assignedByName, full: rec.fullAmount, lines: rec.lines.map((l) => `${l.parcelName}|${l.varietyName}|${l.type}|${l.sharePercent}|${l.amount}|crew=${l.crew.join(' / ')}`) })));
  }
  // Driver row modal + «Tam qeydə bax»
  await q.fill('Elnur');
  await p.waitForTimeout(1500);
  const drv = p.locator('section button[title]').filter({ hasText: 'avto — iş haqqı' }).first();
  if (await drv.count()) {
    const title = await drv.getAttribute('title');
    await drv.click();
    await p.waitForTimeout(400);
    if (/^Bölgünü aç/.test(title ?? '')) {
      await p.locator('button[title="Ətraflı bax — bu hissənin bölgü qaydası"]').first().click();
      await p.waitForTimeout(400);
    }
    show('R4 driver modal', (await p.getByRole('dialog').last().innerText()).split('\n').map((t) => t.trim()).filter(Boolean));
    await p.getByRole('dialog').last().getByRole('button', { name: 'Tam qeydə bax' }).click();
    await p.waitForTimeout(1800);
    show('R4 driver «Tam qeydə bax»', (await p.getByRole('dialog').last().innerText().catch(() => 'none')).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 14));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
  }
  // Məsrəf list
  await p.getByRole('tab', { name: /^Məsrəf/ }).or(p.getByRole('link', { name: /^Məsrəf/ })).or(p.getByRole('button', { name: /^Məsrəf/ })).first().click();
  await p.waitForTimeout(1800);
  const sq = p.getByRole('searchbox').or(p.getByPlaceholder(/axtar/i)).first();
  for (const doc of [out.A?.wage, out.B?.wage]) {
    if (!doc) continue;
    await sq.fill(doc).catch(() => {});
    await p.waitForTimeout(1500);
    show(`R5 Məsrəf ${doc}`, (await mainLines()).filter((x) => /Sİ-0|Əmək|nəfər|qeyd|MS-0/.test(x)).slice(0, 12));
  }
  show('R5 url', p.url());
} finally {
  await browser.close();
}
