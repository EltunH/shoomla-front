import type { TFunction } from 'i18next';
import { formatRowRanges } from '@/features/plantings';
import { formatNumber, formatUpTo } from '@/shared/lib/format';
import { ROW_RANGE } from './schemas';
import type { WorkEntry, WorkStatus } from './types';

// Display and input conversion only: every quantity, wage and share arrives computed from the backend.

export { todayIso } from '@/features/plantings';

/** API integer scales: quantity unit × 1000, money in qepik, harvest in gram. */
export const MILLI = 1000;
export const QEPIK_PER_MANAT = 100;
export const GRAM_PER_KG = 1000;

/**
 * The same day one month earlier: default start of the journal range. Same `setMonth` as the prototype `_monthAgo`
 * (P:10842), including its month-end overflow (31.03 -> 03.03), to keep the default range identical.
 */
export function monthAgoIso(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  date.setMonth(date.getMonth() - 1);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The ISO date `offset` days away, in local calendar days (no UTC shift). */
/**
 * A typed count read like the prototype's `nn` (`_pnum`, P:8379-8382): thousands spaces dropped, the leading number of
 * the text («3abc» → 3, «+3» → 3), the last of «,» / «.» as the decimal mark when both occur, repeated marks as
 * thousands («2.5.1» → 251); not a number, 0 or negative → 0.
 */
export function headsOf(value: string): number {
  const text = value.replace(/(\d)[\s\u00a0\u202f]+(?=\d{3}(?!\d))/g, '$1').trim();
  const match = /^[-+]?[\d.,]+/.exec(text);
  if (!match) return 0;
  const isNegative = match[0].startsWith('-');
  let digits = match[0].replace(/^[-+]/, '');
  const comma = digits.lastIndexOf(',');
  const dot = digits.lastIndexOf('.');
  if (comma >= 0 && dot >= 0) {
    const mark = Math.max(comma, dot);
    digits = `${digits.slice(0, mark).replace(/[.,]/g, '')}.${digits.slice(mark + 1).replace(/[.,]/g, '')}`;
  } else if (comma >= 0) {
    digits =
      (digits.match(/,/g) ?? []).length > 1 ? digits.replace(/,/g, '') : digits.replace(',', '.');
  } else if (dot >= 0 && (digits.match(/\./g) ?? []).length > 1) {
    digits = digits.replace(/\./g, '');
  }
  const number = Number.parseFloat(digits);
  return Number.isFinite(number) && !isNegative && number > 0 ? number : 0;
}

export function addDaysIso(iso: string, offset: number): string {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + offset);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Whole days from an earlier ISO date to today, for the retro-date chip (prototype `_retroStrOf`, P:7651). */
export function daysBefore(iso: string, today: string): number {
  return Math.round(
    (new Date(`${today}T00:00:00`).getTime() - new Date(`${iso}T00:00:00`).getTime()) / 864e5,
  );
}

/** A crew line's day rate (qepik) as manat without the sign, e.g. 2500 -> «25». */
export function formatRate(qepik: number): string {
  // A piece rate keeps the four decimals of the backend's E4 (0,035 ₼ = 3,5 qepik, BW8g2); whole qepik show two.
  return Number.isInteger(qepik)
    ? formatNumber(qepik / QEPIK_PER_MANAT)
    : fromScaled(qepik, QEPIK_PER_MANAT);
}

/** A signed whole percent as the prototype prints it: «+25%», «-50%», «0%» (P:15359 `pct>0?'+':''`). */
export const signedPct = (pct: number) => `${pct > 0 ? '+' : ''}${String(pct)}%`;

/**
 * A backend figure (unit × 1000) with up to `digits` decimals: 1 for the norm rows and totals (prototype `_r1`, `_rr`,
 * P:15341, P:11045), 2 for raw per-head and dose figures; with its unit when given.
 */
export const formatFigure = (milli: number, unit: string | null, digits: 1 | 2 = 1) => {
  const value = formatUpTo(milli / MILLI, digits);
  return unit ? `${value} ${unit}` : value;
};

/** «1–10, 15»: the row ranges of a line. */
export const formatRows = (rowRanges: WorkEntry['rowRanges']) => formatRowRanges(rowRanges ?? []);

/** The most one quantity may be, in thousandths or grams (BE quantity.constant.ts:13). */
export const QUANTITY_MAX = 1_000_000_000_000;

/** Typed decimal («2,5») to the API's integer scale: manat -> qepik (100), quantity -> milli (1000), kq -> gram. */
export function toScaled(value: string, scale: number): number {
  return Math.round(Number(value.trim().replace(',', '.')) * scale);
}

/**
 * The API integer back as an input string, unrounded and without grouping (4500 -> «4,5»), so an untouched field
 * goes back as the same integer through `toScaled`.
 */
export const fromScaled = (value: number, scale: number) => String(value / scale).replace('.', ',');

/** «5» or «1-10» -> one row range; '' -> null (the whole parcel). */
export function toRowRanges(value: string): { fromRow: number; toRow: number }[] | null {
  const match = ROW_RANGE.exec(value.trim());
  if (!match) return null;
  const fromRow = Number(match[1]);
  return [{ fromRow, toRow: match[2] ? Number(match[2]) : fromRow }];
}

/**
 * «1-2 4-6, 8-12» -> row ranges (prototype P:14785: comma, space or semicolon between, spaces around «-»); the first
 * token that is not a row or a range comes back as `bad`, with `belowOne` when it is a row under 1 (P:14970 `a<1`,
 * «05» is row 5); '' -> null.
 */
export function parseRowList(
  value: string,
): { ranges: { fromRow: number; toRow: number }[] } | { bad: string; belowOne: boolean } | null {
  const parts = value
    .replace(/\s*[-–]\s*/g, '-')
    .split(/[\s,;]+/)
    .filter(Boolean);
  if (parts.length === 0) return null;
  const ranges: { fromRow: number; toRow: number }[] = [];
  for (const part of parts) {
    const match = /^(\d+)(?:-(\d+))?$/.exec(part);
    if (!match) return { bad: part, belowOne: false };
    const [from, to] = [Number(match[1]), Number(match[2] ?? match[1])];
    // Rows start at 1 (openapi `WorkRowRangeDTO` minimum 1; gate BG4 G-16, G-36).
    if (Math.min(from, to) < 1) return { bad: part, belowOne: true };
    ranges.push({ fromRow: Math.min(from, to), toRow: Math.max(from, to) });
  }
  return { ranges };
}

/** Status pill tone (prototype statusBadge P:8229: tamamlandı green, ləğv red, the rest «gözləmə» orange). */
export const STATUS_TONE: Record<WorkStatus, 'success' | 'danger' | 'pending'> = {
  PENDING: 'pending',
  COMPLETED: 'success',
  PARTIAL: 'pending',
  CANCELLED: 'danger',
};

/**
 * The crew of a line as the prototype's `w.crew` (P:14185): one name «{name} {n} nəfər», several «{A} + {B} · {n} nəfər»
 * (each name once, the monthly staff after the categories), a category with no stored name «İşçi»; empty without a crew,
 * «—» when the read carries no crew lines.
 * Built from `crew[]`, `staffIds` and the stored `names` (BR-22, BR-48) in the app language (FF-X-4, FF-d-5); an imported
 * line keeps its file's text when sent, else its `importedCrew` (BR-49).
 */
export function crewTextOf(
  entry: Pick<WorkEntry, 'crew' | 'staffIds' | 'names' | 'crewText' | 'imported' | 'importedCrew'>,
  t: TFunction,
): string {
  if (entry.imported) {
    if (entry.crewText) return entry.crewText;
    const crew = entry.importedCrew;
    return crew ? t('fieldWork.crewOne', { name: crew.name, count: crew.headcount }) : '';
  }
  // A read without the crew lines (no BR-48 `crew`, no detail workers) cannot name it.
  const crew = entry.crew;
  if (crew === null) return '—';
  if (crew.length + entry.staffIds.length === 0) return '';
  const names = [
    ...new Set([
      ...crew.map((line) => entry.names[line.categoryId] ?? t('fieldWork.crewWorker')),
      ...entry.staffIds.flatMap((id) => entry.names[id] ?? []),
    ]),
  ];
  const count = crew.reduce((sum, line) => sum + line.headcount, 0) + entry.staffIds.length;
  return names.length <= 1
    ? t('fieldWork.crewOne', { name: names[0] ?? t('fieldWork.crewWorker'), count })
    : t('fieldWork.crewMany', { names: names.join(' + '), count });
}
