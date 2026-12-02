// AU5 fix round 1, app side: G-3 (rows of the previous text while the next waits: dimmed, aria-busy, inert), G-4 (one
// tinted row for pointer and arrows), G-5 (ArrowUp with nothing marked marks the last row), G-8 (a sale without a party:
// its number alone, P:14340 `r.party||r.cat`). The fetch wrapper delays the answer of «bakıx» (page.route does not see
// MSW answers). Usage: node scripts/parity/gates/au5/fix-r1/g3458.mjs [width] > scripts/parity/gates/au5/fix-r1/out/g3458-<width>.txt
import { open, show, wait } from '../../bg5/lib.mjs';
import { launch } from '../../bg5/lock.mjs';
import { WRAP_INIT, setWrap } from '../wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const input = (p) => p.locator('header input[role="combobox"]');
const state = (p) =>
  p.evaluate(() => {
    const list = document.querySelector('header [role="listbox"]');
    if (!list) return null;
    const options = [...list.querySelectorAll('[role="option"]')];
    return {
      busy: list.getAttribute('aria-busy'),
      opacity: getComputedStyle(list).opacity,
      rows: options.map((o) => o.innerText.replace(/\s+/g, ' ')),
      tinted: options.flatMap((o, i) => (getComputedStyle(o).backgroundColor === 'rgb(248, 250, 252)' ? [i] : [])),
      marked: options.findIndex((o) => o.id === document.querySelector('header input[role="combobox"]').getAttribute('aria-activedescendant')),
      text: [...list.parentElement.querySelectorAll('p')].map((e) => e.textContent),
    };
  });
try {
  const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP_INIT });
  await setWrap(p, { __slow: { q: 'bakıx', ms: 1500 } });
  // G-3
  await input(p).fill('bakı');
  await wait(p, 900);
  show('G-3 «bakı»', await state(p));
  await input(p).press('x');
  await wait(p, 60);
  show('G-3 60 ms after «x»', await state(p));
  await p.locator('header [role="option"]').first().click();
  await wait(p, 100);
  show('G-3 click on an old row: path / box', [new URL(p.url()).pathname, await input(p).inputValue()]);
  await wait(p, 2000);
  show('G-3 after the answer', await state(p));
  // G-5
  await input(p).fill('bakı');
  await wait(p, 900);
  await input(p).press('ArrowUp');
  show('G-5 ArrowUp with nothing marked', await state(p));
  // G-4
  await input(p).fill('');
  await wait(p, 100);
  await input(p).fill('bakı');
  await wait(p, 900);
  await input(p).press('ArrowDown');
  await p.locator('header [role="option"]').nth(2).hover();
  await wait(p, 150);
  show('G-4 ArrowDown then hover row 2', await state(p));
  await input(p).press('ArrowDown');
  await wait(p, 150);
  show('G-4 then ArrowDown', await state(p));
  await p.mouse.move(5, 5);
  await wait(p, 150);
  show('G-4 pointer out (mark moved by the arrow stays)', await state(p));
  await p.locator('header [role="option"]').nth(1).hover();
  await p.mouse.move(5, 5);
  await wait(p, 150);
  show('G-4 hover row 1 then out', await state(p));
  // G-8
  await input(p).fill('GS-004');
  await wait(p, 900);
  show('G-8 «GS-004»', await state(p));
  await input(p).fill('MA-004');
  await wait(p, 900);
  show('G-8 control: a category row «MA-004»', await state(p));
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
