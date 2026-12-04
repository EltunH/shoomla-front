// AV part A finance I: F-10 («Ziyan — bu il» chip box), D-11 («Xidmət / Digər gəlir» Müştəri width), D-12 (Yerli / İxrac
// segment style), D-17 (İxrac destination, nisyə due date, beh, due-late reason input sizes). Prototype (owner data, Sahib,
// Quba Bağı) and app (mock, sahib@). Nothing is saved: the drawer is never submitted.
// Usage: node scripts/parity/av/a-fin.mjs <f10|d11|d12|d17> [width]
import { launch, openApp, openFin, show, wait, step, save, styleOf } from './a-lib.mjs';

const id = process.argv[2];
const widths = process.argv[3] ? [Number(process.argv[3])] : [1280, 390];
const drawerRoot = `() => document.querySelector('.agri-drawer-body')?.parentElement ?? [...document.querySelectorAll('[role="dialog"]')].at(-1)`;
/** Every visible field (input / select / textarea) of the drawer with its label text, and buttons matching `re`. */
const fields = (p, re) =>
  p.evaluate(
    ({ src, rootSrc, re }) => {
      const styleOf = new Function(`return (${src})`)();
      const root = new Function(`return (${rootSrc})()`)();
      if (!root) return 'no drawer';
      const vis = (e) => e.getBoundingClientRect().width > 0;
      const labelOf = (e) => {
        let n = e;
        for (let i = 0; i < 4 && n; i++) {
          n = n.parentElement;
          const l = n?.querySelector('label');
          if (l) return l.textContent.trim().replace(/\s+/g, ' ').slice(0, 40);
        }
        return '';
      };
      const out = [...root.querySelectorAll('input, select, textarea')].filter(vis).map((e) => ({ label: labelOf(e), ...styleOf(e), type: e.type, ph: e.placeholder }));
      const rx = new RegExp(re);
      const btns = [...root.querySelectorAll('button')].filter((b) => vis(b) && rx.test(b.textContent.trim())).map(styleOf);
      const errs = [...root.querySelectorAll('*')].filter((e) => vis(e) && e.children.length === 0 && /rgb\(220, 38, 38\)|rgb\(185, 28, 28\)|rgb\(146, 64, 14\)/.test(getComputedStyle(e).color) && e.textContent.trim().length > 8).map(styleOf);
      return { fields: out, buttons: btns, redOrAmberText: errs };
    },
    { src: styleOf.toString(), rootSrc: drawerRoot, re },
  );
/** The destination input's value and the smallest element holding «MƏCBURİDİR» (the R-44 error), with its style. */
const destErr = (p) =>
  p.evaluate((src) => {
    const styleOf = new Function(`return (${src})`)();
    const inp = document.querySelector('input[placeholder^="ölkə/şəhər"]');
    const hits = [...document.querySelectorAll('p, span, div')].filter((e) => e.textContent.includes('MƏCBURİDİR') && e.getBoundingClientRect().width > 0);
    const el = hits.sort((a, b) => a.textContent.length - b.textContent.length)[0];
    return { value: inp?.value, error: el ? styleOf(el) : 'none' };
  }, styleOf.toString());
