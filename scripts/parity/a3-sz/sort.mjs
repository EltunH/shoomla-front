// A3-SZ S3: the sort modal «{product} · {sort}» on the prototype or the app, with computed styles and the edge set.
// Map: wiki/prototype/Season Dialogs Logic.md §2. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/sort.mjs [proto|app] [width] [email]
import { chromium } from '@playwright/test';
import { open, show } from './gate-s1/lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4];
const browser = await chromium.launch();

const read = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const card =
      document.querySelector('[role="dialog"]') ??
      [...document.querySelectorAll('div')].find((e) => e.style.maxWidth === '440px' && vis(e));
    if (!vis(card)) return null;
    const css = (e, props) => {
      if (!e) return null;
      const c = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      for (const k of props) o[k] = c[k];
      return o;
    };
    const TXT = ['fontSize', 'fontWeight', 'color', 'lineHeight'];
    const leaf = (re) =>
      [...card.querySelectorAll('*')].find(
        (e) => vis(e) && re.test(e.innerText?.trim() ?? '') && ![...e.children].some((c) => re.test(c.innerText?.trim() ?? '')),
      );
    const inputs = [...card.querySelectorAll('input')].filter(vis);
    return {
      overlay: css(card.parentElement, ['backgroundColor', 'paddingTop', 'zIndex']),
      card: css(card, ['backgroundColor', 'borderRadius', 'paddingTop', 'paddingLeft', 'rowGap', 'maxWidth']),
      lines: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      sub: (() => { const e = leaf(/ · maya /); return e ? { text: e.innerText.trim(), ...css(e, TXT) } : null; })(),
      warn: (() => { const e = leaf(/pəncərədən kənar|pəncərə bitib/); return e ? { text: e.innerText.trim(), ...css(e, [...TXT, 'backgroundColor', 'borderTopColor', 'borderRadius', 'paddingTop', 'paddingLeft']) } : null; })(),
      labels: inputs.map((i) => { const l = i.closest('label'); return l ? { text: l.innerText.trim(), ...css(l, [...TXT, 'rowGap']) } : null; }),
      inputs: inputs.map((i) => ({ type: i.type, value: i.value, disabled: i.disabled, ...css(i, ['minHeight', 'borderRadius', 'paddingLeft', 'fontSize', 'borderTopColor']) })),
      note: (() => { const e = leaf(/^Pəncərə hər il təkrarlanır/); return e ? { text: e.innerText.trim(), ...css(e, TXT) } : null; })(),
      buttons: [...card.querySelectorAll('button')].filter(vis).map((b) => ({
        t: b.innerText.trim(),
        ...css(b, ['backgroundColor', 'color', 'borderTopColor', 'borderTopWidth', 'borderRadius', 'paddingLeft', 'fontSize', 'fontWeight', 'cursor', 'minHeight']),
      })),
    };
  });
const toast = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('div, li, span')]
      .filter((e) => e.getClientRects().length && /^(Yığım pəncərəsi yeniləndi|Yadda saxlanıldı|Rolunuz)/.test(e.innerText.trim()) && e.children.length < 3)
      .map((e) => e.innerText.trim())
      .slice(-1),
  );
const rowsOf = (p) =>
  p.locator(side === 'app' ? '[data-season-sort-row]' : '.agri-row').filter({ hasText: /davam edir|bitdi|pəncərə/ });
const rowTexts = async (p) => (await rowsOf(p).allInnerTexts()).map((t) => t.replace(/\s*\n\s*/g, ' | '));
const set = async (loc, v) => {
  await loc.fill(v);
  await loc.dispatchEvent('change');
  await loc.page().waitForTimeout(300);
};

try {
  const p = await open(browser, side, width, email ? { email } : {});
  await p.getByRole('button', { name: /İdarə et/ }).first().click();
  await p.waitForTimeout(600);
  show('S0 rows', await rowTexts(p));
  const byName = async (name) => rowsOf(p).nth((await rowTexts(p)).findIndex((t) => t.startsWith(name)));
  const fuji = await byName('Fuji');
  await fuji.click();
  await p.waitForTimeout(500);
  show('S1 open Fuji', await read(p));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(250);
  show('S2 after Escape open', Boolean(await read(p)));
  if (await read(p)) {
    await p.mouse.click(5, 5);
    await p.waitForTimeout(250);
    show('S3 after outside open', Boolean(await read(p)));
  }
  if (!(await read(p))) {
    await fuji.click();
    await p.waitForTimeout(400);
  }
  const from = p.locator('input[type="date"]').first();
  const to = p.locator('input[type="date"]').nth(1);
  const step = async (tag, loc, v) => {
    await set(loc, v);
    const d = await read(p);
    show(tag, { inputs: d?.inputs.map((i) => i.value), warn: d?.warn?.text ?? null, toast: await toast(p), row: (await rowTexts(p)).find((t) => t.startsWith('Fuji')) });
    await p.waitForTimeout(1500);
  };
  await step('S4 from 2026-09-01', from, '2026-09-01');
  await step('S5 same from again', from, '2026-09-01');
  await step('S6 to 2026-11-30', to, '2026-11-30');
  await step('S7 to empty (one side)', to, '');
  await step('S8 from empty (none)', from, '');
  await step('S9 from 2026-12-01 to 2026-01-31 (over new year)', from, '2026-12-01');
  await step('S9b', to, '2026-01-31');
  const done = p.getByRole('button', { name: /^(Yığım bitdi|Geri al)$/ });
  if (await done.count()) {
    await done.click();
    await p.waitForTimeout(400);
    show('S10 after Yığım bitdi', { warn: (await read(p))?.warn?.text ?? null, buttons: (await read(p))?.buttons.map((b) => `${b.t} ${b.backgroundColor}`), toast: await toast(p), row: (await rowTexts(p)).find((t) => t.startsWith('Fuji')) });
    await done.click();
    await p.waitForTimeout(400);
    show('S11 after Geri al', { buttons: (await read(p))?.buttons.map((b) => `${b.t} ${b.backgroundColor}`), row: (await rowTexts(p)).find((t) => t.startsWith('Fuji')) });
  } else show('S10 no done toggle', true);
  await p.getByRole('button', { name: /^Bağla$/ }).last().click();
  await p.waitForTimeout(300);
  show('S12 after Bağla open', Boolean(await read(p)));
  // Golden (no figures?) and the Maya link.
  const others = await rowTexts(p);
  for (const name of others.map((t) => t.split(' | ')[0]).filter((n) => n !== 'Fuji').slice(0, 2)) {
    await (await byName(name)).click();
    await p.waitForTimeout(400);
    const d = await read(p);
    show(`S13 ${name}`, { lines: d?.lines, inputs: d?.inputs.map((i) => i.value) });
    await p.getByRole('button', { name: /^Bağla$/ }).last().click();
    await p.waitForTimeout(300);
  }
  await fuji.click();
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: /Maya izahatına bax/ }).click();
  await p.waitForTimeout(900);
  show('S14 after Maya link', { url: p.url(), open: Boolean(await read(p)), heading: await p.evaluate(() => [...document.querySelectorAll('h1,h2,[data-screen-label]')].slice(0, 4).map((e) => e.getAttribute('data-screen-label') || e.innerText.trim().slice(0, 60))), filters: await p.evaluate(() => [...document.querySelectorAll('select, input[type="search"], input[placeholder]')].filter((e) => e.getClientRects().length).map((e) => `${e.tagName}=${e.value}`).slice(0, 8)) });
} finally {
  await browser.close();
}
