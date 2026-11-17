// IM4 inventory draft (audit FW-14 import part, `fwj`): the «Sahə işləri» header «İmport» and the shared import modal
// as `fwj` uses it, on the prototype with the owner data. Map: wiki/prototype/Field Work Journal Logic.md §7,
// Registry Import Logic.md §3. The period lock is set in memory (cfgLockByFarm: Quba Bağı f1 30.06.2026, QA-SEZON
// 30.09.2026) unless `nolock`. Writes stay in this browser context only (the owner file is never changed).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-im/fwj-proto.mjs <scenario> [width] [role] [farm] [nolock|lock]
//   [dbl|again]
//   scenario: empty (header, empty modal, template, Escape, outside click) | rules (the edge paste, no save) |
//   save / saveone (a paste, then «Yaz» (dbl: a double click; again: the same file once more after the save), toast,
//   stored records, journal rows, audit) | cancelled (duplicates of a cancelled entry and of one with another crew) |
//   many (70 rows) | tab (Excel paste, header on / off) | template (the prototype's own template header, English headers)
import { readFileSync } from 'node:fs';
import { chromium, openFin, show, toasts, finFarm, modal } from '../fin-a/lib.mjs';

const scenario = process.argv[2] ?? 'empty';
const width = Number(process.argv[3] ?? 1280);
const role = process.argv[4] ?? 'sahib';
const farm = process.argv[5] ?? 'Quba Bağı';
const nolock = process.argv[6] === 'nolock';
const EMAIL = {
  sahib: 'sahib@agroshefa.az',
  operator: 'resad@agroshefa.az',
  aqronom: 'aqronom@agroshefa.az',
  baxis: 'qa-baxis@qa.az',
  muhasib: 'test@agroshefa.az',
};
const mutate = nolock ? undefined : (u) => { u.cfgLockByFarm = { ...(u.cfgLockByFarm ?? {}), f1: '2026-06-30', uf1792578915586: '2026-09-30' }; };
const browser = await chromium.launch();
const p = await openFin(browser, width, { email: EMAIL[role], noNav: true, mutate });
try { await finFarm(p, farm); show('farm', farm); } catch { show('farm', `could not pick ${farm}`); }
if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
const nav = p.locator('.agri-nav', { hasText: 'Sahə işləri' });
if (!(await nav.count())) { show('nav', `Sahə işləri absent for ${role}`); await browser.close(); process.exit(0); }
await nav.click();
await p.waitForTimeout(900);

