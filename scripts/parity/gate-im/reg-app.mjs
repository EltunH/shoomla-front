// Gate IM round 1: registry import / export on the app (MSW), the point 5 edge set.
// Usage: node scripts/parity/gate-im/reg-app.mjs [width] [email]   (app on :5173; writes out/reg-app-{width}-{user}.txt)
import { appModal, chromium, farmSwitch, flush, keepFile, openApp, readDownload, show, toasts } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const user = email.split('@')[0];
const browser = await chromium.launch();
const p = await openApp(browser, '/registry/customers', width, 900, email);
await p.locator('main h1').first().waitFor();
await p.waitForTimeout(600);
const dlg = () => p.locator('[role="dialog"]').last();
const isOpen = async () => (await p.locator('[role="dialog"]').count()) > 0;
const paste = async (text, wait = 900) => {
  await dlg().locator('textarea').fill(text);
  await p.waitForTimeout(wait);
};
const open = async () => {
  await p.getByRole('button', { name: 'İmport', exact: true }).click();
  await p.waitForTimeout(400);
};
const close = async () => {
  if (await isOpen()) {
    await dlg().getByRole('button', { name: 'Bağla', exact: true }).click();
    await p.waitForTimeout(300);
  }
};
const head = async () =>
  p.evaluate(() => {
    const box = (e) => {
      const b = e.getBoundingClientRect();
      return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`;
    };
    const btns = [...document.querySelectorAll('main button')].filter((b) => /^(İmport|İxrac|Yeni .*)$/.test(b.innerText.trim()));
    return {
      h1: document.querySelector('main h1')?.innerText,
      sub: document.querySelector('main h1')?.parentElement?.innerText.split('\n').slice(1, 2),
      buttons: btns.map((b) => `${b.innerText.trim()} ${box(b)} title=${b.title || '-'} disabled=${b.disabled}`),
    };
  });
const tab = async (seg) => {
  await p.goto(`http://localhost:5173/registry/${seg}`);
  await p.locator('main h1').first().waitFor();
  await p.waitForTimeout(700);
};

try {
  for (const seg of ['customers', 'suppliers', 'landowners']) {
    await tab(seg);
    show(`H ${seg}`, await head());
  }
  await tab('customers');
  const hasImport = (await p.getByRole('button', { name: 'İmport', exact: true }).count()) > 0;
  if (hasImport) {
    // F: frame, focus, Tab cycle, Escape, outside click.
    await open();
    show('F1 empty modal', await appModal(p));
    const ov = await p.evaluate(() => {
      const card = document.querySelector('[role="dialog"]');
      const ovl = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && d !== card && !card.contains(d) && d.getBoundingClientRect().width >= innerWidth - 2).at(-1);
      return ovl ? { bg: getComputedStyle(ovl).backgroundColor, z: getComputedStyle(ovl).zIndex } : null;
    });
    show('F2 overlay', ov);
    const tabs = [];
    for (let i = 0; i < 9; i += 1) {
      await p.keyboard.press('Tab');
      tabs.push(await p.evaluate(() => { const a = document.activeElement; const d = document.querySelector('[role="dialog"]'); return `${a.tagName}:${(a.getAttribute('aria-label') || a.innerText || a.type || '').slice(0, 20)}:${d?.contains(a) ? 'in' : 'OUT'}`; }));
    }
    show('F3 Tab x9', tabs);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    show('F4 Escape closes', { open: await isOpen() });
    await open();
    await p.mouse.click(5, 5);
    await p.waitForTimeout(300);
    show('F5 outside click closes', { open: await isOpen() });
    await open();
    await paste('Ad;Növ\nGate Alıcı Bir;Fiziki');
    await p.mouse.click(5, 5);
    await p.waitForTimeout(300);
    show('F6 outside click with pasted text', { open: await isOpen() });
    if (await isOpen()) await close();

    // E: edge set on the paste box and «Yaz».
    await open();
    for (const [tag, text] of [
      ['E1 blank lines', '   \n\n  \t\n'],
      ['E2 header only', 'Ad;Növ;Telefon'],
      ['E3 name 0', 'Ad\n0'],
      ['E4 name decimal 1,5 / 2.5', 'Ad\n1,5\n2.5'],
      ['E5 one char + spaces', 'Ad\n a \n'],
      ['E6 html in name', 'Ad\n<img src=x onerror=alert(1)>'],
      ['E7 phone 20 / 21 chars', 'Ad;Telefon\nTel İyirmi;+994 50 123 45 67 8\nTel İyirmiBir;+994 50 123 45 67 89'],
      ['E8 VÖEN letters, note long', `Ad;VÖEN;Qeyd\nVoen Hərf;ABC;${'q'.repeat(300)}`],
      ['E9 quote unbalanced', 'Ad;Növ\n"Açıq dırnaq;Fiziki\nİkinci Sətir;Hüquqi'],
      ['E10 leading apostrophes', "Ad;Telefon\n'+994 12 555 10 21;\n''İki Dırnaq;\n'=SUM(A1);"],
      ['E11 semicolon inside quotes', 'Ad;Qeyd\n"Ad; nöqtəli";"qeyd ""dırnaq"""'],
      ['E12 Bütün sütunlar boş', 'Ad;Növ\n;\n;'],
    ]) {
      await paste(text);
      const m = await appModal(p);
      show(tag, { counts: m.counts, rows: m.rows.slice(0, 6), save: m.save, empty: m.empty, map: m.map });
    }
    // Same value again: no new dry run request.
    const dry = [];
    const onReq = (r) => { if (r.method() === 'POST' && /imports\/parties/.test(r.url())) dry.push(JSON.parse(r.postData() ?? '{}').dryRun); };
    p.on('request', onReq);
    await paste('Ad\nEyni Mətn Alıcı');
    const n1 = dry.length;
    await paste('Ad\nEyni Mətn Alıcı');
    show('E13 same text again', { firstRuns: n1, afterSame: dry.length });
    // Typing fast: the dry run waits for the pause.
    dry.length = 0;
    await dlg().locator('textarea').fill('');
    await dlg().locator('textarea').pressSequentially('Ad\nYazılır Alıcı', { delay: 30 });
    await p.waitForTimeout(900);
    show('E14 typed 15 chars, dry runs', { runs: dry.length, m: (await appModal(p)).counts });
    // Race: valid preview, then change the text and click «Yaz» at once.
    await paste('Ad\nYarış Alıcı Bir');
    const before = (await appModal(p)).save;
    await dlg().locator('textarea').fill('Ad\nYarış Alıcı Bir\nX');
    const right = (await appModal(p)).save;
    show('E15 change then Yaz at once', { before, rightAfterChange: right });
    await p.waitForTimeout(900);
    show('E15b after the pause', (await appModal(p)).save);
    p.off('request', onReq);
    // Mapping select edge: same value again, «— yoxdur» on «Ad *».
    await paste('Telefon;Ad\n050 111 22 33;Map Alıcı');
    const sel = dlg().locator('select').first();
    await sel.selectOption('-1');
    await p.waitForTimeout(900);
    show('E16 Ad * → yoxdur', await appModal(p));
    await sel.selectOption('1');
    await p.waitForTimeout(900);
    await sel.selectOption('1');
    await p.waitForTimeout(900);
    show('E17 Ad * → Sütun 2 twice', (await appModal(p)).map);
    // Switch with keyboard: focus + Space.
    await dlg().getByRole('switch').focus();
    await p.keyboard.press('Space');
    await p.waitForTimeout(900);
    show('E18 switch Space', { map: (await appModal(p)).map, counts: (await appModal(p)).counts, checked: await dlg().getByRole('switch').getAttribute('aria-checked') });
    await p.keyboard.press('Space');
    await p.waitForTimeout(300);
    // Template: double click = how many files.
    const dls = [];
    const onDl = (d) => dls.push(d);
    p.on('download', onDl);
    await dlg().getByRole('button', { name: /Nümunə şablon/ }).dblclick();
    await p.waitForTimeout(800);
    p.off('download', onDl);
    show('E19 template double click', { downloads: dls.length, names: dls.map((d) => d.suggestedFilename()), open: await isOpen() });
    if (dls[0]) keepFile(`tpl-customers-${width}.csv`, await readDownload(dls[0]));
    await close();

    // R: failed requests. Dry run 500, then a write 500.
    await p.route('**/v1/imports/parties', async (route) => {
      const body = JSON.parse(route.request().postData() ?? '{}');
      if (body.dryRun) return route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":{"code":"INTERNAL","message":"boom"}}' });
      return route.continue();
    });
    await open();
    await paste('Ad\nUğursuz Yoxlama');
    show('R1 dry run 500', await appModal(p));
    await close();
    await p.unroute('**/v1/imports/parties');
    await p.route('**/v1/imports/parties', async (route) => {
      const body = JSON.parse(route.request().postData() ?? '{}');
      if (!body.dryRun) return route.abort('failed');
      return route.continue();
    });
    await open();
    await paste('Ad\nUğursuz Yazı Alıcı');
    await dlg().getByRole('button', { name: /^Yaz — / }).click();
    await p.waitForTimeout(1200);
    show('R2 write network failure', { m: await appModal(p), toast: await toasts(p) });
    await close();
    await p.unroute('**/v1/imports/parties');

    // M: many rows (2000), time to the preview.
    await open();
    const t0 = Date.now();
    await dlg().locator('textarea').fill(['Ad;Növ;Telefon', ...Array.from({ length: 2000 }, (_, i) => `Kütlə Alıcı ${i + 1};;`)].join('\n'));
    await p.waitForFunction(() => /2000 yeni/.test(document.querySelector('[role="dialog"]')?.innerText ?? ''), null, { timeout: 30000 }).catch(() => {});
    show('M1 2000 rows', { ms: Date.now() - t0, m: { counts: (await appModal(p)).counts, n: (await appModal(p)).n, save: (await appModal(p)).save, card: (await appModal(p)).card } });
    await close();

    // S: save, list count, Escape while saving, export after the import, round trip.
    const sub0 = (await head()).sub;
    await open();
    await paste('Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd\nGate Yeni Bir;Fiziki;+994 50 111 22 33;Quba;1234567890;gate qeyd\nGate Yeni İki;Hüquqi;;;;');
    await p.route('**/v1/imports/parties', async (route) => {
      const body = JSON.parse(route.request().postData() ?? '{}');
      if (!body.dryRun) await new Promise((r) => setTimeout(r, 1200));
      return route.continue();
    });
    await dlg().getByRole('button', { name: /^Yaz — / }).click();
    await p.waitForTimeout(200);
    await p.keyboard.press('Escape');
    await p.mouse.click(5, 5);
    await p.waitForTimeout(200);
    show('S1 Escape + outside click while saving', { open: await isOpen(), m: await appModal(p) });
    await p.waitForTimeout(1800);
    await p.unroute('**/v1/imports/parties');
    show('S2 after save', { open: await isOpen(), toast: await toasts(p), sub0, sub1: (await head()).sub });
    const rowsText = await p.evaluate(() => [...document.querySelectorAll('main tr, main li')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /Gate Yeni/.test(t)));
    show('S3 list rows', rowsText);
    // Detail of an imported party: «Mənbə» / source.
    const row = p.getByText('Gate Yeni Bir', { exact: true }).first();
    if (await row.count()) {
      await row.click();
      await p.waitForTimeout(700);
      show('S4 detail of imported', (await appModal(p))?.card, await p.evaluate(() => document.querySelector('[role="dialog"]')?.innerText.split('\n').slice(0, 30)));
      await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
    // Export now (the imported rows «import · …»), then paste that file back.
    const ex = [];
    const onEx = (d) => ex.push(d);
    p.on('download', onEx);
    await p.getByRole('button', { name: 'İxrac', exact: true }).dblclick();
    await p.waitForTimeout(1500);
    p.off('download', onEx);
    let csv = '';
    if (ex[0]) {
      const buf = await readDownload(ex[0]);
      keepFile(`export-after-import-${width}-${user}.csv`, buf);
      csv = buf.toString('utf8');
      show('S5 export after import', { downloads: ex.length, name: ex[0].suggestedFilename(), bytes: buf.length, bom: buf.subarray(0, 3).toString('hex'), lines: csv.split('\r\n').length, gate: csv.split('\r\n').filter((l) => /Gate Yeni/.test(l)), toast: await toasts(p) });
    } else show('S5 export after import', { downloads: 0, toast: await toasts(p) });
    if (csv) {
      await open();
      await paste(csv.replace(/^﻿/, ''), 1200);
      const m = await appModal(p);
      show('S6 export pasted back', { counts: m.counts, map: m.map, rows: m.rows.slice(0, 8), save: m.save });
      await close();
    }
  } else {
    show('H no İmport', await head());
    const ex = [];
    p.on('download', (d) => ex.push(d));
    await p.getByRole('button', { name: 'İxrac', exact: true }).click();
    await p.waitForTimeout(1500);
    if (ex[0]) {
      const buf = await readDownload(ex[0]);
      show('X1 export read-only', { name: ex[0].suggestedFilename(), bytes: buf.length, toast: await toasts(p), lines: buf.toString('utf8').split('\r\n').slice(0, 3) });
    } else show('X1 export read-only', { downloads: 0, toast: await toasts(p) });
  }
  // «Bütün bağlar» when the switcher has it.
  const sw = p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Sezon Bağı/ });
  if (await sw.count()) {
    await farmSwitch(p, 'Bütün bağlar').catch((e) => show('A0 switch failed', String(e).slice(0, 120)));
    show('A1 all farms head', await head());
    const ex = [];
    p.on('download', (d) => ex.push(d));
    await p.getByRole('button', { name: 'İxrac', exact: true }).click();
    await p.waitForTimeout(1500);
    if (ex[0]) {
      const buf = await readDownload(ex[0]);
      show('A2 all farms export', { name: ex[0].suggestedFilename(), bytes: buf.length, lines: buf.toString('utf8').split('\r\n') });
    }
  }
} catch (error) {
  show('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  flush(`reg-app-${width}-${user}.txt`);
}
