// Fin-B: Maliyyə › Maya dəyəri on the prototype: header, season chips, attention list, fruit table, kvartal table,
// forecast columns, Xərc-izahat filters / strip / categories / rows, line-detail modal, archive view, roles.
// Map: wiki/prototype/Finance Maya Logic.md. Also probes the page subtitle of the Saxlama lotları tab and the lot
// empty texts (Finance Lots Logic.md).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-b/maya.mjs proto [width] [main|explain|arch|roles|lots|all]
// Opens a fresh prototype page per part (each context re-seeds the owner data), never resizes, dismisses alert().
import { chromium, protoNav, st } from '../a3-pl/gate/h.mjs';
import { PROTO_URL } from '../proto.mjs';
import { readFileSync } from 'node:fs';

const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

function ownerStorage() {
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  return Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
}
async function openAs(email = 'sahib@agroshefa.az') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, ownerStorage());
  const p = await context.newPage();
  p.on('dialog', (d) => { console.log('DIALOG (dismissed):', d.message()); d.dismiss(); });
  await p.goto(PROTO_URL);
  if (email !== 'sahib@agroshefa.az') await p.locator('input:not([type="password"])').first().fill(email);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}
async function goTab(p, label, more = false) {
  await protoNav(p, width, 'Maliyyə');
  if (more) { await p.getByText('Daha çox ▾', { exact: true }).click(); await p.waitForTimeout(300); }
  await p.getByText(label, { exact: true }).last().click();
  await p.waitForTimeout(900);
}
const head = (p) => p.evaluate(() => { const t = [...document.querySelectorAll('div')].find((e) => e.offsetParent && getComputedStyle(e).fontSize === '22px' && getComputedStyle(e).fontWeight === '700'); return t ? [t.innerText, t.nextElementSibling?.innerText ?? null] : null; });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.getClientRects().length && getComputedStyle(e).position === 'fixed' && e.children.length < 4 && e.innerText.trim() && e.innerText.length < 220 && !/rgba\(15, 23, 42/.test(getComputedStyle(e).backgroundColor)).map((e) => e.innerText.trim()));
const modal = (p) => p.evaluate(() => {
  const ovs = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42, 0\.4/.test(getComputedStyle(e).backgroundColor) && e.getClientRects().length);
  const ov = ovs.sort((a, b) => (+getComputedStyle(b).zIndex) - (+getComputedStyle(a).zIndex))[0];
  if (!ov) return null;
  const card = ov.firstElementChild; const r = card.getBoundingClientRect(); const c = getComputedStyle(card);
  return { z: getComputedStyle(ov).zIndex, bg: getComputedStyle(ov).backgroundColor, box: `${Math.round(r.width)}x${Math.round(r.height)}`, pad: c.padding,
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    buttons: [...card.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => { const s = getComputedStyle(b); return `${b.innerText.trim() || b.title} | ${s.backgroundColor} ${s.color} ${s.fontSize}/${s.fontWeight}`; }) };
});
/** Text block of the first Maya card (season header to notes). */
const card1 = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('.agri-view > div')].find((e) => e.offsetParent && /Maya dəyəri — canlı/.test(e.innerText)); return c ? c.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null; });
const card2 = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('.agri-view > div')].find((e) => e.offsetParent && /Xərc-izahat — qeyd-qeyd/.test(e.innerText)); return c ? c.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null; });
const kvGrid = (p) => p.evaluate(() => { const rows = [...document.querySelectorAll('.agri-row')].filter((e) => e.offsetParent && getComputedStyle(e).display === 'grid' && e.children.length >= 6 && /kvartal/.test(e.innerText)); return rows.slice(0, 8).map((r) => [...r.children].map((c) => c.innerText.trim()).join(' | ')); });

