// S3 RC7 (audit D-8) on the app (MSW mock): part `pickers` (the step-1 run, read-only): the category pickers of the
// Məsrəf, Sərmayə and Gəlir drawers (items, the add row), the sales channel control, the registry nav; parts added when
// the slice was built (counterparts of rc7-proto.mjs tags): `tab` (T0 / T1: head, chips, headers, rows, system cell,
// switch, pencil), `add` (A0 / A1: the `fincat` modal box, texts, the save gate), `forms` (the drawers' quick add and
// full form, the Gəlir `fincat`). Writes stay in the mock of that page.
// Usage: [APP_URL=http://localhost:5173] node scripts/parity/s3-rc/rc7-app.mjs [width] [part=pickers|tab|add|forms]
import { chromium } from '../proto.mjs';

const APP = process.env.APP_URL ?? 'http://localhost:5173';
/** A new app page logged in as a demo user (password demo1234), then on `path`. */
async function openApp(browser, path, width, height, email = 'sahib@shoomla.az') {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  await page.goto(APP + path);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  if (!page.url().includes(path.split('?')[0])) { await page.goto(APP + path); await page.waitForLoadState('networkidle'); }
  return page;
}

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

/** The open SearchSelect list: options and the sticky add row (text, disabled, title). */
const list = (p) => p.evaluate(() => {
  const lb = [...document.querySelectorAll('[role="listbox"]')].find((e) => e.getClientRects().length);
  if (!lb) return null;
  const add = lb.parentElement?.querySelector(':scope > button');
  return {
    items: [...lb.querySelectorAll('[role="option"]')].map((o) => o.innerText.trim()),
    add: add ? `${add.innerText.trim()}|disabled=${add.disabled}|title=${add.title}|${getComputedStyle(add).cursor}` : null,
    empty: lb.parentElement?.innerText.includes('Uyğun kateqoriya tapılmadı.') ?? false,
  };
});

const part = process.argv[3] ?? 'pickers';
const st = (loc, ks) =>
  loc.evaluate((e, ks) => {
    const c = getComputedStyle(e); const r = e.getBoundingClientRect();
    const o = { box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}` };
    for (const k of ks) o[k] = c[k];
    return o;
  }, ks);
/** The open dialog card: box, padding, radius, title, texts, inputs. */
const card = (p) => p.evaluate(() => {
  const d = [...document.querySelectorAll('[role="dialog"]')].filter((e) => e.getClientRects().length).at(-1);
  if (!d) return null;
  const r = d.getBoundingClientRect(); const c = getComputedStyle(d);
  return {
    box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} pad ${c.padding} radius ${c.borderRadius}`,
    title: d.querySelector('h2')?.innerText,
    text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 12),
    inputs: [...d.querySelectorAll('input, select')].map((i) => `${i.tagName}|${i.placeholder ?? ''}|${i.value}|${Math.round(i.getBoundingClientRect().width)}x${Math.round(i.getBoundingClientRect().height)}`),
    buttons: [...d.querySelectorAll('button')].map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')}|${getComputedStyle(b).backgroundColor}|${getComputedStyle(b).cursor}|${b.offsetWidth}x${b.offsetHeight}`),
  };
});
const openCategories = async () => {
  const p = await openApp(browser, '/registry/categories', width, 900);
  // The table at 1280, the cards at 390 (the other one is hidden).
  await p.waitForFunction(() => document.querySelector('main')?.innerText.includes('dwawd'));
  return p;
};

