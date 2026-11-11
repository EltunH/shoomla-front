// Gate S3 B11b (round 1), app side (MSW mock): «Balans — kimdə nə var», the location detail and «harada nə qədər»,
// measured like scripts/parity/s3-b11/gate-balance-proto.mjs, plus slow / failing reads (MSW worker overrides) and a
// farm switch with the filters set.
// Usage: node scripts/parity/s3-b11/gate-balance-app.mjs [width] [email] [main|all|f2|balfail|balslow|plfail|plslow|switch]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const mode = process.argv[4] ?? 'main';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', width, 900, email);
await wait(p, 1200);
if (!/materials/.test(p.url())) { show('no materials', p.url()); await browser.close(); process.exit(0); }

async function override(kind) {
  await p.evaluate(async (kind) => {
    const src = await (await fetch('/src/mocks/handlers/tara.ts')).text();
    const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
    const { http, HttpResponse, delay } = await import(mswUrl);
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
    const { worker } = await import(new URL(url).pathname + new URL(url).search);
    window.__n = 0;
    const fail = () => { window.__n += 1; return HttpResponse.json({ error: { code: 'INTERNAL', message: 'gate' } }, { status: 500 }); };
    const slow = async () => { window.__n += 1; await delay(3000); return undefined; };
    if (kind === 'balfail') worker.use(http.get('*/tara/balances', fail));
    if (kind === 'balslow') worker.use(http.get('*/tara/balances', slow));
    if (kind === 'plfail') worker.use(http.get('*/tara/types/:id/places', fail));
    if (kind === 'plslow') worker.use(http.get('*/tara/types/:id/places', slow));
  }, kind);
}
async function setFarm(name) {
  await p.locator('button[aria-label^="Bağ seçimi:"]:visible').first().click();
  await wait(p);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await wait(p, 1000);
}
const card = () => p.locator('section', { has: p.getByRole('heading', { name: 'Balans — kimdə nə var' }) });
const block = () =>
  card().evaluate((sec) => {
    const box = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
    const cs = (e, ...props) => { const c = getComputedStyle(e); return props.map((x) => c[x]); };
    const h = sec.firstElementChild;
    const sel = h.querySelector('select');
    const inp = h.querySelector('input');
    const pill = [...h.querySelectorAll('span')].find((s) => /^Bizdə /.test(s.innerText));
    const title = h.querySelector('h2');
    return {
      card: box(sec),
      head: [...box(h), ...cs(h, 'padding', 'borderBottomColor')],
      title: [...box(title), ...cs(title, 'fontSize', 'fontWeight', 'color', 'whiteSpace')],
      sub: [...box(title.nextElementSibling), ...cs(title.nextElementSibling, 'fontSize', 'color')],
      icon: [...box(h.querySelector('svg')), ...cs(h.querySelector('svg'), 'color')],
      pill: pill && [pill.innerText, ...box(pill), ...cs(pill, 'color', 'backgroundColor', 'borderTopColor', 'padding', 'fontSize', 'fontWeight', 'borderRadius')],
      select: sel && [...box(sel), sel.value, sel.selectedOptions[0]?.text, [...sel.options].map((o) => `${o.value}=${o.text}`), ...cs(sel, 'padding', 'fontSize', 'color', 'borderTopColor', 'borderRadius', 'maxWidth')],
      input: inp && [...box(inp), inp.value, inp.placeholder, ...cs(inp, 'padding', 'fontSize', 'color', 'borderRadius')],
      body: [...sec.children].slice(1).map((e) => e.innerText.slice(0, 80)),
    };
  });
const rows = () =>
  card().locator('li > button').evaluateAll((all) =>
    all.map((e) => {
      const r = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      const leafs = [...e.querySelectorAll('span')].filter((k) => k.children.length === 0 && k.innerText.trim()).map((k) => { const b = k.getBoundingClientRect(); const s = getComputedStyle(k); return `${k.innerText.trim()}@${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)} ${s.fontSize}/${s.fontWeight} ${s.color}${s.backgroundColor !== 'rgba(0, 0, 0, 0)' ? ' bg ' + s.backgroundColor : ''}`; });
      return { text: e.innerText.replace(/\n+/g, ' | '), box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, bg: c.backgroundColor, pad: c.padding, cursor: c.cursor, border: `${c.borderTopWidth} ${c.borderTopColor}`, title: e.title, leafs };
    }),
  );
