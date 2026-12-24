import i18n from 'i18next';
import { moduleWords, OPERATION_KEYS } from './labels';
import { instantAt, instantOf } from './window';

// The search by what the reader sees (BR-123 codes form, DOC2 :223-229, LGF1): the backend matches codes, so the app
// turns the typed text into the codes whose words hold it and into the time range a typed date names.

/** i, ı, I and İ as one letter, then lower case (DOC2 :218-221). */
export const fold = (text: string) => text.replace(/[İIı]/g, 'i').toLowerCase();

export type SearchKeys = {
  qModule: string[];
  qOperation: string[];
  qField: string[];
  qValue: string[];
  qFrom?: string;
  qTo?: string;
};

/** The backend's limit per key (`audit-list-query.dto.ts` `@ArrayMaxSize(50)`). */
const MAX_CODES = 50;
const pad = (value: number) => String(value).padStart(2, '0');
/** `YYYY-MM-DD` when the day exists (31.02 does not). */
function dayOf(year: number, month: number, day: number) {
  const date = new Date(year, month - 1, day);
  return date.getMonth() === month - 1 && date.getDate() === day
    ? `${String(year)}-${pad(month)}-${pad(day)}`
    : null;
}

/**
 * The whole text «DD.MM.YYYY HH:mm» that minute, «DD.MM.YYYY» that day, «MM.YYYY» that month (the browser's zone); a
 * day, month or hour may have one digit. Anchored: «3.12.2026» is that day, not the month «12.2026» inside it (gate
 * LGF + MX G-6).
 */
function rangeOf(text: string): { qFrom: string; qTo: string } | null {
  const numbers = (match: RegExpExecArray) => match.slice(1).map(Number);
  const minute = /^(\d{1,2})\.(\d{1,2})\.(\d{4}) (\d{1,2}):(\d{2})$/.exec(text);
  if (minute) {
    const [dd = 0, mm = 0, yyyy = 0, hh = 0, mi = 0] = numbers(minute);
    const day = dayOf(yyyy, mm, dd);
    if (day === null || hh > 23 || mi > 59) return null;
    const time = `${pad(hh)}:${pad(mi)}`;
    return { qFrom: instantAt(day, `${time}:00`), qTo: instantAt(day, `${time}:59.999`) };
  }
  const date = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text);
  if (date) {
    const [dd = 0, mm = 0, yyyy = 0] = numbers(date);
    const day = dayOf(yyyy, mm, dd);
    return day === null ? null : { qFrom: instantOf(day, 'start'), qTo: instantOf(day, 'end') };
  }
  const month = /^(\d{1,2})\.(\d{4})$/.exec(text);
  if (month) {
    const [mm = 0, yyyy = 0] = numbers(month);
    const first = dayOf(yyyy, mm, 1);
    // Day 0 of the next month is this month's last day.
    const last = first && dayOf(yyyy, mm, new Date(yyyy, mm, 0).getDate());
    return first && last ? { qFrom: instantOf(first, 'start'), qTo: instantOf(last, 'end') } : null;
  }
  return null;
}

/**
 * The codes whose az or en word holds the typed text (a module code to `qModule`; an operation code or its last part to
 * `qOperation`, «rədd edildi» / «refused» as `forbidden`; a diff field to `qField`; an enum value code to `qValue`, by
 * the words the change line shows, gate LGF + MX G-3) and the range of a typed date (DOC2 :223-227).
 */
export function searchKeys(text: string): SearchKeys {
  const typed = fold(text.trim());
  const words = [i18n.getFixedT('az'), i18n.getFixedT('en')];
  const holds = (
    key:
      | (typeof moduleWords)[number][1]
      | `audit.operations.${(typeof OPERATION_KEYS)[number] | 'refused'}`,
  ) => words.some((t) => fold(t(key)).includes(typed));
  // `audit.fields.<field>`: the change line's field words.
  const fields = words.flatMap((t) =>
    Object.entries(t('audit.fields', { returnObjects: true }) as Record<string, string>),
  );
  const codesOf = (pairs: [string, string][]) =>
    [
      ...new Set(pairs.filter(([, word]) => fold(word).includes(typed)).map(([code]) => code)),
    ].slice(0, MAX_CODES);
  // `audit.values.<field>.<CODE>`: the enum value words (BR-125 kind `enum`).
  const values = words.flatMap((t) =>
    Object.values(
      t('audit.values', { returnObjects: true }) as Record<string, Record<string, string>>,
    ).flatMap((byCode) => Object.entries(byCode)),
  );
  const range = rangeOf(text.trim());
  return {
    qModule: moduleWords.filter(([, key]) => holds(key)).map(([code]) => code),
    qOperation: [
      ...OPERATION_KEYS.filter((key) => holds(`audit.operations.${key}`)),
      ...(holds('audit.operations.refused') ? ['forbidden'] : []),
    ],
    qField: codesOf(fields),
    qValue: codesOf(values),
    ...range,
  };
}
