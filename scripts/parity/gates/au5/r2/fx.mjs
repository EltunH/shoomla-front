// Gate AU5 round 2, app side of G-3 (stale rows: dimmed, aria-busy, no click, no Enter; a failed next answer; a trailing
// space; under 2 characters), G-4 (one mark for pointer and arrows; a new list under a resting pointer), G-5 (ArrowUp
// from nothing, at the first row, after Escape), G-6 (box width), G-8 (party-less sale, category, cash row labels).
// Usage: node scripts/parity/gates/au5/r2/fx.mjs [width] > <scratch>/fx-<width>.txt
import { open, show, wait } from '../../bg5/lib.mjs';
import { launch } from '../../bg5/lock.mjs';
import { WRAP_INIT, clearLog, searchLog, setWrap } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const input = (p) => p.locator('header input[role="combobox"]');
const state = (p) =>
  p.evaluate(() => {
    const list = document.querySelector('header [role="listbox"]');
    const box = document.querySelector('header input[role="combobox"]');
    if (!list) return { list: null, expanded: box.getAttribute('aria-expanded') };
    const options = [...list.querySelectorAll('[role="option"]')];
    return {
      busy: list.getAttribute('aria-busy'),
      opacity: getComputedStyle(list).opacity,
      n: options.length,
      first: options[0]?.innerText.replace(/\s+/g, ' ').slice(0, 60) ?? null,
      tinted: options.flatMap((o, i) => (getComputedStyle(o).backgroundColor === 'rgb(248, 250, 252)' ? [i] : [])),
      marked: options.findIndex((o) => o.id === box.getAttribute('aria-activedescendant')),
      text: [...list.parentElement.querySelectorAll('p')].map((e) => `${e.textContent} (${getComputedStyle(e).opacity})`),
    };
  });
const fresh = async (p, q) => {
  await input(p).fill('');
  await wait(p, 100);
  await input(p).fill(q);
  await wait(p, 1000);
};
const rowLabels = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('header [role="option"]')].map((o) => o.querySelector('span')?.textContent.replace(/[  ]/g, ' ')),
  );

const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP_INIT });
await step('G-6', async () => {
  const r = await input(p).evaluate((el) => el.closest('label').getBoundingClientRect());
  show('G-6 box x / width / height', [Math.round(r.x), Math.round(r.width * 10) / 10, Math.round(r.height)]);
});
if (width < 820) {
  show('box visible', await input(p).isVisible());
} else {
  await step('G-3 click + Enter', async () => {
    await setWrap(p, { __slow: { q: 'bakıx', ms: 1500 } });
    await fresh(p, 'bakı');
    show('G-3 «bakı»', await state(p));
    await input(p).press('x');
    await wait(p, 60);
    show('G-3 60 ms after «x»', await state(p));
    await input(p).press('ArrowDown');
    await wait(p, 60);
    show('G-3 ArrowDown on the old rows', await state(p));
    await input(p).press('Enter');
    await wait(p, 100);
    show('G-3 Enter on a marked old row: path / box', [new URL(p.url()).pathname, await input(p).inputValue()]);
    await p.locator('header [role="option"]').nth(1).click();
    await wait(p, 100);
    show('G-3 click on an old row: path / box', [new URL(p.url()).pathname, await input(p).inputValue()]);
    await wait(p, 2200);
    show('G-3 after the answer', await state(p));
  });
  await step('G-3 failed next answer', async () => {
    await setWrap(p, { __slow: null, __failQ: { q: 'bakıy', status: 500 } });
    await fresh(p, 'bakı');
    await input(p).press('y');
    await wait(p, 60);
    show('G-3 60 ms after «y» (its answer fails)', await state(p));
    await wait(p, 1200);
    show('G-3 after the failed answer', await state(p));
    await setWrap(p, { __failQ: null });
  });
  await step('G-3 trailing space / under 2', async () => {
    await fresh(p, 'bakı');
    await clearLog(p);
    await input(p).press(' ');
    await wait(p, 60);
    show('G-3 «bakı » at 60 ms', await state(p));
    await wait(p, 800);
    show('G-3 «bakı » requests', (await searchLog(p)).map((e) => e.q));
    await input(p).fill('b');
    await wait(p, 60);
    show('G-3 «b» at 60 ms', await state(p));
  });
  await step('G-4', async () => {
    await fresh(p, 'bakı');
    const opt = (i) => p.locator('header [role="option"]').nth(i);
    await opt(1).hover();
    await wait(p, 150);
    show('G-4 hover row 1', await state(p));
    await input(p).press('ArrowDown');
    await wait(p, 150);
    show('G-4 then ArrowDown', await state(p));
    await p.mouse.move(5, 5);
    await wait(p, 150);
    show('G-4 pointer out', await state(p));
    await opt(0).hover();
    await p.mouse.move(5, 5);
    await wait(p, 150);
    show('G-4 hover row 0 then out', await state(p));
    // The pointer rests on row 2 while the text changes and a new list replaces the rows (no pointer move).
    await opt(2).hover();
    await wait(p, 100);
    await input(p).press('Backspace');
    await wait(p, 1200);
    show('G-4 pointer resting on row 2, new list «bak»', await state(p));
    const box2 = await opt(2).boundingBox();
    await p.mouse.move(box2.x + box2.width / 2 + 6, box2.y + box2.height / 2 + 2);
    await wait(p, 150);
    show('G-4 then the pointer moves inside row 2', await state(p));
  });
  await step('G-5', async () => {
    await fresh(p, 'bakı');
    await p.mouse.move(5, 5);
    await input(p).press('ArrowUp');
    show('G-5 ArrowUp from nothing', await state(p));
    await input(p).press('ArrowUp');
    show('G-5 ArrowUp again', await state(p));
    for (let i = 0; i < 6; i += 1) await input(p).press('ArrowUp');
    show('G-5 ArrowUp at the first row', await state(p));
    await input(p).press('Escape');
    show('G-5 Escape', await state(p));
    await input(p).press('ArrowUp');
    show('G-5 ArrowUp on the closed list (reopens)', await state(p));
    await input(p).press('ArrowUp');
    show('G-5 then ArrowUp', await state(p));
  });
  await step('G-8', async () => {
    for (const q of ['GS-004', 'MA-004', 'KS-0', 'GS-00']) {
      await fresh(p, q);
      const e = (await searchLog(p)).filter((x) => x.q === q && x.done).at(-1);
      show(`G-8 «${q}» labels`, await rowLabels(p));
      show(`G-8 «${q}» party / category`, (e?.hits ?? []).filter((h) => h.kind === 'FINANCE').map((h) => `${h.docNo}: ${h.partyName} / ${h.categoryName}`));
    }
  });
}
show('console errors / 4xx', [log.errors, log.bad]);
await p.context().close();
await browser.close();
