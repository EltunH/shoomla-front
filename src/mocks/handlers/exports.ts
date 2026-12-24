import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import type { ModuleId } from '@/shared/config/routes';
import { actorLabel, changeLine, moduleLabel, operationBadge } from '@/features/audit';
import { todayIso } from '@/features/plantings';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import { env } from '@/shared/config/env';
import { logAudit } from '../audit';
import { AUDIT_FIELDS } from '../auditFields';
import { apiError, ok } from '../respond';
import { accountFromRequest, askedFarmId, guard, heldFarmsOf, seesMoney } from '../session';
import { readerJournal } from './audit';
import { defaultLevel, roleSchema } from '@/features/auth';
import { EXPORT_TYPES } from '@/features/exports';
import {
  filterWriteOffs,
  financeCsvRows,
  mayaCsvRows,
  mayaExplainCsvRows,
  outOfScope,
  params,
  writeOffRows,
} from './finance';
import { tabelCsvRows } from '../attendance';
import { db } from '../db';
import { workCsvRows } from './fieldWork';
import { kvartalCsv } from './land';
import { stockCsvRows } from './materials';

const v1 = `${env.apiBaseUrl}/v1`;

// AN-115 (inferred paths): the export drawer's files, built by the backend from its own data. `ziyan` (S3 B3, audit
// F2-10), `anbar` (S3 B10a, AN-89), `fw` (S3 B20a, AN-144), `tabel` (S3 B20b, AN-164), `kvartal` (S3 B20c, AN-156)
// and `fin` / `maya` / `mayaiz` (S3 FC3, AN-115) and `audit` (LG4, AN-174) are mocked; `cilame` answers 501 (AN-175).
/**
 * Who reads each file: the roles that read the type's module (owner Q131 b, replaces gate B10a G-1: the prototype gives
 * every type without money to every role, P:14231-14232); «Baxır» includes export (Müzakirə 1f), so on the farm the
 * caller's level of that module decides, and a money file needs «Pul məbləğlərini görür» (R-63; group RE5). An unknown
 * type reads as a finance one.
 */
const readersOf = (module: ModuleId) =>
  roleSchema.options.filter((role) => defaultLevel(role, module) !== 'none');
const exportOf = (request: Request) => {
  const item = EXPORT_TYPES.find((type) => type.type === params(request).get('type'));
  const module = item?.module ?? 'finance';
  return { roles: readersOf(module), options: { module, money: item?.money ?? true } };
};
const guardExport = (request: Request) => {
  const { roles, options } = exportOf(request);
  return guard(request, roles, options);
};
const CATEGORY = {
  TREE_LOSS: 'Ağac itkisi',
  PRODUCT: 'Məhsul',
  MATERIAL: 'Material',
  STOCKTAKE: 'Sayım fərqi',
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
      : row.source === 'STOCKTAKE'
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
  fin: 'maliyye',
  maya: 'maya-deyeri',
  mayaiz: 'maya-izahat',
  fw: 'sahe-isleri',
  anbar: 'anbar',
  tabel: 'davamiyyet-tabeli',
  audit: 'audit',
};
/** The audit file's row cap, the list's (`audit.constant.ts:44`, BR-124 proposal). */
const AUDIT_FILE_CAP = 10_000;
const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;
/** The file text: a BOM, every value quoted, «;», CRLF, no line break after the last row (P:14280-14281, P:14317). */
export const csvText = (rows: readonly string[][]) =>
  `﻿${rows.map((line) => line.map(quote).join(';')).join('\r\n')}`;
/** AN-195: a cell that a spreadsheet would read as a formula gets a leading «'» (the party file, owner Q169 a). */
export const formulaSafe = (value: string) => (/^[=+\-@\t\r]/.test(value) ? `'${value}` : value);
const safeRow = (row: string[]) => row.map(formulaSafe);

/**
 * LG4 (AN-174): the audit journal file, the caller's journal in the page's filter (`from`, `to`, `q`; lg.md «sual
 * olmayanlar», vault 3.15.3), newest first, worded as the journal shows it (P:14252: Kim, Modul, Əməliyyat, Dəyişiklik,
 * Nə vaxt); the page sends its header orchard and filters (owner Q678 b, Q677 b).
 */
function auditCsv(request: Request): Response | string[][] {
  const journal = readerJournal(request);
  if ('error' in journal) return journal.error;
  const az = i18n.getFixedT('az');
  // The reader's farms name a farm id, as the screen does (gate LG G-1).
  const farms = accountFromRequest(request)?.farms ?? [];
  const head = ['Kim', 'Modul', 'Əməliyyat', 'Dəyişiklik', 'Nə vaxt'];
  const body = journal.rows.map((row) =>
    [
      actorLabel(row, az),
      moduleLabel(row.sourceModule, az),
      operationBadge(row.operation, az).label,
      // The values worded by the same catalogue as the table (gate LGF + MX G-2).
      changeLine(row, az, farms, AUDIT_FIELDS),
      formatDateTime(row.occurredAt),
    ].map(formulaSafe),
  );
  return [head, ...body];
}

