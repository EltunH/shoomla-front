// Slice SS1 (shared SearchSelect keyboard): what the prototype's own search picker `mkSel` does with the keyboard, live,
// in three places: the machine add form «Sürücü», the fuel purchase «Təchizatçı» (free text in the prototype) and the
// materials purchase drawer «Təchizatçı». Per picker: list on focus, the add row's tag / tabIndex, ArrowDown, Enter,
// Escape, Tab and Shift+Tab with no text and with text, an outside click. Nothing is saved.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 200 node scripts/parity/ss/ss1-searchselect-proto.mjs [width]
import { LOGINS, openAs, nav, show, wait } from '../s3-lf/lf-lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { step, closeAll, tab } from '../tx/tx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);

/** Focus, the picker's list and the input value. */
const st = (p, sel) => p.evaluate((sel) => {
  const a = document.activeElement;
  const i = document.querySelector(sel);
  const box = i?.closest('[data-selbox]');
  const items = box ? [...box.querySelectorAll('div')].filter((d) => d.offsetParent && d.style.cursor === 'pointer' && !d.querySelector('div')) : [];
  const marked = items.filter((d) => /\S/.test(d.style.background || d.style.backgroundColor)).map((d) => `${d.innerText.trim().slice(0, 30)}@${d.style.background || d.style.backgroundColor}`);
  const add = box ? [...box.querySelectorAll('*')].filter((d) => d.offsetParent && /^\+/.test(d.innerText?.trim() ?? '') && ![...d.children].some((c) => /^\+/.test(c.innerText?.trim() ?? ''))) : [];
  return {
    focus: `${a.tagName}|${(a.placeholder || a.innerText || a.value || a.title || a.className || '').toString().trim().split('\n')[0].slice(0, 28)}|${a.closest('.agri-modal-card, .agri-drawer-body') ? 'in' : 'OUT'}`,
    value: i?.value,
    list: items.length,
    marked,
    add: add.map((d) => `${d.tagName} tabIndex=${d.tabIndex} «${d.innerText.trim().slice(0, 40)}»`),
    cardOpen: [...document.querySelectorAll('.agri-modal-card, .agri-drawer-body')].some((e) => e.getBoundingClientRect().width > 0),
  };
}, sel);

async function probe(p, tag, sel) {
  const i = p.locator(sel).first();
  if (!(await i.count())) { show(`${tag} picker`, 'none'); return; }
  await i.focus(); await wait(p, 300); show(`${tag} K1 focus()`, await st(p, sel));
  await p.keyboard.press('ArrowDown'); await wait(p, 200); show(`${tag} K2 ArrowDown`, await st(p, sel));
  await p.keyboard.press('ArrowDown'); await wait(p, 200); show(`${tag} K3 ArrowDown x2`, await st(p, sel));
  await p.keyboard.press('ArrowUp'); await wait(p, 200); show(`${tag} K4 ArrowUp`, await st(p, sel));
  await p.keyboard.press('Enter'); await wait(p, 200); show(`${tag} K5 Enter`, await st(p, sel));
  await i.click(); await wait(p, 200);
  await p.keyboard.press('Escape'); await wait(p, 300); show(`${tag} K6 Escape`, await st(p, sel));
  await i.click(); await i.fill(''); await wait(p, 200);
  await p.keyboard.press('Tab'); await wait(p, 300); show(`${tag} K7 Tab no text`, await st(p, sel));
  await p.keyboard.press('Shift+Tab'); await wait(p, 300); show(`${tag} K8 Shift+Tab back`, await st(p, sel));
  await i.click(); await i.fill('zzq'); await wait(p, 250); show(`${tag} K9 typed zzq`, await st(p, sel));
  await p.keyboard.press('ArrowDown'); await wait(p, 200); show(`${tag} K10 ArrowDown on add only`, await st(p, sel));
  await p.keyboard.press('Tab'); await wait(p, 300); show(`${tag} K11 Tab with text`, await st(p, sel));
  await i.click(); await i.fill(''); await wait(p, 200);
  await p.keyboard.press('Shift+Tab'); await wait(p, 300); show(`${tag} K12 Shift+Tab open list`, await st(p, sel));
  await i.click(); await wait(p, 200);
  await p.mouse.click(width - 5, 5); await wait(p, 300); show(`${tag} K13 outside click`, await st(p, sel));
  // A chosen value: is the clear «×» a Tab stop?
  await i.click(); await wait(p, 200);
  const picked = await p.evaluate((sel) => { const box = document.querySelector(sel)?.closest('[data-selbox]'); const it = box && [...box.querySelectorAll('div')].find((d) => d.offsetParent && d.style.cursor === 'pointer' && !d.querySelector('div') && !/^\+/.test(d.innerText.trim())); it?.click(); return it?.innerText.trim() ?? null; }, sel);
  await wait(p, 250);
  const x = await p.evaluate((sel) => { const b = [...(document.querySelector(sel)?.closest('[data-selbox]')?.querySelectorAll('button, span, div') ?? [])].find((e) => e.offsetParent && e.innerText?.trim() === '×'); return b ? `${b.tagName} tabIndex=${b.tabIndex} title=${b.title}` : null; }, sel);
  await i.focus(); await wait(p, 200);
  await p.keyboard.press('Tab'); await wait(p, 300); show(`${tag} K14 Tab with a chosen value`, { picked, x, ...(await st(p, sel)) });
}

const browser = await launch();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  p.setDefaultTimeout(8000);
  await nav(p, width, 'Texnika');
  await step('A machine add Sürücü', async () => {
    await p.locator('main button', { hasText: 'Özügedən əlavə et' }).first().click(); await wait(p, 500);
    await probe(p, 'A', '.agri-modal-card input[placeholder^="sürücü axtar"]');
  }, p);
  await closeAll(p);
  await step('B fuel purchase Təchizatçı', async () => {
    await tab(p, /^Yanacaq$/);
    await p.locator('main button', { hasText: /^Alış \(mədaxil\)$/ }).first().click(); await wait(p, 400);
    const s = p.locator('.agri-modal-card input[placeholder^="məs. SOCAR"]').first();
    show('B kind', await s.evaluate((e) => `${e.tagName} ${e.type} list=${e.getAttribute('list')} data-selbox=${!!e.closest('[data-selbox]')}`).catch(() => 'none'));
    await s.focus(); await wait(p, 200);
    await p.keyboard.press('Tab'); await wait(p, 200);
    show('B Tab from Təchizatçı', await st(p, '.agri-modal-card input[placeholder^="məs. SOCAR"]'));
  }, p);
  await closeAll(p);
  await step('C materials purchase Təchizatçı', async () => {
    await nav(p, width, 'Anbar');
    await p.locator('button', { hasText: /^Alış$/ }).first().click(); await wait(p, 500);
    await probe(p, 'C', '.agri-drawer-body input[placeholder^="təchizatçı axtar"]');
  }, p);
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
