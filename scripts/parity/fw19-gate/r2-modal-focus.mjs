// Gate FW-19 round 2 (G-1 side effects): `Modal` gained `focusField` (default true). Every other modal must keep the
// Radix default open focus = the first tabbable element inside the dialog. Checks, as sahib@, mouse 1280 and touch 390:
// the field-work cancel dialog «Səhər planını ləğv et?» (pending row ✕), the entry detail («Ətraflı bax»), and the tara
// receipt form «Yeni tara qəbzi» (1st and 2nd open). Read-only: closes every dialog without sending.
// Usage: node scripts/parity/fw19-gate/r2-modal-focus.mjs
import { chromium, APP_URL } from '../proto.mjs';

const browser = await chromium.launch();
const probe = (p) =>
  p.evaluate(() => {
    const dlg = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].pop();
    if (!dlg) return 'no dialog';
    const sel =
      'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
    const first = [...dlg.querySelectorAll(sel)].find((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
    const d = (e) =>
      e ? `${e.tagName.toLowerCase()} «${(e.getAttribute('aria-label') || e.placeholder || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30)}»` : 'none';
    const a = document.activeElement;
    return `focus ${a === dlg ? 'dialog card' : d(a)} | first tabbable ${d(first)} | same ${a === first}`;
  });
const login = async (p, path) => {
  await p.goto(APP_URL + path);
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(3000);
};
try {
  for (const [name, options] of [
    ['mouse 1280', { viewport: { width: 1280, height: 900 } }],
    ['touch 390', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ]) {
    const context = await browser.newContext(options);
    const p = await context.newPage();
    await login(p, '/field-work');
    const pointer = await p.evaluate(() => (matchMedia('(pointer: fine)').matches ? 'fine' : 'coarse'));
    console.log(`== ${name} (pointer ${pointer})`);
    const x = p.locator('button[title^="Səhər planını"], button[aria-label^="Səhər planını"]').first();
    if (await x.count()) {
      await x.click();
      await p.getByRole('dialog').waitFor();
      await p.waitForTimeout(500);
      console.log(`  F1 cancel dialog: ${await probe(p)}`);
      await p.keyboard.press('Escape');
      await p.waitForTimeout(400);
    } else console.log('  F1 cancel dialog: no ✕ found');
    const eye = p.getByRole('button', { name: 'Ətraflı bax' }).first();
    if (await eye.count()) {
      await eye.click();
      await p.getByRole('dialog').waitFor();
      await p.waitForTimeout(500);
      console.log(`  F2 entry detail: ${await probe(p)}`);
      await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).first().click();
      await p.waitForTimeout(400);
    } else console.log('  F2 entry detail: no «Ətraflı bax»');
    await p.goto(APP_URL + '/materials');
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(2000);
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await p.waitForTimeout(1500);
    for (const n of [1, 2]) {
      const btn = p.getByRole('button', { name: 'Yeni tara qəbzi' }).first();
      if (!(await btn.count())) {
        console.log('  F3 receipt: no «Yeni tara qəbzi»');
        break;
      }
      await btn.click();
      await p.getByRole('dialog').waitFor();
      await p.waitForTimeout(1200);
      console.log(`  F3 tara receipt open ${n}: ${await probe(p)}`);
      await p.keyboard.press('Escape');
      await p.waitForTimeout(500);
      if (await p.getByRole('dialog').count()) {
        const cancel = p.getByRole('dialog').getByRole('button', { name: 'İmtina' });
        if (await cancel.count()) await cancel.first().click();
        await p.waitForTimeout(400);
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
}
