import { formatDate, formatMoney, formatNumber } from './format';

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
