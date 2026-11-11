// Gate S3 B11d2 round 2 (G-4): per role, whether «Yeni tara qəbzi» is offered; for a role that can open it, the money
// toggles per kind and an alış save (POST body `money`, toast). Usage: node scripts/parity/s3-b11/gate-money-r2-roles.mjs [width] [email]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'menecer@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 600) => p.waitForTimeout(ms);
try {
  const p = await openApp(browser, '/materials', width, 900, email);
  await wait(p, 1500);
  show('url', new URL(p.url()).pathname);
  const tara = p.getByRole('button', { name: 'Tara', exact: true });
  if (!(await tara.count())) { show('Tara tab', 0); process.exit(0); }
  await tara.click();
  await wait(p, 900);
  const btn = p.getByRole('button', { name: 'Yeni tara qəbzi' });
  show('Yeni tara qəbzi', [await btn.count(), await btn.isDisabled().catch(() => null)]);
  if (!(await btn.count()) || (await btn.isDisabled())) process.exit(0);
  const posts = [];
  p.on('request', (r) => { if (r.method() === 'POST' && /\/v1\/tara\/receipts$/.test(r.url())) posts.push(r.postDataJSON()); });
  const d = p.getByRole('dialog', { name: 'Tara qəbzi' });
  for (const kind of ['alis', 'satis', 'qaldi']) {
    await btn.click();
    await d.getByTestId('tara-balance').waitFor();
    await d.getByRole('combobox', { name: 'Qəbz növü' }).selectOption(kind);
    await d.getByLabel(/^Say/).fill('1');
    const place = kind === 'satis' ? /^Hara\b/ : kind === 'qaldi' ? /^Haradan/ : null;
    if (place) {
      await d.getByRole('combobox', { name: place }).click();
      await d.getByRole('option', { name: 'Bakı Marketləri ASC' }).click();
    }
    await wait(p, 900);
    show(`${kind} switches / amount / segment / persons`, [await d.getByRole('switch').count(), await d.getByLabel('Cəm məbləğ (₼)').count(), await d.getByRole('button', { name: 'Nağd' }).count(), await d.getByRole('combobox', { name: /^Tapşırıq verən/ }).count(), await d.getByTestId('tara-value').innerText().catch(() => null)]);
    if (kind !== 'alis') { await d.getByRole('button', { name: 'İmtina' }).click(); await wait(p, 300); continue; }
    await d.getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 1200);
    show('alis saved', { toasts: await p.evaluate(() => [...document.querySelectorAll('[role=status]')].map((e) => e.innerText.replace(/\n+/g, ' '))), dialogs: await d.count(), money: posts.map((b) => b.money ?? null) });
  }
} finally {
  await browser.close();
}
