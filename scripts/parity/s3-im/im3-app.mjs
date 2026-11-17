// S3 IM3 own live run on the app (MSW mock): the materials header «İmport» and the opening stock import `anb`, the same
// H / R / S / M / O / A sequence and tags as anb-proto.mjs, so out/im3-app-{width}.txt compares line by line with
// out/anb-proto-{width}.txt (+ anb-proto-1280-roles.txt). Expected differences (owner answers, docs/questions/
// import-im.md): no YENİLƏMƏ / BAZA, counts «N yeni · N dəyişiksiz (ötürülür) · N xəta», «Yaz» at 0 with any XƏTA row,
// the info note's last sentences, toast «İmport: N yeni, N ötürüldü» (Q160 b); «12abc» is XƏTA (Q163 b); no button for read roles and
// in «Bütün bağlar» (Q161 b, Q162 a); Escape / outside click close (OQ-18 / OQ-24); the batch is its own location line
// «Quba Bağı anbarı» with no date, first (Q171 a, Q40); the app catalogue (no «Test derman», «əlcək»: «Topaz 100 EC»,
// «KARBAMİD» stand in).
// Usage: node scripts/parity/s3-im/im3-app.mjs [width]   (dev server on :5173; writes out/im3-app-{width}.txt after the
// browser closes, the template bytes held in memory)
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const lines = [];
const show = (tag, v) => lines.push(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

const headBtns = (p) =>
  p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(İmport|İxrac|Alış|Yeni tara qəbzi)$/.test(b.innerText.trim())).map((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return [e.innerText.trim(), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.borderTopColor, c.color, c.fontSize, c.fontWeight, c.padding, e.title]; }));
const card = (p) =>
  p.evaluate(() => {
    const c = document.querySelector('[role="dialog"]');
    if (!c) return null;
    const r = c.getBoundingClientRect();
    const ov = [...document.querySelectorAll('div')].find((d) => getComputedStyle(d).position === 'fixed' && getComputedStyle(d).backgroundColor.startsWith('rgba(15, 23, 42'));
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, at: `${Math.round(r.x)},${Math.round(r.y)}`, ovBg: ov ? getComputedStyle(ov).backgroundColor : null, z: ov ? getComputedStyle(ov).zIndex : null, text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean) };
  });
const saveBtn = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[role="dialog"] button')].filter((b) => /^Yaz — /.test(b.innerText.trim())).map((b) => { const c = getComputedStyle(b); return [b.innerText.trim(), c.backgroundColor, c.cursor, b.disabled]; }));
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[role="status"], [role="alert"]')].map((e) => e.innerText.trim()).filter(Boolean));
const preview = (p) =>
  p.evaluate(() => {
    const c = document.querySelector('[role="dialog"]');
    if (!c) return null;
    const list = c.querySelector('ul[aria-label="Önizləmə"]');
    const rows = list ? [...list.children].map((li) => [...li.children].map((s) => s.innerText).join(' ')) : [];
    const sels = [...c.querySelectorAll('select')].map((s) => [s.labels[0]?.innerText ?? '', s.value, [...s.options].map((o) => o.text)]);
    return { rows, sels };
  });
const settle = (p) => p.waitForTimeout(1300);
const openImp = async (p) => { await p.getByRole('button', { name: 'İmport', exact: true }).click(); await p.waitForTimeout(400); };
const paste = async (p, text) => { await p.locator('[role="dialog"] textarea').fill(text); await settle(p); };
const closeImp = async (p) => { await p.locator('[role="dialog"]').getByRole('button', { name: 'Bağla' }).click(); await p.waitForTimeout(300); };
const headerSwitch = (p) => p.locator('[role="dialog"]').getByRole('switch', { name: 'İlk sətir başlıqdır' });
/** The «Anbarda» group's material rows and, after `open`, their location lines. */
const stockGroup = (p) =>
  p.evaluate(() => {
    const h = [...document.querySelectorAll('main h2, main h3')].find((e) => e.innerText.trim() === 'Anbarda');
    const section = h?.closest('section');
    return section ? section.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null;
  });

