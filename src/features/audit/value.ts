import type { TFunction } from 'i18next';
import {
  formatDate,
  formatDateTime,
  formatHectares,
  formatKgExact,
  formatMoney,
  formatNumber,
  formatPerKg,
  formatUpTo,
} from '@/shared/lib/format';
import type { AuditEntry, AuditForm } from './schemas';

// The words of a journal value by its catalogue form (BR-125, slice A4). The API's figures are only written, not computed.

export type Farms = readonly { id: string; name: string }[];
type Context = { names: AuditEntry['names']; farms: Farms; t: TFunction };

/** A raw value as text: none «—», a text or number as is, anything else as JSON. */
export const valueText = (value: unknown) =>
  value === null || value === undefined
    ? '—'
    : typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
      ? String(value)
      : JSON.stringify(value);

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const INSTANT = /^\d{4}-\d{2}-\d{2}T[\d:.]+(Z|[+-]\d{2}:\d{2})$/;

/** A diff field's word; one the app has no word for is shown as sent. */
export const fieldWord = (field: string, t: TFunction) =>
  t(`audit.fields.${field}`, { defaultValue: field });

/** Where the base rows of a catalogue have their words: `registry.system.<catalogue>.<KEY>` (backend D16). */
const SYSTEM_WORDS: Partial<Record<string, readonly [string, string]>> = {
  product: ['products', ''],
  productCategory: ['prodcat', ''],
  variety: ['varieties', '.name'],
  taskType: ['tasks', ''],
  unit: ['units', '.name'],
  finCategory: ['fincat', ''],
  lossReason: ['losses', ''],
  material: ['materials', '.name'],
  machineType: ['machineTypes', ''],
};

/** The name behind an id (BR-122): a base row's by its `systemKey`, else the kept one, else the reader's farm; else null. */
export function nameOf(id: string, of: string | undefined, { names, farms, t }: Context) {
  const kept = names[id];
  if (!kept) return farms.find((farm) => farm.id === id)?.name ?? null;
  const words = of === undefined ? undefined : SYSTEM_WORDS[of];
  return kept.systemKey !== null && words
    ? t(`registry.system.${words[0]}.${kept.systemKey}${words[1]}`, { defaultValue: kept.name })
    : kept.name;
}

/** An `int`: the names whose scale the field name says (basis points, a rate × 10⁴, cm²), a year without grouping. */
function intText(field: string, raw: number) {
  if (field.endsWith('Bp')) return `${formatUpTo(raw / 100, 2)}%`;
  if (field === 'costPerKgE4') return formatPerKg(raw);
  // Ten-thousandths of a manat → qəpik.
  if (field.endsWith('E4')) return formatMoney(raw / 100);
  if (field === 'areaCm2') return `${formatUpTo(raw / 10_000, 2)} m²`;
  if (field.endsWith('Year')) return String(raw);
  return formatNumber(raw);
}

const isObject = (raw: unknown): raw is Record<string, unknown> =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw);

const NUMBERS = ['money', 'cm', 'm2', 'milli', 'gram', 'int'];
/** Whether the value has the form (a oneOf takes the first that fits; one that does not fit is shown as sent). */
function fits(form: AuditForm, raw: unknown): boolean {
  if (NUMBERS.includes(form.kind)) return typeof raw === 'number';
  if (form.kind === 'boolean') return typeof raw === 'boolean';
  if (form.kind === 'list') return Array.isArray(raw);
  if (form.kind === 'object') return isObject(raw);
  if (form.kind === 'oneOf') return form.forms?.some((item) => fits(item, raw)) === true;
  if (typeof raw !== 'string') return false;
  if (form.kind === 'date') return DAY.test(raw);
  if (form.kind === 'instant') return INSTANT.test(raw);
  return form.kind !== 'enum' || form.values?.includes(raw) !== false;
}

function numberText(form: AuditForm, field: string, raw: number, t: TFunction) {
  if (form.kind === 'money') return formatMoney(raw);
  if (form.kind === 'cm') return `${formatNumber(raw / 100)} m`;
  if (form.kind === 'm2') return `${formatHectares(raw, { digits: 2 })} ha`;
  if (form.kind === 'gram') return formatKgExact(raw);
  if (form.kind === 'int') return intText(field, raw);
  // milli: the unit of an item, a task, a piece, a dose or a row is the record's own and not in the entry: the number alone.
  const units: Partial<Record<string, string>> = t('audit.units', { returnObjects: true });
  return [formatUpTo(raw / 1000, 3), units[form.unit ?? '']].filter(Boolean).join(' ');
}

/** A value by its form: a list its elements, an object «Field: value» of its known members that have one. */
export function formText(form: AuditForm, field: string, raw: unknown, context: Context): string {
  const { t } = context;
  if (raw === null || raw === undefined || !fits(form, raw)) return valueText(raw);
  if (form.kind === 'oneOf') {
    const fitting = form.forms?.find((item) => fits(item, raw));
    return fitting ? formText(fitting, field, raw, context) : valueText(raw);
  }
  if (Array.isArray(raw)) {
    const { element } = form;
    if (raw.length === 0) return '—';
    return raw
      .map((item: unknown) => (element ? formText(element, field, item, context) : valueText(item)))
      .join(raw.some(isObject) ? '; ' : ', ');
  }
  if (isObject(raw)) {
    const parts = (form.shape ?? []).flatMap((member) =>
      member.field === undefined || raw[member.field] === null || raw[member.field] === undefined
        ? []
        : [
            `${fieldWord(member.field, t)}: ${formText(member, member.field, raw[member.field], context)}`,
          ],
    );
    return parts.length ? parts.join(', ') : '—';
  }
  if (typeof raw === 'number') return numberText(form, field, raw, t);
  if (typeof raw === 'boolean') return t(raw ? 'audit.answers.yes' : 'audit.answers.no');
  const text = valueText(raw);
  if (form.kind === 'date') return formatDate(text);
  if (form.kind === 'instant') return formatDateTime(text);
  if (form.kind === 'id') return nameOf(text, form.of, context) ?? text;
  if (form.kind !== 'enum') return text;
  return field === 'role' || field === 'baseRole'
    ? t(`shell.roles.${text}`, { defaultValue: text })
    : t(`audit.values.${field}.${text}`, { defaultValue: text });
}

/** A value the catalogue does not know: a named id, `…Cm` in metres, `amount` in ₼, a day or an instant; else as sent. */
export function plainText(field: string, raw: unknown, context: Context) {
  if (typeof raw === 'number' && field.endsWith('Cm')) return `${formatNumber(raw / 100)} m`;
  if (typeof raw === 'number' && field === 'amount') return formatMoney(raw);
  if (typeof raw !== 'string') return valueText(raw);
  if (DAY.test(raw)) return formatDate(raw);
  if (INSTANT.test(raw)) return formatDateTime(raw);
  return nameOf(raw, undefined, context) ?? raw;
}
