// Gate finance-maya-wage-records, live in the app (MSW in-page db, Sahib, Quba Bağı): wage records completed in this
// session, then seen in Maliyyə › Maya dəyəri (client navigation only, the in-page db stays).
// Through the mock API in the page: two Scouting (observation) plans on Alma Kvartal 1 with 2 «Həmyəlidən gələnlər»;
// one completed «COMPLETED», one «PARTIAL» (yarımçıq, P:15238 still books the wage); plus Sİ-011 (Budama, Kvartal 4,
// no harvest) completed with «Sərmayə» ticked. Prints the new wage docs, then the Xərc-izahat summary and the rows of those
// docs, the Məsrəf rows of those docs, the kvartal table, the Yığımsız note.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-mayawage/app-live.mjs
import { chromium } from '@playwright/test';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await context.newPage();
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
  const summary = () =>
    p.evaluate(() => {
      const c = [...document.querySelectorAll('section')].find((e) => /Xərc-izahat — qeyd-qeyd/.test(e.innerText));
      return c?.innerText.split('\n').find((t) => /qeyd · .* bölgü sətri/.test(t)) ?? null;
    });
  show('B0 explain before', await summary());

  const result = await p.evaluate(async () => {
    const api = 'http://localhost:3000/v1';
    const login = await (await fetch(`${api}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'sahib@shoomla.az', password: 'demo1234' }) })).json();
    const token = login.data?.accessToken ?? login.accessToken;
    const h = { 'content-type': 'application/json', authorization: `Bearer ${token}` };
    const post = async (path, body) => {
      const r = await fetch(`${api}${path}`, { method: 'POST', headers: h, body: JSON.stringify(body) });
      return { status: r.status, body: await r.json().catch(() => null) };
    };
    const plan = (uuid) => ({
      clientUuid: uuid,
      farmId: 'f1',
      businessDate: '2026-10-28',
      responsibleId: 'emp-f1-1',
      workers: [{ categoryId: 'wc-f1-hemyeli', headcount: 2, gender: 'MALE' }],
      staffIds: [],
      dayOverReason: 'gate yoxlaması',
      entries: [{ parcelId: 'f1k1', taskTypeId: 'tt-f1-scout', varietyIds: [], rowRanges: null, planText: 'baxış', fertigation: false }],
    });
    const out = {};
    for (const [key, outcome] of [['done', 'COMPLETED'], ['half', 'PARTIAL']]) {
      const made = await post('/work-entries', plan(`gate-mw-${key}-${Date.now()}`));
      const entry = Array.isArray(made.body?.data) ? made.body.data[0] : null;
      out[`${key} create`] = { status: made.status, id: entry?.id, docNo: entry?.docNo, wageShare: entry?.wageShare, err: entry ? null : JSON.stringify(made.body).slice(0, 300) };
      if (!entry) continue;
      const done = await post(`/work-entries/${entry.id}/complete`, { farmId: 'f1', outcome, attendeeIds: [], wageStatus: 'PAYABLE', assignedById: 'emp-f1-1', note: 'gate' });
      const d = done.body?.data;
      out[`${key} complete`] = { status: done.status, st: d?.status, wageDocNo: d?.wageDocNo, wageStatus: d?.wageStatus, err: d ? null : JSON.stringify(done.body).slice(0, 300) };
    }
    const capex = await post('/work-entries/we-6/complete', { farmId: 'f1', actualMilli: 10000, attendeeIds: [], wageStatus: 'PAYABLE', assignedById: 'emp-f1-1', isCapex: true, belowNormReason: 'gate yoxlaması' });
    out['capex complete'] = { status: capex.status, st: capex.body?.data?.status, wageDocNo: capex.body?.data?.wageDocNo, isCapex: capex.body?.data?.isCapex, err: capex.body?.data ? null : JSON.stringify(capex.body).slice(0, 300) };
    return out;
  });
  show('B1 live completions', result);

  // Client navigation away and back: the queries refetch from the same in-page db.
  await p.locator('a[href="/field-work"]').first().click();
  await p.waitForTimeout(1200);
  await p.locator('a[href="/finance"]').first().click();
  await p.waitForTimeout(1200);
  await p.getByRole('tab', { name: 'Maya', exact: true }).or(p.getByRole('link', { name: 'Maya', exact: true })).or(p.getByRole('button', { name: 'Maya', exact: true })).first().click().catch((e) => show('tab err', String(e).slice(0, 100)));
  await p.waitForTimeout(2000);
  show('B2 url', p.url());
  show('B2 explain responses so far', explain.length);
  const q = p.getByPlaceholder('axtar: tərəf, sənəd №, təsvir');
  await q.fill('MS-05');
  await p.waitForTimeout(1500);
  show('B2 explain responses after search', explain.length);
  show('B2 explain after (search MS-05)', await summary());
  show('B2 rows MS-05', await p.evaluate(() => [...document.querySelectorAll('section button[title]')].filter((b) => /^Ətraflı bax — ümumi|^Bölgünü aç/.test(b.title)).map((b) => b.innerText.replace(/\n/g, ' | '))));
  await q.fill('');
  await p.waitForTimeout(1200);
  show('B2 explain after (no filter)', await summary());
  const docs = Object.values(result).map((x) => x.wageDocNo).filter(Boolean);
  const last = explain.at(-1);
  show('B2 explain records of the new docs', last?.data?.records?.filter((r) => docs.includes(r.docNo)).map((r) => ({ doc: r.docNo, desc: r.description, party: r.partyName, full: r.fullAmount, lines: r.lines.map((l) => `${l.parcelName}|${l.varietyName}|${l.type}|${l.sharePercent}|${l.amount}`) })));
  show('B2 docs searched', docs);
  show('B3 Yığımsız / attention texts', await p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.children.length === 0 && /Yığımsız|yığımı olmayan|ortaq xərc payı/.test(e.textContent)).map((e) => e.textContent.trim()).slice(0, 6)));
  show('B4 kvartal rows', await p.evaluate(() => [...document.querySelectorAll('button[aria-expanded]')].filter((b) => /kvartal/i.test(b.getAttribute('aria-label') ?? b.innerText)).map((b) => b.innerText.replace(/\n/g, ' | ')).slice(0, 8)));
  // Məsrəf list rows of the new docs (client navigation).
  await p.getByRole('tab', { name: /^Məsrəf/ }).or(p.getByRole('link', { name: /^Məsrəf/ })).or(p.getByRole('button', { name: /^Məsrəf/ })).first().click().catch((e) => show('opex tab err', String(e).slice(0, 100)));
  await p.waitForTimeout(1800);
  const text = (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
  show('B5 url', p.url());
  show('B5 Məsrəf lines naming the new docs', text.filter((x) => docs.some((d) => x.includes(d))));
  await context.close();
} finally {
  await browser.close();
}
