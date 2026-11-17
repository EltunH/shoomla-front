// S3 IM4 own live run on the app (MSW mock): the «Sahə işləri» header «İmport» and the journal import `fwj`, with the
// inputs of fwj-proto.mjs (`rules`, `save`) so out/im4-app-{width}.txt compares line by line with
// out/fwj-proto-{rules,save,empty}-{width}-sahib.txt. Quba Bağı is locked through 30.06.2026 via the mock API (the
// prototype run sets the same lock in memory). Expected differences (owner answers, docs/questions/import-im.md): no
// YENİLƏMƏ / BAZA, counts «N yeni · N dəyişiksiz (ötürülür) · N xəta», «Yaz» at 0 with any XƏTA row, the info note,
// toast «İmport: N yeni, N ötürüldü» (Q160 b); strict numbers, whole head count (Q163 b); unknown / ambiguous kvartal
// XƏTA (Q173 a, Q174 a); Scouting accepted (Q175 a); the task's own unit (Q176 a); stored duplicates of the orchard
// only, cancelled aside (Q177 a); «31.02» / «31.09» XƏTA (Q178 a); the orchard's term (Q179 a); no button for view roles
// and in «Bütün bağlar» (Q161 b, Q162 a); Escape / outside click close (OQ-18 / OQ-24). The app seed differs from the
// owner data: its stored duplicate is Sİ-001 (01.10.2026 Budama Şaftalı bağı · 1-ci kvartal 10), Quba has one Şaftalı
// kvartal, no «Parsinka basdırma» task.
// Usage: node scripts/parity/s3-im/im4-app.mjs [width]   (dev server on :5173; writes out/im4-app-{width}.txt after the
// browser closes, the template bytes held in memory)
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const lines = [];
const show = (tag, v) => lines.push(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const API = 'http://localhost:3000/v1';

const headBtns = (p) =>
  p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(İmport|İxrac|Yeni iş qeydi)$/.test(b.innerText.trim())).map((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return `${e.innerText.trim()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${c.borderTopColor} ${c.color} ${c.fontSize} ${c.fontWeight} ${c.padding} title=${e.title}`; }));
const card = (p) =>
  p.evaluate(() => {
    const c = document.querySelector('[role="dialog"]');
    if (!c) return null;
    const r = c.getBoundingClientRect();
    return { box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean) };
  });
const saveBtn = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[role="dialog"] button')].filter((b) => /^Yaz — /.test(b.innerText.trim())).map((b) => { const c = getComputedStyle(b); return `${b.innerText.trim()} ${c.backgroundColor} ${c.cursor} disabled=${b.disabled}`; })[0] ?? null);
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[role="status"], [role="alert"]')].filter((e) => !e.closest('[role="dialog"]')).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
const preview = (p) =>
  p.evaluate(() => {
    const c = document.querySelector('[role="dialog"]');
    if (!c) return null;
    const list = c.querySelector('ul[aria-label="Önizləmə"]');
    const counts = [...c.querySelectorAll('span')].find((s) => / yeni · /.test(s.innerText))?.innerText.trim();
    const rows = list ? [...list.children].map((li) => li.innerText.replace(/\s+/g, ' ').trim()) : [];
    return { counts, rows, shown: rows.length };
  });
const mapping = (p) =>
  p.evaluate(() => {
    const c = document.querySelector('[role="dialog"]');
    const sels = c ? [...c.querySelectorAll('select')] : [];
    if (!sels.length) return null;
    return sels.map((s) => `${s.labels[0]?.innerText.trim() ?? ''} = ${s.options[s.selectedIndex]?.text}`).concat([`options: ${[...sels[0].options].map((o) => o.text).join(' | ')}`]);
  });
