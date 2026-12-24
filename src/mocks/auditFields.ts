import type { ApiSchemas } from '@/shared/api';

// The field catalogue of the mock journal (openapi `GET /v1/audit/fields`, BR-125, LGF2): per module and diff field its
// form, no words; every (module, field) pair the mock's journal writes (`audit.ts` derived rows, the journal of
// `journal.ts` and the export row). `moneyRead` marks what a reader without the money right does not get.

export type MockAuditField = ApiSchemas['AuditFieldResponseDTO'];
/** An entry of the table below: `moneyRead` false unless its kind is money. */
type Entry = Omit<MockAuditField, 'moneyRead'>;

const ENTRIES: readonly Entry[] = [
  { module: 'land', field: 'rowSpacingCm', kind: 'cm' },
  { module: 'land', field: 'note', kind: 'text' },
  { module: 'plantings', field: 'varietyId', kind: 'id', of: 'variety' },
  { module: 'plantings', field: 'plantDate', kind: 'date' },
  { module: 'field-work', field: 'taskTypeId', kind: 'id', of: 'taskType' },
  { module: 'field-work', field: 'businessDate', kind: 'date' },
  {
    module: 'field-work',
    field: 'status',
    kind: 'enum',
    values: ['PENDING', 'COMPLETED', 'PARTIAL', 'CANCELLED', 'CONFIRMED'],
  },
  { module: 'finance', field: 'kind', kind: 'enum', values: ['INCOME', 'EXPENSE', 'CAPEX'] },
  { module: 'finance', field: 'amount', kind: 'money' },
  { module: 'finance', field: 'status', kind: 'enum', values: ['CONFIRMED', 'VOID'] },
  { module: 'finance', field: 'op', kind: 'text' },
  {
    module: 'finance',
    field: 'lines',
    kind: 'list',
    element: {
      kind: 'object',
      moneyRead: false,
      shape: [
        { field: 'varietyId', kind: 'id', of: 'variety', moneyRead: false },
        { field: 'quantityGram', kind: 'gram', moneyRead: false },
        { field: 'amount', kind: 'money', moneyRead: true },
      ],
    },
  },
  { module: 'registry:parties', field: 'type', kind: 'text' },
  { module: 'registry:parties', field: 'name', kind: 'text' },
  { module: 'registry:employees', field: 'name', kind: 'text' },
  { module: 'registry:employees', field: 'surname', kind: 'text' },
  { module: 'auth', field: 'lastLoginAt', kind: 'instant' },
  { module: 'report', field: 'fileName', kind: 'text' },
  { module: 'report', field: 'rowCount', kind: 'int' },
];
export const AUDIT_FIELDS: readonly MockAuditField[] = ENTRIES.map((entry) => ({
  ...entry,
  moneyRead: entry.kind === 'money',
}));

/** A row's diff without its money (document 1 «How a hidden amount is sent» item 1: left out, never 0; BR-125). */
export function withoutMoney<T extends { field: string; old: unknown; new: unknown }>(
  module: string,
  diff: readonly T[],
): T[] {
  const entry = (field: string) =>
    AUDIT_FIELDS.find(
      (item) =>
        (item.module === module || item.module === module.split(':')[0]) && item.field === field,
    );
  const strip = (value: unknown, hidden: readonly string[]) =>
    Array.isArray(value)
      ? value.map((item: unknown) =>
          typeof item === 'object' && item !== null
            ? Object.fromEntries(Object.entries(item).filter(([key]) => !hidden.includes(key)))
            : item,
        )
      : value;
  return diff
    .filter((part) => entry(part.field)?.moneyRead !== true)
    .map((part) => {
      const hidden = (entry(part.field)?.element?.shape ?? [])
        .filter((member) => member.moneyRead)
        .map((member) => member.field);
      return hidden.length
        ? { ...part, old: strip(part.old, hidden), new: strip(part.new, hidden) }
        : part;
    });
}
