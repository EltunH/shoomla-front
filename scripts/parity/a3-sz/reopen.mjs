// A3-SZ S2: «{orchard · product} — sezonu yenidən aç» on the prototype or the app, with computed styles and the edge set.
// Map: wiki/prototype/Season Dialogs Logic.md §4. The prototype first closes «Quba Bağı · Alma» (reason «abc») so an
// archive row with «Yenidən aç» exists; the app mock has the closed 2025 apple season.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/reopen.mjs [proto|app] [width]
import { open, show } from './gate-s1/lib.mjs';
import { chromium } from '@playwright/test';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();

/** The reopen dialog with every element and its computed style; null when it is not open. */
const read = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const card =
      document.querySelector('[role="dialog"]') ??
      [...document.querySelectorAll('div')].find((e) => e.style.maxWidth === '480px' && vis(e));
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
    const titleEl = leaf(/sezonu yenidən aç$/);
    const textEl = leaf(/^Sezon .* yenidən açılır\./);
    const ta = card.querySelector('textarea');
    const label = ta && (ta.closest('label') ?? leaf(/^Səbəb/));
    const labelText = ta && (leaf(/^Səbəb/) ?? label);
    const buttons = [...card.querySelectorAll('button')].filter(vis).map((b) => ({
      t: b.innerText.trim() || b.getAttribute('aria-label'),
      ...css(b, ['backgroundColor', 'color', 'borderTopColor', 'borderTopWidth', 'borderRadius', 'paddingLeft', 'paddingRight', 'fontSize', 'fontWeight', 'cursor', 'minHeight']),
      disabled: b.disabled,
    }));
    const rules = [...card.querySelectorAll('div')].filter(vis).flatMap((e) => {
      const c = getComputedStyle(e);
      const out = [];
      if (parseFloat(c.borderTopWidth) > 0 && !e.querySelector('textarea')) out.push(`top ${c.borderTopColor}`);
      if (parseFloat(c.borderBottomWidth) > 0 && !e.querySelector('textarea')) out.push(`bottom ${c.borderBottomColor}`);
      return out;
    });
    const a = document.activeElement;
    return {
      overlay: css(card.parentElement, ['backgroundColor', 'paddingTop', 'paddingLeft', 'position', 'zIndex']),
      card: css(card, ['backgroundColor', 'borderRadius', 'paddingTop', 'paddingLeft', 'paddingBottom', 'rowGap', 'maxWidth', 'maxHeight', 'overflowY']),
      title: titleEl ? { text: titleEl.innerText.trim(), ...css(titleEl, TXT) } : null,
      text: textEl ? { text: textEl.innerText.trim(), ...css(textEl, [...TXT, 'backgroundColor', 'borderTopColor', 'borderRadius', 'paddingTop', 'paddingLeft']) } : null,
      label: labelText ? { text: labelText.innerText.trim().split('\n')[0], ...css(labelText, [...TXT, 'rowGap']) } : null,
      reason: ta ? { value: ta.value, rows: ta.rows, ph: ta.placeholder, required: ta.required, ...css(ta, ['borderTopColor', 'backgroundColor', 'borderRadius', 'paddingTop', 'paddingLeft', 'fontSize', 'resize', 'color']) } : null,
      buttons,
      rules,
      focus: a ? `${a.tagName.toLowerCase()} ${(a.innerText || a.value || '').trim().slice(0, 30)}` : null,
    };
  });

const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('div, li, span')]
      .filter((e) => e.getClientRects().length && /^Sezon (bağlandı|yenidən açıldı)$/.test(e.innerText.trim()) && ![...e.children].some((c) => /^Sezon/.test(c.innerText.trim())))
      .map((e) => e.innerText.trim()),
  );
const save = (p) => p.getByRole('button', { name: /^Yenidən aç$/ }).last();
const brief = async (p) => {
  const d = await read(p);
  if (!d) return null;
  const s = d.buttons.find((b) => b.t === 'Yenidən aç');
  return `${s.backgroundColor} ${s.cursor}${s.disabled ? ' disabled' : ''}`;
};
const archive = async (p) => {
  const a = p.getByRole('button', { name: /Arxiv: \d+ bağlı sezon/ });
  return (await a.count()) ? (await a.first().innerText()).trim() : 'none';
};
async function openReopen(p) {
  const a = p.getByRole('button', { name: /Arxiv: \d+ bağlı sezon/ }).first();
  if ((await a.getAttribute('aria-expanded')) !== 'true' && !(await p.getByRole('button', { name: /^Yenidən aç$/ }).count())) await a.click();
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: /^Yenidən aç$/ }).first().click();
  await p.waitForTimeout(500);
}

try {
  const p = await open(browser, side, width);
  await p.getByRole('button', { name: /İdarə et/ }).first().click();
  await p.waitForTimeout(600);
  if (side === 'proto') {
    await p.getByRole('button', { name: /^Sezonu bağla$/ }).first().click();
    await p.waitForTimeout(500);
    if (await p.locator('textarea').count()) await p.locator('textarea').last().fill('abc');
    await p.waitForTimeout(300);
    await p.getByRole('button', { name: /^Sezonu bağla$/ }).last().click();
    await p.waitForTimeout(800);
  }
  show('R0 archive', await archive(p));
  await openReopen(p);
  show('R1 open', await read(p));
  const ta = p.locator('textarea').last();
  for (const v of ['', '   ', 'ab', '  ab  ', 'abc', '  abc  ', 'a b']) {
    await ta.fill(v);
    await p.waitForTimeout(250);
    show(`R2 reason «${v}»`, await brief(p));
  }
  await ta.fill('');
  await save(p).click({ force: true });
  await p.waitForTimeout(300);
  show('R3 save with empty reason: open / text', [Boolean(await read(p)), (await read(p))?.label]);
  await ta.fill('xy');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('R4 after Escape open', Boolean(await read(p)));
  if (await read(p)) {
    await p.mouse.click(5, 5);
    await p.waitForTimeout(300);
    show('R5 after outside click open', Boolean(await read(p)));
  }
  if (await read(p)) await p.getByRole('button', { name: /^Ləğv$/ }).last().click();
  await p.waitForTimeout(300);
  show('R6 after Ləğv open', Boolean(await read(p)));
  await openReopen(p);
  show('R7 reopened reason (reset)', (await read(p))?.reason?.value);
  await p.locator('textarea').last().fill('  Səhv bağlanıb  ');
  await p.waitForTimeout(200);
  await save(p).dblclick();
  await p.waitForTimeout(150);
  show('R8 toasts right after save', await toasts(p));
  await p.waitForTimeout(800);
  show('R9 open after save', Boolean(await read(p)));
  show('R10 archive after save', await archive(p));
  show('R11 season lines', await p.evaluate(() => [...new Set([...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && !['SCRIPT', 'STYLE'].includes(e.tagName) && (e.innerText ?? '').length < 80 && / →(açıq|\d\d\.\d\d\.\d{4})/.test(e.innerText ?? '')).map((e) => e.innerText.trim()))].slice(0, 8)));
} finally {
  await browser.close();
}
