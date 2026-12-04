// Backlog row 51, AU5 gate G-12 live check on the app (http://localhost:5173, MSW mock): the pointer rests on row 1,
// a key changes the text, the row under the pointer stays tinted; ArrowDown then tints only the marked row.
// Usage: node scripts/parity/au5/g12-live.mjs [width] > scripts/parity/au5/out/g12-live-<width>.txt
import { open, show, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const input = (p) => p.locator('header input[role="combobox"]');
const tints = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('header [role="option"]')].map(
      (o, i) => `${i}:${getComputedStyle(o).backgroundColor}${o.getAttribute('aria-selected') === 'true' ? '*' : ''}`,
    ),
  );
try {
  const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width });
  await input(p).fill('bak');
  await wait(p, 900);
  const row = p.locator('header [role="option"]').nth(1);
  const box = await row.boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await wait(p, 200);
  show('after hover row 1', (await tints(p)).join(' '));
  // Backspace changes the text and keeps two characters, as the gate's own step (`r2/out/p-proto.txt`).
  await input(p).press('Backspace');
  await wait(p, 900);
  show('after key, pointer resting', (await tints(p)).join(' '));
  await input(p).press('ArrowDown');
  await wait(p, 200);
  show('after ArrowDown', (await tints(p)).join(' '));
  await p.mouse.move(box.x + box.width / 2 + 5, box.y + box.height / 2);
  await wait(p, 200);
  show('after a move inside row 1', (await tints(p)).join(' '));
} finally {
  await browser.close();
}
