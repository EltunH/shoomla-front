// Gate IM round 1: registry count / detail / «Bütün bağlar» after an import, hover of the header and template buttons,
// and the recovery of a failed dry run. Usage: node scripts/parity/gate-im/misc-app.mjs [width]
import { appModal, chromium, farmSwitch, flush, mswReset, mswUse, openApp, show, toasts } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const p = await openApp(browser, '/registry/customers', width, 900, 'sahib@shoomla.az');
await p.locator('main h1').first().waitFor();
await p.waitForTimeout(900);
const dlg = () => p.locator('[role="dialog"]').last();
const sub = () => p.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter((t) => /qeyd$/.test(t)).slice(0, 3));
try {
  // Hover.
  const imp = p.getByRole('button', { name: 'İmport', exact: true });
  const style = (loc) => loc.evaluate((b) => { const c = getComputedStyle(b); return `bg ${c.backgroundColor} filter ${c.filter} border ${c.borderTopColor} cursor ${c.cursor}`; });
  show('V1 İmport rest', await style(imp));
  await imp.hover();
  await p.waitForTimeout(300);
  show('V2 İmport hover', await style(imp));
  await imp.click();
  await p.waitForTimeout(400);
  const tpl = dlg().getByRole('button', { name: /Nümunə şablon/ });
  show('V3 template rest', await style(tpl));
  await tpl.hover();
  await p.waitForTimeout(300);
  show('V4 template hover', await style(tpl));
  const close = dlg().getByRole('button', { name: 'Bağla', exact: true });
  await close.hover();
  await p.waitForTimeout(300);
  show('V5 Bağla hover', await style(close));
  // A failed dry run, then the backend works again: how the user gets a preview back.
  await mswUse(p, 'post', '/v1/imports/parties', 'dry500');
  await dlg().locator('textarea').fill('Ad\nBərpa Alıcı');
  await p.waitForTimeout(1000);
  show('D1 failed', (await appModal(p)).error);
  await mswReset(p);
  await dlg().locator('textarea').fill('Ad\nBərpa Alıcı');
  await p.waitForTimeout(1000);
  show('D2 same text again after the backend recovers', { error: (await appModal(p)).error, counts: (await appModal(p)).counts });
  await dlg().getByRole('switch').click();
  await p.waitForTimeout(500);
  await dlg().getByRole('switch').click();
  await p.waitForTimeout(1200);
  show('D3 switch off / on', { error: (await appModal(p)).error, counts: (await appModal(p)).counts });
  await dlg().locator('textarea').fill('Ad\nBərpa Alıcı ');
  await p.waitForTimeout(1200);
  show('D4 text edited (trailing space)', { error: (await appModal(p)).error, counts: (await appModal(p)).counts });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  // Count, save, detail, «Bütün bağlar».
  show('C0 count before', await sub());
  await imp.click();
  await p.waitForTimeout(400);
  await dlg().locator('textarea').fill('Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd\nGate Detal Alıcı;Fiziki;+994 50 222 33 44;Quba;1234567890;gate qeyd');
  await p.waitForTimeout(1100);
  await dlg().getByRole('button', { name: /^Yaz — / }).click();
  await p.waitForTimeout(1500);
  show('C1 count after', { sub: await sub(), toast: await toasts(p) });
  await p.locator('main').getByRole('button', { name: 'Gate Detal Alıcı', exact: true }).first().dispatchEvent('click');
  await p.waitForTimeout(900);
  show('C2 detail', await p.evaluate(() => ([...document.querySelectorAll('[role="dialog"]')].at(-1)?.innerText ?? 'no dialog').split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 40)));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  await farmSwitch(p, 'Bütün bağlar');
  show('C3 all farms list', { sub: await sub(), rows: await p.evaluate(() => [...document.querySelectorAll('main tr, main li')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /Gate Detal/.test(t))) });
} catch (error) {
  show('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  flush(`misc-app-${width}.txt`);
}
