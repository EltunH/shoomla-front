// S3 FC1 (group FC, audit M-13 finance): «TARİXİ DÜZƏLT» in the finance record detail on the prototype with the owner's
// data: same date, empty, after a targeted payment, future, locked old / new date, save + toasts + list, double click,
// Escape / outside click, void / purchase / sale records, roles (Mühasib, QA-S Baxış), «Bütün bağlar», phone.
// Map: wiki/prototype/Finance Record Detail Logic.md §5 (P:3454-3464, P:16085-16104).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-fc/fc1-proto.mjs [width] [part]
//   part: base | lock | save | kinds | roles | allfarms | all (default)
// Every write stays in the throw-away browser context (seeded from the owner file once per page). Never resized.
import { chromium, openFin, modal, toasts, show, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const browser = await chromium.launch();
const wait = (p, ms = 350) => p.waitForTimeout(ms);

/** Search the record on the current tab and open its detail (row click on Məsrəf, eye elsewhere). */
async function openRecord(p, doc) {
  const q = p.locator('main input[placeholder^="axtar"]').first();
  if (await q.count()) { await q.fill(doc); await wait(p, 500); }
  const row = p.locator('main tr.agri-row', { hasText: doc }).first();
  if (!(await row.count())) return false;
  const eye = row.locator('button[title="Ətraflı bax"]');
  if (await eye.count()) await eye.first().click(); else await row.click();
  await wait(p, 500);
  return true;
}
const dateBox = (p) => p.locator('input[type="date"]').last();
/** The edit box only: its title, the input value, the save button and the red line. */
const editBox = (p) => p.evaluate(() => {
  const title = [...document.querySelectorAll('div')].find((d) => d.innerText.trim() === 'TARİXİ DÜZƏLT' && d.children.length === 0);
  if (!title) return { box: false, noEdit: [...document.querySelectorAll('div')].filter((d) => d.children.length === 0 && /^Bu qeyd redaktə olunmur/.test(d.innerText.trim())).map((d) => d.innerText.trim()) };
  const box = title.parentElement;
  const inp = box.querySelector('input[type=date]');
  const b = [...box.querySelectorAll('button')].map((x) => { const c = getComputedStyle(x); return `${x.innerText.trim()}|${c.backgroundColor}|${c.cursor}|${Math.round(x.getBoundingClientRect().width)}x${Math.round(x.getBoundingClientRect().height)}`; });
  const lines = box.innerText.split(/\n/).map((t) => t.trim()).filter((t) => t && t !== 'TARİXİ DÜZƏLT' && t !== 'Tarixi saxla');
  const red = [...box.querySelectorAll('*')].filter((d) => getComputedStyle(d).color === 'rgb(185, 28, 28)' && d.innerText.trim()).map((d) => `${d.innerText.trim()}|${getComputedStyle(d).fontSize}`);
  const r = box.getBoundingClientRect();
  return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, value: inp?.value, inputBox: inp ? `${Math.round(inp.getBoundingClientRect().width)}x${Math.round(inp.getBoundingClientRect().height)}` : null, buttons: b, lines, red };
});
const setDate = async (p, v) => { await dateBox(p).fill(v); await wait(p, 300); return editBox(p); };