const RULES = [
  'Material;Miqdar;Qiymət (₼/vahid);Qeyd',
  'Parsinka (stolba);10;7;köhnə dəftər',
  'parsinka (STOLBA);10;7;',
  'Parsinka (stolba);10,0;7.00;başqa qeyd',
  'Yoxdur;5;;',
  'Parsinka (stolba);0;1;',
  'Parsinka (stolba);;1;',
  'Parsinka (stolba);-3;;',
  'Parsinka (stolba);abc;;',
  'Anker;3,5;;',
  'Anker;3.5;;',
  'Tros;1 000;0,8;',
  'Tros;12abc;;',
  'Məftil;2;-1;',
  'Məftil;2;0;',
  ';5;;',
  'Topaz 100 EC;1.5;2,25;qeyd',
  'meftil;4;;',
  'Ting (alma);5;;',
  'QA-S Bel;1;;',
  'Gripler;1.000;;',
  'Gripler;1,234;;',
  'KARBAMİD;2;1;',
].join('\n');

try {
  const p = await openApp(browser, '/materials', width, 900, 'sahib@shoomla.az');
  await p.getByRole('button', { name: 'İmport', exact: true }).waitFor();
  show('H1 header Anbar', await headBtns(p));
  await p.getByRole('button', { name: 'Tara', exact: true }).click(); await p.waitForTimeout(600);
  show('H2 header Tara', await headBtns(p));
  await openImp(p);
  show('H3 modal from Tara', (await card(p))?.text.slice(0, 2));
  await closeImp(p);
  await p.getByRole('button', { name: 'Anbar', exact: true }).click(); await p.waitForTimeout(600);
  await openImp(p);
  show('H4 empty modal', await card(p));
  show('H4b save', await saveBtn(p));
  const dl = p.waitForEvent('download', { timeout: 5000 }).catch(() => null);
  await p.locator('[role="dialog"]').getByRole('button', { name: 'Nümunə şablon (CSV)' }).click();
  const d = await dl;
  if (d) { const buf = readFileSync(await d.path()); show('H5 template', { name: d.suggestedFilename(), bomHex: buf.subarray(0, 3).toString('hex'), text: buf.toString('utf8') }); } else show('H5 template', 'no download');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  show('H6 Escape closes (OQ-18)', !(await card(p)));

  await openImp(p);
  await paste(p, RULES);
  const c = await card(p);
  show('R1 card', { box: c.box, text: c.text.filter((t) => /ÖNİZLƏMƏ|yeni ·|Hər sətir|SÜTUN/.test(t)) });
  show('R2 preview', await preview(p));
  show('R3 save', await saveBtn(p));
  await headerSwitch(p).click(); await settle(p);
  const off = await preview(p);
  show('R4 header off', { first: off.rows.slice(0, 3), sels: off.sels.map((s) => [s[0], s[1], s[2].slice(0, 3)]) });
  await headerSwitch(p).click(); await settle(p);
  await p.locator('[role="dialog"] select').nth(2).selectOption('-1'); await settle(p);
  show('R5 price unmapped', (await preview(p)).rows.slice(0, 3));
  await paste(p, 'Qeyd\tMiqdar\tAd\tPrice\nx\t4\tAnker\t2\n\t2\tTros\t');
  show('R6 tab + other order', await preview(p));
  await paste(p, 'Material,Miqdar\n"Anker",2\nTros,"3,5"');
  show('R7 comma delimiter', await preview(p));
  await paste(p, 'Material;Miqdar\n');
  show('R8 header only', { text: (await card(p)).text.slice(-4), save: await saveBtn(p) });
  await paste(p, '   \n\n');
  show('R9 blank text', (await card(p)).text.slice(-4));
  await closeImp(p);

  // Q160 b: the prototype's S0 file has an XƏTA row («Yoxdur»), which blocks the write here; it is left out.
  await openImp(p);
  await paste(p, 'Material;Miqdar;Qiymət (₼/vahid);Qeyd\nParsinka (stolba);10;7;köhnə dəftər\nAnker;3,5;;');
  show('S0 preview', (await preview(p)).rows);
  show('S0b save', await saveBtn(p));
  const writes = [];
  p.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/v1/imports/stock') && r.postData()?.includes('"dryRun":false')) writes.push(r.url()); });
  await p.locator('[role="dialog"]').getByRole('button', { name: /^Yaz — / }).dblclick(); await p.waitForTimeout(1200);
  show('S1 toasts', await toasts(p));
  show('S2 modal closed', !(await card(p)));
  show('S3 writes', writes.length);
  for (const name of [/^Parsinka \(stolba\)/, /^Anker/]) {
    const section = p.locator('section').filter({ has: p.getByRole('heading', { name: 'Anbarda', exact: true }) });
    // A phone toast or the bottom bar can cover the row: the click is dispatched to the row button itself.
    await section.getByRole('button', { name }).first().dispatchEvent('click'); await p.waitForTimeout(300);
  }
  show('S6 Anbarda group', await stockGroup(p));
  const loc = await p.evaluate(() => { const e = [...document.querySelectorAll('main *')].find((x) => x.children.length === 0 && x.innerText?.trim() === 'Quba Bağı anbarı'); const r = e?.parentElement?.getBoundingClientRect(); const cs = e?.parentElement ? getComputedStyle(e.parentElement) : null; return e ? { row: e.parentElement.innerText.replace(/\n+/g, ' | '), box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, padding: cs.padding, bg: cs.backgroundColor } : null; });
  show('S7 location line', loc);
  await openImp(p);
  await paste(p, 'Material;Miqdar;Qiymət (₼/vahid);Qeyd\nParsinka (stolba);10;7;başqa\nAnker;3.5;0;\nAnker;3.5;1;\nParsinka (stolba);10;;');
  show('S8 again', (await preview(p)).rows);
  show('S8b save', await saveBtn(p));
  await closeImp(p);

  await openImp(p);
  const many = ['Material;Miqdar'];
  for (let i = 1; i <= 70; i++) many.push(i % 10 === 0 ? `Yoxdur ${i};1` : `Anker;${100 + i}`);
  await paste(p, many.join('\n'));
  const pv = await preview(p);
  show('M1 70 rows', { shown: pv.rows.length, first: pv.rows[0], last: pv.rows.at(-1), counts: (await card(p)).text.find((t) => /yeni ·/.test(t)) });
  show('M2 save', await saveBtn(p));
  await closeImp(p);
  await p.context().close();

  for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az', 'baxis@shoomla.az', 'operator@shoomla.az']) {
    const q = await openApp(browser, '/materials', width, 900, email);
    await q.getByRole('button', { name: 'İxrac', exact: true }).waitFor();
    await q.waitForTimeout(500);
    show(`O ${email} header`, await headBtns(q));
    await q.context().close();
  }
  if (width >= 820) {
    const q = await openApp(browser, '/materials', width, 900, 'teskilat@shoomla.az');
    await q.getByRole('button', { name: 'İxrac', exact: true }).waitFor();
    await q.locator('header button').filter({ hasText: /Bağı|Bütün bağlar/ }).first().click();
    await q.getByText('Bütün bağlar', { exact: true }).last().click();
    await q.waitForTimeout(900);
    show('A1 header Bütün bağlar (teskilat)', await headBtns(q));
    await q.context().close();
  }
} finally {
  await browser.close();
  writeFileSync(new URL(`./out/im3-app-${width}.txt`, import.meta.url), `${lines.join('\n')}\n`);
}
