import type { PartyType } from './types';

// Header words that map a column to a party field automatically (`_impSyn`, P:9409; matched as «header contains
// word» after Azerbaijani lower case). The name list keeps the prototype's catalogue words.
export const PARTY_IMPORT_SYNONYMS = {
  name: [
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
  nov: ['növ', 'nov', 'tip'],
  phone: ['telefon', 'tel', 'phone', 'əlaqə', 'elaqe'],
  addr: ['ünvan', 'unvan', 'address', 'addr'],
  voen: ['vöen', 'voen'],
  note: ['qeyd', 'note', 'izah'],
} as const;

export type PartyImportField = keyof typeof PARTY_IMPORT_SYNONYMS;

/** Fields in mapping order (P:9411-9412); landowners have no «Növ» (owner Q165 b). */
export const PARTY_IMPORT_FIELDS: Record<PartyType, readonly PartyImportField[]> = {
  CUSTOMER: ['name', 'nov', 'phone', 'addr', 'voen', 'note'],
  SUPPLIER: ['name', 'nov', 'phone', 'addr', 'voen', 'note'],
  LANDOWNER: ['name', 'phone', 'addr', 'voen', 'note'],
};

const BOM = '\uFEFF';
// The backend's party template header (BE:src/modules/imports/imports.constant.ts:19) and its fields in that order.
const HEADER = 'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd';
const TEMPLATE_FIELDS: readonly PartyImportField[] = [
  'name',
  'nov',
  'phone',
  'addr',
  'voen',
  'note',
];

/** A cell holding «;», «"» or a line break goes quoted, «"» doubled (BE:src/modules/imports/utils/csv.helper.ts). */
const csvCell = (value: string) =>
  /[;"\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;

/**
 * The mapped rows as the backend's template CSV (owner Q511 a): the header, then one line per row in order, so the
 * backend's line N is row N - 2; a field the tab has not (the landowners' «Növ») stays empty.
 */
export const partyImportCsv = (rows: readonly Record<string, string | number>[]) =>
  [
    HEADER,
    ...rows.map((row) =>
      TEMPLATE_FIELDS.map((field) => csvCell(String(row[field] ?? ''))).join(';'),
    ),
  ].join('\n');

/**
 * «Nümunə şablon (CSV)» files (owner Q164 a): the owner's own `sources/import-sablonlar/1-techizatcilar.csv` as it is;
 * `2-musteriler.csv` with valid «Növ» values, its «Pərakəndə» / «Topdan» are not import kinds (owner Q167 a); the
 * landowner import has no owner file, so its template is the header line of its fields, as the prototype's (P:9572).
 */
export const PARTY_IMPORT_TEMPLATES: Record<PartyType, { fileName: string; content: string }> = {
  CUSTOMER: {
    fileName: 'import-sablon-customers.csv',
    content: `${BOM}${HEADER}\r\nAraz Market ASC;Hüquqi;012 345 67 89;Bakı;1409876543;sezon alıcısı\r\nXaçmaz Meyvə MMC;Hüquqi;070 111 22 33;Xaçmaz;;ixrac tərəfdaşı\r\n`,
  },
  SUPPLIER: {
    fileName: 'import-sablon-suppliers.csv',
    content: `${BOM}${HEADER}\r\nAqroKimya Servis MMC;Gübrə-dərman;050 123 45 67;Bakı, Nizami küç. 12;1401234567;əsas dərman təchizatçısı\r\nQuba Ting Bazası;Ting;055 987 65 43;Quba rayonu;;\r\n`,
  },
  LANDOWNER: {
    fileName: 'import-sablon-landowners.csv',
    content: `${BOM}Ad;Telefon;Ünvan;VÖEN;Qeyd\n`,
  },
};
