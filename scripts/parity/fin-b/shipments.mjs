// Fin-B: Maliyyə › Göndərmələr (shipments) on the prototype: tab, filters, card, close / reopen confirm, reminder days.
// Map: wiki/prototype/Finance Shipments Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-b/shipments.mjs proto [width] [write|roles]
//   default: read-only checks (tab, tabs, season, search, paging, card, confirm open + Escape / outside, İmtina)
//   write:   also confirms close, reopen (reason) and the reminder-days edits (throwaway context, re-seeded per run)
//   roles:   opens the tab and a card as Mühasib, Baxış, Aqronom, Operator (owner data users)
import { readFileSync } from 'node:fs';
import { chromium, protoFarm } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[3] ?? 1280);
const mode = process.argv[4] ?? 'read';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const PROTO_URL = 'http://127.0.0.1:8090/agri%20FMS.dc.html';
const browser = await chromium.launch();

const seed = (() => {
  const path = process.env.SHOOMLA_OWNER_DATA;
  if (!path) return null;
  const data = JSON.parse(readFileSync(path, 'utf8'));
  return Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
})();

/** Like openProto, but logs in with a chosen e-mail (owner data users). Toasts are collected in window.__t. */
async function open(email = 'sahib@agroshefa.az') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  if (seed) await context.addInitScript((sd) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  await context.addInitScript(() => {
    window.__t = [];
    // Toast text = a span with inline word-break:break-word (P:7546).
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
      if (n.nodeType !== 1) return;
      [n, ...n.querySelectorAll('span')].filter((x) => x.style && x.style.wordBreak === 'break-word').forEach((x) => window.__t.push(x.textContent.trim()));
    }))).observe(document.documentElement, { childList: true, subtree: true });
  });
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  await p.locator('input').first().fill(email);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}
const toasts = async (p) => { const live = await p.evaluate(() => [...document.querySelectorAll('span')].filter((x) => x.style.wordBreak === 'break-word' && x.offsetParent).map((x) => x.textContent.trim())); const t = await p.evaluate(() => { const x = window.__t || []; window.__t = []; return x; }); return [...new Set([...t, ...live])]; };

async function goTab(p) {
  if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  const nav = p.locator('.agri-nav', { hasText: 'Maliyyə' });
  if (!(await nav.count())) return false;
  await nav.click();
  await p.waitForTimeout(800);
  await p.getByText(/^Daha çox/).first().click();
  await p.waitForTimeout(300);
  await p.getByText('Göndərmələr', { exact: true }).first().click();
  await p.waitForTimeout(800);
  return true;
}

/** The Göndərmələr card: stats, tabs, select, search, head, rows, footer texts. */
const tab = (p) => p.evaluate(() => {
  const vis = (e) => e && e.offsetParent !== null;
  const title = [...document.querySelectorAll('span')].find((e) => e.innerText.trim() === 'Göndərmələr — partiya mayası');
  if (!title) return null;
  const card = title.closest('div').parentElement;
  const r = card.getBoundingClientRect(); const cs = getComputedStyle(card);
  const tiles = [...card.children[1].children].map((t) => { const c = getComputedStyle(t.children[1]); return [...t.children].map((x) => x.innerText.trim()).join(' / ') + ` (${c.fontSize} ${c.fontWeight} ${c.color})`; });
  const btns = [...card.children[2].querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); const q = b.getBoundingClientRect(); return `${b.innerText.trim()} ${c.backgroundColor} ${c.color} ${Math.round(q.width)}x${Math.round(q.height)}`; });
  const sel = card.querySelector('select'); const inp = card.querySelector('input');
  const rows = [...card.querySelectorAll('tbody tr')].filter(vis);
  return {
    card: `${Math.round(r.width)}x${Math.round(r.height)} radius ${cs.borderRadius} pad ${cs.padding}`,
    tiles, btns,
    select: sel ? [...sel.options].map((o) => `${o.value}=${o.text}`).concat(`val=${sel.value}`) : null,
    search: inp ? `${inp.placeholder} |${inp.value}| ${Math.round(inp.getBoundingClientRect().width)}w` : null,
    head: [...card.querySelectorAll('th')].map((h) => h.innerText.trim()),
    tableW: card.querySelector('table') ? Math.round(card.querySelector('table').getBoundingClientRect().width) : null,
    nRows: rows.length,
    rows: rows.slice(0, 4).map((tr) => [...tr.children].map((td) => td.innerText.trim().replace(/\n/g, ' | ')).join(' ; ') + ` [title ${tr.title}]`),
    lastRow: rows.length ? [...rows.at(-1).children].map((td) => td.innerText.trim().replace(/\n/g, ' | ')).join(' ; ') : null,
    over: rows.map((tr) => [...tr.querySelectorAll('span')].find((x) => /gündür/.test(x.innerText) && !x.querySelector('span'))).filter(Boolean).map((s) => { const c = getComputedStyle(s); return `${s.innerText.trim()} ${c.color} ${c.fontSize} ${c.fontWeight} ${c.display}`; }).slice(0, 2),
    net: rows.slice(0, 1).map((tr) => [...tr.lastElementChild.querySelectorAll('span')].filter((x) => !x.querySelector('span')).map((x) => { const c = getComputedStyle(x); return `${x.innerText.trim()} ${c.color} ${c.fontSize} ${c.fontWeight}`; })),
    tail: [...card.children].slice(4).filter(vis).map((d) => d.innerText.trim()),
  };
});

