// S3 IM1a / IM1b inventory drafts: the Registry header «İmport» and the shared import modal («S6») on the prototype with
// the owner data. Map: wiki/prototype/Registry Import Logic.md §1-§3. Writes happen only in the throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-im/reg-import-proto.mjs [width] [role sahib|muhasib|baxis]
//   [part all|frame|parse|rules|save|many|file|land|allfarms]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium, openFin, finFarm, toasts, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const role = process.argv[3] ?? 'sahib';
const part = process.argv[4] ?? 'all';
const phone = width < 820;
const EMAIL = { sahib: 'sahib@agroshefa.az', muhasib: 'test@agroshefa.az', baxis: 'qa-baxis@qa.az', operator: 'kamran@agroshefa.az', aqronom: 'aqronom@agroshefa.az' };
const OUT = 'scripts/parity/s3-im/out';
mkdirSync(OUT, { recursive: true });
const on = (name) => part === 'all' || part === name;

const browser = await chromium.launch();
const p = await openFin(browser, width, { email: EMAIL[role], noNav: true });

/** The import overlay (rgba 15,23,42,.42) and its card, measured. */
const modal = () => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && /rgba\(15, 23, 42, 0\.42\)/.test(getComputedStyle(d).backgroundColor)).at(-1);
  if (!ov) return null;
  const card = ov.firstElementChild; const r = card.getBoundingClientRect(); const cs = getComputedStyle(card);
  const box = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
  const sty = (e, ks) => { if (!e) return null; const c = getComputedStyle(e); return Object.fromEntries(ks.map((k) => [k, c[k]])); };
  const ta = card.querySelector('textarea'); const file = card.querySelector('input[type=file]');
  const btns = [...card.querySelectorAll('button')];
  const tpl = btns.find((b) => /Nümunə şablon/.test(b.innerText));
  const sw = btns.find((b) => /İlk sətir başlıqdır/.test(b.innerText));
  const close = btns.find((b) => b.innerText.trim() === 'Bağla');
  const save = btns.find((b) => /^Yaz — /.test(b.innerText.trim()));
  const track = sw?.firstElementChild; const knob = track?.firstElementChild;
  const selects = [...card.querySelectorAll('select')];
  const grid = selects[0]?.closest('div')?.parentElement;
  const capEl = [...card.querySelectorAll('div,span')].find((e) => /^SÜTUN UYĞUNLAŞDIRMA/.test(e.innerText) && e.children.length === 0);
  const prevHead = [...card.querySelectorAll('span')].find((e) => e.innerText === 'ÖNİZLƏMƏ');
  const counts = prevHead?.nextElementSibling;
  const list = prevHead?.parentElement?.nextElementSibling;
  const rows = list ? [...list.children].map((row) => { const s = row.children; return { n: s[0]?.innerText, badge: s[1]?.innerText, bstyle: s[1] ? `${getComputedStyle(s[1]).backgroundColor}/${getComputedStyle(s[1]).color}` : null, text: s[2]?.innerText }; }) : [];
  const info = [...card.querySelectorAll('div')].find((d) => d.querySelector('svg, i') && /Dublikat qaydası|XƏTA sətirləri/.test(d.innerText) && d.children.length === 2);
  const empty = [...card.querySelectorAll('div')].find((d) => /^Hələ data yoxdur/.test(d.innerText));
  return {
    overlay: sty(ov, ['backgroundColor', 'zIndex', 'padding']),
    card: { box: box(card), ...sty(card, ['borderRadius', 'padding', 'maxWidth', 'maxHeight', 'overflowY', 'boxShadow']) },
    head: card.firstElementChild?.innerText.split('\n'),
    tpl: tpl ? { box: box(tpl), ...sty(tpl, ['fontSize', 'fontWeight', 'color', 'borderTopColor', 'borderRadius', 'padding']) } : null,
    textarea: ta ? { box: box(ta), value: ta.value.slice(0, 200), placeholder: ta.placeholder, rows: ta.rows, ...sty(ta, ['fontSize', 'borderTopColor', 'borderRadius', 'padding', 'minHeight', 'resize']) } : null,
    file: file ? { box: box(file), accept: file.accept, ...sty(file, ['fontSize', 'color']) } : null,
    sw: sw ? { box: box(sw), track: { box: box(track), ...sty(track, ['backgroundColor', 'borderRadius', 'transition']) }, knobLeft: knob ? getComputedStyle(knob).left : null, label: sty(sw.lastElementChild, ['fontSize', 'fontWeight', 'color']) } : null,
    empty: empty ? { text: empty.innerText, ...sty(empty, ['fontSize', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'padding', 'marginTop']) } : null,
    mapping: selects.length ? { caption: capEl?.innerText, capStyle: sty(capEl, ['fontSize', 'fontWeight', 'color']), gridCols: grid ? getComputedStyle(grid).gridTemplateColumns : null, fields: selects.map((s) => { const lab = s.previousElementSibling?.innerText; return `${lab}=${s.options[s.selectedIndex]?.text}`; }), options: [...selects[0].options].map((o) => o.text), selectBox: box(selects[0]), selectStyle: sty(selects[0], ['fontSize', 'borderRadius', 'padding']) } : null,
    counts: counts?.innerText ?? null,
    list: list ? { maxHeight: getComputedStyle(list).maxHeight, scrollH: list.scrollHeight, n: rows.length, first: rows.slice(0, 30), last: rows.slice(-3) } : null,
    info: info ? { text: info.innerText, ...sty(info, ['fontSize', 'color']) } : null,
    close: close ? { box: box(close), ...sty(close, ['backgroundColor', 'color', 'fontSize', 'fontWeight', 'padding', 'borderRadius', 'cursor']) } : null,
    save: save ? { text: save.innerText.trim(), box: box(save), disabled: save.disabled, ...sty(save, ['backgroundColor', 'color', 'cursor', 'padding', 'borderRadius']) } : null,
    focus: document.activeElement ? `${document.activeElement.tagName} ${document.activeElement.innerText?.slice(0, 30) || document.activeElement.type || ''}` : null,
  };
});
const brief = async () => { const m = await modal(); return m && { counts: m.counts, map: m.mapping?.fields, opts: m.mapping?.options, rows: m.list?.first, n: m.list?.n, last: m.list?.last, save: m.save?.text, saveBg: m.save?.backgroundColor, box: m.card.box, empty: !!m.empty }; };

