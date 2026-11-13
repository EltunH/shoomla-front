// Gate S3 B11b (round 1), prototype side: «Balans — kimdə nə var» (P:3048-3072), the location detail (P:6383-6426) and
// «{type} — harada nə qədər» (P:3534-3557), measured with computed styles / getBoundingClientRect.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-balance-proto.mjs [width] [email] [farm|-]
// Read-only: it types into the block filters, opens and closes modals and switches farms; nothing is saved.
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? null;
const farm = process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : null;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();

const block = (p) =>
  p.evaluate(() => {
    const head = [...document.querySelectorAll('div')].find((d) => d.offsetParent && d.innerText.trim() === 'Balans — kimdə nə var');
    if (!head) return null;
    const card = head.closest('div[style*="border-radius:14px"]') ?? head.parentElement.parentElement.parentElement;
    const r = card.getBoundingClientRect();
    const h = card.firstElementChild;
    const hr = h.getBoundingClientRect();
    const box = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
    const sel = h.querySelector('select');
    const inp = h.querySelector('input');
    const pill = [...h.querySelectorAll('span')].find((s) => /^Bizdə /.test(s.innerText));
    const cs = (e, ...props) => { const c = getComputedStyle(e); return props.map((x) => c[x]); };
    return {
      card: box(card),
      head: [...box(h), ...cs(h, 'padding', 'borderBottomColor')],
      pill: pill && [pill.innerText, ...box(pill), ...cs(pill, 'color', 'backgroundColor', 'borderTopColor', 'padding', 'fontSize', 'fontWeight')],
      select: sel && [...box(sel), sel.value, [...sel.options].map((o) => `${o.value}=${o.text}`), ...cs(sel, 'padding', 'fontSize', 'color', 'borderTopColor', 'borderRadius', 'maxWidth')],
      input: inp && [...box(inp), inp.value, inp.placeholder, ...cs(inp, 'padding', 'fontSize', 'color', 'borderRadius')],
      headH: Math.round(hr.height),
    };
  });

const rows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('div[title="Klik — ətraflı"]')].filter((e) => e.offsetParent).map((e) => {
      const r = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      const kids = [...e.children].map((k) => { const b = k.getBoundingClientRect(); const s = getComputedStyle(k); return `${k.innerText.trim() || '(sp)'}@${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)} ${s.fontSize}/${s.fontWeight} ${s.color}`; });
      return { text: e.innerText.replace(/\n+/g, ' | '), box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, bg: c.backgroundColor, pad: c.padding, cursor: c.cursor, border: `${c.borderTopWidth} ${c.borderTopColor}`, kids };
    }),
  );
const noMatch = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.offsetParent && d.innerText.trim() === 'Axtarışa/filtrə uyğun yer tapılmadı.').map((d) => { const c = getComputedStyle(d); return [d.innerText, c.padding, c.fontSize, c.color, c.textAlign]; }));

/** The top fixed overlay rgba(15,23,42,.44) and its card: box, padding, text, header / item geometry. */
const modal = (p) =>
  p.evaluate(() => {
    const ovs = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.44)');
    const ov = ovs.sort((a, b) => Number(getComputedStyle(b).zIndex) - Number(getComputedStyle(a).zIndex))[0];
    if (!ov) return null;
    const card = ov.firstElementChild;
    const r = card.getBoundingClientRect();
    const c = getComputedStyle(card);
    const box = (e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
    const leafs = [...card.querySelectorAll('span, div, button')].filter((e) => e.offsetParent && e.children.length === 0 && e.innerText.trim()).map((e) => { const s = getComputedStyle(e); return `${e.innerText.trim()} @${box(e)} ${s.fontSize}/${s.fontWeight} ${s.color}${s.backgroundColor !== 'rgba(0, 0, 0, 0)' ? ' bg ' + s.backgroundColor : ''}`; });
    const icons = [...card.querySelectorAll('svg, i')].filter((e) => e.getBoundingClientRect().width).map((e) => { const s = getComputedStyle(e); const pr = getComputedStyle(e.parentElement); return `${e.getAttribute('data-lucide') || e.getAttribute('class')} ${box(e)} ${s.color} tile ${box(e.parentElement)} ${pr.backgroundColor} r ${pr.borderRadius}`; });
    const batchBox = [...card.querySelectorAll('div')].find((d) => getComputedStyle(d).borderTopStyle === 'dashed');
    const bb = batchBox && getComputedStyle(batchBox);
    return {
      z: getComputedStyle(ov).zIndex,
      card: `${box(card)} pad ${c.padding} bt ${c.borderTopWidth} r ${c.borderRadius}`,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      leafs,
      icons,
      batchBox: batchBox && `${box(batchBox)} bg ${bb.backgroundColor} b ${bb.borderTopColor} pad ${bb.padding} m ${bb.margin} r ${bb.borderRadius}`,
      viewport: [innerWidth, document.documentElement.scrollWidth],
    };
  });

