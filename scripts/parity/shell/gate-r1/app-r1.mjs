// Gate R1 (registry-party-r1) app side, same checks as proto-r1.mjs: header sort on every column of the three party
// tabs, header styles and hit area, sort + search, one sort for the Registry, double click, farm switch, the balance
// cell (styles, titles, target), the detail «Balans — canlı», read-only roles, 390 cards.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/shell/gate-r1/app-r1.mjs <width> [email]
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const phone = width < 820;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

const vt = 'table:visible';
const thead = (p) =>
  p.evaluate(() => {
    const t = [...document.querySelectorAll('main table')].find((x) => x.offsetParent);
    if (!t) return null;
    return [...t.querySelectorAll('thead th')].map((th) => {
      const c = getComputedStyle(th);
      const b = th.querySelector('button');
      const bc = b ? getComputedStyle(b) : null;
      const r = th.getBoundingClientRect();
      const br = b?.getBoundingClientRect();
      return `${th.innerText}|th cur:${c.cursor} us:${c.userSelect} ${c.textAlign} ${c.fontSize}/${c.fontWeight} ${c.color} ls:${c.letterSpacing} pad:${c.paddingTop} ${c.paddingLeft} ${c.textTransform} box:${Math.round(r.width)}x${Math.round(r.height)}${b ? ` | btn cur:${bc.cursor} us:${bc.userSelect} ${bc.fontSize}/${bc.fontWeight} ${bc.color} ls:${bc.letterSpacing} box:${Math.round(br.width)}x${Math.round(br.height)}` : ''} aria-sort=${th.getAttribute('aria-sort')}`;
    });
  });
const labels = async (p) => (await thead(p))?.map((x) => x.split('|')[0]);
const col = (p, i) =>
  p.evaluate((i) => {
    const t = [...document.querySelectorAll('main table')].find((x) => x.offsetParent);
    return [...t.querySelectorAll('tbody tr')].map((r) => `${r.cells[0]?.innerText.trim()} = ${r.cells[i]?.innerText.trim()}`);
  }, i);
const clickTh = async (p, i, n = 1) => { for (let k = 0; k < n; k++) { await p.locator(`main ${vt} thead th`).nth(i).locator('button').click(); await p.waitForTimeout(250); } };
const balCells = (p) =>
  p.evaluate(() => {
    const t = [...document.querySelectorAll('main table')].find((x) => x.offsetParent);
    return [...t.querySelectorAll('tbody tr')].map((r) => {
      const td = [...r.cells].find((c) => /₼|hərəkət/.test(c.innerText));
      if (!td) return `${r.cells[0].innerText} none`;
      const b = td.querySelector('button');
      const e = b || td.querySelector('span') || td;
      const c = getComputedStyle(e);
      return `${r.cells[0].innerText} | ${td.innerText} | ${e.tagName} ${c.fontSize}/${c.fontWeight} ${c.color} ${c.textDecorationLine} off:${c.textUnderlineOffset} ${c.cursor} title=${b?.title ?? ''} | td ${getComputedStyle(td).textAlign} ${getComputedStyle(td).whiteSpace} ${getComputedStyle(td).fontSize} ${getComputedStyle(td).color}`;
    });
  });
const detailBal = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    if (!d) return null;
    const lab = [...d.querySelectorAll('dt, span, div')].find((s) => s.innerText?.trim() === 'Balans — canlı' && !s.children.length);
    const row = lab?.parentElement;
    const v = row ? [...row.querySelectorAll('button, span')].filter((e) => e !== lab && /₼|hərəkət|—/.test(e.innerText)).at(-1) : null;
    const c = v ? getComputedStyle(v) : null;
    const lc = lab ? getComputedStyle(lab) : null;
    return { label: lab ? `${lab.tagName} ${lc.fontSize}/${lc.fontWeight} ${lc.color} w:${Math.round(lab.getBoundingClientRect().width)}` : null, bal: v ? `${v.tagName} «${v.innerText}» ${c.fontSize}/${c.fontWeight} ${c.color} ${c.textDecorationLine} off:${c.textUnderlineOffset} title=${v.title || ''}` : null };
  });
const finState = (p) =>
  p.evaluate(() => ({ url: location.pathname + location.search, head: document.querySelector('main')?.innerText.split('\n').slice(0, 2), picked: [...document.querySelectorAll('main button[aria-pressed="true"]')].map((b) => b.innerText.split('\n')[0]) }));
