import { fromScaled, MILLI, QEPIK_PER_MANAT, toScaled } from '@/features/field-work';

// The opening stock import `anb` (P:9421, S3 IM3): its fields in mapping order with the header words that map a column
// to them automatically (`_impSyn`, P:9409; matched as «header contains word» after Azerbaijani lower case). The
// material list keeps the prototype's shared name words.
export const STOCK_IMPORT_SYNONYMS = {
  material: [
    'ad',
    'name',
    'müştəri',
    'musteri',
    'təchizatçı',
    'techizatci',
    'kateqoriya',
    'sort',
    'material',
    'əməliyyat',
    'emeliyyat',
  ],
  qty: ['fakt', 'kəmiyyət', 'kemiyyet', 'miqdar', 'qty'],
  price: ['qiymət', 'qiymet', 'price'],
  note: ['qeyd', 'note', 'izah'],
} as const;

export type StockImportField = keyof typeof STOCK_IMPORT_SYNONYMS;

export const STOCK_IMPORT_FIELDS: readonly StockImportField[] = [
  'material',
  'qty',
  'price',
  'note',
];

/**
 * «Nümunə şablon (CSV)» (owner Q164 a): no owner file exists for the opening stock (`sources/import-sablonlar`), so it
 * is the prototype's header line with a BOM (P:9572-9573).
 */
export const STOCK_IMPORT_TEMPLATE = {
  fileName: 'import-sablon-anb.csv',
  content: '\uFEFFMaterial;Miqdar;Qiymət (₼/vahid);Qeyd\n',
};

/** The backend's template header (BE:src/modules/imports/imports.constant.ts:40), in the order of the fields. */
export const STOCK_IMPORT_HEADER = ['Material', 'Miqdar', 'Qiymət (₼/vahid)', 'Qeyd'] as const;

/** A whole-cell number (owner Q163 b): digits or groups of three after single spaces, one «,» or «.» decimal part. */
const IMPORT_NUMBER = /^(\d{1,3}(?: \d{3})+|\d+)(?:[.,]\d+)?$/;

/**
 * A number cell at the scale the stock keeps (owner Q187 a: a quantity in thousandths, a price in qəpik, rounded as the
 * purchase form; the backend refuses more decimals); null when the cell is not a number (the backend refuses it).
 */
export function importScaled(cell: string, scale: number): number | null {
  const text = cell.trim().replace(/\u00a0/g, ' ');
  return IMPORT_NUMBER.test(text) ? toScaled(text.replace(/ /g, ''), scale) : null;
}

/** The mapped cells of one row, trimmed, with the quantity and the price at their scale (null = not a number). */
export function stockImportCells(row: Readonly<Record<string, string | number>>) {
  const cell = (field: StockImportField) => String(row[field] ?? '').trim();
  const [qty, price] = [cell('qty'), cell('price')];
  return {
    material: cell('material'),
    qty,
    price,
    note: cell('note'),
    qtyMilli: importScaled(qty, MILLI),
    priceQepik: price === '' ? null : importScaled(price, QEPIK_PER_MANAT),
  };
}

/** A cell holding «;», «"» or a line break goes quoted, «"» doubled (BE:src/modules/imports/utils/csv.helper.ts). */
const csvCell = (value: string) =>
  /[;"\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;

/**
 * The rows as the backend's template CSV: the header, then one line per row in order (a pasted cell holds no line
 * break, so the backend's line N is row N - 2); a number cell rounded and written with the decimal comma, any other
 * cell as typed.
 */
export const stockImportCsv = (rows: readonly Readonly<Record<string, string | number>>[]) =>
  [
    STOCK_IMPORT_HEADER.join(';'),
    ...rows.map((row) => {
      const cells = stockImportCells(row);
      return [
        cells.material,
        cells.qtyMilli === null ? cells.qty : fromScaled(cells.qtyMilli, MILLI),
        cells.priceQepik === null ? cells.price : fromScaled(cells.priceQepik, QEPIK_PER_MANAT),
        cells.note,
      ]
        .map(csvCell)
        .join(';');
    }),
  ].join('\n');
