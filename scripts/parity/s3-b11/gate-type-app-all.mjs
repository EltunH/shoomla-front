// Gate S3 B11e2a (round 1), app: «Bütün bağlar» on the Tara tab: the header «Tara növü» and a row pencil give the error
// toast and no form (P:11449 `_ttNeedF`, OQ-2 c); then the roles' header buttons and pencils.
// Usage: node scripts/parity/s3-b11/gate-type-app-all.mjs [width]
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast]')].map((e) => `${e.innerText.replace(/\n+/g, ' ').trim()} [${e.getAttribute('data-type')}]`));
try {
  const p = await openApp(browser, '/materials', width);
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
  await p.getByText('Bütün bağlar', { exact: true }).last().click();
  await p.waitForTimeout(1200);
  show('farm button', await p.getByRole('button', { name: /Bütün bağlar/ }).count());
  show('tara tab still', await p.getByRole('button', { name: 'Tara', exact: true }).getAttribute('aria-pressed'));
  await p.getByRole('button', { name: 'Tara növü', exact: true }).click();
  await p.waitForTimeout(300);
  show('new: dialogs / toasts', [await p.getByRole('dialog').count(), await toasts(p)]);
  const pencils = p.getByRole('button', { name: /^Redaktə · / });
  show('pencils', await pencils.count());
  if (await pencils.count()) {
    await pencils.first().click();
    await p.waitForTimeout(300);
    show('pencil: dialogs / toasts', [await p.getByRole('dialog').count(), await toasts(p)]);
  }
  await p.context().close();
  for (const who of ['menecer', 'muhasib', 'operator', 'baxis', 'aqronom']) {
    const q = await openApp(browser, '/materials', width, 900, `${who}@shoomla.az`);
    await q.waitForTimeout(1200);
    const tara = q.getByRole('button', { name: 'Tara', exact: true });
    if (!(await tara.count())) { show(who, `no Tara tab, url ${q.url()}`); await q.context().close(); continue; }
    await tara.click();
    await q.waitForTimeout(900);
    const hdr = await q.getByRole('button', { name: 'Tara növü', exact: true }).count();
    const pen = await q.getByRole('button', { name: /^Redaktə · / }).count();
    let opened = null;
    if (hdr) {
      await q.getByRole('button', { name: 'Tara növü', exact: true }).click();
      await q.waitForTimeout(800);
      opened = await q.getByRole('dialog').evaluate((d) => d.querySelector('h2')?.innerText).catch(() => null);
    }
    show(who, { header: hdr, pencils: pen, opened });
    await q.context().close();
  }
} finally {
  await browser.close();
}
