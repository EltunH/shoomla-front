// M2 Sahə işləri: the «Davamiyyət tabeli» tab (month sheets, staff month modal, daily attendance dialog) on the prototype.
// Maps: wiki/prototype/Field Work Attendance Logic.md, Field Work Attendance Dialog Logic.md. Usage:
//   SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/attendance.mjs [width] [sahib|roles]
// «sahib» (default) drives the tab as Sahib (writes into the tab's own localStorage copy only);
// «roles» logs in as the owner's QA users (Operator / Aqronom / Baxış / Mühasib) and checks visibility, save and approval.
import { readFileSync } from 'node:fs';
import { chromium, openProto, protoNav, protoFarm } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const mode = process.argv[3] ?? 'sahib';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const pause = (p, ms = 400) => p.waitForTimeout(ms);
const today = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return iso(d); };

/** The open fixed overlay card: box, text lines, inputs, buttons with colours. */
const modal = (p) =>
  p.evaluate(() => {
    const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.44)' && e.offsetParent !== null || (getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.44)'));
    const root = ov.at(-1);
    if (!root) return null;
    const card = root.querySelector('.agri-modal-card') ?? root.firstElementChild;
    const r = card.getBoundingClientRect();
    const cs = getComputedStyle(card);
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`, x: Math.round(r.x), y: Math.round(r.y), pad: `${cs.paddingLeft}/${cs.borderTopWidth}`, children: card.children.length,
      z: getComputedStyle(root).zIndex,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...card.querySelectorAll('input, select')].map((i) => `${i.tagName === 'SELECT' ? 'select' : i.type}=${i.value}|${i.placeholder || ''}`),
      buttons: [...card.querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); return `${b.innerText.trim() || b.title} ${c.backgroundColor} ${c.color} ${c.cursor}`; }),
    };
  });
const bodyHas = (p, re) => p.evaluate((src) => { const m = document.body.innerText.match(new RegExp(src, 'g')); return m ? [...new Set(m)] : []; }, re.source);
const banner = (p) => p.evaluate(() => { const c = document.querySelector('.agri-modal-card'); if (!c) return null; const b = [...c.querySelectorAll('div')].find((d) => /pəncərəsindən kənardır|TƏSDİQİ GÖZLƏYİR|DÜZƏLİŞ|qeydi göstərilir/.test(d.innerText) && d.children.length <= 2 && !d.querySelector('input')); if (!b) return null; const s = getComputedStyle(b); return [b.innerText.trim(), s.color, s.backgroundColor, s.borderTopColor, s.fontWeight]; });
const saveBtn = (p) => p.locator('.agri-modal-card button', { hasText: /^Saxla$/ });
const saveStyle = async (p) => (await saveBtn(p).evaluate((b) => { const c = getComputedStyle(b); return `${c.backgroundColor} ${c.cursor}`; }));
const summary = (p) => p.locator('.agri-modal-card span.tnum').last().innerText();

async function openTab(p) {
  await protoNav(p, width, 'Sahə işləri');
  await p.locator('button', { hasText: /^Davamiyyət tabeli$/ }).click();
  await pause(p, 600);
}
const sheet = (p) => p.evaluate(() => {
  const v = document.querySelector('.agri-view');
  return v ? v.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 80) : null;
});
const segStyles = (p) => p.locator('button', { hasText: /^(Jurnal|Davamiyyət tabeli)$/ }).evaluateAll((els) => els.map((b) => { const c = getComputedStyle(b); return `${b.innerText} ${c.backgroundColor} ${c.color} ${c.fontSize} ${c.fontWeight} ${c.paddingTop}/${c.paddingLeft}`; }));

async function protoAs(email) {
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const p = await context.newPage();
  await p.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
  await login(p, email);
  return p;
}
async function login(p, email) {
  if (email) { await p.locator('input').first().fill(email); await p.locator('input[type=password]').fill('demo1234'); }
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await pause(p, 1500);
}

try {
  if (mode === 'sahib') {
    const p = await openProto(browser, width);
    show('D1 dashboard signal', await bodyHas(p, /Davamiyyət — cari ay\n?[^\n]*/));
    await openTab(p);
    show('T1 segments', await segStyles(p));
    await p.locator('button', { hasText: /^İxrac$/ }).first().click(); await pause(p);
    show('T1b export drawer type', await p.evaluate(() => [...document.querySelectorAll('select')].map((s) => s.options[s.selectedIndex]?.text).filter((t) => /tabel/i.test(t ?? ''))));
    await p.locator('button', { hasText: /^Ləğv et$/ }).last().click().catch(() => {}); await pause(p);
    show('T1c drawer closed', await p.evaluate(() => ![...document.querySelectorAll('select')].some((s) => /tabel/i.test(s.options[s.selectedIndex]?.text ?? ''))));
    show('T2 sheet (current month)', await sheet(p));
    show('T3 month input', await p.locator('input[type=month]').inputValue());
    for (const m of ['2026-08', '2026-10', '']) {
      await p.locator('input[type=month]').fill(m);
      await pause(p);
      show(`T4 sheet month «${m}»`, (await sheet(p))?.slice(8, 70));
    }
    await p.locator('input[type=month]').fill('2026-10');
    await pause(p);
    // Staff month modal.
    const staffRow = p.locator('.agri-row', { hasText: 'Bəxtiyar' }).first();
    show('S0 staff row style', await staffRow.evaluate((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.height)} ${c.cursor} ${e.title}`; }));
    await staffRow.click();
    await pause(p);
    show('S1 staff modal', await modal(p));
    show('S2 calendar cells', await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card div[title]')].filter((d) => /^\d+$/.test(d.innerText.trim())).map((d) => { const c = getComputedStyle(d); return `${d.innerText}|${d.title}|${c.backgroundColor}|${c.color}|${Math.round(d.getBoundingClientRect().width)}`; }).filter((t) => !/\|—\|/.test(t))));
    await p.keyboard.press('Escape'); await pause(p, 300);
    show('S3 after Escape open', Boolean(await modal(p)));
    await p.mouse.click(5, 5); await pause(p, 300);
    show('S4 after outside click open', Boolean(await modal(p)));
    await p.locator('.agri-modal-card button', { hasText: /^Bağla$/ }).click(); await pause(p, 300);
    // A staff member without entries this month.
    const emptyRow = p.locator('.agri-row', { hasText: '0 gün işdə' }).first();
    if (await emptyRow.count()) { await emptyRow.click(); await pause(p); show('S5 empty staff modal', (await modal(p))?.text); await p.locator('.agri-modal-card button', { hasText: /^Bağla$/ }).click(); await pause(p, 300); }

    // Daily attendance dialog.
    await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).click(); await pause(p);
    show('A1 dialog', await modal(p));
    show('A2 save style (untouched)', await saveStyle(p));
    await saveBtn(p).click(); await pause(p, 300);
    show('A3 toast no change', await bodyHas(p, /Dəyişiklik yoxdur[^\n]*/));
    await p.keyboard.press('Escape'); await pause(p, 300);
    show('A4 after Escape open', Boolean(await modal(p)));
    await p.mouse.click(5, 5); await pause(p, 300);
    show('A5 after outside click open', Boolean(await modal(p)));
    // Staff picker.
    const q = p.locator('.agri-modal-card input[placeholder^="işçi axtar"]');
    await q.focus(); await pause(p, 300);
    show('A6 dropdown items', await p.locator('.agri-modal-card .agri-row').allInnerTexts());
    await q.fill('zzz'); await pause(p, 300);
    show('A7 no match', await bodyHas(p, /Uyğun işçi tapılmadı\./));
    await q.fill(''); await pause(p, 300);
    await p.locator('.agri-modal-card .agri-row').first().click(); await pause(p, 300);
    show('A8 after tick: items / sel / summary / save', [await p.locator('.agri-modal-card .agri-row').evaluateAll((els) => els.map((e) => `${e.innerText.replace(/\n/g, ' ')} ${getComputedStyle(e).backgroundColor}`)), await p.locator('.agri-modal-card label').first().innerText(), await summary(p), await saveStyle(p)]);
    await p.locator('.agri-modal-card button', { hasText: /^Bağla$/ }).click(); await pause(p, 300);
    show('A9 dropdown closed, query', [await p.locator('.agri-modal-card .agri-row').count(), await q.inputValue()]);
    await p.locator('.agri-modal-card button', { hasText: /^Hamısını seç$/ }).click(); await pause(p, 300);
    show('A10 select all', [await p.locator('.agri-modal-card label').first().innerText(), await summary(p)]);
    await p.locator('.agri-modal-card button', { hasText: /^Təmizlə$/ }).click(); await pause(p, 300);
    show('A11 clear', [await p.locator('.agri-modal-card label').first().innerText(), await summary(p), await saveStyle(p)]);
    // Günəmuzd rows.
    await p.locator('.agri-modal-card button', { hasText: /Kateqoriya əlavə et/ }).click(); await pause(p, 300);
    const sel = p.locator('.agri-modal-card select').last();
    show('A12 cat options', await sel.evaluate((s) => [...s.options].map((o) => o.text)));
    show('A13 gender seg', await p.locator('.agri-modal-card button', { hasText: /^(Kişi|Qadın)$/ }).evaluateAll((els) => els.map((b) => { const c = getComputedStyle(b); return `${b.innerText} ${c.backgroundColor} ${c.color} ${c.borderTopColor}`; })));
    const cnt = p.locator('.agri-modal-card input[placeholder="say"]').last();
    for (const v of ['', '0', '2,5', '-3', 'abc', '3']) { await cnt.fill(v); await pause(p, 250); show(`A14 count «${v}»`, await summary(p)); }
    // Dates.
    const date = p.locator('.agri-modal-card input[type=date]');
    for (const d of [addDays(1), addDays(-4), addDays(-3), '']) {
      await date.fill(d); await pause(p, 300);
      show(`A15 date «${d}»`, [await date.inputValue(), await banner(p), await saveStyle(p), await p.locator('.agri-modal-card label').first().innerText()]);
    }
    await date.fill(addDays(1)); await pause(p, 300);
    await p.locator('.agri-modal-card button', { hasText: /^Hamısını seç$/ }).click(); await pause(p, 300);
    await saveBtn(p).click(); await pause(p, 300);
    show('A16 toast out of window', await bodyHas(p, /Davamiyyət yalnız[^\n]*/));
    // Empty-day save for today (Sahib).
    await date.fill(iso(today)); await pause(p, 300);
    await p.locator('.agri-modal-card button', { hasText: /^Təmizlə$/ }).click(); await pause(p, 300);
    // A date change resets the staff / günəmuzd draft (onDate), so the row added above is gone: add one and delete it.
    await p.locator('.agri-modal-card button', { hasText: /Kateqoriya əlavə et/ }).click(); await pause(p, 300);
    show('A16b rows before delete', await p.locator('.agri-modal-card button[title="Sətri sil"]').count());
    await p.locator('.agri-modal-card button[title="Sətri sil"]').click(); await pause(p, 300);
    show('A16c rows after delete', await p.locator('.agri-modal-card button[title="Sətri sil"]').count());
    await saveBtn(p).click(); await pause(p, 500);
    show('A17 after empty save: open / toast', [Boolean(await modal(p)), await bodyHas(p, /Boş gün yazıldı[^\n]*/)]);
    show('A18 today card', (await sheet(p))?.slice(2, 6));
    await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).click(); await pause(p);
    show('A19 reopen today: banner / save', [await banner(p), await saveStyle(p)]);
    await p.locator('.agri-modal-card input[placeholder^="qeyd"]').fill('test'); await pause(p, 300);
    show('A20 note typed: banner / save', [await banner(p), await saveStyle(p)]);
    await p.locator('.agri-modal-card input[placeholder^="qeyd"]').fill(''); await pause(p, 300);
    show('A21 note cleared: banner / save', [await banner(p), await saveStyle(p)]);
    // Past date in the window as Sahib: auto-approved.
    await date.fill(addDays(-2)); await pause(p, 300);
    await q.focus(); await p.locator('.agri-modal-card .agri-row').first().click(); await pause(p, 300);
    await p.locator('.agri-modal-card button', { hasText: /^Bağla$/ }).click(); await pause(p, 200);
    await saveBtn(p).click(); await pause(p, 500);
    show('A22 past save toast', await bodyHas(p, /Davamiyyət yadda saxlandı[^\n]*/));
    await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).click(); await pause(p);
    await date.fill(addDays(-2)); await pause(p, 300);
    show('A23 past record banner', await banner(p));
    await p.locator('.agri-modal-card button', { hasText: /^Ləğv et$/ }).click(); await pause(p, 300);
    show('A24 sheet after saves', (await sheet(p))?.slice(2, 40));
    // Farm switch: «Bütün bağlar» shows the farm select.
    await protoFarm(p, 'Bütün bağlar');
    if (!(await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).count())) await openTab(p);
    await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).click(); await pause(p);
    const fsel = p.locator('.agri-modal-card select').first();
    show('A25 all farms: farm select', await fsel.evaluate((s) => [s.value, [...s.options].map((o) => o.text)]).catch(() => 'none'));
    await fsel.selectOption({ label: 'QA-SEZON' }).catch(() => {}); await pause(p, 300);
    show('A26 QA-SEZON: staff count / cat options', [await p.locator('.agri-modal-card label').first().innerText()]);
    await p.locator('.agri-modal-card button', { hasText: /^Ləğv et$/ }).click(); await pause(p, 300);
    show('A27 all farms sheet', (await sheet(p))?.slice(2, 30));
    await p.context().close();
  } else {
    for (const email of (process.argv[4] ? [process.argv[4]] : ['qa-operator@qa.az', 'qa-aqronom@qa.az', 'qa-baxis@qa.az', 'qa-muhasib@qa.az'])) {
      const p = await protoAs(email);
      const navs = await p.locator('.agri-nav').allInnerTexts();
      show(`R ${email} nav has Sahə işləri`, navs.some((n) => n.includes('Sahə işləri')));
      if (!navs.some((n) => n.includes('Sahə işləri'))) { await p.context().close(); continue; }
      await openTab(p);
      show(`R ${email} today card`, (await sheet(p))?.slice(2, 6));
      await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).click(); await pause(p);
      const date = p.locator('.agri-modal-card input[type=date]');
      await date.fill(addDays(-1)); await pause(p, 300);
      await p.locator('.agri-modal-card button', { hasText: /^Hamısını seç$/ }).click(); await pause(p, 300);
      await saveBtn(p).click(); await pause(p, 600);
      show(`R ${email} save toast`, await bodyHas(p, /(Keçmiş günə yazıldı|Rolunuz bu modulda|Davamiyyət yadda)[^\n]*/));
      if (email === 'qa-operator@qa.az') {
        show('R operator badge', await bodyHas(p, /\d+ təsdiq gözləyir/));
        await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).click(); await pause(p);
        await p.locator('.agri-modal-card input[type=date]').fill(addDays(-1)); await pause(p, 300);
        show('R operator pending banner', [await banner(p), await p.locator('.agri-modal-card button', { hasText: /^Təsdiqlə$/ }).count()]);
        // Same tab (no reseed): log in as Sahib and approve.
        await p.reload(); await pause(p, 800); await login(p, 'sahib@agroshefa.az');
        show('R relogin user', await bodyHas(p, /Elçin Şəfa|QA-S Operator Vüsal/));
        await openTab(p);
        show('R sahib badge on f1', await bodyHas(p, /\d+ təsdiq gözləyir/));
        // The operator's record went to the operator's own farm (QA-SEZON); the badge counts the active farm only.
        await protoFarm(p, 'QA-SEZON');
        if (!(await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).count())) await openTab(p);
        show('R sahib badge on QA-SEZON', await bodyHas(p, /\d+ təsdiq gözləyir/));
        await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).click(); await pause(p);
        await p.locator('.agri-modal-card input[type=date]').fill(addDays(-1)); await pause(p, 300);
        show('R sahib pending banner', await banner(p));
        await p.locator('.agri-modal-card button', { hasText: /^Təsdiqlə$/ }).click(); await pause(p, 500);
        show('R sahib after approve: banner / toast / open', [await banner(p), await bodyHas(p, /Davamiyyət təsdiqləndi\./), Boolean(await modal(p))]);
      }
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
