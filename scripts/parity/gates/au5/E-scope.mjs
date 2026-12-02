// Gate AU5 round 1, app side: a farm outside the caller's scope, asked with a text not asked before in the page (an asked
// text is read from the query cache, no request), for sezon, sezonbaxis and teskilat (asked farm rewritten to Quba f1)
// and sahib (rewritten to Sezon Bağı f4); then the second held farm of sezon / sezonbaxis («Böyük Bağ»), and the farm
// switcher's rows of each. Usage: node scripts/parity/gates/au5/E-scope.mjs [width] > <scratch>/E-scope-<width>.txt
import { open, show, switcher, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP_INIT, clearLog, searchLog, setWrap } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const input = (p) => p.locator('header input[role="combobox"]');
const hits = (p) =>
  p.evaluate(() => {
    const list = document.querySelector('header [role="listbox"]');
    const panel = list?.parentElement;
    if (!panel) return null;
    return [...[...list.querySelectorAll('[role="option"]')].map((o) => o.innerText.replace(/\s+/g, ' ')), ...[...panel.querySelectorAll('p')].map((e) => e.textContent)];
  });
for (const [who, email, farm] of [['sezon', 'sezon@shoomla.az', 'f1'], ['sezonbaxis', 'sezonbaxis@shoomla.az', 'f1'], ['teskilat', 'teskilat@shoomla.az', 'f1'], ['sahib', 'sahib@shoomla.az', 'f4']]) {
  try {
    const { page: p } = await open(browser, { email, width, init: WRAP_INIT });
    await switcher(p).click();
    await wait(p, 400);
    show(`${who} switcher rows`, await p.getByRole('menuitemradio').allInnerTexts().then((t) => t.map((x) => x.replace(/\s+/g, ' '))));
    await p.keyboard.press('Escape');
    await wait(p, 300);
    await setWrap(p, { __farm: farm });
    await clearLog(p);
    await input(p).fill('Alma');
    await wait(p, 1200);
    show(`${who} asked ${farm} «Alma»`, { rows: await hits(p), req: await searchLog(p) });
    await setWrap(p, { __farm: null });
    await input(p).fill('');
    if (who.startsWith('sezon')) {
      await switcher(p).click();
      await wait(p, 300);
      await p.getByRole('menuitemradio', { name: /Böyük Bağ/ }).click();
      await wait(p, 900);
      await clearLog(p);
      await input(p).fill('1-ci');
      await wait(p, 1200);
      show(`${who} Böyük Bağ «1-ci»`, { rows: (await hits(p))?.slice(0, 3), req: await searchLog(p) });
    }
    await p.context().close();
  } catch (e) {
    show(`${who} FAILED`, String(e).split('\n')[0]);
  }
}
await browser.close();
