import { NAME_MAX, NAME_MIN, PHONE_MAX } from './schemas';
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

/** The backend's name key (case and İ / I / ı folded, Z-18; mock `names.ts`). */
export const nameKey = (name: string) => name.trim().replace(/[İIı]/g, 'i').toLowerCase();
const PHONE_TEXT = /^[+\d\s()-]+$/;
/** The customer «Növ» values, any case and İ/I/ı (P:9491; the backend's `legalForm`, BR-28). */
const LEGAL_FORMS = ['fiziki', 'hüquqi'];

/**
 * The prototype's row rules the backend lacks (P:9485-9497, owner Q542 b, BR-76; input checks, no figure): a name of one
 * character (an empty one is the backend's own refusal), a name over 120 (Q168 a), a phone that is not digits / «+» /
 * spaces / «()-», has fewer than 5 digits or is over 20 characters, a name a party of another type of the orchard holds
 * (Z-17 b); in the prototype's order also a name an earlier line of the file holds (P:9487, Q610 a) and a customer
 * «Növ» other than Fiziki / Hüquqi (P:9491, Q167 a; gate BG1b G-50). The first broken rule, or null.
 */
export function partyImportRule(
  { name, phone, nov = '' }: { name: string; phone: string; nov?: string },
  type: PartyType,
  parties: readonly { name: string; type: PartyType }[],
  earlier: readonly string[] = [],
) {
  if (name !== '' && name.length < NAME_MIN) return { code: 'NAME_SHORT', value: name } as const;
  if (name.length > NAME_MAX) return { code: 'NAME_LONG', value: name } as const;
  const key = nameKey(name);
  if (name !== '' && earlier.some((other) => nameKey(other) === key)) {
    return { code: 'NAME_REPEATED', value: name } as const;
  }
  if (type === 'CUSTOMER' && nov !== '' && !LEGAL_FORMS.includes(nameKey(nov))) {
    return { code: 'NOV_INVALID', value: nov } as const;
  }
  if (
    phone !== '' &&
    (!PHONE_TEXT.test(phone) || phone.replace(/\D/g, '').length < 5 || phone.length > PHONE_MAX)
  ) {
    return { code: 'PHONE_INVALID', value: phone } as const;
  }
  if (name !== '' && parties.some((party) => party.type !== type && nameKey(party.name) === key)) {
    return { code: 'NAME_TAKEN', value: name } as const;
  }
  return null;
}

/**
 * The materials catalogue import (BF1, owner Q250 a; `_impCfg.materials` P:9414, synonyms P:9409): «phı» too, because
 * the header fold turns «PHI (gün)» into «phı (gün)» (owner Q638 a: the owner's template maps its PHI column).
 */
export const MATERIAL_IMPORT_SYNONYMS = {
  name: PARTY_IMPORT_SYNONYMS.name,
  unit: ['vahid', 'unit', 'ölçü', 'olcu'],
  minQ: ['min'],
  phi: ['phi', 'phı', 'gözləmə', 'gozleme'],
  dozaN: ['doza norması', 'doza normasi', 'dozan'],
  dozaU: ['doza vahidi', 'dozau'],
} as const;

export type MaterialImportField = keyof typeof MATERIAL_IMPORT_SYNONYMS;
export const MATERIAL_IMPORT_FIELDS = Object.keys(
  MATERIAL_IMPORT_SYNONYMS,
) as MaterialImportField[];
/** The number fields (P:9414 `num`): their preview cell shows «2,5» as «2.5» (P:9488). */
export const MATERIAL_NUMBER_FIELDS: readonly MaterialImportField[] = ['minQ', 'phi', 'dozaN'];
// The backend's template header (BR-96): the owner's file `sources/import-sablonlar/4-materiallar.csv`.
export const MATERIAL_IMPORT_HEADER = [
  'Ad',
  'Vahid',
  'Min qalıq',
  'PHI (gün)',
  'Doza norması',
  'Doza vahidi',
] as const;

/** A number cell of at least 0 as the prototype reads it (P:9488 `_pnum`: «2,5» = 2.5). */
export const isImportNumber = (cell: string) => {
  const value = Number(cell.replace(',', '.'));
  return cell !== '' && Number.isFinite(value) && value >= 0;
};

/**
 * The «Bağ» column of a «Bütün bağlar» catalogue export (owner Q645 a), read back by the import (Q651 a, Q658 a): a
 * mapping field of every catalogue import, sent after the template's columns; the backend picks the orchard's rows.
 */
export const CATALOG_FARM_FIELD = 'farm';
export const CATALOG_FARM_COLUMN = 'Bağ';
export const CATALOG_FARM_SYNONYMS = ['bağ', 'bag', 'farm'] as const;

/**
 * The mapped rows as a catalogue template CSV (BR-96, BR-99, BR-101, BR-103): the header, then one line per row in
 * order; the «Bağ» column last when a row has a cell in it (Q651 a), else the template alone.
 */
const catalogImportCsv =
  (header: readonly string[], fields: readonly string[]) =>
  (rows: readonly Record<string, string | number>[]) => {
    const sent = rows.some((row) => String(row[CATALOG_FARM_FIELD] ?? '').trim())
      ? [...fields, CATALOG_FARM_FIELD]
      : fields;
    return [
      [...header, ...(sent === fields ? [] : [CATALOG_FARM_COLUMN])].join(';'),
      ...rows.map((row) => sent.map((field) => csvCell(String(row[field] ?? ''))).join(';')),
    ].join('\n');
  };

