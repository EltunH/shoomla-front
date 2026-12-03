import { formatK, niceStep } from '@/features/dashboard/chartFormat';

// Slice DS4 (docs/inventory/drafts/ds4-income-expense-chart.md, DS4-8, DS4-9): the chart's display helpers, the
// 05.11 `_ck` and `_niceS` (change file C:133-138, C:160-166) on the backend's qəpik figures. Display only.

describe('DS4 chart display helpers', () => {
  test('DS4-8: k-format: ≥ 1 000 ₼ one decimal with «,» and «k», else a whole number, a true minus', () => {
    expect(formatK(715_800)).toBe('7,2k');
    expect(formatK(99_900)).toBe('999');
    expect(formatK(100_000)).toBe('1k');
    expect(formatK(-150_000)).toBe('−1,5k');
    expect(formatK(5_300_000)).toBe('53k');
    expect(formatK(27_300)).toBe('273');
    expect(formatK(1_000)).toBe('10');
    expect(formatK(0)).toBe('0');
    // The legend figures of the live prototype (Quba 7 288,50 / 15 851 ₼, Bütün 32 847,50 ₼).
    expect(formatK(728_850)).toBe('7,3k');
    expect(formatK(1_585_100)).toBe('15,9k');
    expect(formatK(3_284_750)).toBe('32,8k');
  });

  test('DS4-9: the nice step of three: 15 925 → 6k, 60 000 → 20k, 61 000 → 25k, 10 → 4, 34 559 → 15k (qəpik in and out)', () => {
    expect(niceStep(1_592_500)).toBe(600_000);
    expect(niceStep(6_000_000)).toBe(2_000_000);
    // 61 000 / 3 = 20 333: f 2,03 > 2, so the next step 2,5 (the inventory's «61 000 → 20k» line was wrong).
    expect(niceStep(6_100_000)).toBe(2_500_000);
    expect(niceStep(1_000)).toBe(400);
    expect(niceStep(3_455_950)).toBe(1_500_000);
    expect(niceStep(5_300_000)).toBe(2_000_000);
  });
});
