import i18n from 'i18next';
import { describe, expect, test } from 'vitest';
import { changeLine, detailParts } from '@/features/audit';

// Slice A4, fix 5 (docs/backend/sync-2026-12/a4.md #12, #13): a journal value is worded by its catalogue form
// (`GET /v1/audit/fields`, BR-125) and an id by the row's `names` (BR-122). The forms below are the live catalogue's.

const az = i18n.getFixedT('az');
type Row = Parameters<typeof changeLine>[0];
type Fields = NonNullable<Parameters<typeof changeLine>[3]>;
const FARMS = [{ id: 'farm-1', name: 'Quba Bağı' }];
const row = (diff: Row['diff'], more: Partial<Row> = {}): Row => ({
  id: 'a-1',
  occurredAt: '2026-12-03T08:00:00.000Z',
  actorKind: 'USER',
  actorId: null,
  actorName: 'Sahib',
  actorRole: 'OWNER',
  farmId: 'farm-1',
  sourceModule: 'finance',
  sourceEntityId: null,
  operation: 'event_updated',
  diff,
  reason: null,
  docNo: null,
  errorCode: null,
  rule: null,
  names: {},
  namesApproximate: false,
  ...more,
});
const plain = (text: string) => text.replaceAll('\u00a0', ' ');
/** The words of one new value under one catalogue form. */
const worded = (form: Omit<Fields[number], 'module'>, value: unknown, more: Partial<Row> = {}) => {
  const [part] = detailParts(row([{ field: form.field, old: null, new: value }], more), az, FARMS, [
    { module: 'finance', ...form },
  ]);
  return plain(`${part!.key}: ${part!.value}`);
};

