import {
  formatDate,
  formatHectares,
  formatMetres,
  formatMoney,
  formatNumber,
  formatOrdinalAz,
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
