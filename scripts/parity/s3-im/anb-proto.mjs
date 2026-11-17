// IM3 materials «İmport» of opening stock (`anb`, audit M-04) on the prototype with the owner's data.
// Maps: wiki/prototype/Materials Stock Logic.md §11, wiki/prototype/Registry Import Logic.md §3.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-im/anb-proto.mjs [width] [part]
//   part: head | rules | save | many | all | lock | roles | ting | file (default all = head rules save many all).
// Writes happen only in the throw-away browser context (the prototype's own localStorage of that tab).
import { readFileSync } from 'node:fs';
import { chromium, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'default';
const on = (x) => part === x || (part === 'default' && ['head', 'rules', 'save', 'many', 'all'].includes(x));
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

function seedOf(mutate) {
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  const out = {};
  for (const [k, v] of Object.entries(data)) {
    if (k === '_export') continue;
    const val = typeof v === 'string' ? JSON.parse(v) : v;
    if (k === 'agriUserData.v1' && mutate) mutate(val);
    out[k] = JSON.stringify(val);
  }
  return out;
}

async function login(email = 'sahib@agroshefa.az', mutate) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
  await context.addInitScript((seed) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, seedOf(mutate));
  const p = await context.newPage();
  p.on('dialog', async (d) => { console.log(`BROWSER ${d.type()}: ${d.message()}`); await d.dismiss(); });
  await p.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
  await p.locator('input').first().fill(email);
  await p.locator('input[type=password]').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}

async function setFarm(p, name) {
  if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(400); }
  await p.locator('button').filter({ has: p.locator('span', { hasText: /^(Quba Bağı|Şamaxı Bağı|Test|QA-Bağ|qa-bağ|QA-SEZON|QA-SEZON-2|Bütün bağlar)$/ }) }).first().click();
  await p.waitForTimeout(300);
  await p.locator('div.agri-row').filter({ has: p.locator('span', { hasText: new RegExp(`^${name}$`) }) }).first().click();
  await p.waitForTimeout(700);
  if (width < 960) { await p.keyboard.press('Escape'); await p.waitForTimeout(200); }
}

const headBtns = (p) =>
  p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^(İmport|İxrac|Alış|Yeni tara qəbzi)$/.test(b.innerText.trim())).map((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return [e.innerText.trim(), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.borderTopColor, c.color, c.fontSize, c.fontWeight, c.padding, e.title]; }));
const card = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.offsetParent).pop();
    if (!c) return null;
    const r = c.getBoundingClientRect();
    const ov = getComputedStyle(c.parentElement);
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, at: `${Math.round(r.x)},${Math.round(r.y)}`, kids: c.children.length, ovBg: ov.backgroundColor, z: ov.zIndex, text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean) };
  });
const saveBtn = (p) =>
  p.locator('.agri-modal-card button').evaluateAll((a) => a.filter((b) => /^Yaz — /.test(b.innerText.trim())).map((b) => { const c = getComputedStyle(b); return [b.innerText.trim(), c.backgroundColor, c.cursor]; }));
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.trim()).filter(Boolean));
const preview = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.offsetParent).pop();
    if (!c) return null;
    const rows = [...c.querySelectorAll('div')].filter((d) => d.style.padding === '7px 11px').map((d) => d.innerText.replace(/\n+/g, ' '));
    const sels = [...c.querySelectorAll('select')].map((s) => [s.closest('div').innerText.split('\n')[0], s.value, [...s.options].map((o) => o.text)]);
    return { rows, sels };
  });
const store = (p) => p.evaluate(() => { const u = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}'); return { imp: (u.userMaterials || []).filter((m) => m && m.imp), total: (u.userMaterials || []).length, audit: (u.userAudit || []).slice(0, 2) }; });
const openImp = async (p) => { await p.locator('button', { hasText: /^İmport$/ }).first().click(); await p.waitForTimeout(400); };
const paste = async (p, text) => { const ta = p.locator('.agri-modal-card textarea'); await ta.fill(text); await ta.dispatchEvent('change'); await p.waitForTimeout(400); };
const closeImp = async (p) => { await p.locator('.agri-modal-card button', { hasText: 'Bağla' }).click(); await p.waitForTimeout(300); };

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
  'Test derman;1.5;2,25;qeyd',
  'meftil;4;;',
  'Ting (alma);5;;',
  'QA-S Bel;1;;',
  'Gripler;1.000;;',
  'Gripler;1,234;;',
  'əlcək;2;1;',
].join('\n');

