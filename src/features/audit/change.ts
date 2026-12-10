import type { TFunction } from 'i18next';
import { MODULES } from '@/shared/config/routes';
import { formatDate, formatDateTime, formatMoney, formatNumber } from '@/shared/lib/format';
import type { AuditEntry, AuditField } from './schemas';

// «Köhnə → Yeni» (P:2881, map §5, §11): the backend sends the change raw (`diff[{field, old, new}]`, `docNo`, `reason`).
// The table line, the audit file and the detail name what the app can, the rest as sent (owner Q681 a; names behind
// ids AN-350, units and kinds AN-352; LG2-20, LG4-17 .. LG4-23, gate LG G-1).

/** A raw value as text: none «—», a text or number as is, anything else as JSON. */
const valueText = (value: unknown) =>
  value === null || value === undefined
    ? '—'
    : typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
      ? String(value)
      : JSON.stringify(value);

type Farms = readonly { id: string; name: string }[];
type Fields = readonly AuditField[];

/** The catalogue entry of a row's field: its module, else the part before «:» (`finance:expense` → `finance`). */
const entryOf = (row: AuditEntry, field: string, fields: Fields) =>
  fields.find((item) => item.module === row.sourceModule && item.field === field) ??
  fields.find((item) => item.module === row.sourceModule.split(':')[0] && item.field === field);

/**
 * The value by its catalogue kind (BR-125, LGF2-2): money ₼, cm metres, int a number, date a day, instant a time, enum
 * its word (a value with no word as sent). Without an entry: a farm id of the reader → its name, `…Cm` in metres,
 * `amount` in ₼, a day or an instant as the app writes dates.
 */
function namedValue(
  field: string,
  raw: unknown,
  farms: Farms,
  t: TFunction,
  entry: AuditField | undefined,
) {
  const kind = entry?.kind;
  if (typeof raw === 'number' && kind === 'money') return formatMoney(raw);
  if (typeof raw === 'number' && kind === 'cm') return `${formatNumber(raw / 100)} m`;
  if (typeof raw === 'number' && kind === 'int') return formatNumber(raw);
  if (typeof raw === 'string' && kind === 'date') return formatDate(raw);
  if (typeof raw === 'string' && kind === 'instant') return formatDateTime(raw);
  if (typeof raw === 'string' && kind === 'enum')
    return t(`audit.values.${field}.${raw}`, { defaultValue: raw });
  if (typeof raw === 'number' && field.endsWith('Cm')) return `${formatNumber(raw / 100)} m`;
  if (typeof raw === 'number' && field === 'amount') return formatMoney(raw);
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return formatDate(raw);
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}T[\d:.]+(Z|[+-]\d{2}:\d{2})$/.test(raw))
    return formatDateTime(raw);
  return farms.find((farm) => farm.id === raw)?.name ?? valueText(raw);
}

/**
 * A per-user rights row (BR-185 «Journal», gate UPR2 G-1) words its cells as the role editor does: `<module>` the
 * menu's word, `<module>.<key>` «{module} · {switch}», a level «Görmür / Baxır / Tam»; a switch the journal's «verildi /
 * alındı» (P:9605, P:9613). null: not a cell (the name and the farm parts).
 */
function rightsWords(field: string, t: TFunction) {
  const [module = '', key] = field.split('.');
  const nav: Partial<Record<string, string>> = t('shell.nav', { returnObjects: true });
  const word = (MODULES as readonly string[]).includes(module) ? nav[module] : undefined;
  if (word === undefined) return null;
  const switches: Partial<Record<string, string>> = t('registry.roles.toggles', {
    returnObjects: true,
  });
  const levels: Partial<Record<string, string>> = t('registry.roles.options', {
    returnObjects: true,
  });
  return {
    label: key ? `${word} · ${switches[key] ?? key}` : word,
    value: (raw: unknown) =>
      typeof raw === 'boolean'
        ? t(raw ? 'audit.switch.on' : 'audit.switch.off')
        : ((typeof raw === 'string' ? levels[raw] : undefined) ?? valueText(raw)),
  };
}

/** A row's field label and value words: a rights row's cells by `rightsWords`, the rest by the field catalogue. */
function wordsOf(row: AuditEntry, t: TFunction, farms: Farms, fields: Fields) {
  const rights = (field: string) =>
    row.operation.startsWith('user_permissions_') ? rightsWords(field, t) : null;
  return {
    label: (field: string) => rights(field)?.label ?? fieldLabel(field, t),
    value: (field: string, raw: unknown) =>
      rights(field)?.value(raw) ?? namedValue(field, raw, farms, t, entryOf(row, field, fields)),
  };
}

