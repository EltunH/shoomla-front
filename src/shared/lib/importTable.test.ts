// S3 IM1a (inventory docs/inventory/drafts/registry-import-modal-im1a.md, map wiki/prototype/Registry Import Logic.md
// §3.1): reading pasted text or a file into a table, the header switch, the column count and the auto mapping.
import { autoMapColumns, readImportTable, sheetToText } from './importTable';

const PARTY_SYNONYMS = [
  ['ad', 'name', 'müştəri', 'musteri', 'təchizatçı', 'techizatci'],
  ['növ', 'nov', 'tip'],
  ['telefon', 'tel', 'phone', 'əlaqə', 'elaqe'],
  ['ünvan', 'unvan', 'address', 'addr'],
  ['vöen', 'voen'],
  ['qeyd', 'note', 'izah'],
];
const cells = (raw: string, hasHeader = true) =>
  readImportTable(raw, hasHeader).body.map((row) => row.cells);

test('I-11 B-7: CR removed, blank lines dropped; a header line only or blank lines only give no body row', () => {
  expect(readImportTable('', true)).toEqual({ header: null, body: [], columnCount: 0 });
  expect(readImportTable('   \n\n  ', true).body).toEqual([]);
  const headerOnly = readImportTable('Ad;Növ;Telefon', true);
  expect(headerOnly.header).toEqual(['Ad', 'Növ', 'Telefon']);
  expect(headerOnly.body).toEqual([]);
  expect(cells('Ad\r\n\r\n  \r\nAb\r\n')).toEqual([['Ab']]);
});

test('I-11 B-10: «;» wins when it gives more parts than «,»; cells trimmed', () => {
  expect(cells('Ad;Növ;Telefon\n Yeni Alıcı MMC ; Hüquqi ;+994 50 111 22 33')).toEqual([
    ['Yeni Alıcı MMC', 'Hüquqi', '+994 50 111 22 33'],
  ]);
});

test('I-11 B-12: «,» lines honour quotes and doubled quotes', () => {
  expect(
    cells(
      'Ad,Telefon,Qeyd\n"Vergül, MMC","+994 55 123 45 67","dedi ""salam"""\nSadə Alıcı,,"çox; nöqtəli vergül"',
    ),
  ).toEqual([
    ['Vergül, MMC', '+994 55 123 45 67', 'dedi "salam"'],
    ['Sadə Alıcı', '', 'çox; nöqtəli vergül'],
  ]);
});

test('I-11 B-13: a tab in line 1 splits on tabs only; quotes stay in the value', () => {
  expect(cells('Ad\tNövü\tTelefon\nTab Alıcı\tFiziki\t050 123 45 67\n"Dırnaqlı"\t\t')).toEqual([
    ['Tab Alıcı', 'Fiziki', '050 123 45 67'],
    ['"Dırnaqlı"', '', ''],
  ]);
});

test('I-11 B-14: a tie between «;» and «,» picks «,»', () => {
  const table = readImportTable('Ad;Növ,Telefon\nA1;B,C', true);
  expect(table.header).toEqual(['Ad;Növ', 'Telefon']);
  expect(table.body[0]?.cells).toEqual(['A1;B', 'C']);
});

test('I-12: switch on: line 1 is the header and rows are numbered from 2; off: every line from 1', () => {
  const raw = 'Ad;Növ\nBir;Fiziki\n\nİki;Hüquqi';
  expect(readImportTable(raw, true).body).toEqual([
    { line: 2, cells: ['Bir', 'Fiziki'] },
    { line: 3, cells: ['İki', 'Hüquqi'] },
  ]);
  const off = readImportTable(raw, false);
  expect(off.header).toBeNull();
  expect(off.body.map((row) => row.line)).toEqual([1, 2, 3]);
  expect(off.body[0]?.cells).toEqual(['Ad', 'Növ']);
});

test('I-13 B-17: the column count is the widest line', () => {
  const table = readImportTable(
    'Ad;Növ;Telefon\nRagged Alıcı\nİkinci Alıcı;Fiziki;050 123 45 67;extra;more',
    true,
  );
  expect(table.columnCount).toBe(5);
  expect(table.body[0]?.cells).toEqual(['Ragged Alıcı']);
});

test('I-14 B-10, B-15, B-16, B-14: auto mapping by header synonyms (İ→i, I→ı, lower case)', () => {
  const map = (raw: string) => autoMapColumns(PARTY_SYNONYMS, readImportTable(raw, true));
  expect(map('Ad;Növ;Telefon\nx;y;z')).toEqual([0, 1, 2, -1, -1, -1]);
  expect(map('Adı Soyadı;Əlaqə nömrəsi;Ünvanı;VÖEN kodu;İzah;Qadın\na;b;c;d;e;f')).toEqual([
    0, -1, 1, 2, 3, 4,
  ]);
  expect(map('X;Y;Z\na;b;c')).toEqual([-1, -1, -1, -1, -1, -1]);
  // One header cell may feed two fields.
  expect(map('Ad;Növ,Telefon\nA1;B,C')).toEqual([0, 0, 1, -1, -1, -1]);
  // «İ» folds to «i» (JS lower case alone gives «i̇»), «I» to «ı».
  expect(map('TELEFON;İZAH;AD\na;b;c')).toEqual([2, -1, 0, -1, -1, 1]);
  expect(map('ÜNVAN;NÖV\na;b')).toEqual([-1, 1, -1, 0, -1, -1]);
  // «TIP» folds to «tıp», not the synonym «tip» (the prototype's Azerbaijani folding).
  expect(map('AD;TIP\na;b')).toEqual([0, -1, -1, -1, -1, -1]);
});

test('I-14 B-11: switch off maps field i to column i when that column exists', () => {
  const table = readImportTable('X;Y;Z\nAlpha Alıcı;Fiziki;050 123 45 67', false);
  expect(autoMapColumns(PARTY_SYNONYMS, table)).toEqual([0, 1, 2, -1, -1, -1]);
  expect(autoMapColumns(PARTY_SYNONYMS, readImportTable('', false))).toEqual([
    -1, -1, -1, -1, -1, -1,
  ]);
});

test('Q166 b: an Excel sheet becomes tab text; numbers, booleans and dates as text, line breaks in a cell as spaces', () => {
  expect(
    sheetToText([
      ['Ad', 'Növ', 'VÖEN', 'Tarix'],
      ['Excel Alıcı', null, 1401234567, new Date('2025-12-09T00:00:00.000Z')],
      ['Bakı,\nNizami küç.', true, 12.5, null],
    ]),
  ).toBe(
    'Ad\tNöv\tVÖEN\tTarix\nExcel Alıcı\t\t1401234567\t2025-12-09\nBakı, Nizami küç.\ttrue\t12.5\t',
  );
});

test("Q169 a: one leading «'» of a cell is dropped (the export guard of AN-195), with any delimiter", () => {
  expect(cells("Ad;Telefon\n'Alıcı;'+994 12 555 10 20\n''İki;x'")).toEqual([
    ['Alıcı', '+994 12 555 10 20'],
    ["'İki", "x'"],
  ]);
  expect(cells("Ad\tTelefon\n'Tab\t '-5")).toEqual([['Tab', '-5']]);
  expect(readImportTable("'Ad;Növ\nA;B", true).header).toEqual(['Ad', 'Növ']);
});
