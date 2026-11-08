// Gate R1 (registry-party-r1) prototype side: header sort on every column of the three party tabs (asc / desc / off,
// labels, header styles), sort + search, one sort for the Registry (incl. the landowner pseudo-tab sharing
// `registryTab:'suppliers'`), the balance cell (styles, titles, click target), the detail «Balans — canlı», the 390
// cards (sub line, balance colour), «Bütün bağlar», read-only roles.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/shell/gate-r1/proto-r1.mjs <width> [role-email]
import { chromium, openProto, protoFarm } from '../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3];
const phone = width < 820;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

const thead = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main table thead th')].map((th) => {
      const c = getComputedStyle(th);
      return `${th.innerText}|${c.cursor}|us:${c.userSelect}|${c.textAlign}|${c.fontSize}/${c.fontWeight}|${c.color}|ls:${c.letterSpacing}|pad:${c.paddingTop} ${c.paddingLeft}`;
    }),
  );
const col = (p, i) =>
  p.evaluate((i) => [...document.querySelectorAll('main table tbody tr')].map((r) => `${r.cells[0]?.innerText.trim()} = ${r.cells[i]?.innerText.trim()}`), i);
const cards = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main div')]
      .filter((d) => /border-radius: 12px/.test(d.getAttribute('style') || '') && d.style.cursor === 'pointer' && d.style.flexDirection === 'column')
      .map((d) => {
        const name = d.querySelector('div[style*="font-size: 14px"]');
        const sub = name?.nextElementSibling;
        const bal = d.querySelector('span.tnum');
        const bs = bal ? getComputedStyle(bal) : null;
        return { name: name?.innerText, sub: sub?.innerText ?? null, subStyle: sub ? `${getComputedStyle(sub).fontSize} ${getComputedStyle(sub).color}` : null, bal: bal?.innerText ?? null, balStyle: bs ? `${bs.fontSize}/${bs.fontWeight} ${bs.color}` : null, rest: d.innerText.split('\n').slice(-2) };
      }),
  );
async function goReg(p) {
  if (phone) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
  await p.waitForTimeout(800);
  if (phone) { await p.mouse.click(380, 600); await p.waitForTimeout(400); }
}
async function tab(p, label) {
  if (phone) {
    const sel = p.locator('main select').first();
    const v = await sel.evaluate((s, l) => [...s.options].find((o) => o.text === l)?.value, label);
    if (v) { await sel.selectOption(v); await p.waitForTimeout(600); return true; }
    return false;
  }
  await p.locator('aside div', { hasText: new RegExp(`^${label}$`) }).last().click();
  await p.waitForTimeout(600);
  return true;
}
const clickTh = async (p, i, n = 1) => { for (let k = 0; k < n; k++) { await p.locator('main table thead th').nth(i).click(); await p.waitForTimeout(250); } };
const balCells = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main table tbody tr')].map((r) => {
      const td = [...r.cells].find((c) => /₼|hərəkət/.test(c.innerText));
      if (!td) return `${r.cells[0].innerText} none`;
      const b = td.querySelector('button');
      const e = b || td;
      const c = getComputedStyle(e);
      return `${r.cells[0].innerText} | ${td.innerText} | ${b ? 'button' : 'td'} ${c.fontSize}/${c.fontWeight} ${c.color} ${c.textDecorationLine} off:${c.textUnderlineOffset} ${c.cursor} title=${b?.title ?? ''} | td ${getComputedStyle(td).textAlign} ${getComputedStyle(td).whiteSpace} cur:${getComputedStyle(td).cursor}`;
    }),
  );