try {
  if (part === 'main' || part === 'all') {
    const p = await openAs();
    await goTab(p, 'Maya');
    show('M0 page head', await head(p));
    show('M0 header buttons', await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^(İxrac|Yeni .*)$/.test(b.innerText.trim())).map((b) => b.innerText.trim())));
    const c = await card1(p);
    show('M1 card1 first 40 lines', c?.slice(0, 40));
    const mg = p.getByRole('button', { name: 'Sezonları idarə et' });
    show('M1 manage button', await st(mg, ['fontSize', 'fontWeight', 'padding', 'borderRadius', 'color']));
    const summ = p.locator('span', { hasText: /sezonlar cari|sezon cari/ }).first();
    if (await summ.count()) show('M1 season summary', [await summ.innerText(), await st(summ, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'padding', 'borderRadius'])]);
    const attn = p.locator('button', { hasText: /Maya hesabında diqqət tələb edən/ });
    if (await attn.count()) {
      show('M2 attention header', [await attn.innerText(), await st(attn, ['minHeight', 'fontSize', 'backgroundColor'])]);
      await attn.click(); await p.waitForTimeout(400);
      const items = p.locator('button', { hasText: /Ətraflı ▸/ });
      show('M2 attention items', await items.evaluateAll((els) => els.map((e) => { const c = getComputedStyle(e); return [e.innerText.replace(/\n/g, ' | '), c.backgroundColor, getComputedStyle(e.firstElementChild).color]; })));
      if (await items.count()) { await items.first().click(); await p.waitForTimeout(300); show('M2 first item open', (await card1(p))?.filter((t) => /Bağla ▴/.test(t) || t.length > 80).slice(0, 3)); }
      show('M2 header label after item toggle', await attn.innerText());
      await attn.click(); await p.waitForTimeout(300);
      show('M2 after header click (closed?)', await p.locator('button', { hasText: /Ətraflı ▸|Bağla ▴/ }).count());
    } else show('M2 attention', 'none');
    // Fruit table
    const fruit = p.locator('.agri-row').filter({ hasText: /sort/ }).first();
    show('M3 fruit rows', await p.evaluate(() => [...document.querySelectorAll('.agri-row')].filter((e) => e.offsetParent && /grid/.test(getComputedStyle(e).display) && getComputedStyle(e).fontSize !== '' && e.querySelector('div > div > div') && /sort/.test(e.innerText) && !/kvartal/.test(e.innerText)).slice(0, 6).map((e) => e.innerText.replace(/\n/g, ' | '))));
    if (await fruit.count()) { await fruit.click(); await p.waitForTimeout(400); show('M3 fruit expanded kids', await p.evaluate(() => [...document.querySelectorAll('.agri-row[title="Xərc-izahat — bu sorta düşən xərclər"]')].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\n/g, ' | ')).slice(0, 6))); }
    // Kvartal table
    show('M4 kv head', await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^KVARTAL/i.test(x.innerText.trim())); return b ? b.parentElement.innerText.replace(/\n/g, ' | ') : null; }));
    show('M4 kv count line', await p.evaluate(() => [...document.querySelectorAll('span')].filter((e) => e.offsetParent && /^Kvartallar üzrə/.test(e.innerText)).map((e) => e.innerText)));
    show('M4 kv rows', await kvGrid(p));
    for (const h of ['Yığım', 'Maya', 'Maya']) {
      await p.locator('button').filter({ hasText: new RegExp('^\\s*' + h + '\\s*[▲▼]?\\s*$') }).first().click(); await p.waitForTimeout(400);
      show(`M5 sort by ${h}`, { head: await p.evaluate(() => [...document.querySelectorAll('button')].filter((x) => x.offsetParent && /[▲▼]$/.test(x.innerText.trim())).map((x) => x.innerText.trim())), rows: (await kvGrid(p)).slice(0, 3) });
    }
    const kv1 = p.locator('.agri-row').filter({ hasText: /▼/ }).first();
    if (await kv1.count()) { await kv1.click(); await p.waitForTimeout(400);
      show('M6 kv expanded', await p.evaluate(() => { const t = [...document.querySelectorAll('table')].find((x) => x.offsetParent && /Hədəfli xərc/.test(x.textContent)); return t ? { rows: [...t.querySelectorAll('tr')].map((r) => r.innerText.replace(/\t/g, ' | ')), hint: t.parentElement.nextElementSibling?.innerText } : null; }));
      show('M6 kv notes', await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.offsetParent && /^(Xərc yığılır|Diqqət: )/.test(e.innerText)).map((e) => e.innerText))); }
    const sr1 = p.locator('tr.agri-row').first(); if (await sr1.count()) { await sr1.click(); await p.waitForTimeout(500); show('M6b sort row click → explain', (await card2(p))?.slice(0, 2)); }
    show('M7 more button', await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /kvartal göstər/.test(b.innerText)).map((b) => b.innerText)));
    show('M7 product select', await p.evaluate(() => { const s = document.querySelector('select[title="Bağ növü üzrə süz"]'); return s ? [...s.options].map((o) => o.text) : null; }));
    show('M7 amber notes', await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.offsetParent && getComputedStyle(e).backgroundColor === 'rgb(255, 251, 235)' && /ümumi bağ xərci|material sərfinin/.test(e.innerText) && e.children.length === 0).map((e) => e.innerText)));
    // Forecast
    const fcb = p.locator('button', { hasText: /^Proqnoz/ });
    show('M8 forecast button', [await fcb.innerText(), await st(fcb, ['backgroundColor', 'color', 'borderTopColor', 'minHeight'])]);
    await fcb.click(); await p.waitForTimeout(500);
    show('M8 forecast on: note', await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.offsetParent && /^Proqnoz maya = /.test(e.innerText)).map((e) => e.innerText)));
    show('M8 forecast head', await p.evaluate(() => [...document.querySelectorAll('span')].filter((e) => e.offsetParent && /^(Gözlənilən|Proqnoz maya|Gözlənilən gəlir)$/.test(e.innerText.trim())).map((e) => e.innerText)));
    show('M8 forecast rows', (await kvGrid(p)).slice(0, 4));
    const tIn = p.locator('input[inputmode="decimal"]').first();
    const pIn = p.locator('input[title="Gözlənilən satış qiyməti"]').first();
    for (const [t, pr] of [['', ''], ['0', ''], ['-5', ''], ['abc', ''], ['2,5', ''], ['2.5', '0.6'], ['2.5', 'x']]) {
      await tIn.fill(t); await pIn.fill(pr); await p.waitForTimeout(400);
      show(`M9 fc «${t}» × «${pr}»`, { row: (await kvGrid(p))[0], vals: [await tIn.inputValue(), await pIn.inputValue()], save: await p.locator('button', { hasText: /^Saxla$/ }).count() });
    }
    await p.locator('button', { hasText: /^Saxla$/ }).first().click().catch(() => {}); await p.waitForTimeout(600);
    show('M9 after Saxla toasts', await toasts(p));
    show('M9 button label', await fcb.innerText());
    show('M9 sales lines', await p.evaluate(() => [...document.querySelectorAll('div.tnum')].filter((e) => e.offsetParent && /gözlənilən gəlir .* faktiki satış/.test(e.innerText)).map((e) => e.innerText)));
    await p.context().close();
  }

  if (part === 'explain' || part === 'all') {
    const p = await openAs();
    await goTab(p, 'Maya');
    const c = await card2(p);
    show('E1 explain first 30', c?.slice(0, 30));
    show('E1 filter options', await p.evaluate(() => { const v = [...document.querySelectorAll('.agri-view > div')].find((e) => /Xərc-izahat — qeyd-qeyd/.test(e.innerText)); return [...v.querySelectorAll('select')].map((s) => [...s.options].map((o) => o.text).slice(0, 12)); }));
    const sIn = p.locator('input[placeholder="sort axtar… (boş = hamısı)"]');
    await sIn.click(); await p.waitForTimeout(300);
    show('E2 sort picker items', await p.evaluate(() => [...document.querySelectorAll('[data-selbox] div')].filter((e) => getComputedStyle(e).position === 'absolute' && e.innerText.trim()).map((b) => b.innerText.split('\n')).flat()));
    await p.locator('[data-selbox] div div', { hasText: /^Golden$/ }).first().click(); await p.waitForTimeout(500);
    show('E2 after pick: input value', await sIn.inputValue());
    show('E2 strip with sort', (await card2(p))?.slice(0, 16));
    const kvSel = p.locator('.agri-view select').filter({ has: p.locator('option', { hasText: 'Bütün kvartallar' }) });
    const kvOpt = await kvSel.evaluate((s) => s.options[1]?.value);
    await kvSel.selectOption(kvOpt); await p.waitForTimeout(500);
    show('E3 strip with kv + sort', (await card2(p))?.slice(0, 16));
    // Category bar
    const bar = p.locator('.agri-row[title="Bu kateqoriyanın qeydlərini aç"]').first();
    if (await bar.count()) { await bar.click(); await p.waitForTimeout(400); show('E4 cat picked', [await st(bar, ['backgroundColor', 'boxShadow']), (await card2(p))?.[1]]); await bar.click(); await p.waitForTimeout(300); }
    await p.locator('.agri-view input[placeholder="axtar: tərəf, sənəd №, təsvir"]').fill('zzzz'); await p.waitForTimeout(500);
    show('E5 no hit', (await card2(p))?.slice(0, 14));
    await p.getByRole('button', { name: 'Təmizlə', exact: true }).first().click(); await p.waitForTimeout(500);
    show('E6 after Təmizlə', (await card2(p))?.slice(0, 12));
    const tipSel = p.locator('.agri-view select').filter({ has: p.locator('option', { hasText: 'Bütün tiplər' }) });
    await tipSel.selectOption('material sərfi'); await p.waitForTimeout(500);
    show('E7 tip material', (await card2(p))?.slice(0, 8));
    await tipSel.selectOption(''); await p.waitForTimeout(400);
    // Rows
    const rows = p.locator('.agri-view .agri-row[title^="Ətraflı bax — ümumi"], .agri-view .agri-row[title^="Bölgünü aç"]');
    show('E8 row titles', await rows.evaluateAll((els) => els.slice(0, 5).map((e) => [e.title, e.innerText.replace(/\n/g, ' | ')])));
    const grp = p.locator('.agri-view .agri-row[title^="Bölgünü aç"]').first();
    if (await grp.count()) { await grp.click(); await p.waitForTimeout(400); show('E9 group open parts', await p.evaluate(() => [...document.querySelectorAll('.agri-row[title="Ətraflı bax — bu hissənin bölgü qaydası"]')].filter((e) => e.offsetParent).slice(0, 4).map((e) => e.innerText.replace(/\n/g, ' | ')))); }
    const one = p.locator('.agri-view .agri-row[title^="Ətraflı bax — ümumi"]').first();
    if (await one.count()) {
      await one.click(); await p.waitForTimeout(500);
      show('E10 line modal', await modal(p));
      await p.keyboard.press('Escape'); await p.waitForTimeout(300); show('E10 after Escape', Boolean(await modal(p)));
      await p.mouse.click(5, 450); await p.waitForTimeout(300); show('E10 after outside click', Boolean(await modal(p)));
      await p.getByRole('button', { name: 'Tam qeydə bax' }).click(); await p.waitForTimeout(600);
      show('E11 after Tam qeydə bax', { modal: (await modal(p))?.text?.slice(0, 6), head: await head(p) });
    }
    show('E12 more', await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /Daha çox göstər — qalan/.test(b.innerText)).map((b) => [b.innerText, b.parentElement.innerText.split('\n')[0]])));
    await p.context().close();
  }

  if (part === 'arch' || part === 'all') {
    const p = await openAs();
    await p.locator('button').filter({ hasText: /Quba Bağı/ }).first().click(); await p.waitForTimeout(400);
    await p.getByText('Bütün bağlar', { exact: true }).last().click(); await p.waitForTimeout(900);
    await goTab(p, 'Maya');
    show('A0 all farms card1', (await card1(p))?.slice(0, 12));
    show('A0 all farms kv count / more', await p.evaluate(() => [[...document.querySelectorAll('span')].filter((e) => e.offsetParent && /^Kvartallar üzrə/.test(e.innerText)).map((e) => e.innerText), [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /kvartal göstər/.test(b.innerText)).map((b) => b.innerText)]));
    await protoNav(p, width, 'Əkmələr & Mövsümlər'); await p.waitForTimeout(600);
    const idare = p.getByRole('button', { name: /İdarə et/ });
    show('A1 İdarə et buttons', await idare.count());
    let found = false;
    for (let i = 0; i < Math.min(await idare.count(), 8) && !found; i++) {
      await idare.nth(i).click(); await p.waitForTimeout(500);
      const arch = p.getByRole('button', { name: /Arxiv: \d+ bağlı sezon/ });
      if (await arch.count()) { await arch.first().click(); await p.waitForTimeout(400);
        const view = p.getByRole('button', { name: /Mayaya bax/ });
        show('A2 Mayaya bax buttons', await view.count());
        if (await view.count()) { await view.first().click(); await p.waitForTimeout(900); found = true;
          show('A3 archive view card1', (await card1(p))?.slice(0, 14));
          const back = p.getByRole('button', { name: 'Cari sezona qayıt' });
          show('A3 back button', await back.count() ? await st(back.first(), ['fontSize', 'fontWeight', 'color', 'borderTopColor', 'padding']) : null);
          if (await back.count()) { await back.first().click(); await p.waitForTimeout(600); show('A4 after back', (await card1(p))?.slice(0, 6)); }
        } }
    }
    show('A5 archive reached', found);
    await p.context().close();
  }

  if (part === 'roles' || part === 'all') {
    for (const [role, email] of [['Mühasib', 'qa-muhasib@qa.az'], ['Baxış', 'qa-baxis@qa.az']]) {
      const p = await openAs(email);
      const navs = await p.evaluate(() => [...document.querySelectorAll('.agri-nav')].map((e) => e.innerText.trim()));
      if (!navs.some((n) => /Maliyyə/.test(n))) { show(`R ${role}`, 'no Maliyyə'); await p.context().close(); continue; }
      await goTab(p, 'Maya');
      show(`R ${role} head + buttons`, [await head(p), await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^(İxrac|Yeni .*|Sezonları idarə et|Proqnoz.*)$/.test(b.innerText.trim())).map((b) => b.innerText.trim()))]);
      await p.locator('button', { hasText: /^Proqnoz/ }).click(); await p.waitForTimeout(400);
      const tIn = p.locator('input[inputmode="decimal"]').first();
      if (await tIn.count()) { await tIn.fill('3'); await p.waitForTimeout(300); await p.locator('button', { hasText: /^Saxla$/ }).first().click().catch(() => {}); await p.waitForTimeout(600); show(`R ${role} forecast save toasts`, await toasts(p)); }
      await p.getByRole('button', { name: 'Sezonları idarə et' }).click(); await p.waitForTimeout(600);
      show(`R ${role} after Sezonları idarə et`, await head(p));
      await p.context().close();
    }
  }

  if (part === 'lots' || part === 'all') {
    const p = await openAs();
    await goTab(p, 'Saxlama lotları', true);
    show('L1 page head', await head(p));
    const empty = () => p.evaluate(() => { const v = [...document.querySelectorAll('.agri-view')].find((e) => e.offsetParent && /SATIŞSIZ/.test(e.innerText)); const d = v && [...v.querySelectorAll('div')].filter((e) => /lot yoxdur/.test(e.textContent) && e.children.length === 0); return { tail: v ? v.innerText.split(String.fromCharCode(10)).slice(-3) : null, divs: (d || []).map((e) => { const c = getComputedStyle(e); return [e.textContent, c.backgroundColor, c.color, c.fontSize, c.padding, c.borderRadius, e.getClientRects().length]; }) }; });
    await p.getByRole('button', { name: 'Yekun', exact: true }).click(); await p.waitForTimeout(400);
    show('L2 Yekun on Quba Bağı: empty', await empty());
    await p.getByRole('button', { name: 'Yekun', exact: true }).click(); await p.waitForTimeout(300);
    await p.locator('input[placeholder="axtar: LT-№, məhsul, sort, yer…"]').fill('zzz'); await p.waitForTimeout(400);
    show('L3 search zzz: empty', await empty());
    await p.goto(PROTO_URL); await p.waitForTimeout(1000);
    await p.getByRole('button', { name: 'Daxil ol' }).click().catch(() => {}); await p.waitForTimeout(1200);
    await goTab(p, 'Göndərmələr', true);
    show('L4 Göndərmələr page head', await head(p));
    await p.context().close();
  }
} finally {
  await browser.close();
}
