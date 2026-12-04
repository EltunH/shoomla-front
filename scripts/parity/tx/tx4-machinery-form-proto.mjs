// Group TX slice TX4 (inventory): the add / edit machine modal of the prototype, live, beyond the map run tx0 D1 / D2 /
// W1 .. W3: card, overlay, title tile, «Sinif» chips, labels, inputs and buttons styles, the field grid at 1280 / 390,
// focus on open and the Tab order, the purchase year at 1949 / 2099, a duplicate name, the driver pick and the
// «+ Yeni işçi əlavə et…» footer, the edit of driver / inspection / emptied fields with its audit diff and a double click,
// and the modal opened from the expense drawer's «+ Yeni texnika əlavə et…» (mxFromXc). Writes stay in the throw-away
// browser context. Map: `wiki/prototype/Machinery Logic.md` §7.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/tx/tx4-machinery-form-proto.mjs [width]
//   env TX_ONLY=<regex>: only the steps whose tag matches.
import { LOGINS, openAs, nav, show, wait, toasts, drawer } from '../s3-lf/lf-lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (tag, fn) => { if (process.env.TX_ONLY && !new RegExp(process.env.TX_ONLY).test(tag)) return; try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

const look = (p) =>
  p.evaluate(() => {
    const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    if (!card) return null;
    const cs = (e, k) => (e ? k.map((x) => `${x} ${getComputedStyle(e)[x]}`).join('; ') : null);
    const bx = (e) => (e ? `${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}@${Math.round(e.getBoundingClientRect().x)},${Math.round(e.getBoundingClientRect().y)}` : null);
    const overlay = card.parentElement;
    const title = [...card.querySelectorAll('div, span')].find((d) => /(texnika|aqreqat|redaktə)$/i.test(d.innerText.trim()) && d.children.length === 0);
    const tile = card.querySelector('svg.lucide-tractor')?.parentElement;
    const chips = [...card.querySelectorAll('button')].filter((b) => /^(Özügedən|Aqreqat)/.test(b.innerText.trim()));
    const labels = [...card.querySelectorAll('label')];
    const inputs = [...card.querySelectorAll('input, select')].filter((e) => e.offsetParent);
    const btns = [...card.querySelectorAll('button')].filter((b) => /^(İmtina|Əlavə et|Yadda saxla|Əlavə)$/.test(b.innerText.trim()));
    return {
      overlay: cs(overlay, ['position', 'backgroundColor', 'zIndex', 'padding', 'display', 'alignItems', 'justifyContent']),
      card: `${bx(card)}|${cs(card, ['backgroundColor', 'borderRadius', 'padding', 'maxHeight', 'overflowY', 'boxShadow'])}`,
      title: title ? `${title.innerText.trim()}|${cs(title, ['fontSize', 'fontWeight', 'color'])}` : null,
      tile: tile ? `${bx(tile)}|${cs(tile, ['backgroundColor', 'borderRadius'])}|${getComputedStyle(tile.querySelector('svg')).color}` : null,
      chips: chips.map((b) => `${b.innerText.trim().replace(/\n/g, ' / ')}|${bx(b)}|${cs(b, ['border', 'backgroundColor', 'boxShadow', 'borderRadius', 'padding', 'textAlign'])}|${[...b.querySelectorAll('div, span')].map((k) => `${k.innerText}:${getComputedStyle(k).fontSize}/${getComputedStyle(k).fontWeight}/${getComputedStyle(k).color}`).join(' ; ')}`),
      label0: labels[0] ? `${labels[0].innerText.trim()}|${cs(labels[0], ['fontSize', 'fontWeight', 'color', 'display', 'marginBottom'])}` : null,
      labelsX: labels.map((l) => `${l.innerText.trim().split('\n')[0].slice(0, 22)}@${Math.round(l.getBoundingClientRect().x)},${Math.round(l.getBoundingClientRect().y)}`),
      driverSuffix: (() => { const l = labels.find((x) => /^Sürücü/.test(x.innerText.trim())); const s = l && [...l.querySelectorAll('span')].at(-1); return s ? `${s.innerText}|${cs(s, ['fontSize', 'fontWeight', 'color'])}` : null; })(),
      input0: inputs[0] ? `${bx(inputs[0])}|${cs(inputs[0], ['fontSize', 'border', 'borderRadius', 'padding', 'minHeight', 'backgroundColor'])}` : null,
      grid: (() => { const l = labels[0]; const g = l?.parentElement?.parentElement; return g ? cs(g, ['display', 'gridTemplateColumns', 'gap']) : null; })(),
      buttons: btns.map((b) => `${b.innerText.trim()}|${bx(b)}|${cs(b, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'border', 'borderRadius', 'padding', 'minHeight', 'cursor'])}`),
      note: [...card.querySelectorAll('div')].filter((d) => /^Ad, sinif, alış qiyməti/.test(d.innerText.trim()) && d.children.length === 0).map((d) => cs(d, ['fontSize', 'color', 'backgroundColor', 'border', 'padding', 'borderRadius']))[0] ?? null,
      focus: (() => { const a = document.activeElement; return a ? `${a.tagName}|${a.placeholder || a.innerText?.slice(0, 20) || ''}` : null; })(),
    };
  });