const info = (p) => p.evaluate(() => [...document.querySelectorAll('[role="dialog"] p span')].map((s) => s.innerText.trim()).find((t) => t.startsWith('Hər sətir')) ?? null);
const settle = (p) => p.waitForTimeout(1300);
const openImp = async (p) => { await p.getByRole('button', { name: 'İmport', exact: true }).click(); await p.waitForTimeout(500); };
const paste = async (p, text) => { await p.locator('[role="dialog"] textarea').fill(text); await settle(p); };
const closeImp = async (p) => { await p.locator('[role="dialog"]').getByRole('button', { name: 'Bağla' }).click(); await p.waitForTimeout(300); };
const headerSwitch = (p) => p.locator('[role="dialog"]').getByRole('switch', { name: 'İlk sətir başlıqdır' });
const pickFarm = async (p, name) => {
  await p.locator('header button').filter({ hasText: /Bağı|Bütün bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(900);
};

const HEAD = 'Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd';
// fwj-proto.mjs `rules`, line for line (owner data duplicate Sİ-074 = 19.10.2026 Budama Alma 1 qty 15).
const RULES = [
  HEAD,
  '20.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;Daimi briqada;3;12;köhnə dəftərdən köçürülüb',
  '21.08.2026;Dərmanlama;3-cü kvartal;Həmyəlidən gələnlər;4;6;',
  '2026-08-22;Budama;alma bağı · 1-ci kvartal;;;;',
  '5/8/2026;Suvarma;Alma bağı · 9-cu kvartal;Daimi briqada;2;2,5;test qeyd',
  '01-08-2026;Budama;;;;;',
  '32.08.2026;Budama;;;;;',
  '31.02.2026;Budama;;;;;',
  '13.13.2026;Budama;;;;;',
  '15.06.1999;Budama;;;;;',
  '15.06.2026;Budama;;;;;',
  '30.06.2026;Budama;;;;;',
  '01.07.2026;Budama;;;;;',
  '20.08.2026;Budama;;Daimi briqada;abc;;',
  '20.08.2026;Budama;;;;-5;',
  '20.08.2026;Budama;;;;5kq;',
  '20.08.2026;B;;;;;',
  '20.08.2026;;;;;;',
  '20.08.2026;Kəsmə;;;;;',
  '23.08.2026;budama;;;;;',
  '20.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;Daimi briqada;3;12;köhnə dəftərdən köçürülüb',
  '19.10.2026;Budama;Alma bağı · 1-ci kvartal;;;15;',
  '19.10.2026;Budama;Alma bağı · 1-ci kvartal;;;16;',
  ';Budama;;;;;',
  '24.08.2026;Budama;;;0;0;',
  '25.08.2026;Budama;;Daimi briqada;2.5;1 000;',
  '19.10.2026;Budama;Alma bağı · 1-ci kvartal;;;15.0;',
  '26.08.2026;Scouting;;;;;baxıldı',
  '2026-8-27;Budama;;;;;',
  '27.08.26;Budama;;;;;',
  '31.09.2026;Budama;;;;;',
  '28.08.2026;Budama;;;;;',
  '28.08.2026;Budama;;;;;',
  // App-only rows: the seed's stored duplicate and its in-file repeat, an ambiguous label, a whole head count.
  '01.10.2026;Budama;Şaftalı bağı · 1-ci kvartal;;;10;',
  '01.10.2026;Budama;Şaftalı bağı · 1-ci kvartal;;;10,0;',
  '21.08.2026;Budama;1-ci kvartal;;;5;',
  '25.08.2026;Budama;;Daimi briqada;2;1 000;',
].join('\n');
// fwj-proto.mjs `save` with the rows that are XƏTA under the owner answers made valid on the app seed (Q160 b blocks
// the whole write otherwise): «Alma bağı · 9-cu kvartal» → 3-cü, «Şaftalı bağı · 2-ci kvartal» → 1-ci (Quba has one
// Şaftalı kvartal), «Parsinka basdırma» → Budama, the «Kəsmə» row left out, the stored duplicate = Sİ-001.
const SAVE = [
  HEAD,
  '20.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;Daimi briqada;3;12;köhnə dəftərdən köçürülüb',
  '21.08.2026;Dərmanlama;3-cü kvartal;Həmyəlidən gələnlər;4;6;',
  '2026-08-22;Budama;alma bağı · 1-ci kvartal;;;;',
  '5/8/2026;Suvarma;Alma bağı · 3-cü kvartal;Daimi briqada;2;2,5;test qeyd',
  '26.08.2026;Məhsul yığımı;Şaftalı bağı · 1-ci kvartal;;;50;',
  '27.08.2026;Budama;;;;0;yalnız qeyd',
  '01.10.2026;Budama;Şaftalı bağı · 1-ci kvartal;;;10;',
];

try {
  const p = await openApp(browser, '/field-work', width, 900, 'sahib@shoomla.az');
  let token = '';
  p.on('request', (r) => { const a = r.headers().authorization; if (a) token = a; });
  await p.getByRole('button', { name: 'İmport', exact: true }).waitFor();
  await p.waitForTimeout(600);
  show('H1 header buttons', await headBtns(p));
  await p.getByRole('button', { name: 'Davamiyyət tabeli', exact: true }).click(); await p.waitForTimeout(600);
  show('H2 header on Davamiyyət tabeli', await headBtns(p));
  await openImp(p);
  show('H3 modal from Davamiyyət', (await card(p))?.text.slice(0, 1));
  await closeImp(p);
  await p.getByRole('button', { name: 'Jurnal', exact: true }).click(); await p.waitForTimeout(600);

  await openImp(p);
  show('E1 empty modal', await card(p));
  show('E1b save at rest', await saveBtn(p));
  const dl = p.waitForEvent('download', { timeout: 5000 }).catch(() => null);
  await p.locator('[role="dialog"]').getByRole('button', { name: 'Nümunə şablon (CSV)' }).click();
  const d = await dl;
  if (d) { const buf = readFileSync(await d.path()); show('E2 template', { name: d.suggestedFilename(), bom: buf[0] === 0xef, text: buf.toString('utf8').replace(/^﻿/, '') }); } else show('E2 template', 'no download');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  show('E3 Escape closes (OQ-18)', !(await card(p)));

  // Quba Bağı locked through 30.06.2026, as the prototype run.
  const settings = await p.evaluate(async ([api, t]) => (await fetch(`${api}/farm-settings?farmId=f1`, { headers: { Authorization: t } })).json(), [API, token]);
  const put = await p.evaluate(async ([api, t, updatedAt]) => { const r = await fetch(`${api}/farm-settings/lock-date`, { method: 'PUT', headers: { Authorization: t, 'Content-Type': 'application/json' }, body: JSON.stringify({ farmId: 'f1', lockDate: '2026-06-30', updatedAt }) }); return r.status; }, [API, token, settings?.data?.updatedAt ?? settings?.updatedAt]);
  show('L0 lock put 2026-06-30', put);

  await openImp(p);
  await paste(p, RULES);
  show('R1 mapping', await mapping(p));
  show('R2 preview', await preview(p));
  show('R3 save button', await saveBtn(p));
  show('R4 info', await info(p));
  show('R5 card box', (await card(p))?.box);
  await headerSwitch(p).click(); await settle(p);
  show('R6 header off mapping', await mapping(p));
  show('R6 header off preview head', (await preview(p))?.rows.slice(0, 3));
  await closeImp(p);

  await openImp(p);
  await paste(p, SAVE.join('\n'));
  show('S1 preview', await preview(p));
  show('S1b save', await saveBtn(p));
  const writes = [];
  p.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/v1/imports/work-entries') && r.postData()?.includes('"dryRun":false')) writes.push(r.url()); });
  await p.locator('[role="dialog"]').getByRole('button', { name: /^Yaz — / }).dblclick(); await p.waitForTimeout(1200);
  show('S2 toasts / modal closed', [await toasts(p), !(await card(p))]);
  show('S3 writes', writes.length);
  // The default range (last month) hides August: clear the filters, then search the new numbers.
  const clear = p.getByRole('button', { name: /^Təmizlə/ });
  if (await clear.count()) { await clear.first().click(); await p.waitForTimeout(600); }
  await p.locator('main input[placeholder^="axtar: sənəd"]').fill('Sİ-03');
  await p.waitForTimeout(800);
  show('S5 journal rows Sİ-03*', await p.evaluate(() => [...document.querySelectorAll('main tbody tr')].filter((r) => r.offsetParent).map((r) => r.innerText.replace(/\s+/g, ' ').trim()).slice(0, 12)));
  show('S6 journal count', await p.getByText(/\d+ \/ \d+ qeyd/).first().innerText().catch(() => '?'));
  await openImp(p);
  await paste(p, SAVE.concat(['27.08.2026;Budama;;;;;']).join('\n'));
  show('S7 same file again', await preview(p));
  show('S7b save', await saveBtn(p));
  await closeImp(p);

  if (width >= 820) {
    await pickFarm(p, 'Şamaxı Bağı');
    await openImp(p);
    await paste(p, 'Tarix;İş növü;Parsel;Fakt\n20.08.2026;Budama;Üzüm bağı · 1-ci parsel;5\n20.08.2026;Budama;2-ci parsel;5\n20.08.2026;Budama;Üzüm bağı · 1-ci kvartal;5');
    show('T1 Şamaxı (Parsel) mapping', await mapping(p));
    show('T2 Şamaxı preview', await preview(p));
    show('T3 Şamaxı info', await info(p));
    await closeImp(p);
  }
  await p.context().close();

  for (const email of ['operator@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az']) {
    const q = await openApp(browser, '/field-work', width, 900, email);
    await q.getByRole('button', { name: 'İxrac', exact: true }).waitFor();
    await q.waitForTimeout(600);
    show(`O ${email} header`, await headBtns(q));
    await q.context().close();
  }
  if (width >= 820) {
    const q = await openApp(browser, '/field-work', width, 900, 'teskilat@shoomla.az');
    await q.getByRole('button', { name: 'İxrac', exact: true }).waitFor();
    await pickFarm(q, 'Bütün bağlar');
    show('A1 header Bütün bağlar (teskilat)', await headBtns(q));
    await q.context().close();
  }
} finally {
  await browser.close();
  writeFileSync(new URL(`./out/im4-app-${width}.txt`, import.meta.url), `${lines.join('\n')}\n`);
}