const noMatch = () => card().evaluate((sec) => [...sec.querySelectorAll('p')].filter((d) => d.innerText.trim() === 'Axtarışa/filtrə uyğun yer tapılmadı.').map((d) => { const c = getComputedStyle(d); return [d.innerText, c.padding, c.fontSize, c.color, c.textAlign]; }));
const modal = () =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    if (!d) return null;
    const box = (e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
    const c = getComputedStyle(d);
    const leafs = [...d.querySelectorAll('span, div, button, h2, p, li')].filter((e) => e.offsetParent && e.children.length === 0 && e.innerText.trim()).map((e) => { const s = getComputedStyle(e); return `${e.innerText.trim()} @${box(e)} ${s.fontSize}/${s.fontWeight} ${s.color}${s.backgroundColor !== 'rgba(0, 0, 0, 0)' ? ' bg ' + s.backgroundColor : ''}`; });
    const icons = [...d.querySelectorAll('svg')].filter((e) => e.getBoundingClientRect().width).map((e) => { const s = getComputedStyle(e); const pr = getComputedStyle(e.parentElement); return `${e.getAttribute('class')?.split(' ').find((x) => x.startsWith('lucide-') && x !== 'lucide-icon')} ${box(e)} ${s.color} tile ${box(e.parentElement)} ${pr.backgroundColor} r ${pr.borderRadius}`; });
    const bb = [...d.querySelectorAll('span')].find((x) => getComputedStyle(x).borderTopStyle === 'dashed');
    const bs = bb && getComputedStyle(bb);
    const ov = d.parentElement;
    return {
      z: getComputedStyle(ov).zIndex, overlay: getComputedStyle(ov).backgroundColor,
      card: `${box(d)} pad ${c.padding} r ${c.borderRadius}`,
      text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      leafs, icons,
      batchBox: bb && `${box(bb)} bg ${bs.backgroundColor} b ${bs.borderTopColor} pad ${bs.padding} m ${bs.margin} r ${bs.borderRadius}`,
      batchLines: bb && [...bb.children].map((l) => { const s = getComputedStyle(l); return `${l.innerText.replace(/\n/g, ' ')} ${box(l)} pad ${s.padding} gap ${s.gap}`; }),
      buttons: [...d.querySelectorAll('button')].map((b) => `${b.innerText.trim()}${b.disabled ? ' (disabled)' : ''} title=${b.title} parentTitle=${b.parentElement.title}`),
      viewport: [innerWidth, document.documentElement.scrollWidth],
    };
  });