try {
  if (on('head') || on('rules') || on('save') || on('many')) {
    const p = await login();
    await protoNav(p, width, 'Materiallar & Anbar');
    if (on('head')) {
      show('H1 header Anbar', await headBtns(p));
      await p.getByRole('button', { name: /^Tara$/ }).first().click(); await p.waitForTimeout(500);
      show('H2 header Tara', await headBtns(p));
      await openImp(p);
      show('H3 modal from Tara', (await card(p))?.text.slice(0, 2));
      await closeImp(p);
      await p.getByRole('button', { name: /^Anbar$/ }).first().click(); await p.waitForTimeout(500);
      await openImp(p);
      show('H4 empty modal', await card(p));
      show('H4b save', await saveBtn(p));
      const dl = p.waitForEvent('download', { timeout: 5000 }).catch(() => null);
      await p.locator('.agri-modal-card button', { hasText: 'Nümunə şablon (CSV)' }).click();
      const d = await dl;
      if (d) { const path = await d.path(); const buf = readFileSync(path); show('H5 template', { name: d.suggestedFilename(), bomHex: buf.subarray(0, 3).toString('hex'), text: buf.toString('utf8') }); } else show('H5 template', 'no download');
      await p.keyboard.press('Escape'); await p.mouse.click(5, 5); await p.waitForTimeout(300);
      show('H6 Escape + outside click keeps open', !!(await card(p)));
      await closeImp(p);
      show('H7 Bağla closes', !(await card(p)));
    }
    if (on('rules')) {
      await openImp(p);
      await paste(p, RULES);
      const c = await card(p);
      show('R1 card', { box: c.box, kids: c.kids, text: c.text.filter((t) => /ÖNİZLƏMƏ|yeni ·|Hər sətir|SÜTUN/.test(t)) });
      show('R2 preview', await preview(p));
      show('R3 save', await saveBtn(p));
      // header off: the header line becomes row 1
      await p.locator('.agri-modal-card button', { hasText: 'İlk sətir başlıqdır' }).click(); await p.waitForTimeout(400);
      const off = await preview(p);
      show('R4 header off', { first: off.rows.slice(0, 3), sels: off.sels.map((s) => [s[0], s[1], s[2].slice(0, 3)]) });
      await p.locator('.agri-modal-card button', { hasText: 'İlk sətir başlıqdır' }).click(); await p.waitForTimeout(300);
      // manual mapping: price column to «— yoxdur»
      await p.locator('.agri-modal-card select').nth(2).selectOption('-1'); await p.waitForTimeout(400);
      show('R5 price unmapped', (await preview(p)).rows.slice(0, 3));
      // columns in another order, Excel tab paste, own header words
      await paste(p, 'Qeyd\tMiqdar\tAd\tPrice\nx\t4\tAnker\t2\n\t2\tTros\t');
      show('R6 tab + other order', await preview(p));
      await paste(p, 'Material,Miqdar\n"Anker",2\nTros,"3,5"');
      show('R7 comma delimiter', await preview(p));
      await paste(p, 'Material;Miqdar\n');
      show('R8 header only', { text: (await card(p)).text.slice(-4), save: await saveBtn(p) });
      await paste(p, '   \n\n');
      show('R9 blank text', (await card(p)).text.slice(-4));
      await closeImp(p);
    }
    if (on('save')) {
      const before = await store(p);
      await openImp(p);
      await paste(p, 'Material;Miqdar;Qiymət (₼/vahid);Qeyd\nParsinka (stolba);10;7;köhnə dəftər\nAnker;3,5;;\nYoxdur;1;;');
      show('S0 preview', (await preview(p)).rows);
      await p.locator('.agri-modal-card button', { hasText: /^Yaz — / }).dblclick(); await p.waitForTimeout(600);
      show('S1 toasts', await toasts(p));
      show('S2 modal closed', !(await card(p)));
      const after = await store(p);
      show('S3 stored imp rows', { before: before.imp.length, after: after.imp });
      show('S4 total userMaterials', [before.total, after.total]);
      show('S5 audit', after.audit[0]);
      const rows = await p.evaluate(() => [...document.querySelectorAll('.agri-view div.agri-row')].filter((d) => /Parsinka \(stolba\)|Anker/.test(d.innerText)).map((d) => d.innerText.replace(/\n+/g, ' | ')));
      show('S6 stock rows', rows);
      await p.locator('.agri-view div.agri-row').filter({ hasText: 'Anker' }).filter({ hasText: 'Sayım' }).first().click(); await p.waitForTimeout(400);
      await p.locator('.agri-view div.agri-row').filter({ hasText: 'Parsinka (stolba)' }).filter({ hasText: 'Sayım' }).first().click(); await p.waitForTimeout(400);
      show('S7 Anker locations', await p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.offsetParent && getComputedStyle(d).paddingLeft === '48px').map((d) => d.innerText.replace(/\n+/g, ' | '))));
      // the same file again: the imported rows are DƏYİŞİKSİZ
      await openImp(p);
      await paste(p, 'Material;Miqdar;Qiymət (₼/vahid);Qeyd\nParsinka (stolba);10;7;başqa\nAnker;3.5;0;\nAnker;3.5;1;\nParsinka (stolba);10;;');
      show('S8 again', await preview(p));
      show('S8b save', await saveBtn(p));
      await closeImp(p);
    }
    if (on('many')) {
      await openImp(p);
      const lines = ['Material;Miqdar'];
      for (let i = 1; i <= 70; i++) lines.push(i % 10 === 0 ? `Yoxdur ${i};1` : `Anker;${100 + i}`);
      await paste(p, lines.join('\n'));
      const pv = await preview(p);
      show('M1 70 rows', { shown: pv.rows.length, first: pv.rows[0], last: pv.rows.at(-1), counts: (await card(p)).text.find((t) => /yeni ·/.test(t)) });
      show('M2 save', await saveBtn(p));
      await closeImp(p);
    }
    await p.context().close();
  }
  if (on('all')) {
    const p = await login();
    await protoNav(p, width, 'Materiallar & Anbar');
    await setFarm(p, 'Bütün bağlar');
    show('A1 header Bütün bağlar', await headBtns(p));
    await openImp(p);
    await paste(p, 'Material;Miqdar\nParsinka (stolba);10\nAnker;2');
    show('A2 preview', await preview(p));
    show('A3 save', await saveBtn(p));
    await p.locator('.agri-modal-card button', { hasText: /^Yaz — / }).click(); await p.waitForTimeout(400);
    show('A4 click disabled save', { toasts: await toasts(p), open: !!(await card(p)) });
    await p.context().close();
  }
  if (on('lock')) {
    const p = await login('sahib@agroshefa.az', (u) => { u.cfgLockByFarm = { ...(u.cfgLockByFarm || {}), f1: '2099-01-01' }; });
    await protoNav(p, width, 'Materiallar & Anbar');
    await openImp(p);
    await paste(p, 'Material;Miqdar\nParsinka (stolba);10\nYoxdur;abc');
    show('L1 locked Quba', await preview(p));
    show('L2 save', await saveBtn(p));
    await p.context().close();
  }
  if (on('roles')) {
    for (const email of ['qa-baxis@qa.az', 'qa-operator@qa.az', 'qa-muhasib@qa.az', 'qa-aqronom@qa.az', 'kamran@agroshefa.az', 'test@agroshefa.az']) {
      const p = await login(email);
      const navs = await p.locator('.agri-nav').allInnerTexts();
      const has = navs.some((n) => n.includes('Materiallar'));
      show(`O ${email} nav materials`, has);
      if (!has) { await p.context().close(); continue; }
      await protoNav(p, width, 'Materiallar & Anbar');
      show(`O ${email} header`, await headBtns(p));
      if (await p.locator('button', { hasText: /^İmport$/ }).count()) {
        const before = await store(p);
        await openImp(p);
        const farmCat = await p.evaluate(() => document.body.innerText.match(/QA-SEZON|Quba Bağı|Şamaxı Bağı/)?.[0]);
        await paste(p, 'Material;Miqdar\nParsinka (stolba);10\nQA-S Bel;2');
        show(`O ${email} preview (${farmCat})`, await preview(p));
        await p.locator('.agri-modal-card button', { hasText: /^Yaz — / }).click(); await p.waitForTimeout(500);
        const after = await store(p);
        show(`O ${email} save`, { toasts: await toasts(p), open: !!(await card(p)), imp: [before.imp.length, after.imp.length], audit: after.audit[0] });
      }
      await p.context().close();
    }
  }
  if (on('ting')) {
    const p = await login();
    await protoNav(p, width, 'Materiallar & Anbar');
    await setFarm(p, 'QA-SEZON');
    await openImp(p);
    await paste(p, 'Material;Miqdar;Qiymət (₼/vahid)\nQA-S Ting Alma M9;5;2\nQA-S Bel;3;\nParsinka (stolba);1;1');
    show('T1 QA-SEZON preview', await preview(p));
    await p.locator('.agri-modal-card button', { hasText: /^Yaz — / }).click(); await p.waitForTimeout(500);
    show('T2 toasts', await toasts(p));
    show('T3 stored', (await store(p)).imp);
    await p.context().close();
  }
  if (on('file')) {
    const p = await login();
    await protoNav(p, width, 'Materiallar & Anbar');
    await openImp(p);
    const { writeFileSync, mkdirSync } = await import('node:fs');
    mkdirSync('scripts/parity/s3-im/out', { recursive: true });
    const f = 'scripts/parity/s3-im/out/anb-upload.csv';
    writeFileSync(f, '﻿Material;Miqdar;Qiymət (₼/vahid);Qeyd\r\nParsinka (stolba);4;7;fayl\r\nAnker;2;;\r\n');
    await p.locator('.agri-modal-card input[type=file]').setInputFiles(f); await p.waitForTimeout(600);
    show('F1 file with BOM + CRLF', await preview(p));
    show('F2 textarea', await p.locator('.agri-modal-card textarea').inputValue());
    await p.context().close();
  }
} finally {
  await browser.close();
}
