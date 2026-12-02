// Gate AU5 round 2, prototype side of G-4 (127.0.0.1:8090, owner data SHOOMLA_OWNER_DATA): the pointer rests on a
// hit row while a key changes the text (no pointer move): is the row under it still tinted (P:210 `.agri-row:hover`)?
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/au5/r2/p-proto.mjs > <scratch>/p-proto.txt
import { openProto } from '../../../proto.mjs';
import { show, wait } from '../../bg5/lib.mjs';
import { launch } from '../../bg5/lock.mjs';

const browser = await launch();
const box = (p) => p.locator('header input[placeholder^="Axtarış"]');
const rows = 'header div[style*="max-height"] div.agri-row';
const backgrounds = (p) =>
  p.evaluate(
    (sel) => [...document.querySelectorAll(sel)].map((r) => `${r.innerText.replace(/\s+/g, ' ').slice(0, 24)} ${getComputedStyle(r).backgroundColor}`),
    rows,
  );
try {
  const p = await openProto(browser, 1280);
  await box(p).fill('bakı');
  await wait(p, 300);
  await p.locator(rows).nth(2).hover();
  await wait(p, 200);
  show('G-4 hover row 2', await backgrounds(p));
  await box(p).press('Backspace');
  await wait(p, 400);
  show('G-4 pointer resting on row 2, text «bak»', await backgrounds(p));
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
