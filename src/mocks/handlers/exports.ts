import { http } from 'msw';
import { todayIso } from '@/features/plantings';
import { formatDate } from '@/shared/lib/format';
import { env } from '@/shared/config/env';
import { apiError, ok } from '../respond';
import { guard, seesMoney } from '../session';
import type { Role } from '@/features/auth';
import { EXPORT_TYPES } from '@/features/exports';
import { farmsOf, filterWriteOffs, outOfScope, params, READERS, writeOffRows } from './finance';
import { stockCsvRows } from './materials';

const v1 = `${env.apiBaseUrl}/v1`;

// AN-115 (inferred paths): the export drawer's files, built by the backend from its own data. `ziyan` (S3 B3, audit
// F2-10) and `anbar` (S3 B10a, AN-89) are mocked; the other types answer 501 until their slices (AN-115, AN-144, AN-156,
// AN-164, AN-174, AN-175).
/**
 * Who reads each file: a type without money is for every reader of a view that opens the drawer, the Operator too
 * (Materiallar, P:274-276, P:14231-14232, gate B10a G-1); the money types stay with the finance readers.
 */
const STOCK_READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'OPERATOR', 'VIEWER'];
const readersOf = (request: Request) =>
  EXPORT_TYPES.find((item) => item.type === params(request).get('type'))?.money === false
    ? STOCK_READERS
    : READERS;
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

const NAMES: Record<string, string> = { ziyan: 'ziyan', anbar: 'anbar' };
const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;

function rowsOf(request: Request) {
  const scoped = farmsOf(request);
  if (!scoped) return { error: outOfScope() };
  const type = params(request).get('type') ?? '';
  const farmIds = scoped.map((farm) => farm.id);
  if (type === 'anbar') return { type, rows: stockCsvRows(farmIds, seesMoney(request)) };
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
      fileName: `agri-${NAMES[result.type] ?? result.type}-${today}.csv`,
      content: `\uFEFF${result.rows.map((line) => line.map(quote).join(';')).join('\r\n')}`,
      rowCount: result.rows.length - 1,
    });
  }),
];
