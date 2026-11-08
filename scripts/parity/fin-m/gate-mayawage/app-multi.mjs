// Gate finance-maya-wage-records on the app: a wage line on two sorts (Golden + Fuji, Alma Kvartal 1) and one on a single
// sort (Fuji), created and completed through the mock API in the page; then their Xərc-izahat records (tip, share) are
// read by searching the new MS numbers. Prototype rule: several sorts → `splitBySorts` by the kvartal's trees, each line
// targeted (P:15191, P:7624); one sort → targeted.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-mayawage/app-multi.mjs
import { chromium } from '@playwright/test';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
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
  const out = await p.evaluate(async () => {
    const api = 'http://localhost:3000/v1';
    const login = await (await fetch(`${api}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'sahib@shoomla.az', password: 'demo1234' }) })).json();
    const h = { 'content-type': 'application/json', authorization: `Bearer ${login.data?.accessToken ?? login.accessToken}` };
    const post = async (path, body) => {
      const r = await fetch(`${api}${path}`, { method: 'POST', headers: h, body: JSON.stringify(body) });
      return { status: r.status, body: await r.json().catch(() => null) };
    };
    const res = {};
    for (const [key, varietyIds] of [['two', ['var-f1-golden', 'var-f1-fuji']], ['one', ['var-f1-fuji']]]) {
      const made = await post('/work-entries', {
        clientUuid: `gate-mw-${key}-${Date.now()}`, farmId: 'f1', businessDate: '2026-10-28', responsibleId: 'emp-f1-1',
        workers: [{ categoryId: 'wc-f1-hemyeli', headcount: 2, gender: 'MALE' }], staffIds: [], dayOverReason: 'gate yoxlaması',
        entries: [{ parcelId: 'f1k1', taskTypeId: 'tt-f1-tie', varietyIds, rowRanges: null, planText: '2 cərgə', fertigation: false }],
      });
      const e = Array.isArray(made.body?.data) ? made.body.data[0] : null;
      if (!e) { res[key] = { err: JSON.stringify(made.body).slice(0, 300) }; continue; }
      const done = await post(`/work-entries/${e.id}/complete`, { farmId: 'f1', actualMilli: 2000, attendeeIds: [], wageStatus: 'PAYABLE', assignedById: 'emp-f1-1', belowNormReason: 'gate yoxlaması' });
      res[key] = { status: done.status, doc: done.body?.data?.wageDocNo, varietyIds: done.body?.data?.varietyIds, err: done.body?.data ? null : JSON.stringify(done.body).slice(0, 300) };
    }
    return res;
  });
  show('M1 completions', out);
  const q = p.getByPlaceholder('axtar: tərəf, sənəd №, təsvir');
  for (const doc of Object.values(out).map((x) => x.doc).filter(Boolean)) {
    await q.fill(doc);
    await p.waitForTimeout(1500);
    const rec = explain.at(-1)?.data?.records?.find((r) => r.docNo === doc);
    show(`M2 ${doc}`, rec && { desc: rec.description, full: rec.fullAmount, lines: rec.lines.map((l) => `${l.parcelName}|${l.varietyName}|${l.type}|${l.sharePercent}|${l.amount}`) });
    show(`M2 ${doc} row`, await p.evaluate(() => [...document.querySelectorAll('section button[title]')].filter((b) => /^Ətraflı bax — ümumi|^Bölgünü aç/.test(b.title)).map((b) => b.innerText.replace(/\n/g, ' | '))));
  }
} finally {
  await browser.close();
}
