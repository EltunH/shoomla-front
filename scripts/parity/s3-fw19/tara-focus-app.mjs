// S3 FW-19 group, owner Q96 b: where the focus is after «Tara növü» opens the type form and its checks answer, with a
// mouse (desktop context, `(pointer: fine)`) and on a touch phone (hasTouch + isMobile, `(pointer: coarse)`).
// Read-only (the edit form is covered by the unit tests).
// Usage: node scripts/parity/s3-fw19/tara-focus-app.mjs
import { chromium, APP_URL } from '../proto.mjs';

const browser = await chromium.launch();
const focusOf = (p) =>
  p.evaluate(() => {
    const e = document.activeElement;
    return `${e.tagName.toLowerCase()}${e.getAttribute('role') ? '[' + e.getAttribute('role') + ']' : ''} «${(e.getAttribute('aria-label') || e.innerText || e.placeholder || '').trim().slice(0, 30)}»`;
  });
try {
  for (const [name, options] of [
    ['mouse 1280', { viewport: { width: 1280, height: 900 } }],
    ['touch 390', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ]) {
    const context = await browser.newContext(options);
    const p = await context.newPage();
    await p.goto(APP_URL + '/materials');
    await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(2000);
    const pointer = await p.evaluate(() => (matchMedia('(pointer: fine)').matches ? 'fine' : 'coarse'));
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await p.waitForTimeout(1500);
    await p.getByRole('button', { name: 'Tara növü', exact: true }).click();
    await p.getByRole('textbox', { name: /^Ad/ }).waitFor();
    await p.waitForTimeout(400);
    const created = await focusOf(p);
    console.log(`${name} (pointer ${pointer}): new form focus ${created}`);
    await context.close();
  }
} finally {
  await browser.close();
}
