// Slice AU5 step 1: the prototype hit clicks the 2026-11-19 run did not make (inventory «Not verified»): a planting hit
// (G-8, the Əkmələr search), a material hit (G-9, the state filter and the opened row), a work entry hit (G-10, the
// detail), a kassa finance hit (G-11, the tab) and the hit row styles (G-6). Owner data, nothing is saved.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/au5/au5-proto-clicks.mjs [width]
import { chromium, openAs, LOGINS, show, wait, step, mainLines } from '../s3-au/au-lib.mjs';
import { modal } from '../s3-lf/lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const box = (p) => p.locator('header input[placeholder^="Axtarış"]');
const rows = (p) => p.locator('header div[style*="max-height"] div.agri-row');
const query = async (p, q) => { await box(p).fill(q); await wait(p, 300); };
const clickHit = async (p, q, hasText) => {
  await query(p, q);
  const target = hasText ? rows(p).filter({ hasText }).first() : rows(p).first();
  const text = (await target.innerText()).replace(/\n/g, ' | ');
  await target.click();
  await wait(p, 900);
  return text;
};

try {
  const p = await openAs(browser, width, LOGINS.sahib);
  await step('Y row styles', async () => {
    await query(p, 'Ting');
    show('Y styles', await p.evaluate(() => {
      const row = document.querySelector('header div[style*="max-height"] div.agri-row');
      const dd = row?.parentElement;
      const cs = (e) => { const c = getComputedStyle(e); return { fs: c.fontSize, fw: c.fontWeight, color: c.color, pad: c.padding, bt: c.borderTop, cursor: c.cursor }; };
      const [label, sub] = row ? [...row.querySelectorAll('div > div')] : [];
      const icon = row?.querySelector('svg, i');
      const d = dd ? getComputedStyle(dd) : null;
      return {
        dd: d && { radius: d.borderRadius, shadow: d.boxShadow, z: d.zIndex, maxH: d.maxHeight, border: d.border, top: dd.getBoundingClientRect().top },
        row: row && cs(row), label: label && cs(label), sub: sub && cs(sub),
        icon: icon && { w: icon.getBoundingClientRect().width, color: getComputedStyle(icon).color, name: icon.getAttribute('data-lucide') },
        hover: row && getComputedStyle(row).backgroundColor,
      };
    }));
    await query(p, 'zzzz');
    show('Y empty', await p.evaluate(() => {
      const dd = document.querySelector('header div[style*="max-height"]');
      const e = dd?.firstElementChild; if (!e) return null; const c = getComputedStyle(e);
      return { text: e.innerText, fs: c.fontSize, color: c.color, pad: c.padding };
    }));
  });
  await step('P planting hit', async () => {
    const text = await clickHit(p, 'Golden', null);
    show('P click', { text, head: (await mainLines(p, 2)).join(' / '), search: await p.locator('main input').first().inputValue().catch(() => null), value: await box(p).inputValue() });
  });
  await step('M material hit', async () => {
    const text = await clickHit(p, 'Ting', null);
    const lines = await mainLines(p, 400);
    const at = lines.indexOf('Ting (alma)');
    // The active state card and the lines under the clicked material (an opened row lists its batches).
    show('M click', { text, around: lines.slice(Math.max(0, at - 6), at + 8), groups: lines.filter((l) => /^(Sahədə işlək|Anbarda|Yararsız)$/.test(l)), value: await box(p).inputValue() });
  });
  await step('W work entry hit', async () => {
    const text = await clickHit(p, 'Sİ-08', null);
    show('W click', { text, head: (await mainLines(p, 2)).join(' / '), modal: await modal(p).catch(() => null), value: await box(p).inputValue() });
    await p.locator('.agri-modal-card button', { hasText: 'Bağla' }).last().click();
    await wait(p, 300);
  });
  await step('F kassa / expense hits', async () => {
    for (const q of ['KS-', 'MX-', 'SR-', 'Kassa']) {
      await query(p, q);
      const list = await p.locator('header div[style*="max-height"]').innerText({ timeout: 2000 }).catch(() => null);
      show(`F list ${q}`, list && list.split('\n').filter(Boolean).slice(0, 6));
      if (!list || /Nəticə tapılmadı/.test(list)) continue;
      const text = await clickHit(p, q, null);
      show(`F click ${q}`, { text, head: (await mainLines(p, 2)).join(' / ') });
    }
  });
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