describe('BS2-A4 audit values by the catalogue', () => {
  test.each([
    [{ field: 'contractAreaM2', kind: 'm2' }, 38_800, 'Müqavilə sahəsi: 3,88 ha'],
    [{ field: 'litresMilli', kind: 'milli', unit: 'litre' }, 12_500, 'Litr: 12,5 L'],
    [{ field: 'doseMilli', kind: 'milli', unit: 'doseUnit' }, 125, 'Doza: 0,125'],
    [{ field: 'quantityGram', kind: 'gram' }, 2_500, 'Çəki: 2,5 kq'],
    [{ field: 'isCapex', kind: 'boolean' }, true, 'Sərmayədir: Bəli'],
    [{ field: 'isCapex', kind: 'boolean' }, false, 'Sərmayədir: Xeyr'],
    [{ field: 'buyYear', kind: 'int' }, 2024, 'Alış ili: 2024'],
    [{ field: 'marginBp', kind: 'int' }, 1_250, 'Marja: 12,5%'],
    [{ field: 'payMethod', kind: 'enum', values: ['CASH'] }, 'CASH', 'Ödəniş üsulu: Nağd'],
    [{ field: 'role', kind: 'enum', values: ['MANAGER'] }, 'MANAGER', 'Rol: Menecer'],
    // A value that does not have its form, and a kind the app does not know, are shown as sent.
    [{ field: 'amount', kind: 'money' }, 'x1', 'Məbləğ: x1'],
    [{ field: 'note', kind: 'novel' }, 'abc', 'Qeyd: abc'],
  ])('%o %s', (form, value, text) => {
    expect(worded(form, value)).toBe(text);
  });

  test('an id by the kept names: a base row by its key, another as kept, one without a name as sent', () => {
    const names = {
      'c-1': { name: 'Fuel', systemKey: 'FUEL' },
      'c-2': { name: 'Mənim', systemKey: null },
      'c-3': { name: 'New base', systemKey: 'NOT_KNOWN' },
    };
    const form = { field: 'categoryId', kind: 'id', of: 'finCategory' };
    expect(worded(form, 'c-1', { names })).toBe('Kateqoriya: Yanacaq');
    expect(worded(form, 'c-2', { names })).toBe('Kateqoriya: Mənim');
    expect(worded(form, 'c-3', { names })).toBe('Kateqoriya: New base');
    expect(worded(form, 'c-9', { names })).toBe('Kateqoriya: c-9');
    expect(worded({ field: 'toFarmId', kind: 'id', of: 'farm' }, 'farm-1')).toBe(
      'Hədəf bağ: Quba Bağı',
    );
  });

  test('a list, an object and a oneOf by their members; a member without a value is left out', () => {
    const names = { 'v-1': { name: 'Golden Delicious', systemKey: null } };
    const lines = {
      field: 'lines',
      kind: 'list',
      element: {
        kind: 'object',
        shape: [
          { field: 'varietyId', kind: 'id', of: 'variety' },
          { field: 'quantityGram', kind: 'gram' },
          { field: 'price', kind: 'money' },
        ],
      },
    };
    const value = [
      { varietyId: 'v-1', quantityGram: 5_000, price: 150 },
      { varietyId: 'v-1', quantityGram: 1_000, price: null },
    ];
    expect(worded(lines, value, { names })).toBe(
      'Sətirlər: Sort: Golden Delicious, Çəki: 5 kq, Qiymət: 1,50 ₼; Sort: Golden Delicious, Çəki: 1 kq',
    );
    expect(worded(lines, [])).toBe('Sətirlər: —');
    expect(
      worded(
        { field: 'varietyIds', kind: 'list', element: { kind: 'id', of: 'variety' } },
        ['v-1', 'v-2'],
        { names },
      ),
    ).toBe('Sortlar: Golden Delicious, v-2');
    const either = {
      field: 'value',
      kind: 'oneOf',
      forms: [{ kind: 'money' }, { kind: 'text' }],
    };
    expect(worded(either, 500)).toBe('Dəyər: 5 ₼');
    expect(worded(either, 'boş')).toBe('Dəyər: boş');
  });

  test('a field name made at run time: a batch by its name, a role’s level and switch', () => {
    const fields: Fields = [
      { module: 'materials', field: 'batch:{batch}', kind: 'milli', unit: 'itemUnit' },
      {
        module: 'registry:users',
        field: '{holder}.{module}',
        kind: 'enum',
        values: ['NONE', 'VIEW', 'FULL'],
        keys: { module: { values: ['finance'] } },
      },
      {
        module: 'registry:users',
        field: '{holder}.{toggle}',
        kind: 'boolean',
        keys: { toggle: { values: ['SEE_MONEY'] } },
      },
    ];
    const batch = row([{ field: 'batch:b-1', old: 5_000, new: 2_500 }], {
      sourceModule: 'materials',
      names: { 'b-1': { name: 'AL-004', systemKey: null } },
    });
    expect(plain(changeLine(batch, az, FARMS, fields))).toBe('Partiya AL-004: 5 → 2,5');
    const role = row(
      [
        { field: 'MANAGER.finance', old: 'FULL', new: 'VIEW' },
        { field: 'MANAGER.SEE_MONEY', old: true, new: false },
      ],
      { sourceModule: 'registry:users', operation: 'role_changed' },
    );
    expect(changeLine(role, az, FARMS, fields)).toBe(
      `Menecer · Maliyyə: Tam → Baxır · Menecer · ${az('registry.roles.toggles.SEE_MONEY')}: ${az('audit.switch.on')} → ${az('audit.switch.off')}`,
    );
  });

  test('the detail says when the names were read now, not kept with the row', () => {
    const names = { 'p-1': { name: 'Bakı ASC', systemKey: null } };
    const diff = [{ field: 'partyId', old: null, new: 'p-1' }];
    const keys = (more: Partial<Row>) =>
      detailParts(row(diff, more), az, FARMS).map((part) => part.key);
    expect(keys({ names, namesApproximate: true })).toEqual(['Tərəf', 'Adlar']);
    expect(keys({ names })).toEqual(['Tərəf']);
    expect(keys({ namesApproximate: true })).toEqual(['Tərəf']);
  });
});