try {
  const p = await openProto(browser, width);
  if (email) {
    // Log out, then in as another prototype user (the owner data holds them).
    await p.evaluate(() => { localStorage.removeItem('agriSession'); });
  }
  await protoNav(p, width, 'Materiallar & Anbar');
  if (farm) {
    if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 400); }
    await p.locator('button').filter({ has: p.locator('span', { hasText: /^(Quba Bağı|Şamaxı Bağı|Test|QA-Bağ|qa-bağ|QA-SEZON|QA-SEZON-2|Bütün bağlar)$/ }) }).first().click();
    await wait(p);
    await p.locator('div.agri-row').filter({ has: p.locator('span', { hasText: new RegExp(`^${farm}$`) }) }).first().click();
    await wait(p, 700);
    if (width < 960) await p.keyboard.press('Escape');
  }
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);
  show('P0 block', await block(p));
  show('P1 rows', await rows(p));
  const q = p.locator('input[placeholder="yer axtar…"]');
  if (await q.count()) {
    // Typing without a change event: does the filter apply per keystroke?
    await q.click();
    await p.keyboard.type('bak');
    await wait(p);
    show('P2 typed «bak», no change event yet', (await rows(p)).map((r) => r.text));
    await q.press('Tab');
    await wait(p);
    show('P2b after Tab (change)', (await rows(p)).map((r) => r.text));
    for (const v of ['BAKI', 'Bakı', '  bakı  ', '   ', 'zzz', 'i', 'İ', '']) {
      await q.fill(v);
      await q.dispatchEvent('change');
      await wait(p);
      show(`P3 search «${v}»`, { rows: (await rows(p)).map((r) => r.text.split(' | ')[0]), noMatch: await noMatch(p) });
    }
    const sel = p.locator('select').filter({ has: p.locator('option', { hasText: 'Növ — hamısı' }) }).first();
    const opts = await sel.evaluate((s) => [...s.options].map((o) => o.value));
    for (const v of opts.slice(1)) {
      await sel.selectOption(v);
      await wait(p);
      show(`P4 type ${v}`, { pill: (await block(p)).pill[0], rows: (await rows(p)).map((r) => r.text) });
    }
    // Filter + search together, then the search alone after the filter is cleared.
    if (opts[1]) {
      await sel.selectOption(opts[1]);
      await q.fill('zzz');
      await q.dispatchEvent('change');
      await wait(p);
      show('P5 type + «zzz»', { rows: (await rows(p)).length, noMatch: await noMatch(p) });
      await q.fill('');
      await q.dispatchEvent('change');
      await sel.selectOption('');
      await wait(p);
    }
    // Hover on a row.
    const first = p.locator('div[title="Klik — ətraflı"]').first();
    await first.hover();
    await wait(p, 200);
    show('P6 hover first row bg', await first.evaluate((e) => getComputedStyle(e).backgroundColor));
    await p.mouse.move(0, 0);
    // Every row → location detail; Escape, outside click, Bağla.
    const n = await p.locator('div[title="Klik — ətraflı"]').count();
    for (let i = 0; i < n; i++) {
      const row = p.locator('div[title="Klik — ətraflı"]').nth(i);
      const label = (await row.innerText()).split('\n')[0];
      if (i === 0) await row.dblclick(); else await row.click();
      await wait(p, 400);
      show(`P7 detail «${label}»${i === 0 ? ' (double click)' : ''}`, await modal(p));
      await p.keyboard.press('Escape');
      await wait(p);
      await p.mouse.click(5, 5);
      await wait(p);
      show(`P7 «${label}» after Escape + outside`, !!(await modal(p)));
      await p.locator('div.agri-modal-card button', { hasText: /^Bağla$/ }).last().click();
      await wait(p);
    }
    // Location detail while the type filter is set (the header right uses it, the items do not).
    if (opts[1]) {
      await sel.selectOption(opts[1]);
      await wait(p);
      await p.locator('div[title="Klik — ətraflı"]').first().click();
      await wait(p, 400);
      show('P8 detail with type filter', (await modal(p))?.text);
      await p.locator('div.agri-modal-card button', { hasText: /^Bağla$/ }).last().click();
      await sel.selectOption('');
      await wait(p);
    }
  } else show('P2 no balance block', true);
  // «harada nə qədər» from every type row.
  const types = p.locator('[title="Harada nə qədər — klik"]');
  const tn = await types.count();
  for (let i = 0; i < tn; i++) {
    const row = types.nth(i);
    const label = (await row.innerText()).split('\n')[0];
    await row.click({ position: { x: 20, y: 10 } });
    await wait(p, 400);
    show(`P9 ttw «${label}»`, await modal(p));
    await p.keyboard.press('Escape');
    await p.mouse.click(5, 5);
    await wait(p);
    show(`P9 «${label}» kept after Escape + outside`, !!(await modal(p)));
    await p.locator('div.agri-modal-card button', { hasText: /^Bağla$/ }).last().click().catch(() => {});
    await wait(p);
  }
  show('P10 scrollWidth', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
} finally {
  await browser.close();
}
