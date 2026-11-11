// Gate S3 B11d1 (round 1) on the app: the error toasts (yeni@ no type; the period lock R-52) read from the whole page
// text and the network, so a toast is not missed by its markup.
// Usage: node scripts/parity/s3-b11/gate-receipt-app-toasts.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const lines = (p, re) => p.evaluate((src) => document.body.innerText.split('\n').filter((t) => new RegExp(src).test(t)), re);
const toastBox = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast]')].map((e) => { const s = getComputedStyle(e); return `${e.getAttribute('data-type')} ${e.innerText.replace(/\n+/g, ' ')} bg ${s.backgroundColor} c ${s.color}`; }));

try {
  {
    const p = await openApp(browser, '/materials', width, 900, 'yeni@shoomla.az');
    const reqs = [];
    p.on('response', (r) => { if (/tara\/types/.test(r.url())) reqs.push(`${r.status()} ${r.url()}`); });
    await p.waitForTimeout(800);
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(p, 1500);
    show('N types reads', reqs);
    show('N farm', await p.evaluate(() => [...document.querySelectorAll('header button')].map((b) => b.innerText.trim()).filter(Boolean).slice(0, 3)));
    show('N tab lines', await lines(p, 'növ|Tara'));
    await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
    await wait(p, 300);
    show('N click lines', await lines(p, 'Əvvəl tara növü'));
    show('N toasts', await toastBox(p));
    await p.context().close();
  }
  {
    const p = await openApp(browser, '/materials', width);
    let token = '';
    const posts = [];
    p.on('request', (r) => { const a = r.headers().authorization; if (a) token = a; });
    p.on('response', async (r) => { if (r.request().method() === 'POST' && /tara\/receipts$/.test(r.url())) posts.push(`${r.status()} ${(await r.text()).slice(0, 160)}`); });
    await p.waitForTimeout(800);
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(p, 1000);
    const api = 'http://localhost:3000/v1';
    const settings = await p.evaluate(async ([api, token]) => (await fetch(`${api}/farm-settings?farmId=f1`, { headers: { Authorization: token } })).json(), [api, token]);
    show('L put', await p.evaluate(async ([api, token, updatedAt]) => (await fetch(`${api}/farm-settings/lock-date`, { method: 'PUT', headers: { Authorization: token, 'Content-Type': 'application/json' }, body: JSON.stringify({ farmId: 'f1', lockDate: '2026-10-31', updatedAt }) })).status, [api, token, settings?.data?.updatedAt]));
    await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
    await dialog(p).getByTestId('tara-balance').waitFor();
    await dialog(p).getByLabel(/^Say/).fill('1');
    await dialog(p).getByLabel(/^Tarix/).fill('2026-10-15');
    await wait(p);
    const hara = dialog(p).getByRole('combobox', { name: /^Hara\b/ });
    await hara.click();
    await hara.locator('xpath=..').getByRole('option', { name: 'Bakı Marketləri ASC' }).click();
    await wait(p, 700);
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 250);
    show('L busy', await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).evaluate((b) => `${b.disabled} ${b.getAttribute('aria-busy')} ${!!b.querySelector('svg')}`));
    await wait(p, 900);
    show('L posts', posts);
    show('L lines', await lines(p, 'Dövr|bağlı|kilid'));
    show('L toasts', await toastBox(p));
    show('L form open', await dialog(p).count());
  }
} finally {
  await browser.close();
}
