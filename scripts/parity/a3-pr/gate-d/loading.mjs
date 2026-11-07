// Gate A3-PR D, app only (I-11): the card in the first frames after «Sil», while the delete check loads (Quba Bağı
// «2-ci kvartal» Golden, blocked): skeleton, «Sil» colour, card width over time.
// Usage: node scripts/parity/a3-pr/gate-d/loading.mjs [width]
import { chromium, open, show, read } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await open(browser, 'app', width);
  await p.getByRole('button', { name: /^2-ci kvartal$/ }).first().click();
  await p.waitForTimeout(700);
  const card = p.locator('li [aria-expanded]').first();
  await card.click();
  await p.waitForTimeout(400);
  await card.locator('xpath=ancestor::li[1]').getByRole('button', { name: /^Sil$/ }).click();
  for (let i = 0; i < 6; i++) {
    const d = await read(p);
    show(`L${i}`, d && { card: `${d.card.w}x${d.card.h}`, skeleton: d.skeleton, block: Boolean(d.block), sil: `${d.buttons.at(-1)?.backgroundColor} ${d.buttons.at(-1)?.ariaDisabled}` });
    await p.waitForTimeout(40);
  }
} finally {
  await browser.close();
}