try {
  if (part === 'tab') {
    const p = await openCategories();
    const main = p.locator('main');
    show('T0 head', [await main.locator('h1').innerText(), await main.locator('h1 + *').first().innerText()]);
    const chips = main.getByRole('group').first().locator('button');
    show('T0 chips', await chips.evaluateAll((bs) => bs.map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${b.innerText}|${c.backgroundColor}|${c.color}|${c.borderTopColor}|${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}|${c.fontSize}/${c.fontWeight}|${c.padding}|${c.borderRadius}`; })));
    show('T0 strip', await main.getByRole('group').first().evaluate((g) => ({ gap: getComputedStyle(g).gap, mb: getComputedStyle(g).marginBottom })));
    if (width >= 768) {
      show('T0 th', await main.locator('th').evaluateAll((ths) => ths.map((t) => t.innerText.trim())));
      show('T0 th style', await st(main.locator('th').first(), ['fontSize', 'fontWeight', 'color', 'padding', 'textTransform']));
      show('T0 row count', await main.locator('tbody tr').count());
      const sys = main.locator('tbody tr').filter({ hasText: 'Əmək' }).first().locator('td').nth(2);
      show('T0 system cell', { text: await sys.innerText(), ...(await st(sys, ['fontSize', 'color', 'fontWeight'])) });
      show('T0 switch', await st(main.locator('tbody [role="switch"]').first(), ['width', 'height', 'backgroundColor', 'borderRadius']));
      show('T0 user edit btn', await st(main.getByRole('button', { name: 'Redaktə et: dwawd' }), ['backgroundColor', 'borderRadius']));
    } else {
      const cards = main.locator('ul[aria-label] > li');
      show('P0 cards', { n: await cards.count(), first: await st(cards.first(), ['padding', 'borderRadius']), sys: (await cards.filter({ hasText: 'Əmək' }).first().innerText()).replace(/\n+/g, ' | ') });
    }
    for (const label of ['Gəlir · 3', 'Xərc · 10', 'Sərmayə · 6', 'Sərmayə · 6', 'Hamısı · 19']) {
      await main.getByRole('button', { name: label }).click(); await p.waitForTimeout(150);
      show(`T1 chip ${label}`, { pressed: await chips.evaluateAll((bs) => bs.map((b) => `${b.innerText}|${b.getAttribute('aria-pressed')}`)), rows: width >= 768 ? await main.locator('tbody tr').count() : await main.locator('ul[aria-label] > li').count() });
    }
    await p.context().close();
  }
  if (part === 'add') {
    const p = await openCategories();
    await p.getByRole('button', { name: 'Yeni kateqoriya' }).first().click(); await p.waitForTimeout(400);
    show('A0 open', await card(p));
    const name = p.getByRole('dialog').getByLabel(/^Ad/);
    for (const v of ['', 'S', '  S  ', 'Sı', ' Sı ', '12']) {
      await name.fill(v); await p.waitForTimeout(80);
      show(`A1 name «${v}»`, (await card(p)).buttons.filter((b) => /Əlavə et|Ləğv et/.test(b)));
    }
    await name.fill('əmək'); await p.getByRole('dialog').getByRole('button', { name: 'Əlavə et' }).click(); await p.waitForTimeout(500);
    show('A2 dup «əmək»', (await card(p))?.text);
    await p.keyboard.press('Escape'); await p.mouse.click(5, 5); await p.waitForTimeout(200);
    show('A3 escape + outside keeps', (await card(p))?.title ?? null);
    await p.context().close();
  }
  if (part === 'forms') {
    for (const [code, tab, btn, ph, title] of [['xc', 'opex', 'Yeni məsrəf', 'kateqoriya axtar…', 'Yeni xərc kateqoriyası'], ['sr', 'capex', 'Sərmayə əlavə et', 'kateqoriya axtar və seçin…', 'Yeni sərmayə kateqoriyası']]) {
      const p = await openApp(browser, `/finance?tab=${tab}`, width, 900);
      await p.getByRole('button', { name: btn, exact: true }).first().click(); await p.waitForTimeout(800);
      const inp = p.getByPlaceholder(ph).first();
      await inp.click(); await inp.fill('Sı'); await p.waitForTimeout(250);
      show(`${code}F1 query «Sı»`, await list(p));
      await inp.fill(''); await p.waitForTimeout(150);
      await p.getByRole('button', { name: '+ Yeni kateqoriya əlavə et…' }).click(); await p.waitForTimeout(400);
      show(`${code}F2 full form`, await card(p));
      await p.getByRole('dialog', { name: title }).getByLabel(/^Ad/).fill(`QA-Tam ${code}`);
      await p.getByRole('dialog', { name: title }).getByRole('button', { name: 'Əlavə et' }).click(); await p.waitForTimeout(800);
      show(`${code}F3 field after save`, await inp.inputValue());
      await p.context().close();
    }
    const p = await openApp(browser, '/finance?tab=income', width, 900);
    await p.getByRole('button', { name: 'Yeni gəlir', exact: true }).first().click(); await p.waitForTimeout(800);
    const dlg = p.getByRole('dialog').last();
    await dlg.getByRole('button', { name: 'Xidmət / Digər gəlir' }).click(); await p.waitForTimeout(400);
    const sel = dlg.locator('select').filter({ has: p.locator('option', { hasText: '+ Yeni gəlir kateqoriyası…' }) }).first();
    show('giF1 options', await sel.evaluate((s) => [...s.options].map((o) => `${o.text}${o.disabled ? ' (disabled)' : ''}`)));
    await sel.selectOption({ label: '+ Yeni gəlir kateqoriyası…' }); await p.waitForTimeout(400);
    show('giF2 fincat', await card(p));
    await p.getByRole('dialog', { name: 'Yeni maliyyə kateqoriyası' }).getByLabel(/^Ad/).fill('QA-Subsidiya');
    await p.getByRole('dialog', { name: 'Yeni maliyyə kateqoriyası' }).getByRole('button', { name: 'Əlavə et' }).click(); await p.waitForTimeout(800);
    show('giF3 select after save', await sel.evaluate((s) => s.selectedOptions[0]?.text));
    await p.context().close();
  }
  if (part === 'pickers') for (const [code, tab, btn, ph] of [['xc', 'opex', 'Yeni məsrəf', 'kateqoriya axtar…'], ['sr', 'capex', 'Sərmayə əlavə et', 'kateqoriya axtar və seçin…']]) {
    const p = await openApp(browser, `/finance?tab=${tab}`, width, 900);
    await p.waitForTimeout(1200);
    await p.getByRole('button', { name: btn, exact: true }).first().click();
    await p.waitForTimeout(800);
    const inp = p.getByPlaceholder(ph).first();
    show(`${code}0 value at open`, await inp.inputValue().catch(() => 'no input'));
    await inp.click(); await p.waitForTimeout(300);
    show(`${code}1 empty query`, await list(p));
    for (const q of ['Sı', 'kommunal', 'Kommunal.', 'zzzz']) {
      await inp.fill(q); await p.waitForTimeout(250);
      show(`${code}2 query «${q}»`, await list(p));
    }
    await p.context().close();
  }
  if (part === 'pickers') {
  const p = await openApp(browser, '/finance?tab=income', width, 900);
  await p.waitForTimeout(1200);
  await p.getByRole('button', { name: 'Yeni gəlir', exact: true }).first().click();
  await p.waitForTimeout(800);
  const dlg = p.getByRole('dialog').last();
  show('gi0 sale texts', (await dlg.innerText()).split('\n').map((t) => t.trim()).filter((t) => /Satış növü|Yerli|İxrac|kanal/i.test(t)));
  await dlg.getByRole('button', { name: 'Xidmət / Digər gəlir' }).click(); await p.waitForTimeout(400);
  const sel = dlg.locator('select').filter({ has: p.locator('option', { hasText: '+ Yeni gəlir kateqoriyası…' }) }).first();
  show('gi1 category options', await sel.evaluate((s) => [...s.options].map((o) => `${o.text}${o.disabled ? ' (disabled)' : ''}`)).catch(() => 'no select'));
  await p.context().close();
  // Registry nav: which sections the app has today.
  const r = await openApp(browser, '/registry/customers', width, 900);
  await r.waitForTimeout(1000);
  show('reg0 sections', await r.evaluate(() => [...document.querySelectorAll('main a, main [role="tab"], aside a')].map((a) => a.innerText.trim()).filter(Boolean).slice(0, 30)));
  await r.context().close();
  }
} finally {
  await browser.close();
}