const click = async (p, re) => {
  const b = p.locator('.agri-drawer-body button, [role="dialog"] button').filter({ hasText: re });
  if (!(await b.count())) return show('click miss', String(re));
  await b.first().click();
  await wait(p, 600);
};
const browser = await launch();
try {
  for (const w of widths) {
    await step(`P${w}`, async () => {
      const p = await openFin(browser, w, { tab: 'Gəlir', farm: 'Quba Bağı' });
      if (id === 'f10') {
        show(`proto ${w} chip`, await p.evaluate((src) => {
          const styleOf = new Function(`return (${src})`)();
          const el = [...document.querySelectorAll('main *')].filter((e) => /^Ziyan — bu il/.test(e.textContent.trim())).at(-1);
          if (!el) return 'no chip';
          let c = el; while (c.parentElement && /^Ziyan — bu il/.test(c.parentElement.textContent.trim())) c = c.parentElement;
          return { chip: styleOf(c), display: getComputedStyle(c).display, parentW: Math.round(c.parentElement.getBoundingClientRect().width), full: c.textContent.trim() };
        }, styleOf.toString()));
      } else {
        await p.getByRole('button', { name: /Yeni gəlir/ }).first().click();
        await wait(p, 800);
        if (id === 'd11') { await click(p, /^Xidmət \/ Digər gəlir$/); show(`proto ${w} other-income fields`, await fields(p, '^$')); }
        if (id === 'd12') show(`proto ${w} sale segments`, await fields(p, '^(Yerli|İxrac|Məhsul satışı|Xidmət / Digər gəlir)$'));
        if (id === 'd17') {
          await click(p, /^İxrac$/);
          await click(p, /Nisyə/);
          show(`proto ${w} export + nisyə (open)`, await fields(p, 'Nisyə'));
          const due = p.locator('.agri-drawer-body input[type="date"]');
          show('proto date inputs', await due.count());
          // sale date 01.11.2026, due 15.11.2026: after the sale, before today → the due-late box (map §4)
          if ((await due.count()) > 1) {
            await due.nth(0).fill('2026-11-01'); await due.nth(0).dispatchEvent('change'); await wait(p, 400);
            await due.nth(1).fill('2026-11-15'); await due.nth(1).dispatchEvent('change'); await wait(p, 600);
          }
          const dest = p.locator('.agri-drawer-body input[placeholder^="ölkə/şəhər"]');
          if (await dest.count()) { await dest.fill('a'); await dest.dispatchEvent('change'); await wait(p, 400); }
          show(`proto ${w} due past + dest «a»`, await fields(p, '^$'));
          show(`proto ${w} dest error`, await destErr(p));
        }
      }
      await p.context().close();
    });
    await step(`A${w}`, async () => {
      const p = await openApp(browser, '/finance?tab=income', w);
      await wait(p, 1500);
      if (id === 'f10') {
        show(`app ${w} chip`, await p.evaluate((src) => {
          const styleOf = new Function(`return (${src})`)();
          const el = [...document.querySelectorAll('main *')].filter((e) => /^Ziyan — bu il/.test(e.textContent.trim())).at(-1);
          if (!el) return 'no chip';
          let c = el; while (c.parentElement && /^Ziyan — bu il/.test(c.parentElement.textContent.trim())) c = c.parentElement;
          return { chip: styleOf(c), display: getComputedStyle(c).display, parentW: Math.round(c.parentElement.getBoundingClientRect().width), full: c.textContent.trim() };
        }, styleOf.toString()));
      } else {
        await p.getByRole('button', { name: /Yeni gəlir/ }).first().click();
        await p.getByRole('dialog').waitFor();
        await wait(p, 900);
        if (id === 'd11') { await click(p, /^Xidmət \/ Digər gəlir$/); show(`app ${w} other-income fields`, await fields(p, '^$')); }
        if (id === 'd12') show(`app ${w} sale segments`, await fields(p, '^(Yerli|İxrac|Məhsul satışı|Xidmət / Digər gəlir)$'));
        if (id === 'd17') {
          await click(p, /^İxrac$/);
          await click(p, /Nisyə/);
          show(`app ${w} export + nisyə (open)`, await fields(p, 'Nisyə'));
          const due = p.locator('[role="dialog"] input[type="date"]');
          show('app date inputs', await due.count());
          if ((await due.count()) > 1) {
            await due.nth(0).fill('2026-11-01'); await due.nth(0).blur(); await wait(p, 400);
            await due.nth(1).fill('2026-11-15'); await due.nth(1).blur(); await wait(p, 800);
          }
          const dest = p.locator('[role="dialog"] input[placeholder^="ölkə/şəhər"]');
          if (await dest.count()) { await dest.fill('a'); await dest.blur(); await wait(p, 500); }
          show(`app ${w} due past + dest «a»`, await fields(p, '^$'));
          show(`app ${w} dest error`, await destErr(p));
        }
      }
      await p.context().close();
    });
  }
} finally {
  await browser.close();
  save({ f10: 'F-10', d11: 'D-11', d12: 'D-12', d17: 'D-17' }[id]);
}
