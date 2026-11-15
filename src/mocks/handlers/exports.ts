import { http } from 'msw';
import { todayIso } from '@/features/plantings';
import { formatDate } from '@/shared/lib/format';
import { env } from '@/shared/config/env';
import { apiError, ok } from '../respond';
import { guard, seesMoney, userFromRequest } from '../session';
import { canSee, roleSchema } from '@/features/auth';
import { EXPORT_TYPES } from '@/features/exports';
import { filterWriteOffs, outOfScope, params, writeOffRows } from './finance';
import { tabelCsvRows } from '../attendance';
import { db } from '../db';
import { workCsvRows } from './fieldWork';
import { kvartalCsv } from './land';
import { stockCsvRows } from './materials';

const v1 = `${env.apiBaseUrl}/v1`;

// AN-115 (inferred paths): the export drawer's files, built by the backend from its own data. `ziyan` (S3 B3, audit
// F2-10), `anbar` (S3 B10a, AN-89), `fw` (S3 B20a, AN-144), `tabel` (S3 B20b, AN-164) and `kvartal` (S3 B20c, AN-156)
// are mocked; the other types answer 501 until their slices (AN-115, AN-174, AN-175).
/**
 * Who reads each file: the roles that read the type's module (owner Q131 b, replaces gate B10a G-1: the prototype gives
 * every type without money to every role, P:14231-14232). An unknown type reads as a finance one.
 */
const readersOf = (request: Request) => {
  const module =
    EXPORT_TYPES.find((item) => item.type === params(request).get('type'))?.module ?? 'finance';
  return roleSchema.options.filter((role) => canSee(role, module));
};
const CATEGORY = {
  TREE_LOSS: 'Ağac itkisi',
  PRODUCE: 'Məhsul',
  MATERIAL: 'Material',
  COUNT_DIFF: 'Sayım fərqi',
  MACHINERY: 'Texnika',
  INFRASTRUCTURE: 'İnfrastruktur',
  OTHER: 'Digər',
} as const;

/** The Ziyan journal rows as the prototype writes them (P:14248); no «Dəyər (₼)» without money (P:14231-14236). */
function ziyanRows(request: Request, farmIds: string[]) {
  const rows = filterWriteOffs(writeOffRows(farmIds), params(request));
  const money = seesMoney(request);
  const head = [
    'Tarix',
    'Kateqoriya',
    'Nə itib',
    'Təsvir',
    'Miqdar',
    'Dəyər (₼)',
    'Səbəb',
    'Yazan',
    'Mənbə',
  ];
  const body = rows.map((row) => [
    formatDate(row.businessDate),
    CATEGORY[row.category],
    row.object,
    row.description ?? '',
    // P:13736, P:14248: trees grouped by `thou` (plain space), other quantities the raw number with a dot.
    row.treeCount !== null
      ? `${String(row.treeCount).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ağac`
      : row.quantityMilli !== null
        ? [String(row.quantityMilli / 1000), row.unit].filter(Boolean).join(' ')
        : '',
    row.value !== null && row.value > 0 ? String(row.value / 100) : '',
    row.reason ?? '',
    row.createdByName ?? '',
    row.source === 'TREE_LOSS'
      ? 'ağac itkisi (D-11)'
      : row.source === 'COUNT'
        ? 'sayım fərqi'
        : row.source === 'DISPOSAL'
          ? row.fromParcelName
            ? `sahədən (${row.fromParcelName})`
            : 'anbardan'
          : 'əl qeydi',
  ]);
  const all = [head, ...body];
  const drop = money ? -1 : head.indexOf('Dəyər (₼)');
  return all.map((line) => line.filter((_, index) => index !== drop));
}

const NAMES: Record<string, string> = {
  ziyan: 'ziyan',
  fw: 'sahe-isleri',
  anbar: 'anbar',
  tabel: 'davamiyyet-tabeli',
};
const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;

/**
 * The orchards a file covers: the asked one, or every orchard the user holds («Bütün bağlar»), as the journal, tabel and
 * land reads take them (finance `farmsOf` knows only Quba and Şamaxı); null = an orchard outside the scope (403).
 */
function orchardsOf(request: Request) {
  const farmId = params(request).get('farmId');
  const own = userFromRequest(request)?.farms ?? [];
  if (!farmId) return own;
  const asked = own.filter((farm) => farm.id === farmId);
  return asked.length ? asked : null;
}

function rowsOf(request: Request) {
  const scoped = orchardsOf(request);
  if (!scoped) return { error: outOfScope() };
  const type = params(request).get('type') ?? '';
  const farmIds = scoped.map((farm) => farm.id);
  if (type === 'anbar') return { type, rows: stockCsvRows(scoped, seesMoney(request)) };
  if (type === 'fw') return { type, rows: workCsvRows(scoped, params(request).has('farmId')) };
  // The name carries the orchard's term (owner Q132 b), so the backend gives it with the rows.
  if (type === 'kvartal') {
    return { type, ...kvartalCsv(scoped, params(request).has('farmId'), seesMoney(request)) };
  }
  // The sheet month the screen shows, else this month (`s.davAy || today`, P:14259).
  if (type === 'tabel') {
    const month = params(request).get('month') || todayIso().slice(0, 7);
    return { type, rows: tabelCsvRows(scoped, db.attendanceDays, month) };
  }
  if (type !== 'ziyan') {
    return { error: apiError(501, 'UNKNOWN', `Export ${type} is not built yet`) };
  }
  return {
    type,
    rows: ziyanRows(request, farmIds),
  };
}

export const exportHandlers = [
  http.get(`${v1}/exports/preview`, ({ request }) => {
    const denied = guard(request, readersOf(request));
    if (denied) return denied;
    const result = rowsOf(request);
    if (result.error) return result.error;
    return ok({ rowCount: result.rows.length - 1 });
  }),
  // The file: CSV UTF-8 with a BOM, `;`, CRLF, every value quoted (P:14280-14281); the audit line is the backend's.
  http.get(`${v1}/exports`, ({ request }) => {
    const denied = guard(request, readersOf(request));
    if (denied) return denied;
    const result = rowsOf(request);
    if (result.error) return result.error;
    // The local day like `_todayIso()` (P:7977, gate G-9).
    const today = todayIso();
    return ok({
      fileName: `agri-${'name' in result ? result.name : (NAMES[result.type] ?? result.type)}-${today}.csv`,
      content: `\uFEFF${result.rows.map((line) => line.map(quote).join(';')).join('\r\n')}`,
      rowCount: result.rows.length - 1,
    });
  }),
];