const state = (p) => p.evaluate(() => { const d = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}'); return { n: (d.userMachines || []).length, last: (d.userMachines || []).at(-1), audit: (d.userAudit || []).slice(0, 2).map((a) => `${a.module} · ${a.action} · ${a.diff}`), fin0: d.userFin?.[0] && { docNo: d.userFin[0].docNo, machineId: d.userFin[0].machineId } }; });
const inp = (p, label) => p.locator('.agri-modal-card label', { hasText: label }).first().locator('xpath=following-sibling::*[1]').locator('xpath=self::input|self::select|.//input').first();
const btn = (p, text) => p.locator('.agri-modal-card button', { hasText: text }).last();
const main = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1); const b = c && [...c.querySelectorAll('button')].at(-1); return b ? `${b.innerText.trim()}|${getComputedStyle(b).backgroundColor}|${getComputedStyle(b).cursor}` : null; });
const isOpen = (p) => p.evaluate(() => [...document.querySelectorAll('.agri-modal-card')].some((e) => e.getBoundingClientRect().width > 0));
const rows = (p) => p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.style.padding === '12px 16px' && d.style.cursor === 'pointer' && d.offsetParent).map((d) => d.innerText.split('\n').slice(0, 2).join(' / ')));
const openRow = async (p, name) => {
  await p.evaluate((name) => { const h = [...document.querySelectorAll('main div')].filter((d) => d.style.padding === '12px 16px' && d.style.cursor === 'pointer' && d.offsetParent); h.forEach((d) => d.toggleAttribute('data-tx-head', d.innerText.split('\n')[0] === name)); }, name);
  await p.locator('[data-tx-head]').first().click(); await wait(p, 500);
};
const tabWalk = async (p, n) => { const out = []; for (let i = 0; i < n; i++) { await p.keyboard.press('Tab'); out.push(await p.evaluate(() => { const a = document.activeElement; return `${a.tagName}|${(a.placeholder || a.innerText || a.value || '').trim().split('\n')[0].slice(0, 24)}|${a.closest('.agri-modal-card') ? 'in' : 'OUT'}`; })); } return out; };

