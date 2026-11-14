// Gate FW-19 group, materials-tara-focus-pointer: where the focus is after the tara type form opens, on a mouse
// (`(pointer: fine)`) and a touch phone (`(pointer: coarse)`), on the FIRST open and on a SECOND open of the same form
// (the checks answer is then cached), for «Yeni tara növü» and the edit form «Tara növü — redaktə». Also Tab order
// from the first focus on touch. Read-only: never saves.
// Usage: node scripts/parity/fw19-gate/tara-focus.mjs
import { chromium, APP_URL } from '../proto.mjs';

const browser = await chromium.launch();
const focusOf = (p) =>
  p.evaluate(() => {
    const e = document.activeElement;
    return `${e.tagName.toLowerCase()} «${(e.getAttribute('aria-label') || e.innerText || e.placeholder || '').trim().slice(0, 30)}»`;
  });
const settle = async (p) => {
  await p.getByRole('textbox', { name: /^Ad/ }).waitFor();
  await p.waitForTimeout(700);
};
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
    await p.waitForTimeout(2500);
    const pointer = await p.evaluate(() => (matchMedia('(pointer: fine)').matches ? 'fine' : 'coarse'));
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await p.waitForTimeout(1500);
    const open = () => p.getByRole('button', { name: 'Tara növü', exact: true }).click();
    const close = async () => {
      await p.getByRole('dialog').getByRole('button', { name: 'İmtina' }).click();
      await p.waitForTimeout(500);
    };
    await open();
    await settle(p);
    console.log(`${name} (pointer ${pointer}): new form, 1st open focus ${await focusOf(p)}`);
    if (pointer === 'coarse') {
      const order = [];
      for (let i = 0; i < 4; i++) {
        await p.keyboard.press('Tab');
        order.push(await focusOf(p));
      }
      console.log(`  Tab from there: ${order.join(' -> ')}`);
    }
    await close();
    await open();
    await settle(p);
    console.log(`${name} (pointer ${pointer}): new form, 2nd open focus ${await focusOf(p)}`);
    await close();
    // Edit form: the first type row's edit button (pencil «Redaktə»).
    const edit = p.getByRole('button', { name: /^Redaktə · / }).first();
    if (await edit.count()) {
      await edit.click();
      await settle(p);
      console.log(`${name}: edit form, 1st open focus ${await focusOf(p)}`);
      await close();
      await edit.click();
      await settle(p);
      console.log(`${name}: edit form, 2nd open focus ${await focusOf(p)}`);
      await close();
    } else console.log(`${name}: no edit button found`);
    await context.close();
  }
} finally {
  await browser.close();
}
