import { chromium, openProto, openApp, flat, protoNav, PLIST, PPANEL } from './h.mjs';
const W = Number(process.argv[2] || 1280);
const browser = await chromium.launch();
async function proto() {
  const p = await openProto(browser, W);
  await protoNav(p, W);
  await p.locator(PLIST).locator('.agri-row', { hasText: '1-ci kvartal' }).first().click();
  await p.waitForTimeout(600);
  const panel = p.locator(PPANEL);
  // Golden (third row) is already open in the owner data
  await panel.getByText('İtki / köçür').first().click(); await p.waitForTimeout(400);
  const m = p.locator('.agri-modal-card', { hasText: 'Ağac itkisi' });
  console.log('P ctx', flat(await m.innerText()).slice(0, 200));
  await m.getByPlaceholder('məs. 12').fill('1200'); await p.waitForTimeout(200);
  await m.locator('button').last().dblclick(); await p.waitForTimeout(800);
  console.log('P modal open', await m.count());
  console.log('P body toast', flat(await p.locator('body').innerText()).match(/Yadda saxlan[^|]*/g));
  console.log('P panel', flat(await panel.innerText()).slice(0, 700));
  // also the Ziyan audit/ loss count
}
async function app() {
  const a = await openApp(browser, '/plantings?parcel=f1k1', W);
  await a.waitForTimeout(800);
  let posts = 0;
  a.on('request', (r) => { if (r.method() === 'POST' && /losses/.test(r.url())) posts += 1; });
  const panel = a.locator('section[aria-label="Alma · 1-ci kvartal"]');
  await panel.locator('li > button').first().click(); await a.waitForTimeout(300);
  await panel.getByRole('button', { name: 'İtki / köçür' }).click(); await a.waitForTimeout(500);
  const m = a.getByRole('dialog');
  await m.getByPlaceholder('məs. 12').fill('1200'); await a.waitForTimeout(300);
  await m.locator('button[type=submit]').dblclick(); await a.waitForTimeout(1500);
  console.log('A posts', posts, 'dialog', await a.getByRole('dialog').count());
  console.log('A toast', flat(await a.locator('[data-sonner-toast], [role=status], ol').allInnerTexts().then(x => x.join(' / '))).slice(0, 200));
  console.log('A panel', flat(await panel.innerText()).slice(0, 700));
  // future date message text
  await panel.getByRole('button', { name: 'İtki / köçür' }).click(); await a.waitForTimeout(500);
  const m2 = a.getByRole('dialog');
  await m2.locator('input[type=date]').fill('2027-01-15'); await a.waitForTimeout(300);
  console.log('A future msg', await m2.getByText('Tarix gələcəkdə ola bilməz.').count(), await m2.getByText('Tarix gələcəkdə ola bilməz.').evaluate(e => getComputedStyle(e).color).catch(() => '-'));
  await m2.locator('input[type=date]').fill(''); await a.waitForTimeout(300);
  console.log('A empty date text', flat(await m2.innerText()).slice(0, 600));
}
try { await proto(); } catch (e) { console.log('PROTO ERR', e.message.slice(0, 400)); }
try { await app(); } catch (e) { console.log('APP ERR', e.message.slice(0, 400)); }
await browser.close();
