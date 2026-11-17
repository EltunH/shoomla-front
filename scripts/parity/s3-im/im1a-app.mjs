// S3 IM1a own live run on the app: the frame (F) and parse / mapping (P) sequences of reg-import-proto.mjs, the file
// input (B-22 .. B-24, .xlsx) and the template, with the same «map» / «opts» lines so the outputs compare line by line
// with out/reg-import-proto-{width}-sahib-{frame,parse,file}.txt. Expected differences: Escape and an outside click
// close (owner OQ-18 / OQ-24), focus stays in the modal, no preview or counts (IM1b), «Yaz — 0 qeyd» disabled.
// Usage: node scripts/parity/s3-im/im1a-app.mjs [width] [email]   (app on http://localhost:5173, MSW mock)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/registry/customers', width, 900, email);
await p.locator('main h1').first().waitFor();

const brief = () =>
  p.evaluate(() => {
    const card = document.querySelector('[role="dialog"]');
    if (!card) return null;
    const selects = [...card.querySelectorAll('select')];
    const b = card.getBoundingClientRect();
    return {
      map: selects.length ? selects.map((s) => `${s.labels[0]?.innerText}=${s.selectedOptions[0]?.text}`) : undefined,
      opts: selects.length ? [...selects[0].options].map((o) => o.text) : undefined,
      save: [...card.querySelectorAll('button')].find((x) => /^Yaz — /.test(x.innerText.trim()))?.innerText.trim(),
      box: `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`,
      empty: /Hələ data yoxdur/.test(card.innerText),
      ta: card.querySelector('textarea')?.value.slice(0, 160),
      focus: document.activeElement ? `${document.activeElement.tagName} ${document.activeElement.getAttribute('aria-label') ?? document.activeElement.innerText?.slice(0, 30) ?? ''}` : null,
    };
  });
const isOpen = async () => (await p.locator('[role="dialog"]').count()) > 0;
const open = async () => { await p.getByRole('button', { name: 'İmport' }).click(); await p.waitForTimeout(400); };
const paste = async (text) => { await p.locator('[role="dialog"] textarea').fill(text); await p.waitForTimeout(250); };
const toggle = async () => { await p.getByRole('switch', { name: 'İlk sətir başlıqdır' }).click(); await p.waitForTimeout(200); };
const pick = async (label, option) => { await p.getByRole('combobox', { name: label }).selectOption({ label: option }); await p.waitForTimeout(200); };
const file = () => p.locator('[role="dialog"] input[type=file]');