/** The open modal topmost: title, text lines, inputs, buttons. */
const modal = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42, 0\.4/.test(getComputedStyle(e).backgroundColor) && e.offsetParent !== null || (getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42, 0\.4/.test(getComputedStyle(e).backgroundColor)));
  if (!ov.length) return null;
  const top = ov.sort((a, b) => (+getComputedStyle(b).zIndex) - (+getComputedStyle(a).zIndex))[0];
  const card = top.firstElementChild; const r = card.getBoundingClientRect(); const c = getComputedStyle(card);
  return {
    z: getComputedStyle(top).zIndex, n: ov.length,
    box: `${Math.round(r.width)}x${Math.round(r.height)} maxW ${c.maxWidth}`,
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    inputs: [...card.querySelectorAll('input, textarea')].map((i) => `${i.type || 'textarea'}=${i.value}|${i.placeholder}`),
    buttons: [...card.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => { const s = getComputedStyle(b); return `${b.innerText.trim()} ${s.backgroundColor} ${s.color} ${s.cursor}`; }),
  };
});

try {
  if (mode === 'roles') {
    for (const [who, email] of [['Mühasib', 'test@agroshefa.az'], ['Baxış', 'qa-baxis@qa.az'], ['Aqronom', 'qa-aqronom@qa.az'], ['Operator', 'kamran@agroshefa.az']]) {
      const p = await open(email);
      const ok = await goTab(p);
      show(`${who} tab reachable`, ok);
      if (!ok) { await p.context().close(); continue; }
      show(`${who} header buttons`, await p.evaluate(() => [...document.querySelectorAll('header button, main button')].filter((b) => b.offsetParent && /Yeni|İxrac/.test(b.innerText)).map((b) => b.innerText.trim())));
      await p.locator('tbody tr.agri-row').first().click();
      await p.waitForTimeout(500);
      show(`${who} card buttons`, (await modal(p))?.buttons);
      const warn = p.locator('input[type="number"][min="1"]').last();
      if (await warn.count()) { await warn.fill('12'); await warn.blur(); await p.waitForTimeout(500); show(`${who} reminder 12 toasts`, await toasts(p)); }
      await p.context().close();
    }
  } else {
    const p = await open();
    await goTab(p);
    show('page title', await p.evaluate(() => [...document.querySelectorAll('h1, header div')].map((e) => e.innerText.trim()).filter((t) => /Göndərmə|Maliyyə/.test(t) && t.length < 120).slice(0, 3)));
    show('header buttons', await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /Yeni satış|İxrac/.test(b.innerText)).map((b) => b.innerText.trim())));
    show('T1 default (Açıq)', await tab(p));
    for (const t of [/^Sonlandırılmış/, /^Hamısı/]) {
      await p.getByRole('button', { name: t }).click(); await p.waitForTimeout(400);
      const v = await tab(p); show(`T2 ${t}`, { btns: v.btns, tiles: v.tiles, nRows: v.nRows, rows: v.rows.slice(0, 2), tail: v.tail });
    }
    const sel = p.locator('select').filter({ has: p.locator('option', { hasText: 'Bütün sezonlar' }) });
    for (const o of await sel.locator('option').evaluateAll((os) => os.map((x) => x.value))) {
      await sel.selectOption(o); await p.waitForTimeout(400);
      const v = await tab(p); show(`T3 season «${o}»`, { btns: v.btns, nRows: v.nRows, tiles: v.tiles });
    }
    await sel.selectOption('');
    const q = p.getByPlaceholder('axtar: sənəd, alıcı, məhsul…');
    for (const v of ['zzz', 'gs-013', 'aaf']) {
      await q.fill(v); await q.press('Tab'); await p.waitForTimeout(400);
      const t = await tab(p); show(`T4 search «${v}»`, { btns: t.btns, nRows: t.nRows, tiles: t.tiles, tail: t.tail });
    }
    await q.fill(''); await q.press('Tab'); await p.waitForTimeout(300);
    await p.getByRole('button', { name: /^Açıq/ }).click(); await p.waitForTimeout(300);
    // Card of the first open row.
    await p.locator('tbody tr.agri-row').first().click(); await p.waitForTimeout(600);
    show('C1 card', await modal(p));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    show('C2 after Escape open', Boolean(await modal(p)));
    await p.mouse.click(3, 450); await p.waitForTimeout(300);
    show('C3 after outside click open', Boolean(await modal(p)));
    const close = p.getByRole('button', { name: 'Göndərməni sonlandır' });
    if (await close.count()) {
      await close.click(); await p.waitForTimeout(500);
      show('C4 close confirm', await modal(p)); show('C4 toasts', await toasts(p));
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      show('C5 confirm after Escape', (await modal(p))?.text?.[0]);
      await p.mouse.click(3, 450); await p.waitForTimeout(300);
      show('C6 confirm after outside', (await modal(p))?.text?.[0]);
      const cancel = p.getByRole('button', { name: 'İmtina' });
      if (await cancel.count()) { await cancel.click(); await p.waitForTimeout(300); }
      show('C7 after İmtina', (await modal(p))?.text?.[0]);
    }
    if (mode === 'write') {
      const warn = p.locator('input[type="number"][min="1"]').last();
      for (const v of ['', '0', '-5', '2.6', '3', '45']) {
        await warn.fill(v); await warn.blur(); await p.waitForTimeout(500);
        show(`W reminder «${v}»`, { toasts: await toasts(p), value: await warn.inputValue(), line: (await modal(p))?.text.find((t) => /gün sonra|satışdan/.test(t)) });
      }
      await p.getByRole('button', { name: 'Göndərməni sonlandır' }).click(); await p.waitForTimeout(400);
      await p.getByRole('button', { name: 'Təsdiqlə' }).click(); await p.waitForTimeout(700);
      show('W close toasts', await toasts(p));
      show('W closed card', await modal(p));
      const re = p.getByRole('button', { name: 'Yenidən aç' });
      if (await re.count()) {
        await re.click(); await p.waitForTimeout(400);
        show('W reopen confirm', await modal(p));
        for (const v of ['ab', 'abc']) {
          await p.locator('textarea').last().fill(v); await p.waitForTimeout(300);
          show(`W reopen reason «${v}»`, (await modal(p))?.buttons);
        }
        await p.getByRole('button', { name: 'Təsdiqlə' }).click(); await p.waitForTimeout(700);
        show('W reopen toasts', await toasts(p));
        show('W reopened card head', (await modal(p))?.text.slice(0, 6));
      }
      // «+ Xərc əlavə et» from the card → expense drawer with the shipment link.
      await p.getByRole('button', { name: '+ Xərc əlavə et' }).click(); await p.waitForTimeout(800);
      show('X drawer ship block', await p.evaluate(() => { const s = [...document.querySelectorAll('span')].find((e) => /Göndərməyə bağlı xərc/.test(e.innerText)); if (!s) return null; const box = s.closest('div').parentElement; return { text: box.innerText.split('\n').map((t) => t.trim()).filter(Boolean), opts: [...box.querySelectorAll('option')].slice(0, 4).map((o) => o.text), nOpts: box.querySelectorAll('option').length }; }));
      show('X drawer has «Xərcin əhatəsi»', await p.getByText('Xərcin əhatəsi').count());
    }
    if (mode !== 'write') {
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click().catch(() => {});
    await p.waitForTimeout(300);
    // A closed shipment's card (owner data: GS-003).
    await p.keyboard.press('Escape');
    if (await modal(p)) await p.getByRole('button', { name: 'Bağla', exact: true }).last().click().catch(() => {});
    await p.waitForTimeout(300);
    await p.getByRole('button', { name: /^Sonlandırılmış/ }).click(); await p.waitForTimeout(400);
    const cl = p.locator('tbody tr.agri-row').first();
    if (await cl.count()) { await cl.click(); await p.waitForTimeout(500); show('K closed card', await modal(p)); }
    await p.keyboard.press('Escape');
    if (await modal(p)) await p.getByRole('button', { name: 'Bağla', exact: true }).last().click().catch(() => {});
    await p.waitForTimeout(300);
    // Paging: «Bütün bağlar» has 37 sales in the owner data (20 per page).
    await protoFarm(p, 'Bütün bağlar');
    await p.getByRole('button', { name: /^Hamısı/ }).click(); await p.waitForTimeout(400);
    let v = await tab(p); show('P1 all farms Hamısı', { btns: v.btns, nRows: v.nRows, tail: v.tail, select: v.select, lastRow: v.lastRow, tiles: v.tiles });
    const more = p.getByRole('button', { name: /^Daha çox — / });
    if (await more.count()) { await more.click(); await p.waitForTimeout(400); v = await tab(p); show('P2 after Daha çox', { nRows: v.nRows, tail: v.tail }); }
    await p.getByRole('button', { name: /^Açıq/ }).click(); await p.waitForTimeout(400);
    v = await tab(p); show('P3 tab switch resets page', { nRows: v.nRows, tail: v.tail });
    }
  }
} finally {
  await browser.close();
}