const reqs = [];
p.on('request', (r) => { if (/\/tara\//.test(r.url())) reqs.push(r.url().replace(/^.*\/v1/, '')); });

if (['balfail', 'balslow', 'plfail', 'plslow'].includes(mode)) await override(mode);
if (mode === 'all') await setFarm('Bütün bağlar');
if (mode === 'f2') await setFarm('Şamaxı Bağı');
await p.getByRole('button', { name: 'Tara', exact: true }).click();
await wait(p, mode.endsWith('slow') ? 800 : 1500);

if (mode === 'balfail' || mode === 'balslow') {
  show('E0 block while', await card().evaluate((s) => ({ text: s.innerText.split('\n'), skeleton: s.querySelectorAll('[aria-busy="true"], .animate-pulse').length })).catch((e) => String(e).slice(0, 120)));
  if (mode === 'balslow') { await wait(p, 3500); show('E1 after slow', await rows()); }
  if (mode === 'balfail') {
    show('E1 n requests', await p.evaluate(() => window.__n));
    await card().getByRole('button', { name: /Yenidən cəhd et/ }).click();
    await wait(p, 800);
    show('E2 after retry', { n: await p.evaluate(() => window.__n), text: await card().innerText() });
    show('E3 types table still there', await p.locator('section', { has: p.getByRole('heading', { name: /^Tara növləri/ }) }).locator('li').count());
  }
  await browser.close();
  process.exit(0);
}
const types = p.locator('section', { has: p.getByRole('heading', { name: /^Tara növləri/ }) });
if (mode === 'plfail' || mode === 'plslow') {
  await types.locator('li > button').first().click();
  await wait(p, 600);
  show('E4 places while', await modal());
  if (mode === 'plslow') { await wait(p, 3200); show('E5 after slow', (await modal())?.text); }
  if (mode === 'plfail') {
    await p.getByRole('dialog').getByRole('button', { name: /Yenidən cəhd et/ }).click();
    await wait(p, 800);
    show('E5 after retry', { n: await p.evaluate(() => window.__n), text: (await modal())?.text });
  }
  await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
  await browser.close();
  process.exit(0);
}

if (!(await card().count())) {
  show('B0 no balance block', await p.locator('main').innerText().then((t) => t.slice(0, 400)));
} else {
  show('B0 block', await block());
  show('B1 rows', await rows());
  const q = card().getByRole('textbox');
  const sel = card().locator('select');
  if (mode === 'switch') {
    // A filter and a search set, then the farm switched.
    await sel.selectOption({ index: 1 });
    await q.fill('a');
    await wait(p);
    show('S0 before switch', { sel: await sel.inputValue(), q: await q.inputValue(), rows: (await rows()).map((r) => r.text) });
    for (const farm of ['Şamaxı Bağı', 'Bütün bağlar', 'Quba Bağı']) {
      await setFarm(farm);
      await wait(p, 800);
      const has = await card().count();
      show(`S1 after switch to ${farm}`, has ? { block: await block(), rows: (await rows()).map((r) => r.text), noMatch: await noMatch() } : 'no block');
    }
    // A modal open, then try the farm switcher underneath.
    if (await card().count()) {
      await card().locator('li > button').first().click();
      await wait(p);
      const sw = p.locator('button[aria-label^="Bağ seçimi:"]:visible').first();
      const hit = await sw.click({ timeout: 1500 }).then(() => 'clicked', (e) => String(e).split('\n')[0].slice(0, 160));
      show('S2 farm switcher under the location modal', hit);
      show('S2 modal still', (await modal())?.text?.slice(0, 3));
    }
    await browser.close();
    process.exit(0);
  }
  await q.click();
  await p.keyboard.type('bak');
  await wait(p);
  show('B2 typed «bak»', (await rows()).map((r) => r.text));
  for (const v of ['BAKI', 'Bakı', '  bakı  ', '   ', 'zzz', 'i', 'İ', '']) {
    await q.fill(v);
    await wait(p);
    show(`B3 search «${v}»`, { rows: (await rows()).map((r) => r.text.split(' | ')[0]), noMatch: await noMatch() });
  }
  const opts = await sel.evaluate((s) => [...s.options].map((o) => o.value));
  for (const v of opts.slice(1)) {
    await sel.selectOption(v);
    await wait(p);
    show(`B4 type ${v}`, { pill: (await block()).pill[0], rows: (await rows()).map((r) => r.text) });
  }
  if (opts[1]) {
    await sel.selectOption(opts[1]);
    await q.fill('zzz');
    await wait(p);
    show('B5 type + «zzz»', { rows: (await rows()).length, noMatch: await noMatch() });
    await q.fill('');
    await sel.selectOption('');
  }
  const first = card().locator('li > button').first();
  await first.hover();
  await wait(p, 200);
  show('B6 hover first row bg', await first.evaluate((e) => getComputedStyle(e).backgroundColor));
  await p.mouse.move(0, 0);
  const n = await card().locator('li > button').count();
  for (let i = 0; i < n; i++) {
    const row = card().locator('li > button').nth(i);
    const label = (await row.innerText()).split('\n')[0];
    const before = reqs.length;
    if (i === 0) await row.dblclick(); else await row.click();
    await wait(p, 400);
    show(`B7 detail «${label}»${i === 0 ? ' (double click)' : ''}`, { ...(await modal()), dialogs: await p.getByRole('dialog').count(), newRequests: reqs.slice(before) });
    await p.keyboard.press('Escape');
    await wait(p);
    await p.mouse.click(5, 5);
    await wait(p);
    show(`B7 «${label}» after Escape + outside`, await p.getByRole('dialog').count());
    await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
    await wait(p);
    show(`B7 «${label}» focus after Bağla`, await p.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.innerText?.slice(0, 30)}`));
  }
  if (opts[1]) {
    await sel.selectOption(opts[1]);
    await wait(p);
    await card().locator('li > button').first().click();
    await wait(p, 400);
    show('B8 detail with type filter', (await modal())?.text);
    await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
    await sel.selectOption('');
    await wait(p);
  }
  // Keyboard: Tab to the first row, Enter opens it.
  await q.focus();
  await p.keyboard.press('Tab');
  await p.keyboard.press('Enter');
  await wait(p, 400);
  show('B9 keyboard Tab + Enter', (await modal())?.text?.slice(0, 2));
  if (await p.getByRole('dialog').count()) await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
}
const tn = await types.locator('li > button').count();
for (let i = 0; i < tn; i++) {
  const row = types.locator('li > button').nth(i);
  const label = await row.getAttribute('aria-label');
  const before = reqs.length;
  if (i === 0) await row.dblclick(); else await row.click();
  await wait(p, 500);
  show(`W «${label}»${i === 0 ? ' (double click)' : ''}`, { ...(await modal()), dialogs: await p.getByRole('dialog').count(), newRequests: reqs.slice(before) });
  await p.keyboard.press('Escape');
  await p.mouse.click(5, 5);
  await wait(p);
  show(`W «${label}» after Escape + outside`, await p.getByRole('dialog').count());
  await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
  await wait(p);
}
// Toggle next to the block: deactivate a type with a balance, read the block, then activate it again.
if (mode === 'main' && (await types.getByRole('button', { name: /^(Aktiv|Deaktiv)$/ }).count())) {
  const tg = types.locator('li').first().getByRole('button', { name: /^(Aktiv|Deaktiv)$/ });
  const before = reqs.length;
  await tg.click();
  await wait(p, 900);
  show('T1 after toggle', { reqs: reqs.slice(before), rows: (await card().count()) ? (await rows()).map((r) => r.text) : 'no block', opts: (await card().count()) ? (await block()).select?.[5] : null });
  await types.locator('li').first().getByRole('button', { name: /^(Aktiv|Deaktiv)$/ }).click();
  await wait(p, 900);
}
show('Z scrollWidth', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
await browser.close();