async function goReg(sub) {
  if (phone) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  const nav = p.locator('.agri-nav', { hasText: 'Reyestr' });
  if (!(await nav.count())) { show('nav', `Reyestr absent for ${role}`); return false; }
  await nav.click(); await p.waitForTimeout(800);
  if (phone) { await p.mouse.click(380, 600).catch(() => {}); await p.waitForTimeout(400); }
  return tab(sub);
}
async function tab(label) {
  if (phone && label !== 'Torpaq sahibləri') {
    const sel = p.locator('main select').first();
    const v = await sel.evaluate((s, l) => [...s.options].find((o) => o.text === l)?.value, label);
    if (v) { await sel.selectOption(v); await p.waitForTimeout(600); return true; }
    return false;
  }
  if (phone) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  const item = p.locator('aside div', { hasText: new RegExp(`^${label}$`) }).last();
  if (!(await item.isVisible().catch(() => false))) { await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await p.waitForTimeout(500); }
  await item.dispatchEvent('click'); await p.waitForTimeout(700);
  if (phone) { await p.mouse.click(380, 600).catch(() => {}); await p.waitForTimeout(400); }
  return true;
}
const headBtns = () => p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(İmport|İxrac)$/.test(b.innerText.trim())).map((b) => { const r = b.getBoundingClientRect(); const c = getComputedStyle(b); return `${b.innerText.trim()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${c.backgroundColor} ${c.color} ${c.borderTopColor} ${c.fontSize}/${c.fontWeight} r${c.borderRadius} title=«${b.title}»`; }));
const openImp = async () => { await p.locator('main button', { hasText: /^İmport$/ }).first().click(); await p.waitForTimeout(500); };
const paste = async (text) => { await p.locator('textarea').last().fill(text); await p.waitForTimeout(400); };
const saveBtn = () => p.locator('button', { hasText: /^Yaz — / }).last();
const closeImp = async () => { if (await modal()) { await p.locator('button', { hasText: /^Bağla$/ }).last().click(); await p.waitForTimeout(300); } };
const pageHead = () => p.evaluate(() => document.querySelector('main').innerText.split('\n').slice(0, 4));
const listHas = (names) => p.evaluate((names) => { const t = document.querySelector('main').innerText; return Object.fromEntries(names.map((n) => [n, t.includes(n)])); }, names);

