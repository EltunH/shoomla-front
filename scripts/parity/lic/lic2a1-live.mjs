// LIC2a1 live run: the licence payment API through the running mock app (MSW :5173), API level only (no screen rows).
// Signs in at /platform/login, then fetches the platform routes from the page so the service worker answers them.
// Usage: node scripts/parity/lic/lic2a1-live.mjs. Out: scripts/parity/lic/out/lic2a1-live.json (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
import { APP, chromium, wait } from '../agv/sa/lib.mjs';

const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const r = { checks: [] };
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  page.setDefaultTimeout(8000);
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await page.getByRole('button', { name: /Daxil ol/ }).click();
  await wait(2000);

  r.results = await page.evaluate(async () => {
    const api = 'http://localhost:3000/v1/platform';
    const login = await fetch(`${api}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@shoomla.az', password: 'demo1234' }),
      credentials: 'include',
    }).then((res) => res.json());
    const auth = { Authorization: `Bearer ${login.data.accessToken}`, 'Content-Type': 'application/json' };
    const call = async (method, path, body) => {
      const res = await fetch(api + path, { method, headers: auth, body: body ? JSON.stringify(body) : undefined });
      const json = await res.json().catch(() => null);
      return { status: res.status, rule: json?.error?.rule ?? null, field: json?.error?.details?.field ?? null, data: json?.data ?? null, meta: json?.meta ?? null, details: json?.error?.details ?? null };
    };
    const ymd = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
    const out = {};
    const lic = async (id) => {
      const o = (await call('GET', `/organizations/${id}`)).data;
      return { ...o.licence, trialUntil: o.trialUntil, farmLimit: o.farmLimit };
    };
    out.org1 = await lic('org-1');
    out.org2 = await lic('org-2');
    out.org3 = await lic('org-3');
    out.org4 = await lic('org-4');
    const p1 = await call('GET', '/organizations/org-1/payments?page=1&limit=25');
    const p2 = await call('GET', '/organizations/org-1/payments?page=2&limit=25');
    out.org1Pages = { p1: p1.data.length, p2: p2.data.length, total: p1.meta.total, first: p1.data[0].paidOn, voided: [...p1.data, ...p2.data].filter((p) => p.voidedAt).length };
    const body = (over) => ({ clientUuid: crypto.randomUUID(), paidOn: ymd(0), amount: 25050, paidUntil: ymd(40), reference: 'QBZ-LIVE', ...over });
    out.amount0 = await call('POST', '/organizations/org-2/payments', body({ amount: 0 }));
    out.paidOnTomorrow = await call('POST', '/organizations/org-2/payments', body({ paidOn: ymd(1) }));
    out.untilBeforeOn = await call('POST', '/organizations/org-2/payments', body({ paidOn: ymd(-3), paidUntil: ymd(-4) }));
    out.ref101 = await call('POST', '/organizations/org-2/payments', body({ reference: 'x'.repeat(101) }));
    const same = body({ reference: '  ' });
    out.record = await call('POST', '/organizations/org-2/payments', same);
    out.repeat = await call('POST', '/organizations/org-2/payments', same);
    out.org2AfterRecord = await lic('org-2');
    out.void1 = await call('POST', `/organizations/org-2/payments/${out.record.data.id}/void`, { reason: 'Canlı yoxlama ləğvi' });
    out.void2 = await call('POST', `/organizations/org-2/payments/${out.record.data.id}/void`, { reason: 'Canlı yoxlama ləğvi' });
    out.voidLatestSeed = await call('POST', '/organizations/org-2/payments/pay-2-02/void', { reason: 'Canlı yoxlama ləğvi' });
    out.org2AfterVoids = await lic('org-2');
    out.voidShortReason = await call('POST', '/organizations/org-2/payments/pay-2-01/void', { reason: 'abcd' });
    out.void404 = await call('POST', '/organizations/org-1/payments/pay-2-01/void', { reason: 'Başqa müştəri' });
    out.limitNoReason = await call('PATCH', '/organizations/org-1/farm-limit', { farmLimit: 6, reason: 'abc' });
    out.limitR51 = await call('PATCH', '/organizations/org-1/farm-limit', { farmLimit: 1, reason: 'Bağ sayı azalır' });
    out.limit6 = await call('PATCH', '/organizations/org-1/farm-limit', { farmLimit: 6, reason: 'Canlı yoxlama limiti' });
    out.limit5 = await call('PATCH', '/organizations/org-1/farm-limit', { farmLimit: 5, reason: 'Canlı yoxlama geri' });
    const audit = await call('GET', '/audit?orgId=org-2&action=lic&page=1&limit=5');
    out.licJournal = audit.data?.slice(0, 3).map((a) => ({ action: a.action, operation: a.operation, reason: a.reason, diff: a.diff }));
    const own = await call('GET', '/organizations/org-2/audit-entries?page=1&limit=3');
    out.orgJournal = own.data?.map((a) => ({ operation: a.operation, reason: a.reason }));
    return { out, today: ymd(0), plus40: ymd(40), minus25: ymd(-25) };
  });

  const { out, plus40, minus25 } = r.results;
  const check = (name, pass) => r.checks.push({ name, pass: Boolean(pass) });
  check('org-1 daysLeft 185, lastPaidOn first of month, plan kept', out.org1.daysLeft === 185 && out.org1.lastPaidOn?.endsWith('-01') && out.org1.plan === 'PRO');
  check('org-2 daysLeft 5; org-4 −15; org-3 TRIAL null + trialUntil', out.org2.daysLeft === 5 && out.org4.daysLeft === -15 && out.org3.paidUntil === null && out.org3.trialUntil !== null);
  check('org-1 pages 25 + 5 of 30, one voided', out.org1Pages.p1 === 25 && out.org1Pages.p2 === 5 && out.org1Pages.total === 30 && out.org1Pages.voided === 1);
  check('422 amount', out.amount0.status === 422 && out.amount0.rule === 'platform-payment-amount' && out.amount0.field === 'amount');
  check('422 paidOn', out.paidOnTomorrow.status === 422 && out.paidOnTomorrow.rule === 'platform-payment-paid-on');
  check('422 paidUntil', out.untilBeforeOn.status === 422 && out.untilBeforeOn.rule === 'platform-payment-paid-until');
  check('422 reference', out.ref101.status === 422 && out.ref101.field === 'reference');
  check('201 record, blank reference null', out.record.status === 201 && out.record.data.reference === null);
  check('repeat clientUuid same row', out.repeat.status === 201 && out.repeat.data.id === out.record.data.id);
  check('paidUntil +40 after record', out.org2AfterRecord.paidUntil === plus40 && out.org2AfterRecord.daysLeft === 40);
  check('void 200 then 409', out.void1.status === 200 && out.void2.status === 409 && out.void2.rule === 'platform-payment-voided');
  check('paidUntil back to −25 after both voids', out.org2AfterVoids.paidUntil === minus25 && out.org2AfterVoids.daysLeft === -25);
  check('void reason 4: 422 platform-reason', out.voidShortReason.status === 422 && out.voidShortReason.rule === 'platform-reason');
  check('void unknown pair 404', out.void404.status === 404);
  check('limit reason 422, R-51 with activeFarms, 6 then 5 saved', out.limitNoReason.rule === 'platform-reason' && out.limitR51.rule === 'R-51' && out.limitR51.details?.activeFarms === 2 && out.limit6.data?.farmLimit === 6 && out.limit5.data?.farmLimit === 5);
  check('journals: lic rows and organisation rows', out.licJournal?.[0]?.action === 'lic' && out.orgJournal?.[0]?.operation === 'organization_payment_voided');
  r.pass = r.checks.every((c) => c.pass);
} finally {
  await browser.close();
}
writeFileSync(new URL('lic2a1-live.json', outDir), JSON.stringify(r, null, 2));
console.log(r.checks.map((c) => `${c.pass ? 'ok' : 'FAIL'} ${c.name}`).join('\n'));
console.log(`all: ${r.pass}`);