async function appFarm(page, name) {
  await page.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await page.waitForTimeout(300);
  await page.getByText(name, { exact: true }).last().click();
  await page.waitForTimeout(1200);
}
const cards = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main li')].filter((l) => l.offsetParent).map((l) => {
      const nameB = l.querySelector('button');
      const spans = nameB ? [...nameB.querySelectorAll('span')] : [];
      const right = nameB?.nextElementSibling;
      const inner = right?.querySelector('span,button') ?? right;
      const rc = right ? getComputedStyle(inner) : null;
      const r = l.getBoundingClientRect();
      const lc = getComputedStyle(l);
      return { name: spans[0]?.innerText, nameStyle: spans[0] ? `${getComputedStyle(spans[0]).fontSize}/${getComputedStyle(spans[0]).fontWeight}` : null, sub: spans[1]?.innerText ?? null, subStyle: spans[1] ? `${getComputedStyle(spans[1]).fontSize} ${getComputedStyle(spans[1]).color}` : null, bal: right ? right.innerText : null, balStyle: rc ? `${rc.fontSize}/${rc.fontWeight} ${rc.color}` : null, rest: l.innerText.split('\n').slice(-3), card: `${Math.round(r.width)}x${Math.round(r.height)} r:${lc.borderRadius} pad:${lc.paddingTop} ${lc.paddingLeft} cur:${lc.cursor}` };
    }),
  );

