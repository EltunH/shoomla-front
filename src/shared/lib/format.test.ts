import {
  formatDate,
  formatManat,
  formatHectares,
  formatKg,
  formatMetres,
  formatMoney,
  formatNumber,
  formatOrdinalAz,
  formatPerKg,
  formatWeight,
} from './format';

describe('formatMoney', () => {
  test('formats whole manat without decimals', () => {
    expect(formatMoney(1_240_000)).toBe('12 400 ₼');
  });

  test('keeps two decimals when qepik are present', () => {
    expect(formatMoney(1_240_050)).toBe('12 400,50 ₼');
  });

  test('uses a true minus sign for negative amounts', () => {
    expect(formatMoney(-640_000)).toBe('−6 400 ₼');
  });

  test('formats zero', () => {
    expect(formatMoney(0)).toBe('0 ₼');
  });
});

describe('formatNumber', () => {
  test('groups thousands with a non-breaking space', () => {
    expect(formatNumber(15600)).toBe('15 600');
  });
});

describe('formatDate', () => {
  test('formats a business date without timezone shift', () => {
    expect(formatDate('2026-10-26')).toBe('26.10.2026');
  });
});

describe('land units', () => {
  test('formats m² as hectares with one decimal', () => {
    expect(formatHectares(38808)).toBe('3,9');
    expect(formatHectares(111200)).toBe('11,1');
  });

  test('formats cm as metres', () => {
    expect(formatMetres(21000)).toBe('210');
    expect(formatMetres(220)).toBe('2,2');
  });
});

describe('harvest and unit cost', () => {
  test('formats grams as whole kilograms', () => {
    expect(formatKg(5_000_000)).toBe('5 000 kq');
    expect(formatKg(1499)).toBe('1 kq');
  });

  // S3 FC4 (owner OQ-15, `qtyKgStr` P:8212): the lot and load cells keep two kq decimals below 1 000 kq, tons above.
  test.each([
    [0, '0 kq'],
    [2_500, '2,5 kq'],
    [999_000, '999 kq'],
    [999_994, '999,99 kq'],
    [1_000_000, '1 t'],
    [1_234_567, '1,23 t'],
    [1_500_000, '1,5 t'],
    [999_999_000, '1 000 t'],
    [100_000_000, '100 t'],
    [95_000_000, '95 t'],
  ])('formatWeight %i with exact kq -> %s', (gram, expected) => {
    expect(formatWeight(gram, { exactKg: true }).replace(/ /g, ' ')).toBe(expected);
  });

  // Every other reader (income, plantings, nisyə, party balance, close season) keeps whole kq below 1 000 kq.
  test.each([
    [2_500, '3 kq'],
    [999_994, '1 000 kq'],
    [1_234_567, '1,23 t'],
  ])('formatWeight %i default -> %s', (gram, expected) => {
    expect(formatWeight(gram).replace(/ /g, ' ')).toBe(expected);
  });

  test('formats costPerKgE4 with four decimals', () => {
    expect(formatPerKg(1611)).toBe('0,1611 ₼/kq');
    expect(formatPerKg(37105)).toBe('3,7105 ₼/kq');
  });
});

describe('formatOrdinalAz', () => {
  test.each([
    [1, '1-ci'],
    [3, '3-cü'],
    [4, '4-cü'],
    [6, '6-cı'],
    [9, '9-cu'],
    [10, '10-cu'],
    [40, '40-cı'],
    [100, '100-cü'],
    [21, '21-ci'],
  ])('%i -> %s', (n, expected) => {
    expect(formatOrdinalAz(n)).toBe(expected);
  });
});

// Whole manat like the prototype's `fmt(Math.round(x))` (Maya gate G-5).
describe('formatManat', () => {
  test.each([
    [40, '0 ₼'],
    [50, '1 ₼'],
    [250, '3 ₼'],
    [99_950, '1 000 ₼'],
    [123_449, '1 234 ₼'],
    [-41_500, '−415 ₼'],
  ])('%i -> %s', (qepik, expected) => {
    expect(formatManat(qepik).replace(/\u00a0/g, ' ')).toBe(expected);
  });
});