try {
  // Frame
  await open();
  show('F1 empty modal', await brief());
  await p.keyboard.press('Tab'); show('F2 focus after one Tab', (await brief())?.focus);
  await p.keyboard.press('Tab'); show('F2b focus after two Tabs', (await brief())?.focus);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); show('F3 after Escape open', await isOpen());
  await open();
  await p.mouse.click(5, 5); await p.waitForTimeout(300); show('F4 after outside click open', await isOpen());
  await open();
  show('F5 «Yaz — 0» disabled', await p.getByRole('button', { name: /^Yaz — / }).isDisabled());
  const dl = p.waitForEvent('download', { timeout: 5000 }).catch(() => null);
  await p.getByRole('button', { name: 'Nümunə şablon (CSV)' }).click();
  const d = await dl;
  if (d) { const buf = readFileSync(await d.path()); show('F6 template', { file: d.suggestedFilename(), bytes: buf.length, hex: buf.subarray(0, 8).toString('hex'), text: JSON.stringify(buf.toString('utf8')) }); } else show('F6 template', 'no download');
  show('F6b after template open', await isOpen());
  await toggle(); show('F7 switch off (empty)', { checked: await p.getByRole('switch').getAttribute('aria-checked'), empty: (await brief())?.empty });
  await toggle(); show('F7b switch on', await p.getByRole('switch').getAttribute('aria-checked'));
  await paste('Ad;Növ;Telefon'); show('F8 header line only', await brief());
  await paste('   \n\n  '); show('F9 blank lines only', await brief());
  await paste(''); await p.locator('[role="dialog"] textarea').click(); await p.keyboard.type('Ad\nAb'); await p.waitForTimeout(250);
  show('F10 typed, focus kept', await brief());
  await p.getByRole('button', { name: 'Bağla' }).click(); await p.waitForTimeout(300); show('F11 «Bağla» closed', !(await isOpen()));
  await open(); show('F12 reopen: text cleared, switch on', { ta: (await brief())?.ta, sw: await p.getByRole('switch').getAttribute('aria-checked') });

  // Parse / mapping
  await paste('Ad;Növ;Telefon\nYeni Alıcı MMC;Hüquqi;+994 50 111 22 33\nBakı Marketləri ASC;;+994 1\nX;;\nYeni Alıcı MMC;Fiziki;\nTest Fiziki;Şirkət;\nNömrəsiz;;abc12');
  show('P1 semicolon, header on', await brief());
  await toggle(); show('P2 header off', await brief()); await toggle();
  await paste('Ad,Telefon,Qeyd\n"Vergül, MMC","+994 55 123 45 67","dedi ""salam"""\nSadə Alıcı,,"çox; nöqtəli vergül"'); show('P3 comma + quotes', await brief());
  await paste('Ad\tNövü\tTelefon\nTab Alıcı\tFiziki\t050 123 45 67\n"Dırnaqlı"\t\t'); show('P4 tab', await brief());
  await paste('Ad;Növ,Telefon\nA1;B,C'); show('P5 tie', await brief());
  await paste('Adı Soyadı;Əlaqə nömrəsi;Ünvanı;VÖEN kodu;İzah;Qadın\nMüştəri Bir;050 1234567;Quba;123;qeyd;x'); show('P6 synonym headers', await brief());
  await paste('X;Y;Z\nAlpha Alıcı;Fiziki;050 123 45 67'); show('P7 header with no synonym', await brief());
  await toggle(); show('P8 same, header off', await brief()); await toggle();
  await paste('Ad;Növ;Telefon\nRagged Alıcı\nİkinci Alıcı;Fiziki;050 123 45 67;extra;more'); show('P9 ragged rows', await brief());
  await paste('Telefon;Ad\n050 111 22 33;Manual Alıcı'); show('P10 auto', await brief());
  await pick('Ad *', '— yoxdur'); show('P11 manual Ad -> yoxdur', await brief());
  await pick('Ad *', 'Sütun 2 — Ad'); show('P11b manual Ad -> Sütun 2 again', await brief());
  await pick('Telefon', 'Sütun 2 — Ad'); show('P12 Telefon -> Sütun 2 too', await brief());
  await toggle(); show('P13 toggle clears manual map', await brief()); await toggle();

  // Files
  const dir = mkdtempSync(join(tmpdir(), 'im1a-'));
  await file().setInputFiles('scripts/parity/s3-im/out/reg-fixture-bom-crlf.csv'); await p.waitForTimeout(400);
  show('L1 BOM + CRLF file', await brief());
  await paste('başqa mətn');
  await file().setInputFiles('scripts/parity/s3-im/out/reg-fixture-bom-crlf.csv'); await p.waitForTimeout(400);
  show('L2 same file again after an edit', (await brief())?.ta);
  await file().setInputFiles([]); await p.waitForTimeout(300); show('L3 picker emptied, text stays', (await brief())?.ta);
  await file().setInputFiles({ name: 'latin1.csv', mimeType: 'text/csv', buffer: Buffer.from([0x41, 0x64, 0x0a, 0x4d, 0xfc, 0x73, 0x74, 0x65, 0x72, 0x69, 0x20, 0x4c, 0x61, 0x74, 0x69, 0x6e, 0x31]) });
  await p.waitForTimeout(400); show('L4 Latin-1 bytes', await brief());
  const xlsx = join(dir, 'parties-import.xlsx');
  execFileSync('python', ['-I', 'scripts/parity/s3-im/im1a-make-xlsx.py', xlsx]);
  const before = await p.evaluate(() => performance.getEntriesByType('resource').filter((r) => /read-excel-file|readSheet/i.test(r.name)).length);
  await file().setInputFiles(xlsx); await p.waitForTimeout(1200);
  const after = await p.evaluate(() => performance.getEntriesByType('resource').filter((r) => /read-excel-file/i.test(r.name)).map((r) => r.name.replace(/^.*\/node_modules\//, '')).slice(0, 3));
  show('X1 .xlsx file (lazy chunk loaded only now)', { ...(await brief()), chunkBefore: before, chunkAfter: after });
  await paste('Ad\nAb');
  await file().setInputFiles({ name: 'xarab.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from('bu zip deyil') });
  await p.waitForTimeout(800);
  show('X2 broken .xlsx', { ta: (await brief())?.ta, toast: await p.evaluate(() => [...document.querySelectorAll('[role="status"], [role="alert"]')].map((e) => e.innerText.trim()).filter(Boolean)) });
} catch (e) {
  console.log('ERR', e.message.slice(0, 500));
}
await browser.close();
