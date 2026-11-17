// S3 IM1b own live run on the app: the rules (U), many rows (M), save + double click (S) and landowner (T) sequences of
// reg-import-proto.mjs with the same «counts» / «rows» / «save» lines, so the outputs compare line by line with
// out/reg-import-proto-{width}-sahib-{rules,many,save,land}.txt, plus the preview styles (G). Expected differences
// (owner answers, docs/questions/import-im.md): no YENİLƏMƏ / BAZA, counts «N yeni · N dəyişiksiz (ötürülür) · N xəta»,
// «Yaz» at 0 with any XƏTA row (Q160 b); folded names, cross-type XƏTA, 120 limit (Q168 a); «FİZİKİ» accepted (Q167 a,
// Azerbaijani case); the phone's 20-character limit; landowners written as landowners (Q165 b).
// Usage: node scripts/parity/s3-im/im1b-app.mjs [width] [part all|rules|many|save|land|geom]   (app on :5173, MSW)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/registry/customers', width, 900, 'sahib@shoomla.az');
await p.locator('main h1').first().waitFor();

const modal = () =>
  p.evaluate(() => {
    const card = document.querySelector('[role="dialog"]');
    if (!card) return null;
    const box = (e) => {
      if (!e) return null;
      const b = e.getBoundingClientRect();
      return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`;
    };
    const sty = (e, ks) => {
      if (!e) return null;
      const c = getComputedStyle(e);
      return Object.fromEntries(ks.map((k) => [k, c[k]]));
    };
    const prevHead = [...card.querySelectorAll('span')].find((e) => e.innerText === 'ÖNİZLƏMƏ');
    const counts = prevHead?.nextElementSibling;
    const list = prevHead?.parentElement?.nextElementSibling;
    const items = list?.tagName === 'UL' ? [...list.children] : [];
    const rows = items.map((row) => {
      const s = row.children;
      return {
        n: s[0]?.innerText,
        badge: s[1]?.innerText,
        bstyle: s[1] ? `${getComputedStyle(s[1]).backgroundColor}/${getComputedStyle(s[1]).color}` : null,
        text: s[2]?.innerText,
      };
    });
    const info = [...card.querySelectorAll('p')].find((d) => d.querySelector('svg') && d.children.length === 2);
    const save = [...card.querySelectorAll('button')].find((b) => /^Yaz — /.test(b.innerText.trim()));
    const first = items[0];
    return {
      card: box(card),
      counts: counts?.innerText ?? null,
      error: list && list.tagName !== 'UL' ? list.innerText : null,
      list: list?.tagName === 'UL' ? { maxHeight: getComputedStyle(list).maxHeight, scrollH: list.scrollHeight, n: rows.length } : null,
      rows,
      info: info ? { text: info.innerText, ...sty(info, ['fontSize', 'color', 'marginTop']) } : null,
      save: save ? { text: save.innerText.trim(), disabled: save.disabled, busy: save.getAttribute('aria-busy'), ...sty(save, ['backgroundColor', 'color', 'cursor', 'padding', 'borderRadius']) } : null,
      geom: {
        head: prevHead ? { box: box(prevHead), ...sty(prevHead, ['fontSize', 'fontWeight', 'color', 'letterSpacing']), rowMarginTop: getComputedStyle(prevHead.parentElement).marginTop } : null,
        counts: counts ? { box: box(counts), ...sty(counts, ['fontSize', 'fontWeight', 'color', 'fontVariantNumeric']) } : null,
        list: list ? { box: box(list), ...sty(list, ['marginTop', 'borderTopColor', 'borderRadius', 'maxHeight', 'overflowY']) } : null,
        row: first ? { box: box(first), ...sty(first, ['padding', 'gap', 'borderBottomColor', 'alignItems']) } : null,
        num: first ? { box: box(first.children[0]), ...sty(first.children[0], ['fontSize', 'color', 'width', 'marginTop']) } : null,
        badge: first ? { box: box(first.children[1]), ...sty(first.children[1], ['fontSize', 'fontWeight', 'padding', 'borderRadius']) } : null,
        line: first ? { box: box(first.children[2]), ...sty(first.children[2], ['fontSize', 'color', 'lineHeight']) } : null,
        err: first?.querySelector('span span') ? sty(first.querySelector('span span'), ['color', 'fontWeight']) : null,
        infoIcon: info ? box(info.querySelector('svg')) : null,
        save: box(save),
      },
    };
  });
const brief = async () => {
  const m = await modal();
  return m && { counts: m.counts, rows: m.rows.slice(0, 30), n: m.list?.n, last: m.rows.slice(-3), save: m.save?.text, saveBg: m.save?.backgroundColor, saveDisabled: m.save?.disabled, box: m.card, error: m.error };
};
const isOpen = async () => (await p.locator('[role="dialog"]').count()) > 0;
const open = async () => { await p.getByRole('button', { name: 'İmport', exact: true }).click(); await p.waitForTimeout(400); };
// The dry run waits 300 ms after the last change, then answers.
const paste = async (text) => { await p.locator('[role="dialog"] textarea').fill(text); await p.waitForTimeout(900); };
const close = async () => { if (await isOpen()) { await p.locator('[role="dialog"]').getByRole('button', { name: 'Bağla', exact: true }).click(); await p.waitForTimeout(300); } };
const tab = async (path) => { await p.goto(`http://localhost:5173${path}`); await p.locator('main h1').first().waitFor(); await p.waitForTimeout(500); };
const pageHead = () => p.evaluate(() => document.querySelector('main').innerText.split('\n').slice(0, 4));
const listHas = (names) => p.evaluate((names) => { const t = document.querySelector('main').innerText; return Object.fromEntries(names.map((n) => [n, t.includes(n)])); }, names);
const toasts = () => p.evaluate(() => [...document.querySelectorAll('[role="status"], [role="alert"]')].map((e) => e.innerText.trim()).filter(Boolean));

try {
  show('R head', await pageHead());

  if (on('rules') || on('geom')) {
    await open();
    const long121 = 'A'.repeat(121); const long120 = 'B'.repeat(120);
    await paste(['Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd', `${long121};;`, `${long120};;`, 'C;;', '  ;;', 'Ab;;', 'Ab;;', 'ab;;', 'Cüt Ad;Şirkət;', 'Cüt Ad;;',
      'Kiçik növ;hüquqi;', 'FİZİKİ böyük;FİZİKİ;', 'Dörd rəqəm;;12-34', 'Beş rəqəm;;(050) 1-2', 'Hərfli tel;;+994 50 ABC', 'Nöqtəli tel;;050.123.45.67',
      'Bakı Marketləri ASC;;;Bakı, Nizami küç.;;', 'Aaf Meyvə MMC;Hüquqi;;', 'aaf meyvə mmc;;', 'BAKI MARKETLƏRİ ASC;;;x', 'AgroKimya MMC;;;', 'Aaf Meyve MMC;;', 'Fermer dostu;;;;;;'].join('\n'));
    const m = await modal();
    show('U1 customers rules', { counts: m.counts, list: m.list, rows: m.rows, info: m.info, save: m.save, card: m.card });
    show('G1 preview geometry', m.geom);
    await close();
    await tab('/registry/suppliers'); await open();
    await paste(['Ad;Növ;Telefon', 'Gübrə Satan;Gübrə-dərman;050 123 45 67', 'Test;;', 'Test;Yeni növ;', 'Yara Azerbaijan;Gübrə;;', 'Bakı Marketləri ASC;;'].join('\n'));
    show('U2 suppliers rules (Növ free)', await brief());
    await close(); await tab('/registry/customers');
  }

  if (on('many')) {
    await open();
    await paste(['Ad;Növ;Telefon', ...Array.from({ length: 100 }, (_, i) => `Çox Alıcı ${i + 1};;`)].join('\n'));
    show('M1 100 YENİ', await brief());
    await paste(['Ad;Növ;Telefon', ...Array.from({ length: 100 }, (_, i) => (i % 10 < 3 ? `Qarışıq ${i + 1};;` : 'Z;;'))].join('\n'));
    show('M2 30 YENİ + 70 XƏTA (errors first 60)', await brief());
    await paste(['Ad;Növ;Telefon', ...Array.from({ length: 50 }, (_, i) => `Erkən ${i + 1};;`), 'Z;;', ...Array.from({ length: 10 }, (_, i) => `Gec ${i + 1};;`), 'Y;;'].join('\n'));
    show('M3 50 YENİ, XƏTA at 51 and 62', await brief());
    const m = await modal(); show('M4 list/card sizes', { card: m.card, list: m.list });
    await close();
  }

  if (on('save')) {
    await open();
    // The prototype's S1 rows without its «X» error row: with Q160 b one XƏTA row blocks the whole write.
    await paste(['Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd', 'İmport Yeni Bir;Fiziki;050 111 22 33;Quba;;import testi', 'İmport Yeni İki;;;', 'Bakı Marketləri ASC;;;Bakı, Nizami küç.;1401234567;', 'Aaf Meyvə MMC;Hüquqi;;', 'X;;'].join('\n'));
    show('S0 the prototype S1 rows (with «X»)', await brief());
    await paste(['Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd', 'İmport Yeni Bir;Fiziki;050 111 22 33;Quba;;import testi', 'İmport Yeni İki;;;', 'Bakı Marketləri ASC;;;Bakı, Nizami küç.;1401234567;', 'Aaf Meyvə MMC;Hüquqi;;'].join('\n'));
    show('S1 before save', await brief());
    const before = await pageHead();
    const url = p.url();
    const writes = [];
    p.on('request', (r) => { if (r.method() === 'POST' && /imports\/parties/.test(r.url()) && /"dryRun":false/.test(r.postData() ?? '')) writes.push(r.url()); });
    const save = p.getByRole('button', { name: /^Yaz — / });
    const sb = await save.boundingBox();
    // A real double click at the button's centre: the second click lands where the button was.
    await p.mouse.dblclick(sb.x + sb.width / 2, sb.y + sb.height / 2);
    await p.waitForTimeout(150);
    show('S1b 150 ms after the double click', { open: await isOpen(), save: (await modal())?.save });
    await p.waitForTimeout(900);
    show('S2 after double click «Yaz»', { open: await isOpen(), writes: writes.length, toast: await toasts(), head: await pageHead(), before, has: await listHas(['İmport Yeni Bir', 'İmport Yeni İki']), otherOverlay: await p.locator('[role="dialog"]').count(), urlSame: p.url() === url });
    const rows = await p.evaluate(() => [...document.querySelectorAll('main tr, main li')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /İmport Yeni|Bakı Marketləri ASC/.test(t)).slice(0, 6));
    show('S3 rows after save', rows);
    await open();
    await paste(['Ad;Növ;Telefon;Ünvan', 'İmport Yeni Bir;Hüquqi;;Bakı', 'İmport Yeni İki;Fiziki;;'].join('\n'));
    show('S4 re-import the saved rows', await brief());
    await close();
  }

  if (on('land')) {
    await tab('/registry/landowners');
    show('T1 landowners header', await pageHead());
    await open(); show('T2 landowners modal', await p.locator('[role="dialog"] h2').first().innerText());
    await paste('Ad;Növ;Telefon\nTorpaq İmport Sahibi;;');
    show('T3 landowners preview', await brief());
    await p.getByRole('button', { name: /^Yaz — / }).click(); await p.waitForTimeout(900);
    show('T4 after save', { toast: await toasts(), open: await isOpen(), landList: await listHas(['Torpaq İmport Sahibi']), head: await pageHead() });
    await tab('/registry/suppliers'); show('T5 suppliers list has it', await listHas(['Torpaq İmport Sahibi']));
  }
} catch (e) {
  console.log('ERR', e.message.slice(0, 600));
}
await browser.close();
