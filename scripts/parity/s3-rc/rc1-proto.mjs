// Group RC slice RC1 (registry catalogue frame + «Vahidlər»), prototype side, owner data (Sahib, Quba Bağı unless named).
// Parts: nav (sidebar sub-nav / phone «Bölmə» select, role nav), list (units list frame: header, button, search, columns,
// rows, switch, pencil, phone cards), search, sort, detail, add (modal frame, save gate, duplicates, double click,
// focus / Tab, Escape / outside), edit (edit modal, same value, renames, delete dialog states, delete), switch
// (deactivate / restore + the unit pickers of the material / task forms), allfarms («Bütün bağlar»), roles.
// Writes happen only inside the throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rc/rc1-proto.mjs [width=1280] [part=all]
import {
  chromium, protoFarm, openAs, nav, tab, toasts, view, modal, modalTexts, header, closeModal, rowByName, inModal,
  btnInModal, show, wait, styleOf, sleepToast,
} from './rc1-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const browser = await chromium.launch();

async function openUnits(email) {
  const p = await openAs(browser, width, email);
  await tab(p, width, 'units');
  return p;
}

try {
  if (on('nav')) {
    const p = await openAs(browser, width);
    if (width >= 820) {
      show('NAV sub-nav', await p.evaluate(() => {
        const aside = document.querySelector('aside');
        const own = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
        const items = [...aside.querySelectorAll('*')].filter((d) => own(d) && d.getClientRects().length);
        const after = items.slice(items.findIndex((d) => /Tərəflər/i.test(own(d))));
        return after.slice(0, 18).map((d) => { const c = getComputedStyle(d); const r = d.getBoundingClientRect(); return `${d.innerText.trim()}|${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.backgroundColor}|${c.padding}|${c.textTransform}|${c.boxShadow}`; });
      }));
      await tab(p, width, 'units');
      show('NAV units active item', await styleOf(p.locator('aside div').filter({ hasText: /^Vahidlər$/ }).last(), ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'padding', 'borderRadius']));
    } else {
      const sel = p.locator('select').filter({ has: p.locator('option[value="customers"]') });
      show('NAV select', { opts: await sel.evaluate((s) => [...s.options].map((o) => `${o.value}=${o.text}`)), box: await styleOf(sel, ['fontSize', 'fontWeight', 'color', 'borderTopColor', 'borderRadius', 'padding', 'minHeight']), label: await styleOf(sel.locator('xpath=..'), ['fontSize', 'fontWeight', 'color', 'gap', 'marginBottom']) });
      await sel.selectOption('units'); await wait(p, 600);
      show('NAV select after units', { value: await sel.inputValue(), head: (await view(p, 0)).head });
    }
    for (const email of ['test@agroshefa.az', 'qa-baxis@qa.az', 'qa-operator@qa.az', 'qa-aqronom@qa.az']) {
      const q = await openAs(browser, width, email, false);
      const has = await nav(q, width, 'Reyestr');
      show(`NAV role ${email} Reyestr`, has);
      await q.context().close();
    }
    await p.context().close();
  }

  if (on('list')) {
    const p = await openUnits();
    const v = await view(p);
    show('L units view', v);
    show('L title', await styleOf(p.locator('main h1, main div').filter({ hasText: /^Vahidlər$/ }).first(), ['fontSize', 'fontWeight', 'color']));
    show('L subtitle', await p.locator('main').getByText(/^Reyestr · \d+ qeyd$/).first().innerText().catch(() => null));
    const btn = header(p);
    show('L primary', { text: await btn.innerText(), ...(await styleOf(btn, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderRadius', 'padding'])) });
    show('L header buttons', await p.locator('main button.agri-btn, main button.agri-ghost').evaluateAll((a) => a.filter((b) => b.getBoundingClientRect().y < 200).map((b) => b.innerText.trim())));
    if (width >= 820) {
      const sw = rowByName(p, 'test').locator('button[title^="Aktiv"], button[title^="Deaktiv"]');
      show('L switch', { title: await sw.getAttribute('title'), ...(await styleOf(sw, ['backgroundColor', 'borderRadius', 'cursor'])), knob: await sw.evaluate((b) => { const k = b.firstElementChild; const c = getComputedStyle(k); return [k.offsetWidth, k.offsetHeight, c.left, c.backgroundColor, c.boxShadow]; }) });
      const pen = rowByName(p, 'test').locator('button[title="Redaktə et"]');
      show('L pencil', { title: await pen.getAttribute('title'), ...(await styleOf(pen, ['borderTopColor', 'borderRadius', 'backgroundColor', 'cursor'])), icon: await pen.evaluate((b) => { const s = b.querySelector('svg, i'); return s ? [Math.round(s.getBoundingClientRect().width), getComputedStyle(s).color] : null; }) });
      show('L base row Kiloqram', await rowByName(p, 'Kiloqram').evaluate((r) => [...r.querySelectorAll('td')].map((td) => `${td.innerText.trim()}|${td.children.length}|${getComputedStyle(td).cursor}`)));
      await rowByName(p, 'test').hover(); await wait(p, 200);
      show('L hover row bg', await rowByName(p, 'test').evaluate((r) => getComputedStyle(r).backgroundColor));
    } else {
      show('L card style', await p.evaluate(() => {
        const c = [...document.querySelectorAll('main div')].find((d) => d.style.cursor === 'pointer' && d.style.borderRadius === '12px' && /test/.test(d.innerText));
        if (!c) return null; const cs = getComputedStyle(c); const r = c.getBoundingClientRect();
        const name = c.children[0]?.children[0]?.children[0]; const pill = [...c.querySelectorAll('span')].find((s) => /^(Aktiv|Deaktiv)$/.test(s.innerText.trim())); const ed = c.querySelector('button');
        const s2 = (e) => { if (!e) return null; const q = getComputedStyle(e); const rr = e.getBoundingClientRect(); return [e.innerText.trim(), Math.round(rr.x), Math.round(rr.y), Math.round(rr.width), Math.round(rr.height), q.fontSize, q.fontWeight, q.color, q.backgroundColor, q.borderRadius, q.padding]; };
        return { card: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), cs.padding, cs.borderRadius, cs.borderTopColor, cs.gap], name: s2(name), sub: s2(name?.nextElementSibling), pill: s2(pill), edit: s2(ed) };
      }));
      const base = p.locator('main div[style*="cursor: pointer"]', { hasText: 'Kiloqram' }).first();
      show('L base card', await base.innerText().catch(() => null));
      await base.click(); await wait(p, 400);
      show('L base card click → detail', await modal(p));
    }
  }

  if (on('search')) {
    const p = await openUnits();
    const q = p.locator('main input[placeholder="bu siyahıda axtar…"]');
    for (const v of ['kilo', 'KILO', 'Kq', 'çəki', 'ÇƏKİ', 'İstifadəçi', 'tst', 'zzzz', '  ', ' test ']) {
      await q.fill(v); await wait(p, 300);
      const w = await view(p, 12);
      show(`S «${v}»`, { n: width >= 820 ? w.rowCount : w.cardCount, names: (width >= 820 ? w.rows.map((r) => r.cells[0]) : w.cards.map((c) => c.text.split(' | ')[0])), head: w.head, clear: Boolean(w.clear) });
    }
    await q.fill('kilo'); await wait(p);
    show('S clear button', (await view(p, 0)).clear);
    await tab(p, width, 'losses');
    show('S query kept on losses', { value: await q.inputValue(), n: (await view(p, 0)).rowCount });
    await tab(p, width, 'units');
    await p.locator('main button', { hasText: /^Təmizlə$/ }).click(); await wait(p);
    show('S after Təmizlə', { value: await q.inputValue(), n: (await view(p, 0)).rowCount });
  }

  if (on('sort') && width >= 820) {
    const p = await openUnits();
    const th = (label) => p.locator('main table th', { hasText: new RegExp(`^${label}`, 'i') }).first();
    const names = async () => (await view(p, 20)).rows.map((r) => r.cells.slice(0, 3).join('/'));
    for (const col of ['Vahid', 'Tip', 'Qısaltma', 'Status']) {
      for (let i = 0; i < 3; i += 1) { await th(col).click(); await wait(p, 250); show(`O ${col} click ${i + 1}`, { th: (await view(p, 0)).th, rows: await names() }); }
    }
    await th('Vahid').click(); await wait(p, 250);
    await tab(p, width, 'losses');
    show('O losses after units sort', { th: (await view(p, 0)).th });
    await tab(p, width, 'units');
    show('O units back', { th: (await view(p, 0)).th });
    await tab(p, width, 'losses');
    await p.locator('main table th', { hasText: /^Səbəb/i }).first().click(); await wait(p, 250);
    await tab(p, width, 'units');
    show('O units after losses sorted', { th: (await view(p, 0)).th });
  }

  if (on('detail')) {
    const p = await openUnits();
    for (const name of ['Kiloqram', 'Ədəd', 'test', 'QA-Qutu']) {
      if (width >= 820) await rowByName(p, name).locator('td').nth(1).click();
      else await p.locator('main div[style*="cursor: pointer"]', { hasText: name }).first().click();
      await wait(p, 400);
      show(`D ${name}`, await modal(p));
      if (name === 'test') show('D test texts', await modalTexts(p));
      await p.keyboard.press('Escape'); await wait(p, 200);
      show(`D ${name} after Escape open`, Boolean(await modal(p)));
      await p.mouse.click(5, 5); await wait(p, 200);
      show(`D ${name} after outside click open`, Boolean(await modal(p)));
      const x = p.locator('div[style*="position: fixed"] button').first();
      await x.click(); await wait(p, 300);
      show(`D ${name} after ×`, Boolean(await modal(p)));
    }
    // detail «Redaktə et» / «Sil» on a user unit
    if (width >= 820) {
      await rowByName(p, 'test').locator('td').first().click(); await wait(p, 300);
      await btnInModal(p, 'Redaktə et').click(); await wait(p, 300);
      show('D test → Redaktə et', await modal(p));
      await closeModal(p);
      await rowByName(p, 'test').locator('td').first().click(); await wait(p, 300);
      await btnInModal(p, 'Sil').click(); await wait(p, 300);
      show('D test → Sil', await modal(p));
      await closeModal(p);
    }
  }

  if (on('add')) {
    const p = await openUnits();
    await header(p).click(); await wait(p, 400);
    show('A open', await modal(p));
    show('A texts', await modalTexts(p));
    show('A focus at open', await p.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName}|${a.placeholder || a.innerText?.trim()}` : null; }));
    const seq = [];
    for (let i = 0; i < 6; i += 1) { await p.keyboard.press('Tab'); seq.push(await p.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName}|${a.placeholder || a.innerText?.trim() || a.title}` : null; })); }
    show('A Tab order', seq);
    const name = inModal(p, 'input').first(); const short = inModal(p, 'input').nth(1);
    const saveBtn = async () => (await modal(p))?.buttons.find((b) => /^Əlavə et/.test(b));
    for (const [n, s] of [['', ''], ['L', ''], ['Li', ''], ['Li', 'l'], ['  L  ', 'l'], ['Litr', ' '], ['Litr', '0'], ['Litr', '1,5'], ['12', '1']]) {
      await name.fill(n); await short.fill(s); await wait(p, 150);
      show(`A gate «${n}»/«${s}»`, await saveBtn());
    }
    await name.fill(''); await short.fill('');
    await btnInModal(p, 'Əlavə et').click(); await wait(p, 300);
    show('A grey click', { open: Boolean(await modal(p)), toast: await toasts(p) });
    await name.fill('x'.repeat(130)); await wait(p, 100);
    show('A name maxLength 130 typed', (await name.inputValue()).length);
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('A after Escape open', Boolean(await modal(p)));
    await p.mouse.click(5, 5); await wait(p, 200);
    show('A after outside click open', Boolean(await modal(p)));
    // duplicates
    const before = (await view(p, 0)).rowCount;
    for (const [n, s] of [['Kiloqram', 'kq'], ['kiloqram', 'k'], ['KILOQRAM', 'k'], ['Kilo-qram', 'k'], ['ədəd', 'əd'], ['test', 't'], ['TEST', 't'], ['  test  ', 't']]) {
      if (!(await modal(p))) { await header(p).click(); await wait(p, 300); }
      await inModal(p, 'input').first().fill(n); await inModal(p, 'input').nth(1).fill(s); await wait(p, 150);
      await btnInModal(p, 'Əlavə et').click(); await wait(p, 400);
      const w = await view(p, 20);
      show(`A dup «${n}»`, { open: Boolean(await modal(p)), toast: await toasts(p), rows: width >= 820 ? w.rowCount : w.cardCount, last: width >= 820 ? w.rows.at(-1)?.cells.slice(0, 3) : w.cards.at(-1)?.text });
      await sleepToast(p);
    }
    show('A rows before dups', before);
    // valid add, then the same again
    for (const [n, s] of [['Litr', 'l'], ['Litr', 'l'], ['  Qab  ', '  q  ']]) {
      if (!(await modal(p))) { await header(p).click(); await wait(p, 300); }
      await inModal(p, 'input').first().fill(n); await inModal(p, 'input').nth(1).fill(s); await wait(p, 150);
      await btnInModal(p, 'Əlavə et').click(); await wait(p, 400);
      const w = await view(p, 20);
      show(`A add «${n}»/«${s}»`, { open: Boolean(await modal(p)), toast: await toasts(p), rows: width >= 820 ? w.rowCount : w.cardCount, last: width >= 820 ? w.rows.at(-1)?.cells : w.cards.at(-1)?.text, head: w.head });
      await sleepToast(p);
    }
    // double click on «Əlavə et»
    await header(p).click(); await wait(p, 300);
    await inModal(p, 'input').first().fill('Bağlama'); await inModal(p, 'input').nth(1).fill('bğl');
    const nBefore = (await view(p, 0)).rowCount;
    await btnInModal(p, 'Əlavə et').dblclick(); await wait(p, 400);
    show('A double click', { open: Boolean(await modal(p)), toast: await toasts(p), before: nBefore, after: (await view(p, 0)).rowCount });
  }

  if (on('edit')) {
    const p = await openUnits();
    const openEdit = async (n) => {
      if (width >= 820) await rowByName(p, n).locator('button[title="Redaktə et"]').click();
      else await p.locator('main div[style*="cursor: pointer"]', { hasText: n }).first().locator('button').click();
      await wait(p, 300);
    };
    await openEdit('test');
    show('E open', await modal(p));
    show('E texts', await modalTexts(p));
    await btnInModal(p, 'Yadda saxla').click(); await wait(p, 400);
    show('E same value save', { open: Boolean(await modal(p)), toast: await toasts(p) });
    await sleepToast(p);
    await openEdit('test');
    await inModal(p, 'input').nth(1).fill(''); await wait(p, 150);
    show('E short emptied', (await modal(p))?.buttons);
    await inModal(p, 'input').nth(1).fill('ts'); await inModal(p, 'input').first().fill('Kiloqram'); await wait(p, 150);
    await btnInModal(p, 'Yadda saxla').click(); await wait(p, 400);
    show('E rename onto base «Kiloqram»', { open: Boolean(await modal(p)), toast: await toasts(p), rows: (await view(p, 20)).rows.map((r) => r.cells.slice(0, 3).join('/')) });
    await sleepToast(p);
    // rename back (both rows named Kiloqram now? the user one has the pencil)
    if (width >= 820) {
      const userK = p.locator('main table tbody tr').filter({ has: p.locator('button[title="Redaktə et"]') }).filter({ hasText: 'Kiloqram' }).first();
      if (await userK.count()) { await userK.locator('button[title="Redaktə et"]').click(); await wait(p, 300); await inModal(p, 'input').first().fill('test'); await btnInModal(p, 'Yadda saxla').click(); await wait(p, 400); show('E rename back', await toasts(p)); await sleepToast(p); }
    }
    await openEdit('test');
    await inModal(p, 'input').first().fill('QA-Qutu'); await wait(p, 150);
    await btnInModal(p, 'Yadda saxla').click(); await wait(p, 400);
    show('E rename onto user «QA-Qutu»', { open: Boolean(await modal(p)), toast: await toasts(p), rows: (await view(p, 20)).rows.map((r) => r.cells.slice(0, 3).join('/')) });
    await sleepToast(p);
    // delete dialog: free (unused unit)
    await openEdit('QA-S Yeşik');
    await btnInModal(p, 'Sil').click(); await wait(p, 300);
    show('E delete free', await modal(p));
    show('E delete free texts', await modalTexts(p));
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('E delete after Escape open', Boolean(await modal(p)));
    await p.mouse.click(5, 5); await wait(p, 200);
    show('E delete after outside open', Boolean(await modal(p)));
    await closeModal(p);
    // warn: a user unit named like a stock unit string («litr»)
    await header(p).click(); await wait(p, 300);
    await inModal(p, 'input').first().fill('litr'); await inModal(p, 'input').nth(1).fill('L');
    await btnInModal(p, 'Əlavə et').click(); await wait(p, 400);
    show('E add «litr»', { toast: await toasts(p), open: Boolean(await modal(p)) });
    await sleepToast(p);
    if (width >= 820) { await rowByName(p, 'litr').locator('td').first().click(); await wait(p, 300); show('E detail «litr»', (await modal(p))?.text); await p.locator('div[style*="position: fixed"] button').first().click(); await wait(p, 300); }
    await openEdit('litr');
    await btnInModal(p, 'Sil').click(); await wait(p, 300);
    show('E delete warn «litr»', await modal(p));
    await btnInModal(p, 'Sil').click(); await wait(p, 400);
    show('E delete confirm «litr»', { open: Boolean(await modal(p)), toast: await toasts(p), rows: (await view(p, 20)).rowCount });
    await sleepToast(p);
    // delete a free one for real, and the double click on «Sil»
    await openEdit('QA-S Yeşik');
    await btnInModal(p, 'Sil').click(); await wait(p, 300);
    await btnInModal(p, 'Sil').dblclick(); await wait(p, 400);
    show('E delete free dblclick', { open: Boolean(await modal(p)), toast: await toasts(p), rows: (await view(p, 20)).rowCount });
  }

  if (on('switch')) {
    const p = await openUnits();
    const unitOpts = async () => {
      const out = {};
      for (const [id, label] of [['materials', 'material'], ['tasks', 'task']]) {
        await tab(p, width, id); await header(p).click(); await wait(p, 300);
        out[label] = await p.evaluate(() => { const s = [...document.querySelectorAll('div[style*="position: fixed"] select')].find((x) => [...x.options].some((o) => /Yeni vahid/.test(o.text))); return s ? [...s.options].map((o) => o.text) : null; });
        await closeModal(p);
      }
      await tab(p, width, 'units');
      return out;
    };
    show('W unit options before', await unitOpts());
    if (width >= 820) {
      const sw = () => rowByName(p, 'QA-Qutu').locator('button[title^="Aktiv"], button[title^="Deaktiv"]');
      await sw().click(); await wait(p, 300);
      show('W off', { toast: await toasts(p), op: await rowByName(p, 'QA-Qutu').evaluate((r) => getComputedStyle(r).opacity), title: await sw().getAttribute('title'), bg: await sw().evaluate((b) => getComputedStyle(b).backgroundColor), knob: await sw().evaluate((b) => getComputedStyle(b.firstElementChild).left), confirm: Boolean(await modal(p)) });
      await sleepToast(p);
      show('W unit options with QA-Qutu off', await unitOpts());
      await rowByName(p, 'QA-Qutu').locator('td').first().click(); await wait(p, 300);
      show('W detail of off unit', (await modal(p))?.text);
      await p.locator('div[style*="position: fixed"] button').first().click(); await wait(p, 300);
      // add «QA-Qutu» again while it is off
      await header(p).click(); await wait(p, 300);
      await inModal(p, 'input').first().fill('QA-Qutu'); await inModal(p, 'input').nth(1).fill('q2');
      await btnInModal(p, 'Əlavə et').click(); await wait(p, 400);
      show('W add same name while off', { toast: await toasts(p), rows: (await view(p, 20)).rows.map((r) => `${r.cells.slice(0, 3).join('/')}|op=${r.op}`) });
      await sleepToast(p);
      await sw().click(); await wait(p, 300);
      show('W on', { toast: await toasts(p), op: await rowByName(p, 'QA-Qutu').evaluate((r) => getComputedStyle(r).opacity), title: await sw().getAttribute('title') });
      await sleepToast(p);
      show('W double click switch', await (async () => { await sw().dblclick(); await wait(p, 300); return { toast: await toasts(p), title: await sw().getAttribute('title') }; })());
    } else {
      show('W phone card has switch', await p.locator('main div[style*="cursor: pointer"]', { hasText: 'QA-Qutu' }).first().locator('button[title^="Aktiv"], button[title^="Deaktiv"]').count());
    }
  }

  if (on('allfarms')) {
    const p = await openUnits();
    await protoFarm(p, 'Bütün bağlar');
    await tab(p, width, 'units');
    show('F view', await view(p, 20));
    await header(p).click(); await wait(p, 300);
    show('F + opens', { modal: (await modal(p))?.text, toast: await toasts(p) });
    if (await modal(p)) {
      await inModal(p, 'input').first().fill('Çəllək'); await inModal(p, 'input').nth(1).fill('çl');
      await btnInModal(p, 'Əlavə et').click(); await wait(p, 400);
      show('F add in all farms', { toast: await toasts(p), rows: (await view(p, 20)).rowCount });
      await sleepToast(p);
    }
    if (width >= 820) {
      const sw = rowByName(p, 'test').locator('button[title^="Aktiv"], button[title^="Deaktiv"]');
      show('F switch present', await sw.count());
      if (await sw.count()) { await sw.click(); await wait(p, 300); show('F switch off', await toasts(p)); await sleepToast(p); await sw.click(); await wait(p, 300); await sleepToast(p); }
      show('F pencil present', await rowByName(p, 'test').locator('button[title="Redaktə et"]').count());
    }
    await protoFarm(p, 'Şamaxı Bağı');
    await tab(p, width, 'units');
    show('F Şamaxı rows (shared)', (await view(p, 20)).rows.map((r) => r.cells.slice(0, 3).join('/')));
    for (const id of ['losses', 'products']) {
      await protoFarm(p, 'Bütün bağlar'); await tab(p, width, id);
      await header(p).click(); await wait(p, 300);
      show(`F ${id} + in all farms`, { modal: Boolean(await modal(p)), toast: await toasts(p), banners: (await view(p, 0)).banners });
      await sleepToast(p);
    }
  }

  if (on('roles')) {
    for (const email of ['test@agroshefa.az', 'qa-baxis@qa.az']) {
      const p = await openAs(browser, width, email);
      await tab(p, width, 'units');
      const v = await view(p, 20);
      show(`R ${email} units`, { th: v.th, rows: v.rows.slice(0, 7), cards: v.cards.slice(0, 7), banners: v.banners, head: v.head });
      show(`R ${email} header buttons`, await p.locator('main button.agri-btn').count());
      if (width >= 820) { await rowByName(p, 'test').locator('td').first().click(); await wait(p, 300); }
      else await p.locator('main div[style*="cursor: pointer"]', { hasText: 'test' }).first().click();
      await wait(p, 300);
      show(`R ${email} detail test`, await modal(p));
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
