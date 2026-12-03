// Display helpers of the «Gəlir və xərc» chart (owner 05.11, `docs/design/changes/2026-11-05-dashboard-income-expense-chart.md`):
// the short figure and the axis step. Both only shape the backend's qəpik figures for the eye (change file C:13-15).

const QEPIK_PER_MANAT = 100;
const MINUS = '−';
/** `_niceS` steps (C:164) × 10ⁿ. */
const NICE = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

/** `_ck` (C:133-138): 7 158 ₼ → «7,2k», 999 ₼ → «999», −1 500 ₼ → «−1,5k». */
export function formatK(qepik: number): string {
  const manat = Math.abs(qepik) / QEPIK_PER_MANAT;
  const sign = qepik < 0 ? MINUS : '';
  if (manat >= 1000) return `${sign}${String(Math.round(manat / 100) / 10).replace('.', ',')}k`;
  return `${sign}${String(Math.round(manat))}`;
}

/** `_niceS(max, 3)` (C:160-166) in manat, returned in qəpik: the step of the three axis steps above 0. */
export function niceStep(maxQepik: number): number {
  const raw = Math.max(1, maxQepik / QEPIK_PER_MANAT) / 3;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = (NICE.find((nice) => raw / power <= nice) ?? 10) * power;
  return Math.round(step * QEPIK_PER_MANAT);
}
