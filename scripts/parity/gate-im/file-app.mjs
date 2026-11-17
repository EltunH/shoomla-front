// Gate IM round 1: the import modal's file input on the app (buffers, nothing written to disk during the run): an
// .xlsx (the unit-test fixture), a broken .xlsx, a BOM + CRLF CSV, Latin-1 bytes, an empty file, a .XLSX in upper case,
// then the journal import with the same .xlsx (its date cell). Usage: node scripts/parity/gate-im/file-app.mjs [width]
import { readFileSync } from 'node:fs';
import { appModal, chromium, flush, openApp, show, toasts } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const xlsx = Buffer.from(readFileSync('src/test/fixtures/parties-import.xlsx.b64', 'utf8').trim(), 'base64');
const browser = await chromium.launch();
try {
  for (const [route, label] of [['/registry/customers', 'reg'], ['/field-work', 'fwj']]) {
    const p = await openApp(browser, route, width, 900, 'sahib@shoomla.az');
    await p.locator('main h1').first().waitFor();
    await p.waitForTimeout(900);
    await p.getByRole('button', { name: 'İmport', exact: true }).click();
    await p.waitForTimeout(400);
    const dlg = p.locator('[role="dialog"]').last();
    const pick = async (tag, file) => {
      const chunks = [];
      p.on('request', (r) => { if (/read-excel-file/.test(r.url())) chunks.push(r.url().split('/').pop()); });
      await dlg.locator('input[type=file]').setInputFiles(file);
      await p.waitForTimeout(1600);
      const m = await appModal(p);
      show(`${label} ${tag}`, { text: (await dlg.locator('textarea').inputValue()).slice(0, 160), map: m.map, rows: m.rows.slice(0, 4), counts: m.counts, toast: await toasts(p), chunks: chunks.slice(0, 2) });
    };
    await pick('F1 xlsx', { name: 'parties.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: xlsx });
    await pick('F2 broken xlsx', { name: 'broken.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('not a zip at all') });
    await pick('F3 BOM CRLF csv', { name: 'bom.csv', mimeType: 'text/csv', buffer: Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from('Ad;Növ\r\nFayl Alıcı;Fiziki\r\n')]) });
    await pick('F4 latin-1', { name: 'latin.csv', mimeType: 'text/csv', buffer: Buffer.from([0x41, 0x64, 0x0a, 0x4d, 0xfc, 0x73, 0x74, 0x65, 0x72, 0x69]) });
    await pick('F5 empty file', { name: 'empty.csv', mimeType: 'text/csv', buffer: Buffer.alloc(0) });
    await pick('F6 upper-case .XLSX', { name: 'UPPER.XLSX', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: xlsx });
    await pick('F7 UTF-16 LE csv', { name: 'utf16.csv', mimeType: 'text/csv', buffer: Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('Ad\nUTF On Alt\n', 'utf16le')]) });
    show(`${label} accept`, await dlg.locator('input[type=file]').getAttribute('accept'));
    await p.context().close();
  }
} catch (error) {
  show('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  flush(`file-app-${width}.txt`);
}
