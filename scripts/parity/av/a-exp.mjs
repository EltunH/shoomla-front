// AV part A finance I: D-14 (closed season: Save state and the note) and D-15 (farm change with a lot link) in the
// «Yeni məsrəf» drawer. Prototype (owner data, Sahib): D-14 on «QA-SEZON» (owner season Gilas 01.01–31.08.2026 closed),
// D-15 on «Quba Bağı» with lot LT-008. App (mock, sahib@): D-14 Quba Bağı 2025 (seed season `sz-f1-alma-2025` closed,
// src/mocks/plantings.ts:412-418), D-15 the first open lot. The app's Save is never clicked; the prototype's Save is
// clicked only in D-14 with an empty note (its own guard toasts and writes nothing, P:15848).
// Usage: node scripts/parity/av/a-exp.mjs <d14|d15> [width]
import { launch, openApp, openFin, show, wait, step, save } from './a-lib.mjs';

const id = process.argv[2];
const widths = process.argv[3] ? [Number(process.argv[3])] : [1280, 390];
const state = (p) =>
  p.evaluate(() => {
    const root = document.querySelector('.agri-drawer-body')?.parentElement ?? [...document.querySelectorAll('[role="dialog"]')].at(-1);
    if (!root) return 'no drawer';
    const lines = root.innerText.split('\n').map((l) => l.trim()).filter((l) => /LT-|BAĞLI|YEKUN|Lota bağlı|sezon|Qeyd|lot/i.test(l)).slice(0, 14);
    const saveBtn = [...root.querySelectorAll('button')].filter((b) => /^(Yadda saxla|Saxla|Məsrəfi qeyd et|Yaz)$/.test(b.textContent.trim())).map((b) => {
      const c = getComputedStyle(b);
      return `${b.textContent.trim()} disabled=${b.disabled} bg ${c.backgroundColor} cursor ${c.cursor}`;
    });
    const note = [...root.querySelectorAll('input')].find((i) => /hansı iş|qeyd/i.test(i.placeholder || ''));
    return { lines, save: saveBtn, notePh: note?.placeholder, noteRequired: note?.required ?? null, ariaReq: note?.getAttribute('aria-required') };
  });
const toastsNow = (p) =>
  p.evaluate(() => [...document.querySelectorAll('div, li')].filter((e) => getComputedStyle(e).zIndex === '130' || e.hasAttribute('data-sonner-toast')).map((e) => e.innerText.trim()).filter(Boolean).slice(0, 4));
// The drawer root: the prototype's drawer panel (parent of `.agri-drawer-body`, its footer holds Save) or the app dialog.
const drawerSel = ':is(div:has(> .agri-drawer-body), [role="dialog"])';
const pickOption = async (p, selectHas, optionRe) => {
  const sels = p.locator(`${drawerSel} select`);
  const n = await sels.count();
  for (let i = 0; i < n; i++) {
    const opts = await sels.nth(i).evaluate((s) => [...s.options].map((o) => [o.value, o.text]));
    if (!opts.some(([, t]) => selectHas.test(t))) continue;
    const hit = opts.find(([, t]) => optionRe.test(t));
    if (!hit) return show('option miss', `${optionRe} in ${opts.map((o) => o[1]).join(' | ').slice(0, 200)}`);
    await sels.nth(i).selectOption(hit[0]);
    await wait(p, 900);
    return hit[1];
  }
  return show('select miss', String(selectHas));
};
const setDate = async (p, iso) => {
  const d = p.locator(`${drawerSel} input[type="date"]`).first();
  await d.fill(iso);
  await d.dispatchEvent('change');
  await d.blur();
  await wait(p, 1200);
};
const clickText = async (p, re) => {
  const b = p.locator(`${drawerSel} button`).filter({ hasText: re });
  if (await b.count()) { await b.first().click(); await wait(p, 500); } else show('click miss', String(re));
};
const browser = await launch();
try {
  for (const w of widths) {
    await step(`P${w}`, async () => {
      const p = await openFin(browser, w, { tab: 'Məsrəf', farm: id === 'd14' ? 'QA-SEZON' : 'Quba Bağı' });
      await p.getByRole('button', { name: 'Yeni məsrəf', exact: true }).last().click();
      await wait(p, 900);
      if (id === 'd14') {
        await clickText(p, /^Köhnə qeyd/);
        await p.locator(`${drawerSel} input[placeholder="0.00"]`).first().fill('10');
        await setDate(p, '2026-05-01');
        show(`proto ${w} closed season, note empty`, await state(p));
        await clickText(p, /^(Yadda saxla|Saxla|Məsrəfi qeyd et)$/);
        show(`proto ${w} save click toasts`, await toastsNow(p));
        show(`proto ${w} after save click`, await state(p));
      } else {
        show(`proto ${w} lot picked`, await pickOption(p, /lota bağla/, /^LT-008/));
        show(`proto ${w} linked`, await state(p));
        show(`proto ${w} farm →`, await pickOption(p, /Şamaxı Bağı/, /^Şamaxı Bağı$/));
        show(`proto ${w} after farm change`, await state(p));
      }
      await p.context().close();
    });
    await step(`A${w}`, async () => {
      const p = await openApp(browser, '/finance?tab=opex', w);
      await wait(p, 1500);
      await p.getByRole('button', { name: 'Yeni məsrəf', exact: true }).first().click();
      await p.getByRole('dialog').waitFor();
      await wait(p, 900);
      if (id === 'd14') {
        await clickText(p, /^Köhnə qeyd/);
        await p.locator('[role="dialog"] input[placeholder="0.00"]').first().fill('10');
        await setDate(p, '2025-06-01');
        show(`app ${w} closed season, note empty`, await state(p));
        const note = p.locator('[role="dialog"] input[placeholder^="məs. hansı"]');
        if (await note.count()) { await note.fill('abc'); await wait(p, 600); show(`app ${w} closed season, note «abc»`, await state(p)); }
      } else {
        show(`app ${w} lot picked`, await pickOption(p, /lota bağla/, /^LT-/));
        show(`app ${w} linked`, await state(p));
        show(`app ${w} farm →`, await pickOption(p, /Şamaxı Bağı/, /^Şamaxı Bağı$/));
        show(`app ${w} after farm change`, await state(p));
      }
      await p.context().close();
    });
  }
} finally {
  await browser.close();
  save(id === 'd14' ? 'D-14' : 'D-15');
}
