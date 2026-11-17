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