try {
  const p = await openApp(browser, width, email, '/registry/customers');
  await p.waitForTimeout(1200);
  for (const [seg, t] of [['customers', 'Müştərilər'], ['suppliers', 'Təchizatçılar'], ['landowners', 'Torpaq sahibləri']]) {
    await p.goto(`http://localhost:5173/registry/${seg}`);
    await p.locator(phone ? 'main li' : 'main table tbody tr').first().waitFor({ timeout: 15000 });
    await p.waitForTimeout(500);
    if (phone) { show(`C ${t} cards`, await cards(p)); continue; }
    const th = await thead(p);
    show(`H ${t} header`, th);
    show(`B ${t} balance cells`, await balCells(p));
    for (let i = 0; i < th.length; i++) {
      if (!th[i].includes('| btn') || process.env.SKIP_SORT) continue;
      await clickTh(p, i);
      const asc = { label: (await labels(p))[i], col: await col(p, i) };
      await clickTh(p, i);
      const desc = { label: (await labels(p))[i], col: (await col(p, i)).map((x) => x.split(' = ')[0]) };
      await clickTh(p, i);
      const off = { label: (await labels(p))[i], first: (await col(p, 0)).slice(0, 3) };
      show(`S ${t} col ${i}`, { asc, desc, off });
    }
  }
  if (!phone) {
    // client-side navigation between tabs (a full reload would reset the store): use the in-app section select / nav
    await p.goto('http://localhost:5173/registry/customers');
    await p.locator('main table tbody tr').first().waitFor({ timeout: 15000 });
    await p.waitForTimeout(500);
    const go = async (seg) => {
      await p.evaluate((seg) => { history.pushState({}, '', `/registry/${seg}`); dispatchEvent(new PopStateEvent('popstate')); }, seg);
      await p.waitForTimeout(900);
    };
    const th = await labels(p);
    const bi = th.findIndex((x) => /^balans/i.test(x));
    // hit area: click inside the th padding, left of the button
    const box = await p.locator(`main ${vt} thead th`).nth(0).boundingBox();
    await p.mouse.click(box.x + 4, box.y + 4);
    await p.waitForTimeout(250);
    show('P click th padding (Ad)', (await labels(p))[0]);
    await p.mouse.click(box.x + 4, box.y + 4);
    await p.mouse.click(box.x + 4, box.y + 4);
    await p.waitForTimeout(250);
    // search + sort
    await p.locator('main input[placeholder="bu siyahıda axtar…"]').fill('a');
    await p.waitForTimeout(900);
    await clickTh(p, bi);
    show('Q search a + Balans asc', { label: (await labels(p))[bi], col: await col(p, bi), sub: (await p.locator('main').innerText()).split('\n').slice(0, 3) });
    await p.locator('main input[placeholder="bu siyahıda axtar…"]').fill('');
    await p.waitForTimeout(900);
    show('Q cleared search keeps sort', { label: (await labels(p))[bi], first: (await col(p, bi)).slice(0, 4) });
    await go('suppliers');
    show('O suppliers after customers sort', await labels(p));
    await go('customers');
    show('O back on customers', await labels(p));
    await go('landowners');
    show('O landowners after customers', await labels(p));
    await clickTh(p, 1);
    await go('suppliers');
    show('O suppliers after landowners col 1 sort', { th: await labels(p), col1: await col(p, 1) });
    await go('customers');
    show('O customers after landowners sort', await labels(p));
    await p.locator(`main ${vt} thead th`).nth(0).locator('button').dblclick();
    await p.waitForTimeout(300);
    show('D dblclick Ad', { label: (await labels(p))[0], sel: await p.evaluate(() => String(getSelection())) });
    await clickTh(p, 0);
    await clickTh(p, bi);
    await appFarm(p, 'Bütün bağlar');
    show('A all farms', { labels: await labels(p), main: (await p.locator('main').innerText()).split('\n').slice(0, 8) });
    await appFarm(p, 'Quba Bağı');
    show('A back on Quba keeps sort', await labels(p));
    await clickTh(p, bi, 2);
    // detail per row
    for (const seg of ['customers', 'suppliers', 'landowners']) {
      await go(seg);
      const n = await p.locator(`main ${vt} tbody tr`).count();
      for (let r = 0; r < n; r++) {
        await p.locator(`main ${vt} tbody tr`).nth(r).locator('td').first().locator('button').click();
        await p.waitForTimeout(400);
        show(`V ${seg} detail row ${r}`, { name: await p.locator(`main ${vt} tbody tr`).nth(r).locator('td').first().innerText(), ...(await detailBal(p)) });
        await p.keyboard.press('Escape');
        await p.waitForTimeout(250);
      }
    }
    await go('customers');
    for (const re of [/hərəkət yoxdur/, /^0\s₼$/]) {
      const td = p.locator(`main ${vt} tbody td`).filter({ hasText: re }).first();
      if (await td.count()) { await td.click(); await p.waitForTimeout(300); show(`T click td ${re}`, Boolean(await p.locator('[role="dialog"]').count())); await p.keyboard.press('Escape'); }
    }
    // positive link (customers) → Alacaq
    const pos = p.locator(`main ${vt} tbody button[title$="Alacaq"]`).first();
    show('L pos link', await pos.evaluate((b) => { const s = getComputedStyle(b); return `${b.innerText} ${s.fontSize}/${s.fontWeight} ${s.color} ${s.textDecorationLine} off:${s.textUnderlineOffset} ${s.cursor} bg:${s.backgroundColor} border:${s.borderTopWidth} pad:${s.paddingTop} ${s.paddingLeft} title=${b.title}`; }));
    await pos.click(); await p.waitForTimeout(1500);
    show('L pos → finance', await finState(p));
    await p.goBack(); await p.waitForTimeout(1200);
    await go('suppliers');
    const neg = p.locator(`main ${vt} tbody button[title$="Verəcək"]`).first();
    show('L neg link', await neg.evaluate((b) => { const s = getComputedStyle(b); return `${b.innerText} ${s.fontSize}/${s.fontWeight} ${s.color} title=${b.title}`; }));
    await neg.click(); await p.waitForTimeout(1500);
    show('L neg → finance', await finState(p));
    // switch section then reload: the param stays in the URL?
    await p.getByRole('button', { name: /Bu gün/ }).first().click().catch(() => {});
    await p.waitForTimeout(400);
    show('L after picking Bu gün', await finState(p));
    await p.goBack(); await p.waitForTimeout(1200);
    await go('customers');
    await p.locator(`main ${vt} tbody tr`).first().locator('td').first().locator('button').click();
    await p.waitForTimeout(400);
    const dl = p.locator('[role="dialog"] button[title^="Kassa"]');
    if (await dl.count()) { await dl.click(); await p.waitForTimeout(1500); show('L detail link → finance', { ...(await finState(p)), modal: await p.locator('[role="dialog"]').count() }); }
  }
} catch (e) {
  console.log('ERR', e.message.slice(0, 600));
}
await browser.close();