function rowsOf(request: Request) {
  if (params(request).get('type') === 'audit') {
    const file = auditCsv(request);
    return file instanceof Response ? { error: file } : { type: 'audit', rows: file };
  }
  const scoped = heldFarmsOf(request);
  if (!scoped) return { error: outOfScope() };
  const type = params(request).get('type') ?? '';
  const farmIds = scoped.map((farm) => farm.id);
  if (type === 'anbar') return { type, rows: stockCsvRows(scoped, seesMoney(request)) };
  if (type === 'fw') return { type, rows: workCsvRows(scoped, askedFarmId(request) !== null) };
  // The name carries the orchard's term (owner Q132 b), so the backend gives it with the rows.
  if (type === 'kvartal') {
    return { type, ...kvartalCsv(scoped, askedFarmId(request) !== null, seesMoney(request)) };
  }
  // The sheet month the screen shows, else this month (`s.davAy || today`, P:14259).
  if (type === 'tabel') {
    const month = params(request).get('month') || todayIso().slice(0, 7);
    return { type, rows: tabelCsvRows(scoped, db.attendanceDays, month) };
  }
  // The money files (S3 FC3, AN-115): only finance readers get here (`readersOf`), all of them with money (R-63).
  const allFarms = askedFarmId(request) === null;
  if (type === 'fin') return { type, rows: financeCsvRows(farmIds).map(safeRow) };
  if (type === 'maya') return { type, rows: mayaCsvRows(farmIds, allFarms).map(safeRow) };
  if (type === 'mayaiz') {
    return { type, rows: mayaExplainCsvRows(farmIds, allFarms).map(safeRow) };
  }
  if (type !== 'ziyan') {
    return { error: apiError(501, 'UNKNOWN', `Export ${type} is not built yet`) };
  }
  return {
    type,
    rows: ziyanRows(request, farmIds),
  };
}

// Listed before the land handlers (`mocks/handlers.ts`), so «export» is not read as a parcel id.
export const exportHandlers = [
  // BW8j9: the backend's kvartal CSV `GET /v1/parcels/export?farmId` (LAND EXPORT): `text/csv` outside the envelope, the
  // name in `Content-Disposition`. Rows and name as the frontend file had them (owner Q132 b: the orchard's term, asked of
  // the backend in BR-09); «Baxır» includes export (Müzakirə 1f), so every Bağlar reader gets it.
  http.get(`${v1}/parcels/export`, async ({ request }) => {
    const denied = await guard(request, readersOf('orchards'), { module: 'orchards' });
    if (denied) return denied;
    const scoped = heldFarmsOf(request);
    if (!scoped) return outOfScope();
    const { name, rows } = kvartalCsv(scoped, askedFarmId(request) !== null, seesMoney(request));
    return new HttpResponse(csvText(rows), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="agri-${name}-${todayIso()}.csv"`,
      },
    });
  }),
  http.get(`${v1}/exports/preview`, async ({ request }) => {
    const denied = await guardExport(request);
    if (denied) return denied;
    const result = rowsOf(request);
    if (result.error) return result.error;
    const rowCount = result.rows.length - 1;
    // BR-124 proposal (LGF3-5): the audit file counts like the list's `total`, capped.
    return result.type === 'audit'
      ? ok({
          rowCount: Math.min(rowCount, AUDIT_FILE_CAP),
          rowCountCapped: rowCount > AUDIT_FILE_CAP,
        })
      : ok({ rowCount, rowCountCapped: false });
  }),
  // The file: CSV UTF-8 with a BOM, `;`, CRLF, every value quoted (P:14280-14281); the audit line is the backend's.
  http.get(`${v1}/exports`, async ({ request }) => {
    const denied = await guardExport(request);
    if (denied) return denied;
    const result = rowsOf(request);
    if (result.error) return result.error;
    // The local day like `_todayIso()` (P:7977, gate G-9).
    const today = todayIso();
    const fileName = `agri-${'name' in result ? result.name : (NAMES[result.type] ?? result.type)}-${today}.csv`;
    const rowCount = result.rows.length - 1;
    // BR-124 proposal: never a silently cut audit file; over the cap the user narrows the window (LGF3-5).
    if (result.type === 'audit' && rowCount > AUDIT_FILE_CAP)
      return apiError(
        422,
        'VALIDATION',
        `The file would hold more than ${String(AUDIT_FILE_CAP)} rows`,
        {
          rule: '3.15.3-export-cap',
          details: { cap: AUDIT_FILE_CAP },
        },
      );
    const user = accountFromRequest(request);
    // The audit file writes its own journal row «Hesabat · ixrac» (P:14284; the operation code is to come, AN-174).
    if (result.type === 'audit' && user)
      logAudit(user, {
        // The export's orchard, as the backend's export rows carry it (`parcel.service.ts:68-77`, OA1-4).
        farmId: askedFarmId(request),
        sourceModule: 'report',
        operation: 'audit_exported',
        diff: [
          { field: 'fileName', old: null, new: fileName },
          { field: 'rowCount', old: null, new: rowCount },
        ],
      });
    return ok({ fileName, content: csvText(result.rows), rowCount });
  }),
];
