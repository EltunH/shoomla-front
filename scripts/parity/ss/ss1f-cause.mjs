// Slice SS1F (SS1 gate G-1): find why a mouse click from an open SearchSelect list to another control is lost.
// Logs, in order: pointer events, blur on the picker (relatedTarget, activeElement), focusin / focusout, every
// MutationObserver batch inside the dialog that removes nodes (with document.activeElement at that moment), every call of
// HTMLElement.prototype.focus (target), and the clicked field's rect before and after (layout shift). Mock, no save.
// Usage: timeout 200 node scripts/parity/ss/ss1f-cause.mjs [width] > scripts/parity/ss/out/ss1f-cause-<width>.txt
import { launch } from '../gates/bg5/lock.mjs';

const APP = 'http://localhost:5173';
const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await launch();
try {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  const wait = (ms = 250) => page.waitForTimeout(ms);
  const arm = () =>
    page.evaluate(() => {
      window.__log = [];
      if (window.__armed) return;
      window.__armed = true;
      const nm = (e) =>
        e === document.body
          ? 'BODY'
          : `${e?.tagName}|${(e?.getAttribute?.('aria-label') ?? e?.labels?.[0]?.textContent ?? e?.getAttribute?.('role') ?? '').trim().slice(0, 18)}`;
      const push = (s) => window.__log.push(s);
      for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click'])
        document.addEventListener(type, (e) => push(`${type} ${nm(e.target)}`), true);
      document.addEventListener('focusin', (e) => push(`focusin ${nm(e.target)}`), true);
      document.addEventListener(
        'focusout',
        (e) => push(`focusout ${nm(e.target)} related=${e.relatedTarget ? nm(e.relatedTarget) : 'null'} active=${nm(document.activeElement)}`),
        true,
      );
      const original = HTMLElement.prototype.focus;
      HTMLElement.prototype.focus = function (...args) {
        push(`focus() call on ${nm(this)} (active=${nm(document.activeElement)})`);
        return original.apply(this, args);
      };
      new MutationObserver((list) => {
        const removed = list.reduce((n, m) => n + m.removedNodes.length, 0);
        if (removed) push(`mutation removed=${removed} active=${nm(document.activeElement)}`);
      }).observe(document.body, { childList: true, subtree: true });
    });
  const take = () =>
    page.evaluate(() => {
      const log = window.__log;
      window.__log = [];
      const a = document.activeElement;
      return { focus: `${a?.tagName}|${(a?.getAttribute('aria-label') ?? a?.labels?.[0]?.textContent ?? '').trim().slice(0, 24)}`, log };
    });

  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });

  const places = [
    { id: 'A', route: '/machinery', open: () => page.getByRole('button', { name: 'Özügedən əlavə et' }).first().click(), plain: /^Çiləyici baraban/ },
    { id: 'P1', route: '/finance?tab=opex', open: () => page.getByRole('button', { name: 'Yeni məsrəf' }).first().click(), plain: /^Tarix/ },
  ];
  for (const p of places) {
    try {
      await page.goto(`${APP}${p.route}`);
      await page.waitForLoadState('networkidle');
      await wait(500);
      await p.open();
      const dialog = page.getByRole('dialog').last();
      await dialog.waitFor();
      await wait(600);
      const picker = dialog.locator('input[role=combobox]').first();
      const plain = dialog.getByLabel(p.plain).first();
      await picker.click();
      await wait();
      const before = await plain.boundingBox();
      await arm();
      await plain.click();
      await wait();
      const after = await plain.boundingBox();
      show(`${p.id} list open -> click plain field`, await take());
      show(`${p.id} plain field rect before / after`, { before, after });
    } catch (e) {
      show(`${p.id} FAILED`, String(e).split('\n')[0].slice(0, 200));
    }
  }
} finally {
  await browser.close();
}