const stored = () => p.evaluate(() => {
  const u = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
  return { n: (u.fwList || []).length, imp: (u.fwList || []).filter((e) => e && e.imp), audit: (u.userAudit || []).slice(0, 2) };
});
const headerButtons = () => p.evaluate(() => {
  const imp = [...document.querySelectorAll('button')].find((b) => b.offsetParent && b.innerText.trim() === 'İmport');
  if (!imp) return 'no İmport';
  return [...imp.parentElement.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} title=${b.title}`; });
});
const preview = () => p.evaluate(() => {
  const head = [...document.querySelectorAll('span')].find((s) => s.offsetParent && s.innerText.trim() === 'ÖNİZLƏMƏ');
  if (!head) return null;
  const list = head.parentElement.nextElementSibling;
  return { counts: head.nextElementSibling?.innerText.trim(), rows: [...list.children].map((r) => r.innerText.replace(/\s+/g, ' ').trim()), shown: list.children.length };
});
const mapping = () => p.evaluate(() => {
  const cap = [...document.querySelectorAll('div')].find((d) => d.offsetParent && d.innerText.trim().startsWith('SÜTUN UYĞUNLAŞDIRMA') && d.children.length === 0);
  if (!cap) return null;
  return [...cap.nextElementSibling.children].map((r) => { const s = r.querySelector('select'); return `${r.innerText.split('\n')[0].trim()} = ${s.options[s.selectedIndex]?.text}`; }).concat([`options: ${[...cap.nextElementSibling.querySelector('select').options].map((o) => o.text).join(' | ')}`]);
});
const saveBtn = () => p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Yaz — /.test(x.innerText.trim())); if (!b) return null; const c = getComputedStyle(b); return `${b.innerText.trim()} ${c.backgroundColor} ${c.cursor}`; });
const open = async () => { await p.locator('button', { hasText: /^İmport$/ }).first().click(); await p.waitForTimeout(500); };
const paste = async (text) => { await p.locator('textarea').last().fill(text); await p.waitForTimeout(500); };
const cardBox = () => p.evaluate(() => { const c = document.querySelector('.agri-modal-card'); if (!c || !c.offsetParent) return null; const r = c.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; });
const info = () => p.evaluate(() => [...document.querySelectorAll('.agri-modal-card span')].map((s) => s.innerText.trim()).find((t) => t.startsWith('Hər sətir') || t.startsWith('Dublikat')) ?? null);

show('H1 header buttons', await headerButtons());
const before = await stored();
show('H2 stored before', { n: before.n, imp: before.imp.length });
if (!(await p.locator('button', { hasText: /^İmport$/ }).count())) { await browser.close(); process.exit(0); }
await open();

const HEAD = 'Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd';
if (scenario === 'empty') {
  show('E1 modal', await modal(p));
  show('E1 card box', await cardBox());
  const dl = p.waitForEvent('download', { timeout: 5000 }).catch(() => null);
  await p.locator('button', { hasText: 'Nümunə şablon (CSV)' }).click();
  const d = await dl;
  if (d) { const raw = readFileSync(await d.path()); show('E2 template', { name: d.suggestedFilename(), bom: raw[0] === 0xef, text: raw.toString('utf8').replace(/^﻿/, '') }); } else show('E2 template', 'no download');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  show('E3 Escape keeps modal', Boolean(await cardBox()));
  await p.mouse.click(5, 450); await p.waitForTimeout(300);
  show('E4 outside click keeps modal', Boolean(await cardBox()));
  show('E5 save at rest', await saveBtn());
  await p.locator('button', { hasText: /^Yaz — / }).click(); await p.waitForTimeout(300);
  show('E6 save with 0 rows: toasts / open', [await toasts(p), Boolean(await cardBox())]);
  await p.getByRole('button', { name: 'Bağla', exact: true }).click(); await p.waitForTimeout(300);
  show('E7 Bağla closes', !(await cardBox()));
}
if (scenario === 'rules') {
  const rows = [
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
  ];
  await paste(rows.join('\n'));
  show('R1 mapping', await mapping());
  show('R2 preview', await preview());
  show('R3 save button', await saveBtn());
  show('R4 info', await info());
  show('R5 card box', await cardBox());
  // The header switch off: line 1 is a body row (a date error), mapping by position.
  await p.locator('button', { hasText: 'İlk sətir başlıqdır' }).click(); await p.waitForTimeout(400);
  show('R6 header off mapping', await mapping());
  show('R6 header off preview head', (await preview())?.rows.slice(0, 3));
}
if (scenario === 'save' || scenario === 'saveone') {
  const rows = scenario === 'saveone' ? [HEAD, '20.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;Daimi briqada;3;12;köhnə dəftərdən köçürülüb'] : [
    HEAD,
    '20.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;Daimi briqada;3;12;köhnə dəftərdən köçürülüb',
    '21.08.2026;Dərmanlama;3-cü kvartal;Həmyəlidən gələnlər;4;6;',
    '2026-08-22;Budama;alma bağı · 1-ci kvartal;;;;',
    '5/8/2026;Suvarma;Alma bağı · 9-cu kvartal;Daimi briqada;2;2,5;test qeyd',
    '26.08.2026;Məhsul yığımı;Şaftalı bağı · 2-ci kvartal;;;50;',
    '27.08.2026;Parsinka basdırma;;;;0;yalnız qeyd',
    '20.08.2026;Kəsmə;;;;;',
    '19.10.2026;Budama;Alma bağı · 1-ci kvartal;;;15;',
  ];
  await paste(rows.join('\n'));
  show('S1 preview', await preview());
  const dbl = process.argv[7] === 'dbl';
  if (dbl) await p.locator('button', { hasText: /^Yaz — / }).dblclick(); else await p.locator('button', { hasText: /^Yaz — / }).click();
  await p.waitForTimeout(500);
  show('S2 toasts / modal open', [await toasts(p), Boolean(await cardBox())]);
  const after = await stored();
  show('S3 stored after', { n: after.n, impNew: after.imp.length - before.imp.length });
  show('S3 records', after.imp.slice(before.imp.length));
  show('S4 audit top', after.audit);
  // Journal rows of the new doc numbers (the default range hides August: clear the filters first).
  const clear = p.getByText('Təmizlə', { exact: true });
  if (await clear.count()) { await clear.first().click(); await p.waitForTimeout(400); }
  await p.locator('input[placeholder="axtar: sənəd №, iş, kvartal, briqada…"]').fill('Sİ-09');
  await p.waitForTimeout(500);
  show('S5 journal rows Sİ-09*', await p.evaluate(() => [...document.querySelectorAll('tbody tr')].filter((r) => r.offsetParent).map((r) => r.innerText.replace(/\s+/g, ' ').trim()).slice(0, 12)));
  show('S6 journal count', await p.getByText(/\d+ \/ \d+ qeyd/).first().innerText().catch(() => '?'));
  if (process.argv[7] === 'again') {
    // The same file again after the save: the rows now match stored entries.
    await open();
    await paste(rows.concat(['27.08.2026;Budama;;;;;']).join('\n'));
    show('S7 same file again', await preview());
  }
}
if (scenario === 'cancelled') {
  // Sİ-071 is a cancelled «Ot biçini» on Alma 1 at 14.10.2026 (no actualQty); the crew / note differ from Sİ-074.
  await paste([HEAD, '14.10.2026;Ot biçini;Alma bağı · 1-ci kvartal;;;;', '19.10.2026;Budama;Alma bağı · 1-ci kvartal;Başqa briqada;9;15;başqa qeyd'].join('\n'));
  show('C1 preview', await preview());
}
if (scenario === 'many') {
  const rows = [HEAD];
  for (let i = 0; i < 70; i += 1) rows.push(`${String((i % 28) + 1).padStart(2, '0')}.${i < 28 ? '07' : i < 56 ? '08' : '09'}.2026;Budama;;;;${i + 1};`);
  rows.splice(65, 0, '20.08.2026;Kəsmə;;;;;');
  await paste(rows.join('\n'));
  const pv = await preview();
  show('M1 counts / shown', [pv?.counts, pv?.shown, pv?.rows.at(-1)]);
  show('M2 save button', await saveBtn());
  show('M3 card box', await cardBox());
}
if (scenario === 'tab') {
  await paste('20.08.2026\tOt biçini\tAlma bağı · 2-ci kvartal\tDaimi briqada\t3\t12\tqeyd\n21.08.2026\tBudama\t\t\t\t\t');
  show('T1 header on: preview', await preview());
  await p.locator('button', { hasText: 'İlk sətir başlıqdır' }).click(); await p.waitForTimeout(400);
  show('T2 header off mapping', await mapping());
  show('T2 header off preview', await preview());
}
if (scenario === 'template') {
  await paste('Tarix;İş növü;Kvartal;Briqada/kateqoriya;İşçi sayı;Fakt (kəmiyyət);Qeyd\n20.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;Daimi briqada;3;12;qeyd\n20.08.2026;Budama;;;x;y;');
  show('P1 mapping', await mapping());
  show('P2 preview', await preview());
  await paste('Date,Task,Block,Count,Qty\n2026-08-20,Budama,Alma bağı · 1-ci kvartal,2,3');
  show('P3 english comma mapping', await mapping());
  show('P3 preview', await preview());
}
await browser.close();
