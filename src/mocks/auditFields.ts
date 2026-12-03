// The field catalogue of the mock journal (BR-125 proposal `GET /v1/audit/fields`, DOC2 :340-348, LGF2): per module and
// diff field its kind, no words; every (module, field) pair the mock's journal writes (`audit.ts` derived rows, the
// journal of `journal.ts` and the export row). `of`: the member kinds of a list's elements.

export type MockAuditField = {
  module: string;
  field: string;
  kind: string;
  values?: string[];
  of?: Record<string, string>;
};

export const AUDIT_FIELDS: readonly MockAuditField[] = [
  { module: 'land', field: 'rowSpacingCm', kind: 'cm' },
  { module: 'land', field: 'note', kind: 'text' },
  { module: 'plantings', field: 'varietyId', kind: 'id' },
  { module: 'plantings', field: 'plantDate', kind: 'date' },
  { module: 'field-work', field: 'taskTypeId', kind: 'id' },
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
  { module: 'finance', field: 'lines', kind: 'list', of: { amount: 'money' } },
  { module: 'registry:parties', field: 'type', kind: 'text' },
  { module: 'registry:parties', field: 'name', kind: 'text' },
  { module: 'registry:employees', field: 'name', kind: 'text' },
  { module: 'registry:employees', field: 'surname', kind: 'text' },
  { module: 'auth', field: 'lastLoginAt', kind: 'instant' },
  { module: 'report', field: 'fileName', kind: 'text' },
  { module: 'report', field: 'rowCount', kind: 'int' },
];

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
  const strip = (value: unknown, of: Record<string, string>) =>
    Array.isArray(value)
      ? value.map((item: unknown) =>
          typeof item === 'object' && item !== null
            ? Object.fromEntries(Object.entries(item).filter(([key]) => of[key] !== 'money'))
            : item,
        )
      : value;
  return diff
    .filter((part) => entry(part.field)?.kind !== 'money')
    .map((part) => {
      const of = entry(part.field)?.of;
      return of ? { ...part, old: strip(part.old, of), new: strip(part.new, of) } : part;
    });
}