const dialogText = (p) =>
  p.evaluate(() => {
    const ov = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && /rgba\(15, 23, 42, 0\.(5|42)\)/.test(getComputedStyle(d).backgroundColor)).at(-1);
    if (!ov) return null;
    const lab = [...ov.querySelectorAll('span')].find((s) => s.innerText.trim() === 'Balans — canlı');
    const v = lab?.nextElementSibling;
    const c = v ? getComputedStyle(v) : null;
    return { bal: v ? `${v.tagName} «${v.innerText}» ${c.fontSize}/${c.fontWeight} ${c.color} ${c.textDecorationLine} title=${v.title || ''}` : null };
  });
const finState = (p) =>
  p.evaluate(() => ({
    head: document.querySelector('main').innerText.split('\n').slice(0, 2),
    picked: [...document.querySelectorAll('main div')].filter((d) => /1\.5px solid/.test(d.getAttribute('style') || '') && d.style.cursor === 'pointer').map((d) => d.innerText.split('\n')[0]),
  }));

try {
  const p = await openProto(browser, width);
  if (email) {
    // log out and in as another user
    await p.context().close();
  }
  const page = email ? await (async () => {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const { readFileSync } = await import('node:fs');
    const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
    const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
    await ctx.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
    const q = await ctx.newPage();
    await q.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
    await q.locator('input').first().fill(email);
    await q.getByRole('button', { name: 'Daxil ol' }).click(); await q.waitForTimeout(1500);
    return q;
  })() : p;
  await goReg(page);
  show('farm', await page.evaluate(() => document.querySelector('header')?.innerText.split('\n').slice(0, 4)));
  for (const t of ['Müştərilər', 'Təchizatçılar', 'Torpaq sahibləri']) {
    await tab(page, t);
    if (phone) { show(`C ${t} cards`, await cards(page)); continue; }
    const th = await thead(page);
    show(`H ${t} header`, th);
    show(`B ${t} balance cells`, await balCells(page));
    for (let i = 0; i < th.length; i++) {
      if (!th[i].split('|')[0] || process.env.SKIP_SORT) continue;
      await clickTh(page, i);
      const asc = { label: (await thead(page))[i].split('|')[0], col: await col(page, i) };
      await clickTh(page, i);
      const desc = { label: (await thead(page))[i].split('|')[0], col: (await col(page, i)).map((x) => x.split(' = ')[0]) };
      await clickTh(page, i);
      const off = { label: (await thead(page))[i].split('|')[0], first: (await col(page, 0)).slice(0, 3) };
      show(`S ${t} col ${i}`, { asc, desc, off });
    }
  }
  if (!phone) {
    // search + sort
    await tab(page, 'Müştərilər');
    await page.locator('main input[placeholder="bu siyahıda axtar…"]').fill('a');
    await page.waitForTimeout(400);
    const th = await thead(page);
    const bi = th.findIndex((x) => /^balans/i.test(x));
    await clickTh(page, bi);
    show('Q search a + Balans asc', { label: (await thead(page))[bi].split('|')[0], col: await col(page, bi), sub: (await page.locator('main').innerText()).split('\n').slice(0, 2) });
    await page.locator('main input[placeholder="bu siyahıda axtar…"]').fill('');
    await page.waitForTimeout(300);
    show('Q cleared search keeps sort', { label: (await thead(page))[bi].split('|')[0], first: (await col(page, bi)).slice(0, 3) });
    // one sort for the Registry: customers sorted → suppliers → back
    await tab(page, 'Təchizatçılar');
    show('O suppliers after customers sort', (await thead(page)).map((x) => x.split('|')[0]));
    await tab(page, 'Müştərilər');
    show('O back on customers', (await thead(page)).map((x) => x.split('|')[0]));
    // landowners sort carries to suppliers?
    await tab(page, 'Torpaq sahibləri');
    show('O landowners after customers', (await thead(page)).map((x) => x.split('|')[0]));
    await clickTh(page, 1); // Telefon
    await tab(page, 'Təchizatçılar');
    show('O suppliers after landowners col 1 sort', { th: (await thead(page)).map((x) => x.split('|')[0]), col1: await col(page, 1) });
    await tab(page, 'Müştərilər');
    show('O customers after landowners sort', (await thead(page)).map((x) => x.split('|')[0]));
    // double click on a header
    await page.locator('main table thead th').nth(0).dblclick();
    await page.waitForTimeout(300);
    show('D dblclick Ad', { label: (await thead(page))[0].split('|')[0], sel: await page.evaluate(() => String(getSelection())) });
    await clickTh(page, 0);
    // farm switch keeps the sort?
    await clickTh(page, bi);
    await protoFarm(page, 'Bütün bağlar');
    await tab(page, 'Müştərilər');
    show('A all farms header', await thead(page));
    show('A all farms col bal', await col(page, bi));
    show('A all farms bal cells', (await balCells(page)).slice(0, 6));
    await clickTh(page, 0);
    show('A all farms Ad asc', await col(page, 0));
    await clickTh(page, 0);
    await clickTh(page, 0);
    // detail of a row with a balance link
    const rowWithBtn = page.locator('main table tbody tr').filter({ has: page.locator('button[title^="Kassa"]') }).first();
    if (await rowWithBtn.count()) {
      await rowWithBtn.locator('td').first().click(); await page.waitForTimeout(400);
      show('A detail all farms', await dialogText(page));
      await page.keyboard.press('Escape');
    }
    await page.context().close();
  }
  // detail + link (fresh page, the farm)
  if (!phone && !email) {
    const q = await openProto(browser, width);
    await goReg(q);
    for (const t of ['Müştərilər', 'Təchizatçılar', 'Torpaq sahibləri']) {
      await tab(q, t);
      const n = await q.locator('main table tbody tr').count();
      for (let r = 0; r < n; r++) {
        await q.locator('main table tbody tr').nth(r).locator('td').first().click(); await q.waitForTimeout(300);
        show(`V ${t} detail row ${r}`, { name: await q.locator('main table tbody tr').nth(r).locator('td').first().innerText(), ...(await dialogText(q)) });
        // close via ×
        await q.evaluate(() => { const ov = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && /rgba\(15, 23, 42, 0\.(5|42)\)/.test(getComputedStyle(d).backgroundColor)).at(-1); const x = [...ov.querySelectorAll('button')].find((b) => !b.innerText.trim()); x?.click(); });
        await q.waitForTimeout(250);
      }
    }
    // click on a «— hərəkət yoxdur» td and «0 ₼» td: opens detail?
    await tab(q, 'Müştərilər');
    for (const re of [/hərəkət yoxdur/, /^0 ₼$/]) {
      const td = q.locator('main table tbody td').filter({ hasText: re }).first();
      if (await td.count()) { await td.click(); await q.waitForTimeout(300); show(`T click td ${re}`, Boolean(await dialogText(q))); await q.keyboard.press('Escape'); }
    }
    // negative link → Verəcək
    const neg = q.locator('main table tbody button[title$="Verəcək"]').first();
    show('L neg title', await neg.getAttribute('title'));
    await neg.click(); await q.waitForTimeout(900);
    show('L neg → finance', await finState(q));
    await goReg(q);
    await tab(q, 'Təchizatçılar');
    const pos = q.locator('main table tbody button[title$="Alacaq"]').first();
    if (await pos.count()) { await pos.click(); await q.waitForTimeout(900); show('L pos → finance', await finState(q)); }
    await goReg(q);
    await tab(q, 'Müştərilər');
    await q.locator('main table tbody tr').first().locator('td').first().click(); await q.waitForTimeout(300);
    const dl = q.locator('button[title="Kassa & Balanslara keç"]');
    if (await dl.count()) { await dl.click(); await q.waitForTimeout(900); show('L detail link → finance', { ...(await finState(q)), modal: Boolean(await dialogText(q)) }); }
    await q.context().close();
  }
} catch (e) {
  console.log('ERR', e.message.slice(0, 600));
}
await browser.close();