try {
  if (on('base')) {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    show('B0 MS-038 opened', await openRecord(p, 'MS-038'));
    const m = await modal(p);
    show('B0 MS-038 modal', { box: m?.box, text: m?.text });
    show('B1 edit box at open', await editBox(p));
    const start = (await editBox(p)).value;
    show('B2 same date again', await setDate(p, start));
    show('B3 empty', await setDate(p, ''));
    show('B4 after the targeted payment ÖD-043 16.07.2026 → 2026-07-20', await setDate(p, '2026-07-20'));
    show('B5 the payment day itself 2026-07-16', await setDate(p, '2026-07-16'));
    show('B6 earlier 2026-07-01', await setDate(p, '2026-07-01'));
    show('B7 future 2099-01-01 (no targeted payment check passes? payment day is earlier)', await setDate(p, '2099-01-01'));
    await p.keyboard.press('Escape'); await wait(p);
    show('B8 Escape keeps the modal', (await modal(p))?.text?.slice(0, 2));
    await p.mouse.click(5, 5); await wait(p);
    show('B9 outside click keeps the modal', (await modal(p))?.text?.slice(0, 2));
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await wait(p);
    show('B10 after «Bağla» reopen: draft cleared', (await openRecord(p, 'MS-038')) && (await editBox(p)).value);
    await p.context().close();
  }

  if (on('lock')) {
    // A lock date on Quba Bağı written into the in-memory copy only (cfgLockByFarm, P:7757 lockBad).
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı', mutate: (u) => { u.cfgLockByFarm = { ...(u.cfgLockByFarm || {}), f1: '2026-08-31' }; } });
    await openRecord(p, 'MS-038');
    show('L0 old date locked (record ≤ 31.08.2026), at open', await editBox(p));
    show('L1 old date locked, new 2026-09-15', await setDate(p, '2026-09-15'));
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await wait(p);
    await openRecord(p, 'MS-116');
    show('L2 MS-116 at open', await editBox(p));
    show('L3 new date locked 2026-08-31', await setDate(p, '2026-08-31'));
    show('L4 new date 2026-09-01 (after the lock)', await setDate(p, '2026-09-01'));
    await p.context().close();
  }

  if (on('save')) {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    await openRecord(p, 'MS-116');
    show('S0 MS-116 lines', (await modal(p))?.text?.slice(0, 8));
    show('S1 2026-10-20', await setDate(p, '2026-10-20'));
    const save = p.getByRole('button', { name: 'Tarixi saxla' });
    await save.dblclick(); await p.waitForTimeout(150);
    show('S2 toasts after a double click', await toasts(p));
    show('S3 modal after save', { edit: await editBox(p), lines: (await modal(p))?.text?.slice(0, 8) });
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await wait(p);
    show('S4 list row after save', await p.locator('main tr.agri-row', { hasText: 'MS-116' }).first().innerText().then((t) => t.replace(/\s+/g, ' ')));
    await p.context().close();
  }

  if (on('kinds')) {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    // MS-005 is a void Quba Bağı record in the owner data (status «ləğv»).
    if (await openRecord(p, 'MS-005')) { show('K1 void record MS-005 detail', { title: (await modal(p))?.text?.[0], edit: await editBox(p) }); await p.getByRole('button', { name: 'Bağla', exact: true }).last().click(); await wait(p); }
    if (await openRecord(p, 'MA-')) show('K2 purchase detail', { title: (await modal(p))?.text?.[0], edit: await editBox(p) });
    await p.context().close();
    const g = await openFin(browser, width, { tab: 'Gəlir', farm: 'Quba Bağı' });
    await g.locator('main button[title="Ətraflı bax"]').first().click(); await wait(g, 500);
    show('K3 sale detail', { title: (await modal(g))?.text?.[0], edit: await editBox(g) });
    await g.context().close();
    const k = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    if (await openRecord(k, 'MS-111')) show('K4 salary row MS-111', { title: (await modal(k))?.text?.[0], edit: await editBox(k) });
    await k.context().close();
  }

  if (on('roles')) {
    for (const [who, email, farm, doc] of [['Mühasib', LOGINS.muhasib, 'Quba Bağı', 'MS-116'], ['QA-S Baxış', LOGINS.baxis, null, 'MS-094']]) {
      const p = await openFin(browser, width, { email, tab: 'Məsrəf', ...(farm ? { farm } : {}) });
      const opened = await openRecord(p, doc);
      show(`R0 ${who} ${doc} opened`, opened);
      if (opened) {
        show(`R1 ${who} edit box`, await editBox(p));
        const e = await editBox(p);
        if (e.box) {
          await setDate(p, '2026-10-01');
          const s = p.getByRole('button', { name: 'Tarixi saxla' });
          if (await s.count()) { await s.click(); await p.waitForTimeout(150); show(`R2 ${who} toasts after save`, await toasts(p)); show(`R3 ${who} lines after save`, (await modal(p))?.text?.slice(0, 6)); }
        }
      }
      await p.context().close();
    }
  }

  if (on('allfarms')) {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Bütün bağlar' });
    show('A0 opened', await openRecord(p, 'MS-116'));
    show('A1 edit box under «Bütün bağlar»', await editBox(p));
    show('A2 modal box', (await modal(p))?.box);
    await p.context().close();
  }
} finally {
  await browser.close();
}
