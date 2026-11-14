// Gate FW-19 round 2 (G-1 fix side effect): on touch the tara type form card itself takes the focus. Does the focused
// card show a focus ring (`:focus-visible`, outline, box-shadow)? Opened by a tap, as a phone does. Read-only.
// Usage: node scripts/parity/fw19-gate/r2-tara-card-ring.mjs
import { chromium, APP_URL } from '../proto.mjs';

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await context.newPage();
  await p.goto(APP_URL + '/materials');
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(2500);
  await p.getByRole('button', { name: 'Tara', exact: true }).tap();
  await p.waitForTimeout(1500);
  for (const n of [1, 2]) {
    await p.getByRole('button', { name: 'Tara növü', exact: true }).tap();
    await p.getByRole('textbox', { name: /^Ad/ }).waitFor();
    await p.waitForTimeout(700);
    const r = await p.evaluate(() => {
      const a = document.activeElement;
      const s = getComputedStyle(a);
      return `active ${a.getAttribute('role') || a.tagName.toLowerCase()} | focus-visible ${a.matches(':focus-visible')} | outline ${s.outlineStyle} ${s.outlineWidth} | box-shadow ${s.boxShadow}`;
    });
    console.log(`touch 390 tap open ${n}: ${r}`);
    await p.getByRole('dialog').getByRole('button', { name: 'İmtina' }).tap();
    await p.waitForTimeout(500);
  }
  await context.close();
} finally {
  await browser.close();
}
