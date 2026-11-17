// The field-work journal import `fwj` (P:9422, S3 IM4): its fields in mapping order with the header words that map a
// column to them automatically (`_impSyn`, P:9409; matched as «header contains word» after Azerbaijani lower case).
// The kvartal field also takes the orchard's own term (owner Q179 a; added where the term is known).
export const JOURNAL_IMPORT_SYNONYMS = {
  date: ['tarix', 'date'],
  task: ['iş növü', 'is novu', 'əməliyyat', 'emeliyyat', 'task'],
  kv: ['kvartal', 'sahə', 'sahe', 'block'],
  who: ['briqada', 'kateqoriya', 'işçi', 'isci'],
  count: ['say', 'nəfər', 'nefer', 'count'],
  qty: ['fakt', 'kəmiyyət', 'kemiyyet', 'miqdar', 'qty'],
  note: ['qeyd', 'note', 'izah'],
} as const;

export type JournalImportField = keyof typeof JOURNAL_IMPORT_SYNONYMS;

export const JOURNAL_IMPORT_FIELDS: readonly JournalImportField[] = [
  'date',
  'task',
  'kv',
  'who',
  'count',
  'qty',
  'note',
];

/**
 * «Nümunə şablon (CSV)» (owner Q164 a): the owner's `sources/import-sablonlar/7-sahe-isleri-jurnali.csv` with a BOM; its
 * second sample names the kvartal in full, «3-cü kvartal» alone fits two kvartals of Quba Bağı (owner Q174 a).
 */
export const JOURNAL_IMPORT_TEMPLATE = {
  fileName: 'import-sablon-fwj.csv',
  content:
    '﻿Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd\n' +
    '20.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;Daimi briqada;3;12;köhnə dəftərdən köçürülüb\n' +
    '21.08.2026;Dərmanlama;Alma bağı · 3-cü kvartal;Həmyəlidən gələnlər;4;6;\n',
};
