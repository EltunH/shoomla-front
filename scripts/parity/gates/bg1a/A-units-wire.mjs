// Gate BG1a round 1, checker A: BW8b1 wire rows for «Vahidlər» (B1-1, B1-3, B1-5, B1-7, B1-9): every /v1/units request
// with method, query and body keys, through create «Qutu» / «qt», a second create (new clientUuid), rename «Qutu» →
// «Qutu böyük» / «qtb», switch it off (confirm) and on, delete it.
// Usage: node scripts/parity/gates/bg1a/A-units-wire.mjs
import { chromium, openApp } from '../../proto.mjs';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 600) => p.waitForTimeout(ms);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, '/registry/customers', 1280);
  const log = [];
  p.on('request', (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/units')) return;
    let body = null;
    try { body = r.postDataJSON(); } catch {}
    log.push(`${r.method()} ${u.pathname}${u.search} ${body ? JSON.stringify(Object.fromEntries(Object.entries(body).map(([k, v]) => [k, k === 'clientUuid' ? String(v).slice(0, 8) : k === 'updatedAt' ? 'ts' : v]))) : ''}`);
  });
  await p.getByRole('link', { name: 'Vahidlər' }).first().click(); await wait(p, 1500);
  const dlg = () => p.locator('[role=dialog]').last();
  const create = async (n, s) => {
    await p.getByRole('button', { name: 'Yeni vahid' }).click(); await wait(p, 400);
    await dlg().locator('input').nth(0).fill(n); await dlg().locator('input').nth(1).fill(s); await wait(p, 500);
    await dlg().getByRole('button', { name: 'Əlavə et' }).click(); await wait(p, 900);
  };
  await create('Qutu', 'qt');
  await create('Qutu2', 'qt2');
  const row = (name) => p.locator('main tr', { has: p.getByRole('button', { name, exact: true }) });
  await row('Qutu').getByRole('button', { name: 'Redaktə et' }).click(); await wait(p, 500);
  await dlg().locator('input').nth(0).fill('Qutu böyük'); await dlg().locator('input').nth(1).fill('qtb'); await wait(p, 500);
  await dlg().getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 900);
  await row('Qutu böyük').getByRole('switch').click(); await wait(p, 400);
  await p.locator('[role=alertdialog],[role=dialog]').last().getByRole('button', { name: 'Deaktiv et' }).click(); await wait(p, 900);
  await row('Qutu böyük').getByRole('switch').click(); await wait(p, 900);
  await row('Qutu böyük').getByRole('button', { name: 'Qutu böyük', exact: true }).click(); await wait(p, 900);
  await dlg().getByRole('button', { name: 'Sil', exact: true }).click(); await wait(p, 900);
  await p.locator('[role=alertdialog],[role=dialog]').last().getByRole('button', { name: 'Sil', exact: true }).click(); await wait(p, 1200);
  show('requests', log);
  show('rows left', await p.evaluate(() => [...document.querySelectorAll('main tbody tr')].map((tr) => tr.querySelector('td').innerText.trim()).slice(9)));
} finally {
  await browser.close();
}
