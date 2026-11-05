// Gate D5 (round 1): labels, inputs (type, min, height, border, padding, font), hover / focus borders of the date, age and
// lifespan fields, the geometry box, and the save button (grey, hover, focusable), both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d5/styles.mjs [proto|app] [width]
import { chromium, drawerOf, openHeaderCreate, openPlantings, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();

const fields = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null;
    const css = (e, ...ps) => (e ? ps.map((k) => getComputedStyle(e)[k]).join(' / ') : null);
    const inputs = [...document.querySelectorAll('input')].filter(vis);
    const date = inputs.find((i) => i.type === 'date' && !i.title);
    const age = inputs.find((i) => i.placeholder === 'məs. 1 (0 = qələmə/toxmacar)');
    const life = inputs.find((i) => /^boşsa/.test(i.placeholder));
    const out = {};
    for (const [k, i] of Object.entries({ date, age, life })) {
      if (!i) { out[k] = null; continue; }
      const cell = i.closest('div');
      const lab = cell.querySelector('label') ?? i.parentElement.parentElement.querySelector('label');
      const spans = lab ? [...lab.querySelectorAll('span')].map((s) => `${s.innerText.trim()} ${css(s, 'color', 'fontWeight')}`) : [];
      out[k] = {
        label: lab?.innerText.replace(/\s+/g, ' ').trim(),
        labelCss: css(lab, 'fontSize', 'fontWeight', 'color', 'marginBottom', 'lineHeight'),
        spans,
        type: i.type,
        min: i.min || null,
        inputMode: i.inputMode || null,
        css: css(i, 'height', 'borderTopColor', 'borderTopWidth', 'borderTopLeftRadius', 'paddingTop', 'paddingLeft', 'fontSize', 'color', 'backgroundColor'),
        labelToInput: lab ? Math.round(i.getBoundingClientRect().top - lab.getBoundingClientRect().bottom) : null,
      };
    }
    const save = [...document.querySelectorAll('button')].find((x) => vis(x) && /^(Əkməni yarat|Yadda saxla)$/.test(x.innerText.trim()));
    out.save = save && `${css(save, 'backgroundColor', 'color', 'cursor', 'height', 'paddingLeft', 'fontSize', 'fontWeight', 'borderTopLeftRadius')} tabIndex=${save.tabIndex} disabled=${save.disabled}`;
    return out;
  });

const focusCss = (p, sel) =>
  p.evaluate((sel) => {
    const e = document.activeElement;
    const c = getComputedStyle(e);
    return `${sel}: ${e.tagName} ${e.type ?? ''} border ${c.borderTopColor} outline ${c.outlineStyle} ${c.outlineColor} ${c.outlineWidth} shadow ${c.boxShadow}`;
  }, sel);

try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  const d = drawerOf(p, side);
  show('S1 fields', await fields(p));
  // Hover and focus on each field.
  const date = d.locator('input[type="date"]:not([title])').first();
  const age = d.getByPlaceholder('məs. 1 (0 = qələmə/toxmacar)');
  const life = d.locator('input[placeholder^="boşsa"]');
  for (const [k, loc] of [['date', date], ['age', age], ['life', life]]) {
    await loc.hover();
    await p.waitForTimeout(250);
    show(`S2 hover ${k}`, await loc.evaluate((e) => getComputedStyle(e).borderTopColor));
    await loc.click();
    await p.waitForTimeout(250);
    show('S3 focus', await focusCss(p, k));
  }
  // Grey save on hover, and whether Tab from the lifespan reaches it.
  const save = p.getByRole('button', { name: /^(Əkməni yarat|Yadda saxla)$/ });
  await save.hover({ force: true });
  await p.waitForTimeout(300);
  show('S4 grey save hover', await save.evaluate((e) => `${getComputedStyle(e).backgroundColor} ${getComputedStyle(e).cursor}`));
  await life.click();
  const seq = [];
  for (let i = 0; i < 8; i++) {
    await p.keyboard.press('Tab');
    seq.push(await p.evaluate(() => { const e = document.activeElement; return `${e.tagName}:${(e.innerText || e.placeholder || e.type || '').trim().slice(0, 30)}`; }));
  }
  show('S5 tab order after lifespan', seq);
} finally {
  await browser.close();
}