export const materialImportCsv = catalogImportCsv(MATERIAL_IMPORT_HEADER, MATERIAL_IMPORT_FIELDS);

/** «Nümunə şablon (CSV)» (owner Q164 a): the owner's own file as it is. */
export const MATERIAL_IMPORT_TEMPLATE = {
  fileName: 'import-sablon-materials.csv',
  content: `${BOM}${MATERIAL_IMPORT_HEADER.join(';')}\r\nBordo qarışığı;litr;20;14;300;ml/100L\r\nDamcı borusu 16mm;metr;500;;;\r\n`,
};

/** The worker categories import (BF1b, owner Q250 a; `_impCfg.workers` P:9413, synonyms P:9409). */
export const WORKER_IMPORT_SYNONYMS = {
  name: PARTY_IMPORT_SYNONYMS.name,
  rate: ['kişi', 'kisi', 'qiymət', 'qiymet', 'rate', 'günlük', 'gunluk'],
  rateF: ['qadın', 'qadin', 'ratef'],
} as const;

export type WorkerImportField = keyof typeof WORKER_IMPORT_SYNONYMS;
export const WORKER_IMPORT_FIELDS = Object.keys(WORKER_IMPORT_SYNONYMS) as WorkerImportField[];
// The backend's template header (BR-99): the owner's file `sources/import-sablonlar/3-gunemuzd-kateqoriyalari.csv`.
export const WORKER_IMPORT_HEADER = ['Kateqoriya adı', 'Kişi ₼/gün', 'Qadın ₼/gün'] as const;
export const workerImportCsv = catalogImportCsv(WORKER_IMPORT_HEADER, WORKER_IMPORT_FIELDS);

/** «Nümunə şablon (CSV)» (owner Q164 a): the owner's own file as it is. */
export const WORKER_IMPORT_TEMPLATE = {
  fileName: 'import-sablon-workers.csv',
  content: `${BOM}${WORKER_IMPORT_HEADER.join(';')}\r\nBudama ustası;35;30\r\nYığım fəhləsi;25;25\r\n`,
};

/** The varieties catalogue import (BF1c, owner Q250 a, Q233 b; `_impCfg.varieties` P:9415, synonyms P:9409). */
export const VARIETY_IMPORT_SYNONYMS = {
  name: PARTY_IMPORT_SYNONYMS.name,
  product: ['məhsul', 'mehsul', 'product', 'meyvə', 'meyve'],
  ripen: ['yetişmə', 'yetisme', 'ripen'],
  keep: ['saxlama', 'keep'],
} as const;

export type VarietyImportField = keyof typeof VARIETY_IMPORT_SYNONYMS;
export const VARIETY_IMPORT_FIELDS = Object.keys(VARIETY_IMPORT_SYNONYMS) as VarietyImportField[];
// The backend's template header (BR-101): the owner's file `sources/import-sablonlar/5-sortlar.csv`.
export const VARIETY_IMPORT_HEADER = ['Sort adı', 'Məhsul', 'Yetişmə', 'Saxlama'] as const;
export const varietyImportCsv = catalogImportCsv(VARIETY_IMPORT_HEADER, VARIETY_IMPORT_FIELDS);

/** «Nümunə şablon (CSV)» (owner Q164 a): the owner's own file as it is (its months and «5 ay»: Q642 a, Q643 a). */
export const VARIETY_IMPORT_TEMPLATE = {
  fileName: 'import-sablon-varieties.csv',
  content: `${BOM}${VARIETY_IMPORT_HEADER.join(';')}\r\nQala alması;Alma;Sentyabr;5 ay\r\nNar Göyçay;Nar;Oktyabr;3 ay\r\n`,
};

/** The task types import (BF1d, owner Q250 a; `_impCfg.tasks` P:9416, synonyms P:9409). */
export const TASK_IMPORT_SYNONYMS = {
  name: PARTY_IMPORT_SYNONYMS.name,
  unit: MATERIAL_IMPORT_SYNONYMS.unit,
  norm: ['norma', 'adambaşı', 'adambasi'],
} as const;

export type TaskImportField = keyof typeof TASK_IMPORT_SYNONYMS;
export const TASK_IMPORT_FIELDS = Object.keys(TASK_IMPORT_SYNONYMS) as TaskImportField[];
// The backend's template header (BR-103): the owner's file `sources/import-sablonlar/6-emeliyyat-novleri.csv`.
export const TASK_IMPORT_HEADER = ['Ad', 'Vahid', 'Norma (adambaşı/gün)'] as const;
export const taskImportCsv = catalogImportCsv(TASK_IMPORT_HEADER, TASK_IMPORT_FIELDS);

/** «Nümunə şablon (CSV)» (owner Q164 a): the owner's own file as it is («ağac» is no unit of the seed: Q637 a). */
export const TASK_IMPORT_TEMPLATE = {
  fileName: 'import-sablon-tasks.csv',
  content: `${BOM}${TASK_IMPORT_HEADER.join(';')}\r\nKöklərin açılması;cərgə;8\r\nQış budaması;ağac;40\r\n`,
};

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
