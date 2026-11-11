// S3 B10a gate round 1 fixes on the app: G-2 «İxrac» width at 390 (alone and beside «Alış»), G-1 Operator «Ziyan jurnalı».
// Usage: node scripts/parity/s3-b10/r1-app.mjs   (dev server on :5173)
import { readFileSync } from 'node:fs';
import { chromium, openApp } from '../proto.mjs';

const browser = await chromium.launch();
for (const email of ['sahib@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az']) {
  const p = await openApp(browser, '/materials', 390, 900, email);
  const btn = p.getByRole('button', { name: 'İxrac', exact: true });
  await btn.waitFor();
  console.log(`G-2 ${email}: ${JSON.stringify(await btn.evaluate((b) => [Math.round(b.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().height)]))}`);
  if (email.startsWith('operator')) {
    await btn.click();
    const dialog = p.getByRole('dialog', { name: 'Hesabat ixracı' });
    await dialog.locator('select').selectOption('ziyan');
    await dialog.getByText(/ sətir\. /).waitFor();
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), dialog.getByRole('button', { name: 'İxrac et' }).click()]);
    const lines = dl ? readFileSync(await dl.path()).toString('utf8').replace(/^﻿/, '').split('\r\n') : [];
    console.log(`G-1: ${JSON.stringify({ name: dl?.suggestedFilename(), rows: lines.length - 1, head: lines[0] })}`);
  }
  await p.context().close();
}
await browser.close();