const browser = await launch();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  p.setDefaultTimeout(8000);
  await nav(p, width, 'Texnika');
  await step('F1 add look + focus + Tab', async () => {
    await p.locator('main button', { hasText: 'Özügedən əlavə et' }).first().click(); await wait(p, 500);
    show('F1 look', await look(p));
    show('F1 Tab walk', await tabWalk(p, 18));
  });
  await step('F2 year / duplicate / driver', async () => {
    await inp(p, 'Ad').fill('Belarus MTZ-82'); await inp(p, 'Alış qiyməti').fill('1000');
    await inp(p, 'Alış ili').fill('2099'); await wait(p, 200); show('F2 year 2099', await main(p));
    await inp(p, 'Alış ili').fill('1949'); await wait(p, 200); show('F2 year 1949', await main(p));
    await inp(p, 'Alış ili').fill(''); await wait(p, 200); show('F2 year empty', await main(p));
    await inp(p, 'Alış ili').fill('2099');
    await inp(p, 'Faydalı ömür').fill('2.5');
    const drv = p.locator('.agri-modal-card input[placeholder^="sürücü axtar"]');
    await drv.click(); await drv.fill('mir'); await wait(p, 300);
    show('F2 driver filtered', await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card div[data-selbox]')].at(-1)?.innerText.split('\n').map((t) => t.trim()).filter(Boolean)));
    await drv.fill('zzz'); await wait(p, 300);
    show('F2 driver no hit', await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card div[data-selbox]')].at(-1)?.innerText.split('\n').map((t) => t.trim()).filter(Boolean)));
    await drv.fill(''); await wait(p, 300);
    await p.evaluate(() => { const it = [...document.querySelectorAll('.agri-modal-card div[data-selbox] div')].find((d) => d.style.cursor === 'pointer' && d.offsetParent && /Mirzə/.test(d.innerText)); it?.click(); }); await wait(p, 300);
    show('F2 driver picked', await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card input')].filter((i) => i.offsetParent).map((i) => i.value)));
    await btn(p, /^Əlavə et$/).click(); await wait(p, 700);
    show('F2 save', { open: await isOpen(p), toasts: await toasts(p), state: await state(p), rows: await rows(p) });
  });
  await step('F3 «+ Yeni işçi əlavə et…»', async () => {
    await p.locator('main button', { hasText: 'Özügedən əlavə et' }).first().click(); await wait(p, 400);
    await p.locator('.agri-modal-card input[placeholder^="sürücü axtar"]').click(); await wait(p, 300);
    show('F3 footer element', await p.evaluate(() => { const it = [...document.querySelectorAll('.agri-modal-card div[data-selbox] *')].filter((d) => /Yeni işçi əlavə et/.test(d.innerText)).at(-1); return it ? `${it.tagName}|${it.getAttribute('style')}` : null; }));
    await p.locator('.agri-modal-card div[data-selbox]').last().getByText('Yeni işçi əlavə et', { exact: false }).last().click(); await wait(p, 900);
    show('F3 after footer', { open: await isOpen(p), main: await p.evaluate(() => document.querySelector('main')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 5)), drawer: (await drawer(p))?.head, modals: await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).map((c) => c.innerText.split('\n')[0])) });
  });
  await p.context().close();

  const q = await openAs(browser, width, LOGINS.sahib);
  q.setDefaultTimeout(8000);
  await nav(q, width, 'Texnika');
  await step('E1 edit look + emptied fields + driver', async () => {
    await openRow(q, 'Belarus MTZ-82');
    await q.locator('main button', { hasText: 'Redaktə' }).first().click(); await wait(q, 400);
    show('E1 look', await look(q));
    // A comma cannot be typed into the prototype's number inputs (Playwright refuses it, tx0 W1).
    await inp(q, 'Növbəti baxım').fill(''); await inp(q, 'Müayinə').fill('2026-12-20'); await inp(q, 'Yanacaq norması').fill('7.5');
    await q.locator('.agri-modal-card input[placeholder^="sürücü axtar"]').click(); await wait(q, 300);
    await q.evaluate(() => { const it = [...document.querySelectorAll('.agri-modal-card div[data-selbox] div')].find((d) => d.style.cursor === 'pointer' && d.offsetParent && /Mirzə/.test(d.innerText)); it?.click(); }); await wait(q, 300);
    await btn(q, 'Yadda saxla').dblclick(); await wait(q, 700);
    show('E1 save', { open: await isOpen(q), toasts: await toasts(q), state: await state(q), rows: await rows(q) });
  });
  await step('X1 from the expense drawer', async () => {
    // The expense drawer through the card's «Xərc yaz» (tx0 D5 reached it the same way).
    if (!(await q.locator('main button', { hasText: 'Xərc yaz' }).count())) await openRow(q, 'dwadwwq');
    await q.locator('main button', { hasText: 'Xərc yaz' }).first().click(); await wait(q, 900);
    show('X1 drawer', (await drawer(q))?.head);
    const sel = q.locator('select').filter({ has: q.locator('option', { hasText: '+ Yeni texnika əlavə et…' }) }).first();
    const val = await sel.locator('option', { hasText: '+ Yeni texnika əlavə et…' }).getAttribute('value');
    await sel.selectOption(val); await wait(q, 600);
    show('X1 modal', await look(q));
    await inp(q, 'Ad').fill('TX4 Xərcdən'); await inp(q, 'Alış qiyməti').fill('500');
    await btn(q, /^Əlavə et$/).click(); await wait(q, 700);
    show('X1 after save', { open: await isOpen(q), toasts: await toasts(q), drawerSel: await q.evaluate(() => [...document.querySelectorAll('select')].filter((s) => s.offsetParent && [...s.options].some((o) => /Yeni texnika/.test(o.text))).map((s) => `${s.value}|${s.selectedOptions[0]?.text}`)), state: await state(q) });
  });
  await q.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