try {
  await finFarm(p, 'Quba Bağı').catch(() => show('farm', 'could not pick Quba Bağı'));
  if (!(await goReg('Müştərilər'))) { await browser.close(); process.exit(0); }
  show('R head', await pageHead());
  show('R header buttons', await headBtns());

  if (on('frame')) {
    await openImp();
    show('F1 empty modal', await modal());
    await p.keyboard.press('Tab'); show('F2 focus after one Tab', (await modal())?.focus);
    await p.keyboard.press('Tab'); show('F2b focus after two Tabs', (await modal())?.focus);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300); show('F3 after Escape open', !!(await modal()));
    await p.mouse.click(5, 5); await p.waitForTimeout(300); show('F4 after outside click open', !!(await modal()));
    await saveBtn().click(); await p.waitForTimeout(300); show('F5 «Yaz — 0» click', { open: !!(await modal()), toast: await toasts(p) });
    // template
    const dl = p.waitForEvent('download', { timeout: 5000 }).catch(() => null);
    await p.locator('button', { hasText: 'Nümunə şablon (CSV)' }).click();
    const d = await dl;
    if (d) { const buf = readFileSync(await d.path()); show('F6 template', { file: d.suggestedFilename(), bytes: buf.length, hex: buf.subarray(0, 8).toString('hex'), text: JSON.stringify(buf.toString('utf8')) }); } else show('F6 template', 'no download');
    show('F6b after template open', !!(await modal()));
    // header switch toggled with no text
    await p.locator('button', { hasText: 'İlk sətir başlıqdır' }).click(); await p.waitForTimeout(300);
    show('F7 switch off (empty)', (await modal())?.sw);
    await p.locator('button', { hasText: 'İlk sətir başlıqdır' }).click(); await p.waitForTimeout(300);
    show('F7b switch on', (await modal())?.sw);
    // header row only: no body rows
    await paste('Ad;Növ;Telefon'); show('F8 header line only', await brief());
    await paste('   \n\n  '); show('F9 blank lines only', await brief());
    // live typing
    await p.locator('textarea').last().fill('');
    await p.locator('textarea').last().click(); await p.keyboard.type('Ad\nAb'); await p.waitForTimeout(300);
    show('F10 typed, focus kept (onChange before blur)', await brief());
    await closeImp(); show('F11 «Bağla» closed', !(await modal()));
    await openImp(); show('F12 reopen: text cleared, switch on', { ta: (await modal())?.textarea?.value, sw: (await modal())?.sw?.knobLeft });
    await closeImp();
  }

  if (on('parse')) {
    await openImp();
    const sample = 'Ad;Növ;Telefon\nYeni Alıcı MMC;Hüquqi;+994 50 111 22 33\nBakı Marketləri ASC;;+994 1\nX;;\nYeni Alıcı MMC;Fiziki;\nTest Fiziki;Şirkət;\nNömrəsiz;;abc12';
    await paste(sample); show('P1 semicolon, header on', await modal());
    await p.locator('button', { hasText: 'İlk sətir başlıqdır' }).click(); await p.waitForTimeout(300);
    show('P2 header off', await brief());
    await p.locator('button', { hasText: 'İlk sətir başlıqdır' }).click(); await p.waitForTimeout(300);
    await paste('Ad,Telefon,Qeyd\n"Vergül, MMC","+994 55 123 45 67","dedi ""salam"""\nSadə Alıcı,,"çox; nöqtəli vergül"');
    show('P3 comma + quotes', await brief());
    await paste('Ad\tNövü\tTelefon\nTab Alıcı\tFiziki\t050 123 45 67\n"Dırnaqlı"\t\t');
    show('P4 tab (quotes kept literally)', await brief());
    await paste('Ad;Növ,Telefon\nA1;B,C');
    show('P5 tie «;» vs «,» -> «,»', await brief());
    await paste('Adı Soyadı;Əlaqə nömrəsi;Ünvanı;VÖEN kodu;İzah;Qadın\nMüştəri Bir;050 1234567;Quba;123;qeyd;x');
    show('P6 synonym headers', await brief());
    await paste('X;Y;Z\nAlpha Alıcı;Fiziki;050 123 45 67');
    show('P7 header with no synonym', await brief());
    await p.locator('button', { hasText: 'İlk sətir başlıqdır' }).click(); await p.waitForTimeout(300);
    show('P8 same, header off (positions)', await brief());
    await p.locator('button', { hasText: 'İlk sətir başlıqdır' }).click(); await p.waitForTimeout(300);
    await paste('Ad;Növ;Telefon\nRagged Alıcı\nİkinci Alıcı;Fiziki;050 123 45 67;extra;more');
    show('P9 ragged rows (widest line)', await brief());
    // manual mapping, then a new paste clears it
    await paste('Telefon;Ad\n050 111 22 33;Manual Alıcı');
    show('P10 auto', await brief());
    await p.locator('select').nth(0).selectOption('-1'); await p.waitForTimeout(300);
    show('P11 manual Ad -> yoxdur', await brief());
    await p.locator('select').nth(0).selectOption('1'); await p.waitForTimeout(300);
    show('P11b manual Ad -> Sütun 2 again (same value)', await brief());
    await p.locator('select').nth(2).selectOption('1'); await p.waitForTimeout(300);
    show('P12 Telefon -> Sütun 2 too (one column on two fields)', await brief());
    await p.locator('button', { hasText: 'İlk sətir başlıqdır' }).click(); await p.waitForTimeout(300);
    show('P13 toggle clears manual map', await brief());
    await closeImp();
  }

  if (on('rules')) {
    await openImp();
    const long91 = 'A'.repeat(91); const long90 = 'B'.repeat(90);
    await paste(['Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd', `${long91};;`, `${long90};;`, 'C;;', '  ;;', 'Ab;;', 'Ab;;', 'ab;;', 'Cüt Ad;Şirkət;', 'Cüt Ad;;',
      'Kiçik növ;hüquqi;', 'FİZİKİ böyük;FİZİKİ;', 'Dörd rəqəm;;12-34', 'Beş rəqəm;;(050) 1-2', 'Hərfli tel;;+994 50 ABC', 'Nöqtəli tel;;050.123.45.67',
      'Bakı Marketləri ASC;;;Bakı, Nizami küç.;;', 'Aaf Meyvə MMC;Hüquqi;;', 'aaf meyvə mmc;;', 'BAKI MARKETLƏRİ ASC;;;x', 'AgroKimya MMC;;;', 'Aaf Meyve MMC;;', 'Fermer dostu;;;;;;'].join('\n'));
    show('U1 customers rules', await modal());
    await closeImp();
    await tab('Təchizatçılar'); await openImp();
    await paste(['Ad;Növ;Telefon', 'Gübrə Satan;Gübrə-dərman;050 123 45 67', 'Test;;', 'Test;Yeni növ;', 'Yara Azerbaijan;Gübrə;;', 'Bakı Marketləri ASC;;'].join('\n'));
    show('U2 suppliers rules (Növ free)', await brief());
    await closeImp(); await tab('Müştərilər');
  }

  if (on('many')) {
    await openImp();
    const ok = Array.from({ length: 100 }, (_, i) => `Çox Alıcı ${i + 1};;`);
    await paste(['Ad;Növ;Telefon', ...ok].join('\n'));
    show('M1 100 YENİ', await brief());
    const mixed = Array.from({ length: 100 }, (_, i) => (i % 10 < 3 ? `Qarışıq ${i + 1};;` : `Z;;`));
    await paste(['Ad;Növ;Telefon', ...mixed].join('\n'));
    show('M2 30 YENİ + 70 XƏTA (errors first 60)', await brief());
    const lateErr = [...Array.from({ length: 50 }, (_, i) => `Erkən ${i + 1};;`), 'Z;;', ...Array.from({ length: 10 }, (_, i) => `Gec ${i + 1};;`), 'Y;;'];
    await paste(['Ad;Növ;Telefon', ...lateErr].join('\n'));
    show('M3 50 YENİ, XƏTA at 51 and 62', await brief());
    const m = await modal(); show('M4 list/card sizes', { card: m.card, list: m.list?.maxHeight, scrollH: m.list?.scrollH });
    await closeImp();
  }

  if (on('save')) {
    await openImp();
    await paste(['Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd', 'İmport Yeni Bir;Fiziki;050 111 22 33;Quba;;import testi', 'İmport Yeni İki;;;', 'Bakı Marketləri ASC;;;Bakı, Nizami küç.;1401234567;', 'Aaf Meyvə MMC;Hüquqi;;', 'X;;'].join('\n'));
    show('S1 before save', await brief());
    const before = await pageHead();
    await saveBtn().dblclick(); await p.waitForTimeout(600);
    show('S2 after double click «Yaz»', { open: !!(await modal()), toast: await toasts(p), head: await pageHead(), before, has: await listHas(['İmport Yeni Bir', 'İmport Yeni İki']), otherOverlay: await p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && /rgba\(15, 23, 42/.test(getComputedStyle(d).backgroundColor)).length) });
    await p.keyboard.press('Escape');
    const text = await p.evaluate(() => [...document.querySelectorAll('main tr, main [style*="cursor: pointer"]')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /İmport Yeni|Bakı Marketləri ASC/.test(t)).slice(0, 6));
    show('S3 rows after save', text);
    await openImp();
    await paste(['Ad;Növ;Telefon;Ünvan', 'İmport Yeni Bir;Hüquqi;;Bakı', 'İmport Yeni İki;Fiziki;;'].join('\n'));
    show('S4 re-import the saved rows', await brief());
    await closeImp();
    // export after save shows the new rows
    const dl = p.waitForEvent('download', { timeout: 5000 }).catch(() => null);
    await p.locator('main button', { hasText: /^İxrac$/ }).click(); const d = await dl;
    if (d) { const t = readFileSync(await d.path(), 'utf8'); show('S5 export after save', { file: d.suggestedFilename(), lines: t.split('\r\n').filter((l) => /İmport Yeni|Bakı Marketləri/.test(l)) }); }
  }

  if (on('file')) {
    const f1 = `${OUT}/reg-fixture-bom-crlf.csv`;
    writeFileSync(f1, '﻿Ad;Növ;Telefon\r\nFayl Alıcı Bir;Fiziki;050 123 45 67\r\nFayl Alıcı İki;;\r\n');
    await openImp();
    await p.locator('input[type=file]').last().setInputFiles(f1); await p.waitForTimeout(600);
    show('L1 file BOM + CRLF', { ...(await brief()), ta: JSON.stringify((await modal())?.textarea?.value) });
    await p.locator('input[type=file]').last().setInputFiles(f1); await p.waitForTimeout(600);
    show('L2 same file again', await brief());
    await p.locator('input[type=file]').last().setInputFiles([]); await p.waitForTimeout(400);
    show('L3 file cleared (cancel)', await brief());
    await p.locator('input[type=file]').last().setInputFiles('sources/import-sablonlar/2-musteriler.csv'); await p.waitForTimeout(600);
    show('L4 owner template 2-musteriler.csv on customers', await brief());
    const f2 = `${OUT}/reg-fixture-cp1251.csv`;
    writeFileSync(f2, Buffer.from('Ad\nMüsteri Latin1\n', 'latin1'));
    await p.locator('input[type=file]').last().setInputFiles(f2); await p.waitForTimeout(600);
    show('L5 non-UTF-8 bytes', { ...(await brief()), ta: JSON.stringify((await modal())?.textarea?.value) });
    await closeImp();
    await tab('Təchizatçılar'); await openImp();
    await p.locator('input[type=file]').last().setInputFiles('sources/import-sablonlar/1-techizatcilar.csv'); await p.waitForTimeout(600);
    show('L6 owner template 1-techizatcilar.csv on suppliers', await brief());
    await closeImp(); await tab('Müştərilər');
  }

  if (on('land') && !phone) {
    await tab('Torpaq sahibləri');
    show('T1 landowners header', { head: await pageHead(), btns: await headBtns() });
    await openImp(); show('T2 landowners modal', (await modal())?.head);
    await paste('Ad;Növ;Telefon\nTorpaq İmport Sahibi;;');
    show('T3 landowners preview', await brief());
    await saveBtn().click(); await p.waitForTimeout(600);
    show('T4 after save', { toast: await toasts(p), open: !!(await modal()), landList: await listHas(['Torpaq İmport Sahibi']) });
    await tab('Təchizatçılar'); show('T5 suppliers list has it', await listHas(['Torpaq İmport Sahibi']));
    await tab('Müştərilər');
  }

  if (on('allfarms')) {
    await finFarm(p, 'Bütün bağlar'); await goReg('Müştərilər');
    show('A1 all farms header', { head: await pageHead(), btns: await headBtns() });
    await openImp(); await paste('Ad;Telefon\nBütün Alıcı;050 123 45 67\nBakı Marketləri ASC;');
    show('A2 all farms preview', await brief());
    await saveBtn().click(); await p.waitForTimeout(500);
    show('A3 all farms save', { toast: await toasts(p), open: !!(await modal()) });
    await closeImp();
  }

  if (role !== 'sahib') {
    await finFarm(p, 'Quba Bağı').catch(() => {});
    await goReg('Müştərilər');
    show('V1 role header', { head: await pageHead(), btns: await headBtns() });
    if ((await headBtns()).some((b) => b.startsWith('İmport'))) {
      await openImp(); await paste('Ad\nRol Alıcı');
      show('V2 role preview', await brief());
      await saveBtn().click(); await p.waitForTimeout(600);
      show('V3 role save', { toast: await toasts(p), open: !!(await modal()), has: await listHas(['Rol Alıcı']) });
      await closeImp();
    }
  }
} catch (e) {
  console.log('ERR', e.message.slice(0, 600));
}
await browser.close();
