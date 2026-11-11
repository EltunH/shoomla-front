// Gate S3 B11e1 (round 1) on the app: «Tara sayımı» save into a locked period (Quba Bağı locked through today via the
// mock API as the Sahib): the lock message, the form stays, no receipt written.
// Usage: node scripts/parity/s3-b11/gate-count-app-lock.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const dlg = (p) => p.getByRole('dialog').last();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[role=status], [role=alert]')].filter((e) => !e.closest('[role=dialog]')).map((e) => `${e.getAttribute('role')} ${e.innerText.replace(/\n+/g, ' ').trim()}`).filter((t) => t.length > 12));

try {
  const p = await openApp(browser, '/materials', width);
  let token = '';
  p.on('request', (r) => { const a = r.headers().authorization; if (a) token = a; });
  await wait(p, 800);
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 900);
  const api = 'http://localhost:3000/v1';
  const today = new Date().toISOString().slice(0, 10);
  const settings = await p.evaluate(async ([api, token]) => (await fetch(`${api}/farm-settings?farmId=f1`, { headers: { Authorization: token } })).json(), [api, token]);
  const put = await p.evaluate(async ([api, token, updatedAt, today]) => { const r = await fetch(`${api}/farm-settings/lock-date`, { method: 'PUT', headers: { Authorization: token, 'Content-Type': 'application/json' }, body: JSON.stringify({ farmId: 'f1', lockDate: today, updatedAt }) }); return `${r.status} ${await r.text()}`.slice(0, 160); }, [api, token, settings?.data?.updatedAt ?? settings?.updatedAt, today]);
  show('L0 lock put', put);
  const journalTop = () => p.evaluate(() => [...document.querySelectorAll('tr')].map((e) => e.innerText.trim()).find((t) => /^TA-\d+/.test(t))?.split('\t').slice(0, 3) ?? null);
  show('L1 journal top before', await journalTop());
  await p.getByRole('button', { name: 'Sayım', exact: true }).click();
  await dlg(p).getByTestId('tara-count-system').waitFor();
  const sys = (await dlg(p).getByTestId('tara-count-system').innerText()).split(' ')[0];
  await dlg(p).getByLabel(/İndi neçə var/).fill(String(Number(sys) - 1));
  await wait(p, 900);
  await dlg(p).getByLabel(/Fərqin səbəbi/).fill('kilid testi');
  await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(p, 1000);
  show('L2 after save', { toasts: await toasts(p), open: !!(await p.getByRole('dialog').count()), saveEnabled: await dlg(p).getByRole('button', { name: 'Yadda saxla' }).isEnabled().catch(() => null) });
  await dlg(p).getByRole('button', { name: 'İmtina' }).click();
  await wait(p, 800);
  show('L3 journal top after', await journalTop());
} finally {
  await browser.close();
}