/** A part whose value did not change names the record (a rights row's user and farm): shown without an arrow. */
const unchanged = (part: AuditEntry['diff'][number]) =>
  part.old != null && JSON.stringify(part.old) === JSON.stringify(part.new);

/**
 * `docNo` first, then the change: a create (every `old` empty) as «— → Field: new · …», else «Field: old → new» joined
 * « · », an export's own row as «— → {file} ({n} sətir)» (P:14284); the `reason` last, except on a refusal (its English
 * reason gives way to the errorCode text, LG4-24); «—» when nothing is left (P:10145).
 */
export function changeLine(row: AuditEntry, t: TFunction, farms: Farms, fields: Fields = []) {
  // A part with both sides empty says nothing: left out, as the detail does (gate LG R2-4).
  const diff = row.diff.filter((part) => part.old != null || part.new != null);
  const created = diff.length > 0 && diff.every((part) => part.old == null);
  const { label, value } = wordsOf(row, t, farms, fields);
  const file = diff.find((part) => part.field === 'fileName')?.new;
  const count = diff.find((part) => part.field === 'rowCount')?.new;
  const changes =
    created && diff.length === 2 && file != null && count != null
      ? [`— → ${t('audit.exportedFile', { file: valueText(file), count: valueText(count) })}`]
      : created
        ? [
            `— → ${diff.map((part) => `${label(part.field)}: ${value(part.field, part.new)}`).join(' · ')}`,
          ]
        : diff.map((part) =>
            unchanged(part)
              ? `${label(part.field)}: ${value(part.field, part.new)}`
              : `${label(part.field)}: ${value(part.field, part.old)} → ${value(part.field, part.new)}`,
          );
  const reason = row.errorCode === null ? row.reason : null;
  const parts = [row.docNo, ...changes, reason].filter((part) => part !== null && part !== '');
  return parts.length ? parts.join(' · ') : '—';
}

/** The diff fields the app has a word for; any other is shown as sent (the field catalogue, AN-352). */
export const FIELD_KEYS = [
  'status',
  'note',
  'amount',
  'kind',
  'op',
  'name',
  'surname',
  'type',
  'email',
  'varietyId',
  'plantDate',
  'taskTypeId',
  'businessDate',
  'rowSpacingCm',
  'treeSpacingCm',
  'farmId',
  'productId',
  'lastLoginAt',
  'fileName',
  'rowCount',
  'paidUntil', // LIC2c3 C-14: the customer's payment rows (BR-170 «Journal»)
  'reference',
] as const;
type FieldKey = (typeof FIELD_KEYS)[number];
const isFieldKey = (value: string): value is FieldKey =>
  (FIELD_KEYS as readonly string[]).includes(value);
const fieldLabel = (field: string, t: TFunction) =>
  isFieldKey(field) ? t(`audit.fields.${field}`) : field;

export type DetailPart = { key: string; value: string };

/**
 * «Dəyişiklik — təfərrüat» (P:10145-10168, map §7): `docNo` first as «Sənəd» (a refusal's text per `errorCode` in its
 * place, LG4-24), then one part per diff field (a create its new value, else «old → new»; both empty: none), the
 * `reason` as «Səbəb» (not a refusal's English one), the `rule` as «Qayda». Values the app can name are named (owner Q681
 * a): a farm id of the reader, `…Cm` in metres, `amount` in ₼, a day or an instant as the app writes dates; the rest
 * as sent (names behind ids AN-350, units and kinds AN-352).
 */
export function detailParts(
  row: AuditEntry,
  t: TFunction,
  farms: Farms,
  fields: Fields = [],
): DetailPart[] {
  const { label, value } = wordsOf(row, t, farms, fields);
  const changes = row.diff
    .filter((part) => part.old != null || part.new != null)
    .map((part) => ({
      key: label(part.field),
      value:
        part.old == null || unchanged(part)
          ? value(part.field, part.new)
          : `${value(part.field, part.old)} → ${value(part.field, part.new)}`,
    }));
  const refusal =
    row.errorCode === null
      ? null
      : t(`audit.refusals.${row.errorCode}`, { defaultValue: row.errorCode });
  return [
    ...(row.docNo ? [{ key: t('audit.detail.doc'), value: row.docNo }] : []),
    ...(refusal ? [{ key: t('audit.detail.doc'), value: refusal }] : []),
    ...changes,
    ...(row.reason && row.errorCode === null
      ? [{ key: t('audit.detail.reason'), value: row.reason }]
      : []),
    ...(row.rule ? [{ key: t('audit.detail.rule'), value: row.rule }] : []),
  ];
}
