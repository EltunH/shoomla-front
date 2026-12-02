// Gate AU5 round 1, prototype side (127.0.0.1:8090, owner data SHOOMLA_OWNER_DATA): the box at 1280, 820, 819 and 390
// (P:8539 `M`), its input font, the list's width against the box, a hovered row's tint, ArrowUp / Tab on an open list,
// the hit count under «Bütün bağlar» for kvartals of several farms, and what a party / sale row reads when the same name
// lives on two farms. A new page per width (the prototype must not be resized). Nothing is saved.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/au5/P-proto.mjs > <scratch>/P-proto.txt
import { openProto } from '../../proto.mjs';
import { show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const browser = await launch();
const box = (p) => p.locator('header input[placeholder^="Axtarış"]');
const rows = (p) =>
  p.evaluate(() => {
    const dd = document.querySelector('header input[placeholder^="Axtarış"]')?.parentElement?.querySelector('div[style*="max-height"]');
    return dd ? dd.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null;
  });
try {
  for (const width of [1280, 820, 819, 390]) {
    const p = await openProto(browser, width);
    show(`S ${width}`, await p.evaluate(() => {
      const i = document.querySelector('header input[placeholder^="Axtarış"]');
      if (!i || !i.offsetParent) return 'hidden or absent';
      const r = i.parentElement.getBoundingClientRect();
      return { box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, font: getComputedStyle(i).fontSize, color: getComputedStyle(i).color };
    }));
    if (width === 1280) {
      await box(p).fill('Sİ-0');
      await wait(p, 300);
      show('G list vs box', await p.evaluate(() => {
        const i = document.querySelector('header input[placeholder^="Axtarış"]');
        const b = i.parentElement.getBoundingClientRect();
        const l = i.parentElement.querySelector('div[style*="max-height"]').getBoundingClientRect();
        return { box: [Math.round(b.x), Math.round(b.width)], list: [Math.round(l.x), Math.round(l.width), Math.round(l.height)] };
      }));
      const row = p.locator('header div[style*="max-height"] div.agri-row').nth(1);
      await row.hover();
      await wait(p, 200);
      show('H hovered row bg', await row.evaluate((e) => getComputedStyle(e).backgroundColor));
      await p.keyboard.press('ArrowUp');
      await p.keyboard.press('Tab');
      await wait(p, 200);
      show('K ArrowUp + Tab', { open: Boolean(await rows(p)), value: await box(p).inputValue() });
      await p.locator('header button').filter({ hasText: 'Quba Bağı' }).first().click();
      await wait(p, 300);
      await p.locator('div.agri-row', { hasText: 'Bütün bağlar' }).first().click();
      await wait(p, 600);
      for (const q of ['Ting', '1-ci kvartal', 'Marketləri', 'GS-01', 'Sİ-00']) {
        await box(p).fill(q);
        await wait(p, 300);
        show(`A «${q}»`, await rows(p));
      }
    }
    await p.context().close();
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
